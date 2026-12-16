import { useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartLine } from 'lucide-react';
import {
  SHORT_MONTHS, formatCurrency, monthKey, monthLabel, mxToday,
  type PortfolioMonthlySnapshot,
} from '../portfolio.config';

interface EvolutionChartProps {
  snapshots: PortfolioMonthlySnapshot[]; // del más reciente al más antiguo
}

type Range = '3M' | '6M' | '1A' | 'ALL';

const RANGES: { key: Range; label: string; months?: number }[] = [
  { key: '3M', label: '3M', months: 3 },
  { key: '6M', label: '6M', months: 6 },
  { key: '1A', label: '1A', months: 12 },
  { key: 'ALL', label: 'Todo' },
];

interface Point {
  key: number;
  label: string;
  fullLabel: string;
  value: number;
}

const STROKE = '#10B981';

const compactCurrency = (v: number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', notation: 'compact', maximumFractionDigits: 1 }).format(v);

function PointTooltip({ active, payload }: { active?: boolean; payload?: { payload: Point }[] }) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="bg-surface-elevated/95 border border-white/10 rounded-lg px-3 py-2 text-xs shadow-card">
      <p className="text-text-secondary">Cierre de {point.fullLabel}</p>
      <p className="font-bold text-white">{formatCurrency(point.value)}</p>
    </div>
  );
}

// Valor real del portafolio en cada cierre mensual (PortfolioMonthlySnapshot)
export default function EvolutionChart({ snapshots }: EvolutionChartProps) {
  const [range, setRange] = useState<Range>('1A');

  const { year, month } = mxToday();
  const months = RANGES.find((r) => r.key === range)?.months;
  const fromKey = months ? monthKey(year, month) - months : -Infinity;
  const spansYears = new Set(snapshots.map((s) => s.year)).size > 1;

  const data: Point[] = [...snapshots]
    .reverse()
    .filter((s) => monthKey(s.year, s.month) >= fromKey)
    .map((s) => ({
      key: monthKey(s.year, s.month),
      label: spansYears && (s.month === 1 || range === 'ALL')
        ? `${SHORT_MONTHS[s.month - 1]} ${String(s.year).slice(2)}`
        : SHORT_MONTHS[s.month - 1],
      fullLabel: monthLabel(s.year, s.month),
      value: Number(s.totalRealValue),
    }));
  const last = data[data.length - 1];

  return (
    <div className="bg-surface-card/60 backdrop-blur-md border border-white/5 rounded-2xl shadow-card p-4 md:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <ChartLine size={18} className="text-brand-green-light" />
          <h3 className="font-bold text-white">Evolución del portafolio</h3>
        </div>
        <div className="flex bg-surface-base rounded-lg p-0.5 border border-surface-border">
          {RANGES.map((r) => (
            <button key={r.key} onClick={() => setRange(r.key)}
              className={`px-3 py-1 text-xs font-bold rounded-md transition-colors ${
                range === r.key ? 'bg-brand-green text-white' : 'text-text-secondary hover:text-white'
              }`}>
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {last && (
        <p className="text-xs text-text-muted mb-2">
          Último cierre ({last.fullLabel}): <span className="font-bold text-brand-green-light">{formatCurrency(last.value)}</span>
        </p>
      )}

      {data.length === 0 ? (
        <p className="text-sm text-text-muted text-center py-16">Sin cierres mensuales en este periodo.</p>
      ) : (
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="portfolioEvolutionFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={STROKE} stopOpacity={0.3} />
                  <stop offset="100%" stopColor={STROKE} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#1A2744" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={compactCurrency} tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false}
                width={64} domain={['auto', 'auto']} />
              <Tooltip content={<PointTooltip />} cursor={{ stroke: '#64748B', strokeDasharray: '3 3' }} />
              <Area type="monotone" dataKey="value" stroke={STROKE} strokeWidth={2} fill="url(#portfolioEvolutionFill)"
                dot={{ r: 4, fill: STROKE, stroke: '#162032', strokeWidth: 2 }}
                activeDot={{ r: 6, fill: STROKE, stroke: '#162032', strokeWidth: 2 }} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
