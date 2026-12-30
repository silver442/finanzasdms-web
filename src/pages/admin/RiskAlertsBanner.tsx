import { AlertTriangle } from 'lucide-react';
import type { LoanStatus, RiskAlert } from './loanRequestTypes';

const TYPE_LABEL: Record<RiskAlert['type'], string> = {
  SAME_DEVICE: 'Mismo dispositivo que',
  SAME_CLABE: 'Misma CLABE que',
  SAME_PHONE: 'Mismo teléfono que',
  SAME_IP: 'Misma IP que',
  SAME_SURNAME_LOCATION: 'Mismo apellido y estado que',
};

const STATUS_LABEL: Record<LoanStatus, string> = {
  REQUESTED: 'En revisión',
  ESPERANDO_CONFIRMACION: 'Esperando al cliente',
  PENDIENTE_TRANSFERIR: 'Por transferir',
  ACTIVE: 'Activo',
  PAID: 'Liquidado',
  DEFAULTED: 'En incumplimiento',
  REJECTED: 'Rechazado',
  CANCELADO: 'Cancelado',
  CANCELADO_POR_ADMIN: 'Cancelado por admin',
};

const fmtAmount = (v: number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: Number.isInteger(v) ? 0 : 2 }).format(v);

const fmtAgo = (days: number) => (days === 0 ? 'hoy' : `hace ${days} ${days === 1 ? 'día' : 'días'}`);

// Aviso informativo: el admin decide, no deshabilita ninguna acción
export default function RiskAlertsBanner({ alerts }: { alerts?: RiskAlert[] }) {
  if (!alerts?.length) return null;
  const isHigh = alerts.some((a) => a.severity === 'high');

  return (
    <div
      role="status"
      className={`px-5 py-3 border-b text-xs ${isHigh
        ? 'bg-red-500/10 border-red-500/30 text-red-400'
        : 'bg-amber-500/10 border-amber-500/30 text-amber-400'}`}
    >
      <p className="flex items-center gap-1.5 font-bold">
        <AlertTriangle size={14} className="shrink-0" /> Posible vínculo detectado ({alerts.length})
      </p>
      <ul className="mt-1.5 space-y-1 text-text-secondary max-h-32 overflow-y-auto">
        {alerts.map((a) => (
          <li key={`${a.type}-${a.matchedUserId}`} className="break-words">
            {TYPE_LABEL[a.type]}{' '}
            <a
              href={`/admin/users/${a.matchedUserId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-white font-semibold underline underline-offset-2 hover:text-brand-green-light"
            >
              {a.matchedUserName}
            </a>{' '}
            ({fmtAmount(a.matchedLoanAmount)} · {STATUS_LABEL[a.matchedLoanStatus]} · {fmtAgo(a.daysAgo)})
          </li>
        ))}
      </ul>
    </div>
  );
}
