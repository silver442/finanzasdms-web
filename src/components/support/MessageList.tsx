import { Fragment, useEffect, useRef, type ReactNode } from 'react';
import { APP_TIME_ZONE, toMxIsoDate, todayMx } from '../../utils/dates';
import type { SupportMessage } from './supportTypes';

const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('es-MX', { timeZone: APP_TIME_ZONE, hour: '2-digit', minute: '2-digit' });

const fmtDay = (iso: string) =>
  toMxIsoDate(new Date(iso)) === todayMx()
    ? 'Hoy'
    : new Date(iso).toLocaleDateString('es-MX', { timeZone: APP_TIME_ZONE, day: '2-digit', month: 'short', year: 'numeric' });

interface MessageListProps {
  messages: SupportMessage[];
  viewer: 'user' | 'admin'; // los mensajes propios van a la derecha
  empty: ReactNode;
}

// Hilo de mensajes: lo comparten el chat flotante y la bandeja de admin
export default function MessageList({ messages, viewer, empty }: MessageListProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastId = messages.at(-1)?.id;

  // Baja al último mensaje al abrir y al llegar uno nuevo
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lastId]);

  return (
    <div ref={scrollRef} role="log" aria-label="Mensajes" className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-3 space-y-2">
      {messages.length === 0 && empty}
      {messages.map((m, i) => {
        const isMine = m.isAdmin === (viewer === 'admin');
        const day = fmtDay(m.createdAt);
        const showDay = i === 0 || fmtDay(messages[i - 1].createdAt) !== day;
        const author = m.isAdmin ? (viewer === 'admin' ? m.sender?.name ?? 'Soporte' : 'Soporte Cashi') : null;
        return (
          <Fragment key={m.id}>
            {showDay && <p className="text-center text-xs text-text-muted py-1">{day}</p>}
            <div className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-4/5 rounded-2xl px-3.5 py-2 ${
                isMine ? 'bg-brand-green text-white rounded-br-md' : 'bg-surface-elevated text-text-primary rounded-bl-md'
              }`}>
                {author && <p className={`text-xs font-semibold mb-0.5 ${isMine ? 'text-white/80' : 'text-brand-green-light'}`}>{author}</p>}
                <p className="text-sm whitespace-pre-wrap break-words">{m.content}</p>
                <p className={`text-xs mt-0.5 text-right ${isMine ? 'text-white/70' : 'text-text-muted'}`}>{fmtTime(m.createdAt)}</p>
              </div>
            </div>
          </Fragment>
        );
      })}
    </div>
  );
}
