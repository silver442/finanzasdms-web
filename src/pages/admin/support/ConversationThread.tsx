import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { ArrowLeft, CheckCircle2, RotateCcw } from 'lucide-react';
import { API, apiError, authHeaders } from '../../../components/investor/investorTypes';
import MessageComposer from '../../../components/support/MessageComposer';
import MessageList from '../../../components/support/MessageList';
import {
  CHAT_POLL_MS, type AdminConversation, type SupportMessage, type SupportStatus,
} from '../../../components/support/supportTypes';
import { useLoanLevels } from '../../../hooks/useLoanLevels';
import { getLevelColor } from '../../../utils/levelStyles';

interface ThreadData {
  conversation: AdminConversation;
  messages: SupportMessage[];
}

interface ConversationThreadProps {
  id: string;
  onBack: () => void;
  onChanged: () => void; // cambió algo que se ve en la lista (leídos, último mensaje, estado)
}

// Se monta con key={id}: al cambiar de conversación las respuestas pendientes de la anterior se descartan
export default function ConversationThread({ id, onBack, onChanged }: ConversationThreadProps) {
  const { levels } = useLoanLevels();
  const [thread, setThread] = useState<ThreadData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const requestRef = useRef(0);

  // Consultar los mensajes también los marca como leídos en el servidor
  const refresh = useCallback(async () => {
    const request = ++requestRef.current;
    try {
      const { data } = await axios.get<ThreadData>(`${API}/support/admin/conversations/${id}/messages`, { headers: authHeaders() });
      if (data.messages.some((m) => !m.isAdmin && !m.readAt)) onChanged();
      if (request !== requestRef.current) return;
      setThread(data);
      setError(null);
    } catch (e) {
      if (request === requestRef.current) setError(apiError(e, 'No se pudo actualizar la conversación'));
    }
  }, [id, onChanged]);

  useEffect(() => {
    const tick = () => { if (!document.hidden) void refresh(); };
    tick();
    const interval = window.setInterval(tick, CHAT_POLL_MS);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [refresh]);

  const handleReply = async (content: string) => {
    try {
      await axios.post(`${API}/support/admin/conversations/${id}/reply`, { content }, { headers: authHeaders() });
    } catch (e) {
      toast.error(apiError(e, 'No se pudo enviar la respuesta'));
      return false;
    }
    onChanged();
    await refresh();
    return true;
  };

  const handleStatus = async (status: SupportStatus) => {
    setIsUpdating(true);
    try {
      await axios.patch(`${API}/support/admin/conversations/${id}/status`, { status }, { headers: authHeaders() });
      toast.success(status === 'RESOLVED' ? 'Conversación resuelta' : 'Conversación reabierta');
      onChanged();
      await refresh();
    } catch (e) {
      toast.error(apiError(e, 'No se pudo cambiar el estado'));
    } finally {
      setIsUpdating(false);
    }
  };

  const user = thread?.conversation.user;
  const isResolved = thread?.conversation.status === 'RESOLVED';

  return (
    <>
      <header className="flex items-center gap-3 px-4 py-3 border-b border-surface-border shrink-0">
        <button
          onClick={onBack} aria-label="Volver a la lista"
          className="md:hidden p-2 -ml-2 rounded-lg text-text-secondary hover:text-white transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="min-w-0 flex-1">
          {user && (
            <>
              <h2 className="font-bold text-white truncate">{user.name ?? user.email}</h2>
              <p className="text-xs text-text-secondary truncate">
                <span className={`font-semibold ${getLevelColor(user.level)}`}>
                  {levels.find((l) => l.level === user.level)?.name ?? user.level}
                </span>
                {' · '}{user.email}
              </p>
            </>
          )}
        </div>
        {thread && (
          <button
            onClick={() => void handleStatus(isResolved ? 'OPEN' : 'RESOLVED')} disabled={isUpdating}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-surface-border hover:border-brand-green/40 text-sm font-semibold text-text-primary hover:text-brand-green-light transition-colors disabled:opacity-50"
          >
            {isResolved ? <RotateCcw size={16} /> : <CheckCircle2 size={16} />}
            {isResolved ? 'Reabrir' : 'Resolver'}
          </button>
        )}
      </header>

      {error && thread && <p role="alert" className="px-4 py-2 text-xs text-yellow-300 bg-yellow-500/10 shrink-0">{error}</p>}

      <MessageList
        messages={thread?.messages ?? []}
        viewer="admin"
        empty={<p className="text-center text-sm text-text-secondary py-10">{thread ? 'Sin mensajes.' : error ?? 'Cargando mensajes...'}</p>}
      />
      {thread && <MessageComposer placeholder="Escribe una respuesta" onSend={handleReply} />}
    </>
  );
}
