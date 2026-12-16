import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { PieChart as PieChartIcon } from 'lucide-react';
import {
  ACCOUNT_TYPES, TYPE_CHART_COLOR, TYPE_LABEL, formatCurrency, formatPercent,
  type AccountType, type PortfolioItem,
} from '../portfolio.config';

interface DistributionChartProps {
  items: PortfolioItem[];
}

interface Slice {
  type: AccountType;
  label: string;
  value: number;
  share: number;
}

function SliceTooltip({ active, payload }: { active?: boolean; payload?: { payload: Slice }[] }) {
  if (!active || !payload?.length) return null;
  const slice = payload[0].payload;
  return (
    <div className="bg-surface-elevated/95 border border-white/10 rounded-lg px-3 py-2 text-xs shadow-card">
      <p className="text-text-secondary">{slice.label}</p>
      <p className="font-bold text-white">{formatCurrency(slice.value)} · {formatPercent(slice.share)}</p>
    </div>
  );
}

// Dona del valor real por tipo de cuenta, con el patrimonio total al centro
export default function DistributionChart({ items }: DistributionChartProps) {
  const total = items.reduce((acc, i) => acc + Math.max(Number(i.realValue), 0), 0);
  const slices: Slice[] = ACCOUNT_TYPES
    .map((type) => {
      const value = items.filter((i) => i.type === type).reduce((acc, i) => acc + Math.max(Number(i.realValue), 0), 0);
      return { type, label: TYPE_LABEL[type], value, share: total > 0 ? value / total : 0 };
    })
    .filter((s) => s.value > 0);

  return (
    <div className="bg-surface-card/60 backdrop-blur-md border border-white/5 rounded-2xl shadow-card p-4 md:p-5">
      <div className="flex items-center gap-2 mb-4">
        <PieChartIcon size={18} className="text-brand-green-light" />
        <h3 className="font-bold text-white">Distribución por tipo</h3>
      </div>

      {slices.length === 0 ? (
        <p className="text-sm text-text-muted text-center py-12">Sin saldo registrado aún.</p>
      ) : (
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="relative w-48 h-48 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={slices} dataKey="value" nameKey="label" innerRadius="68%" outerRadius="100%"
                  paddingAngle={slices.length > 1 ? 1.5 : 0} startAngle={90} endAngle={-270} isAnimationActive={false}>
                  {slices.map((s) => <Cell key={s.type} fill={TYPE_CHART_COLOR[s.type]} stroke="#162032" strokeWidth={2} />)}
                </Pie>
                <Tooltip content={<SliceTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <p className="text-base font-extrabold text-white">{formatCurrency(total)}</p>
              <p className="text-xs text-text-muted">Patrimonio total</p>
            </div>
          </div>

          <ul className="w-full space-y-2.5 text-sm">
            {slices.map((s) => (
              <li key={s.type} className="flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: TYPE_CHART_COLOR[s.type] }} />
                <span className="flex-1 text-text-primary">{s.label}</span>
                <span className="w-16 text-right text-text-secondary">{formatPercent(s.share)}</span>
                <span className="w-28 text-right font-medium text-white">{formatCurrency(s.value)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
