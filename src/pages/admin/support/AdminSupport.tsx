import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { MessageCircle } from 'lucide-react';
import { API, authHeaders } from '../../../components/investor/investorTypes';
import { CHAT_POLL_MS, SUPPORT_UPDATED_EVENT, type AdminConversationRow } from '../../../components/support/supportTypes';
import ConversationList from './ConversationList';
import ConversationThread from './ConversationThread';

const panelCls = 'flex-col min-h-0 bg-surface-card/60 backdrop-blur-md border border-white/5 rounded-2xl shadow-card overflow-hidden';

// [ADMIN, SUPER_ADMIN] /admin/support?c=<conversación> — bandeja del chat interno de soporte
export default function AdminSupport() {
  const [params, setParams] = useSearchParams();
  const selectedId = params.get('c');
  const [conversations, setConversations] = useState<AdminConversationRow[] | null>(null);
  const [hasError, setHasError] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const { data } = await axios.get<AdminConversationRow[]>(`${API}/support/admin/conversations`, { headers: authHeaders() });
      setConversations(data);
      setHasError(false);
    } catch {
      setHasError(true);
    }
  }, []);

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

  const handleChanged = useCallback(() => {
    void refresh();
    window.dispatchEvent(new Event(SUPPORT_UPDATED_EVENT));
  }, [refresh]);

  return (
    <div className="h-full flex flex-col p-4 md:p-6 max-w-7xl mx-auto">
      <h1 className={`text-2xl font-extrabold text-white items-center gap-3 mb-4 shrink-0 ${selectedId ? 'hidden md:flex' : 'flex'}`}>
        <MessageCircle size={28} className="text-brand-green-light" />
        Soporte
      </h1>

      {/* En móvil se ve la lista o el hilo; en escritorio, ambos */}
      <div className="flex-1 min-h-0 grid grid-rows-1 md:grid-cols-3 gap-4">
        <section aria-label="Conversaciones" className={`${panelCls} ${selectedId ? 'hidden md:flex' : 'flex'}`}>
          <ConversationList
            conversations={conversations}
            hasError={hasError}
            selectedId={selectedId}
            onSelect={(id) => setParams({ c: id })}
          />
        </section>

        <section aria-label="Conversación" className={`${panelCls} md:col-span-2 ${selectedId ? 'flex' : 'hidden md:flex'}`}>
          {selectedId ? (
            <ConversationThread key={selectedId} id={selectedId} onBack={() => setParams({})} onChanged={handleChanged} />
          ) : (
            <p className="m-auto text-sm text-text-secondary">Elige una conversación para ver los mensajes.</p>
          )}
        </section>
      </div>
    </div>
  );
}
