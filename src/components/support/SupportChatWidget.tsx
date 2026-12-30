import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { MessageCircle, X } from 'lucide-react';
import { API, apiError, authHeaders } from '../investor/investorTypes';
import { isAdminRole } from '../../utils/roles';
import MessageComposer from './MessageComposer';
import MessageList from './MessageList';
import { CHAT_POLL_MS, OPEN_SUPPORT_CHAT_EVENT, type SupportConversation, type SupportMessage } from './supportTypes';

const CLOSED_POLL_MS = 60_000;

interface MyConversation {
  conversation: SupportConversation | null;
  messages: SupportMessage[];
  unreadCount: number;
}

function getUserRole(): string | null {
  try {
    const role = (JSON.parse(localStorage.getItem('user') ?? 'null') as Record<string, unknown> | null)?.role;
    return typeof role === 'string' ? role : null;
  } catch { return null; }
}

function SupportChat() {
  const [open, setOpen] = useState(false);
  const [chat, setChat] = useState<MyConversation | null>(null);
  const [hasError, setHasError] = useState(false);
  const requestRef = useRef(0);

  const refresh = useCallback(async (isOpen: boolean) => {
    // Solo se aplica la petición más reciente: una consulta lenta no borra un mensaje recién enviado
    const request = ++requestRef.current;
    try {
      const { data } = await axios.get<MyConversation>(`${API}/support/my-conversation`, { headers: authHeaders() });
      if (request !== requestRef.current) return;
      setHasError(false);
      setChat(data);
      if (!isOpen || data.unreadCount === 0) return;
      await axios.patch(`${API}/support/my-conversation/read`, {}, { headers: authHeaders() });
      window.dispatchEvent(new Event('notifications-updated'));
      if (request === requestRef.current) setChat({ ...data, unreadCount: 0 });
    } catch {
      if (request === requestRef.current) setHasError(true);
    }
  }, []);

  // Consulta cada 10 s abierto y cada 60 s cerrado (badge); en pausa con la pestaña oculta
  useEffect(() => {
    const tick = () => { if (!document.hidden) void refresh(open); };
    tick();
    const id = window.setInterval(tick, open ? CHAT_POLL_MS : CLOSED_POLL_MS);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [open, refresh]);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_SUPPORT_CHAT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_SUPPORT_CHAT_EVENT, onOpen);
  }, []);

  const handleSend = async (content: string) => {
    try {
      await axios.post(`${API}/support/messages`, { content }, { headers: authHeaders() });
    } catch (e) {
      toast.error(apiError(e, 'No se pudo enviar el mensaje'));
      return false;
    }
    await refresh(true);
    return true;
  };

  const unread = chat?.unreadCount ?? 0;
  const position = 'fixed z-20 bottom-20 md:bottom-6 mb-[env(safe-area-inset-bottom)]';

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        title="Soporte"
        aria-label={unread > 0 ? `Abrir chat de soporte, ${unread} sin leer` : 'Abrir chat de soporte'}
        className={`${position} right-4 md:right-6 w-14 h-14 flex items-center justify-center rounded-full bg-brand-green hover:bg-brand-green-light text-white shadow-lg shadow-black/40 transition-all active:scale-95`}
      >
        <MessageCircle size={26} />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1.5 rounded-full bg-red-500 text-white text-xs font-bold leading-5 text-center ring-2 ring-surface-base">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>
    );
  }

  return (
    <section
      role="dialog" aria-label="Chat de soporte"
      onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}
      className={`${position} inset-x-3 sm:left-auto sm:right-6 sm:w-96 h-[min(32rem,calc(100dvh-10rem))] flex flex-col bg-surface-card/95 backdrop-blur-lg border border-white/10 rounded-2xl shadow-2xl shadow-black/50 overflow-hidden`}
    >
      <header className="flex items-center gap-3 px-4 py-3 border-b border-surface-border shrink-0">
        <span className="w-9 h-9 rounded-xl bg-brand-green/15 text-brand-green-light flex items-center justify-center shrink-0">
          <MessageCircle size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-bold text-white">Soporte Cashi</h2>
          <p className="text-xs text-text-secondary">
            {chat?.conversation?.status === 'RESOLVED' ? 'Resuelto. Escribe para reabrir.' : 'Te respondemos por aquí.'}
          </p>
        </div>
        <button
          onClick={() => setOpen(false)} aria-label="Cerrar chat"
          className="p-2 -mr-2 rounded-lg text-text-secondary hover:text-white transition-colors"
        >
          <X size={20} />
        </button>
      </header>

      {hasError && (
        <p role="alert" className="px-4 py-2 text-xs text-yellow-300 bg-yellow-500/10 shrink-0">
          No se pudo actualizar el chat. Reintentando...
        </p>
      )}

      <MessageList
        messages={chat?.messages ?? []}
        viewer="user"
        empty={
          <p className="text-center text-sm text-text-secondary py-10 px-4">
            {chat ? '¿Tienes una duda o un problema? Escríbenos y te ayudamos.' : hasError ? '' : 'Cargando mensajes...'}
          </p>
        }
      />
      <MessageComposer placeholder="Escribe tu mensaje" onSend={handleSend} autoFocus />
    </section>
  );
}

// Botón flotante de soporte. Los admins no lo ven: atienden desde /admin/support
export default function SupportChatWidget() {
  const [role, setRole] = useState(getUserRole);

  useEffect(() => {
    const refresh = () => setRole(getUserRole());
    window.addEventListener('user-flags-updated', refresh);
    return () => window.removeEventListener('user-flags-updated', refresh);
  }, []);

  return isAdminRole(role) ? null : <SupportChat />;
}
