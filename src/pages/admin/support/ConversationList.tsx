import { useState } from 'react';
import { Search } from 'lucide-react';
import type { AdminConversationRow, SupportStatus } from '../../../components/support/supportTypes';
import { APP_TIME_ZONE, toMxIsoDate, todayMx } from '../../../utils/dates';

type Filter = SupportStatus | 'ALL';
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'OPEN', label: 'Abiertos' },
  { key: 'RESOLVED', label: 'Resueltos' },
  { key: 'ALL', label: 'Todos' },
];

// Hora si es de hoy; si no, día y mes
function fmtWhen(iso: string): string {
  const date = new Date(iso);
  return toMxIsoDate(date) === todayMx()
    ? date.toLocaleTimeString('es-MX', { timeZone: APP_TIME_ZONE, hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString('es-MX', { timeZone: APP_TIME_ZONE, day: '2-digit', month: 'short' });
}

const normalize = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

interface ConversationListProps {
  conversations: AdminConversationRow[] | null; // null = cargando
  hasError: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export default function ConversationList({ conversations, hasError, selectedId, onSelect }: ConversationListProps) {
  const [filter, setFilter] = useState<Filter>('OPEN');
  const [search, setSearch] = useState('');

  const term = normalize(search.trim());
  const visible = (conversations ?? []).filter(
    (c) => (filter === 'ALL' || c.status === filter) && normalize(`${c.user.name ?? ''} ${c.user.email}`).includes(term),
  );

  return (
    <>
      <div className="p-3 space-y-3 border-b border-surface-border shrink-0">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="search" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre o correo" aria-label="Buscar por nombre o correo"
            className="w-full bg-surface-base border border-surface-border focus:border-brand-green text-white text-sm rounded-lg pl-9 pr-3 py-2 focus:outline-none transition-colors placeholder:text-text-muted"
          />
        </div>
        <div className="flex gap-1 bg-surface-base rounded-lg p-1">
          {FILTERS.map(({ key, label }) => (
            <button
              key={key} onClick={() => setFilter(key)} aria-pressed={filter === key}
              className={`flex-1 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                filter === key ? 'bg-brand-green/15 text-brand-green-light' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <ul className="flex-1 min-h-0 overflow-y-auto divide-y divide-surface-border/60">
        {visible.length === 0 && (
          <li className="px-4 py-10 text-center text-sm text-text-secondary">
            {conversations
              ? term ? 'Ningún usuario coincide con tu búsqueda.' : 'No hay conversaciones aquí.'
              : hasError ? 'No se pudieron cargar las conversaciones. Reintentando...' : 'Cargando conversaciones...'}
          </li>
        )}
        {visible.map((c) => (
          <li key={c.id}>
            <button
              onClick={() => onSelect(c.id)} aria-current={c.id === selectedId}
              className={`w-full text-left px-4 py-3 transition-colors ${c.id === selectedId ? 'bg-brand-green/10' : 'hover:bg-surface-elevated/40'}`}
            >
              <span className="flex items-baseline justify-between gap-2">
                <span className={`truncate text-sm ${c.unreadCount > 0 ? 'font-bold text-white' : 'font-semibold text-text-primary'}`}>
                  {c.user.name ?? c.user.email}
                </span>
                <span className="shrink-0 text-xs text-text-muted">{fmtWhen(c.lastMessageAt)}</span>
              </span>
              <span className="flex items-center justify-between gap-2 mt-0.5">
                <span className={`truncate text-xs ${c.unreadCount > 0 ? 'text-text-primary' : 'text-text-secondary'}`}>
                  {c.lastMessage?.isAdmin && 'Soporte: '}{c.lastMessage?.content}
                </span>
                {c.unreadCount > 0 ? (
                  <span aria-label={`${c.unreadCount} sin leer`} className="shrink-0 min-w-5 h-5 px-1.5 rounded-full bg-red-500 text-white text-xs font-bold leading-5 text-center">
                    {c.unreadCount > 99 ? '99+' : c.unreadCount}
                  </span>
                ) : c.status === 'RESOLVED' && filter === 'ALL' ? (
                  <span className="shrink-0 text-xs text-text-muted">Resuelto</span>
                ) : null}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
