import { CircleAlert, CircleCheck } from 'lucide-react';
import { commissionState, type AccountMonitorStatus } from '../portfolio.config';

// Badge de reglas de comisión de una cuenta corriente; no pinta nada si la cuenta no tiene reglas
export default function CommissionBadge({ status }: { status: AccountMonitorStatus | undefined }) {
  const state = commissionState(status);
  if (!state) return null;
  const isMet = state === 'met';
  return (
    <span
      title={isMet ? 'Ya cumple las metas del periodo de corte' : 'Aún no alcanza las metas del periodo de corte'}
      className={`inline-flex items-center gap-1 text-[11px] font-bold px-1.5 py-0.5 rounded-full border whitespace-nowrap ${
        isMet
          ? 'bg-brand-green/10 text-brand-green-light border-brand-green/25'
          : 'bg-amber-500/10 text-amber-300 border-amber-500/25'
      }`}>
      {isMet ? <CircleCheck size={11} /> : <CircleAlert size={11} />}
      {isMet ? 'Sin comisión' : 'Falta meta'}
    </span>
  );
}
