import { useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Info } from 'lucide-react';
import SideDrawer from './SideDrawer';
import {
  API, TYPE_LABEL, apiErrorMessage, authHeaders, formatCurrency, isCashType, monthLabel, mxToday, signed,
  type PortfolioItem, type PortfolioMonthlySnapshot,
} from '../portfolio.config';

interface MonthlyCloseDrawerProps {
  items: PortfolioItem[];
  monthlySnapshots: PortfolioMonthlySnapshot[];
  onSaved: () => Promise<void>;
  onClose: () => void;
}

const CLOSE_CURRENT_FROM_DAY = 25;
const MONTH_OPTIONS = 12;

// Últimos meses seleccionables (del actual hacia atrás) como "YYYY-M"
function monthOptions() {
  const { year, month } = mxToday();
  return Array.from({ length: MONTH_OPTIONS }, (_, i) => {
    const total = year * 12 + (month - 1) - i;
    return { year: Math.floor(total / 12), month: (total % 12) + 1 };
  });
}

export default function MonthlyCloseDrawer({ items, monthlySnapshots, onSaved, onClose }: MonthlyCloseDrawerProps) {
  const [options] = useState(monthOptions);
  // Al final del mes se cierra el actual; en los primeros días, el que acaba de terminar
  const [selected, setSelected] = useState(() => (mxToday().day >= CLOSE_CURRENT_FROM_DAY ? options[0] : options[1]));
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(items.map((i) => [i.id, String(Number(i.realValue))])),
  );
  const [saving, setSaving] = useState(false);

  const existing = monthlySnapshots.find((s) => s.year === selected.year && s.month === selected.month);

  const realValueOf = (item: PortfolioItem) =>
    isCashType(item.type) ? Number(item.realValue) : parseFloat(values[item.id]) || 0;
  const totalDeposited = items.reduce((sum, i) => sum + Number(i.deposited), 0);
  const totalRealValue = items.reduce((sum, i) => sum + realValueOf(i), 0);
  const totalGain = totalRealValue - totalDeposited;

  const handleSave = async (close: () => void) => {
    setSaving(true);
    try {
      await axios.post(`${API}/portfolio/monthly-close`, {
        year: selected.year,
        month: selected.month,
        updates: items
          .filter((i) => !isCashType(i.type))
          .map((i) => ({ accountId: i.id, realValue: realValueOf(i) })),
      }, authHeaders());
      toast.success(`Cierre de ${monthLabel(selected.year, selected.month)} guardado`);
      await onSaved();
      close();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Error al guardar el cierre'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SideDrawer title="Guardar cierre de mes" subtitle="Actualiza el valor real de cada cuenta" onClose={onClose} widthClass="max-w-2xl">
      {(close) => (
        <div className="space-y-5">
          <div>
            <label className="block text-text-secondary text-sm font-medium mb-1">Mes del cierre</label>
            <select
              value={`${selected.year}-${selected.month}`}
              onChange={(e) => {
                const [y, m] = e.target.value.split('-').map(Number);
                setSelected({ year: y, month: m });
              }}
              className="w-full sm:w-64 bg-surface-base border border-surface-border text-white rounded-lg px-4 py-2 focus:outline-none focus:border-brand-green"
            >
              {options.map((o) => (
                <option key={`${o.year}-${o.month}`} value={`${o.year}-${o.month}`}>{monthLabel(o.year, o.month)}</option>
              ))}
            </select>
            {existing && (
              <p className="flex items-center gap-1.5 text-xs text-text-muted mt-2">
                <Info size={13} />
                Ya hay un cierre {existing.isAutoSaved ? 'automático' : 'manual'} de este mes; se reemplazará.
              </p>
            )}
          </div>

          {items.length === 0 ? (
            <p className="text-center text-text-muted py-8">Agrega cuentas para poder guardar un cierre.</p>
          ) : (
            <div className="rounded-xl border border-surface-border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-surface-base/80 text-text-secondary text-xs uppercase">
                    <tr>
                      <th className="p-3 text-left font-semibold">Cuenta</th>
                      <th className="p-3 text-right font-semibold">Depositado</th>
                      <th className="p-3 text-right font-semibold">Valor real</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700/50">
                    {items.map((item) => {
                      const isCash = isCashType(item.type);
                      return (
                        <tr key={item.id}>
                          <td className="p-3">
                            <p className="text-white font-medium">{item.name}</p>
                            <p className="text-xs text-text-muted">
                              {TYPE_LABEL[item.type]}{item.tag ? ` · ${item.tag}` : ''}
                            </p>
                          </td>
                          <td className="p-3 text-right text-text-secondary whitespace-nowrap">{formatCurrency(Number(item.deposited))}</td>
                          <td className="p-3 text-right">
                            {isCash ? (
                              <div>
                                <p className="text-white font-medium">{formatCurrency(Number(item.realValue))}</p>
                                <p className="text-xs text-text-muted">Se ajusta con movimientos</p>
                              </div>
                            ) : (
                              <input
                                type="number" step="0.01" min="0"
                                value={values[item.id] ?? ''}
                                onChange={(e) => setValues((p) => ({ ...p, [item.id]: e.target.value }))}
                                className="w-32 sm:w-40 bg-surface-base border border-surface-border text-white text-right rounded-lg px-3 py-1.5 focus:outline-none focus:border-brand-green"
                              />
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-surface-base/90 border-t-2 border-surface-border">
                    <tr>
                      <td className="p-3 font-bold text-text-primary uppercase text-xs tracking-wider">Total</td>
                      <td className="p-3 text-right font-bold text-text-primary whitespace-nowrap">{formatCurrency(totalDeposited)}</td>
                      <td className="p-3 text-right">
                        <p className="font-extrabold text-white text-lg whitespace-nowrap">{formatCurrency(totalRealValue)}</p>
                        <p className={`text-xs font-bold ${totalGain >= 0 ? 'text-brand-green-light' : 'text-red-400'}`}>
                          {signed(totalGain, formatCurrency(totalGain))}
                        </p>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          <button
            onClick={() => void handleSave(close)}
            disabled={saving || items.length === 0}
            className="w-full bg-brand-green hover:bg-brand-green-light disabled:opacity-50 text-white py-3 rounded-xl font-bold transition-all shadow-lg shadow-brand-green/20"
          >
            {saving ? 'Guardando...' : 'Confirmar y Guardar Cierre'}
          </button>
        </div>
      )}
    </SideDrawer>
  );
}
