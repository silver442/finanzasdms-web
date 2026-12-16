import { useCallback, useEffect, useState } from 'react';
import type React from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { AlertTriangle, ChevronDown, ShoppingBag } from 'lucide-react';
import CommissionBadge from './CommissionBadge';
import { API, apiErrorMessage, authHeaders, formatCurrency, type AccountMonitorStatus } from '../portfolio.config';

interface CommissionRulesTabProps {
  accountId: string;
}

interface RulesForm {
  periodStartDay: string;
  minAverageBalance: string;
  minMonthlySpend: string;
}

const inputCls = 'w-full bg-surface-base border border-surface-border focus:border-brand-green rounded-lg px-4 py-2 text-white outline-none';
const labelCls = 'block text-xs text-text-secondary mb-1';

const rulesFrom = (s: AccountMonitorStatus): RulesForm => ({
  periodStartDay: String(s.periodStartDay),
  minAverageBalance: String(s.minAverageBalance),
  minMonthlySpend: String(s.minMonthlySpend),
});

function ProgressBar({ current, min, label }: { current: number; min: number; label: string }) {
  const ratio = min > 0 ? Math.min(current / min, 1) : 0;
  const pct = Math.round(ratio * 100);
  const isMet = current >= min;
  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <span className="text-xs text-text-secondary">{label}</span>
        <span className={`text-xs font-bold ${isMet ? 'text-brand-green-light' : 'text-amber-300'}`}>{pct}%</span>
      </div>
      <div className="w-full bg-surface-elevated rounded-full h-2">
        <div className={`h-2 rounded-full transition-all duration-500 ${isMet ? 'bg-brand-green' : 'bg-amber-400'}`}
          style={{ width: `${pct}%` }} />
      </div>
      <div className="flex justify-between mt-1">
        <span className="text-xs text-text-muted">{formatCurrency(current)}</span>
        <span className="text-xs text-text-muted">Meta: {formatCurrency(min)}</span>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-surface-base rounded-xl p-3">
      <p className="text-text-secondary text-xs mb-1">{label}</p>
      <p className="text-white font-bold">{value}</p>
    </div>
  );
}

// Pestaña "Reglas y Comisiones" del detalle de una cuenta corriente (antes Monitor de Comisiones del Portafolio)
export default function CommissionRulesTab({ accountId }: CommissionRulesTabProps) {
  const [status, setStatus] = useState<AccountMonitorStatus | null>(null);
  const [form, setForm] = useState<RulesForm | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showDaily, setShowDaily] = useState(false);

  const fetchStatus = useCallback(async () => {
    try {
      const { data } = await axios.get<AccountMonitorStatus[]>(`${API}/financial-accounts/monitoring/status`, authHeaders());
      const found = data.find((s) => s.id === accountId) ?? null;
      setStatus(found);
      if (found) setForm(rulesFrom(found));
    } catch {
      toast.error('Error al cargar las reglas de la cuenta');
    } finally {
      setIsLoading(false);
    }
  }, [accountId]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial
  useEffect(() => { void fetchStatus(); }, [fetchStatus]);

  const saveRules = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const periodStartDay = parseInt(form.periodStartDay, 10);
    if (!(periodStartDay >= 1 && periodStartDay <= 28)) { toast.error('El día de corte debe estar entre 1 y 28'); return; }
    setIsSaving(true);
    try {
      await axios.patch(
        `${API}/financial-accounts/${accountId}`,
        {
          periodStartDay,
          minAverageBalance: parseFloat(form.minAverageBalance) || 0,
          minMonthlySpend: parseFloat(form.minMonthlySpend) || 0,
        },
        authHeaders(),
      );
      toast.success('Reglas actualizadas');
      await fetchStatus();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Error al guardar las reglas'));
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <div className="p-12 text-center text-text-secondary">Cargando reglas...</div>;
  if (!status || !form) return <div className="p-12 text-center text-text-muted">No se pudo obtener el periodo de esta cuenta.</div>;

  const fmtDay = (iso: string) => new Date(iso).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
  const hasRules = status.minAverageBalance > 0 || status.minMonthlySpend > 0;
  const showAlert = status.requiredDailyBalance !== null && status.requiredDailyBalance > 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Resumen del periodo actual */}
      <div className="lg:col-span-2 bg-surface-card rounded-2xl border border-surface-border p-6 flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white">Periodo actual</h2>
            <p className="text-text-muted text-xs mt-0.5">
              {fmtDay(status.periodStart)} – {fmtDay(status.periodEnd)} · {status.daysElapsed}/{status.totalDays} días
              · faltan {status.daysRemaining}
            </p>
          </div>
          <CommissionBadge status={status} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Stat label="Saldo actual" value={formatCurrency(status.currentBalance)} />
          <Stat label="Saldo promedio del mes" value={formatCurrency(status.currentAverageBalance)} />
        </div>

        {hasRules ? (
          <div className="space-y-4">
            {status.minAverageBalance > 0 && (
              <ProgressBar current={status.currentAverageBalance} min={status.minAverageBalance} label="Saldo promedio" />
            )}
            {status.minMonthlySpend > 0 && (
              <ProgressBar current={status.currentSpend} min={status.minMonthlySpend} label="Gasto acumulado" />
            )}
          </div>
        ) : (
          <p className="text-text-muted text-sm text-center py-2">Sin metas configuradas. Define tus reglas para saber si evitas comisiones.</p>
        )}

        {showAlert && (
          <div className="bg-amber-500/10 border border-amber-500/25 rounded-xl p-3 flex gap-2">
            <AlertTriangle size={16} className="text-amber-300 shrink-0 mt-0.5" />
            <p className="text-amber-200 text-xs leading-relaxed">
              Faltan <span className="font-bold">{status.daysRemaining} días</span> de tu periodo. Debes mantener un saldo diario de{' '}
              <span className="font-bold">{formatCurrency(status.requiredDailyBalance!)}</span> para alcanzar la meta de{' '}
              <span className="font-bold">{formatCurrency(status.minAverageBalance)}</span> y evitar comisiones.
            </p>
          </div>
        )}

        {status.minMonthlySpend === 0 && status.currentSpend > 0 && (
          <div className="flex items-center gap-2 bg-surface-base rounded-xl p-3">
            <ShoppingBag size={14} className="text-text-muted" />
            <span className="text-text-secondary text-xs">
              Gasto del periodo: <span className="text-white font-bold">{formatCurrency(status.currentSpend)}</span>
            </span>
          </div>
        )}
      </div>

      {/* Reglas */}
      <form onSubmit={(e) => void saveRules(e)} className="bg-surface-card rounded-2xl border border-surface-border p-6 h-fit space-y-4">
        <h2 className="text-lg font-bold text-white">Reglas de la cuenta</h2>
        <div>
          <label className={labelCls}>Día de corte (1–28)</label>
          <input type="number" min={1} max={28} required value={form.periodStartDay}
            onChange={(e) => setForm((f) => f && { ...f, periodStartDay: e.target.value })} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Saldo promedio mínimo ($)</label>
          <input type="number" min={0} step="0.01" value={form.minAverageBalance}
            onChange={(e) => setForm((f) => f && { ...f, minAverageBalance: e.target.value })} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Gasto mínimo mensual ($)</label>
          <input type="number" min={0} step="0.01" value={form.minMonthlySpend}
            onChange={(e) => setForm((f) => f && { ...f, minMonthlySpend: e.target.value })} className={inputCls} />
        </div>
        <p className="text-xs text-text-muted">Deja en 0 las metas que tu banco no exija.</p>
        <button type="submit" disabled={isSaving}
          className="w-full bg-brand-green hover:bg-brand-green-light text-white px-4 py-2.5 rounded-xl font-bold transition-all disabled:opacity-50 shadow-lg shadow-brand-green/20">
          {isSaving ? 'Guardando...' : 'Guardar Reglas'}
        </button>
      </form>

      {/* Desglose diario */}
      <div className="lg:col-span-3 bg-surface-card rounded-2xl border border-surface-border overflow-hidden">
        <button onClick={() => setShowDaily((v) => !v)}
          className="w-full flex items-center justify-center gap-1.5 text-sm text-text-secondary hover:text-white py-3 transition-colors">
          <ChevronDown size={16} className={`transition-transform duration-200 ${showDaily ? 'rotate-180' : ''}`} />
          {showDaily ? 'Ocultar desglose diario' : 'Ver desglose diario'}
        </button>
        {showDaily && (
          <div className="max-h-96 overflow-y-auto border-t border-surface-border">
            <table className="w-full text-xs">
              <thead className="bg-surface-base sticky top-0">
                <tr>
                  <th className="px-4 py-2 text-left text-text-secondary font-semibold">Fecha</th>
                  <th className="px-4 py-2 text-left text-text-secondary font-semibold">Movimientos</th>
                  <th className="px-4 py-2 text-right text-text-secondary font-semibold">Saldo cierre</th>
                </tr>
              </thead>
              <tbody>
                {[...status.dailyBalances].reverse().map((entry) => (
                  <tr key={entry.date} className="border-t border-surface-border/50 hover:bg-surface-elevated/20">
                    <td className="px-4 py-2 text-text-primary whitespace-nowrap">
                      {new Date(entry.date).toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit' })}
                    </td>
                    <td className="px-4 py-2 text-text-secondary">
                      {entry.transactions.length === 0 ? (
                        <span className="text-text-muted">—</span>
                      ) : (
                        entry.transactions.map((t) => (
                          <div key={t.id} className={t.type === 'DEPOSIT' ? 'text-brand-green-light' : 'text-red-400'}>
                            {t.type === 'DEPOSIT' ? '+' : '-'}{formatCurrency(t.amount)}
                            <span className="text-text-muted ml-1 text-[10px] truncate block">{t.description}</span>
                          </div>
                        ))
                      )}
                    </td>
                    <td className="px-4 py-2 text-right font-bold text-white whitespace-nowrap">{formatCurrency(entry.closingBalance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
