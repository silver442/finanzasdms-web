import type React from 'react';
import { ArrowLeftRight, Layers, TrendingUp, Wallet } from 'lucide-react';
import {
  formatCurrency, formatPercent, monthKey, monthLabel, mxToday, signed,
  type PortfolioMonthlySnapshot,
} from '../portfolio.config';

interface PortfolioKpisProps {
  totalDeposited: number;
  totalRealValue: number;
  monthlySnapshots: PortfolioMonthlySnapshot[];
}

type Accent = 'green' | 'blue';

const ACCENT: Record<Accent, { icon: string; stroke: string; glow: string }> = {
  green: { icon: 'text-brand-green-light', stroke: '#10B981', glow: 'from-brand-green/[8%]' },
  blue: { icon: 'text-sky-400', stroke: '#38BDF8', glow: 'from-sky-500/[8%]' },
};

// Tendencia decorativa de la tarjeta con los últimos cierres (sin ejes; los valores están en la tarjeta)
function Sparkline({ values, stroke }: { values: number[]; stroke: string }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const points = values.map((v, i) => `${(i / (values.length - 1)) * 100},${36 - ((v - min) / span) * 30}`);
  const id = `kpi-spark-${stroke.slice(1)}`;
  return (
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden className="absolute bottom-0 right-0 w-1/2 h-14 opacity-60 pointer-events-none">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity={0.35} />
          <stop offset="100%" stopColor={stroke} stopOpacity={0} />
        </linearGradient>
      </defs>
      <polygon points={`0,40 ${points.join(' ')} 100,40`} fill={`url(#${id})`} />
      <polyline points={points.join(' ')} fill="none" stroke={stroke} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function KpiCard({ icon: Icon, label, value, detail, tone = 'neutral', accent = 'green', trend = [] }: {
  icon: React.ElementType;
  label: string;
  value: string;
  detail?: React.ReactNode;
  tone?: 'neutral' | 'positive' | 'negative';
  accent?: Accent;
  trend?: number[];
}) {
  const valueCls = tone === 'positive' ? 'text-brand-green-light' : tone === 'negative' ? 'text-red-400' : 'text-white';
  const { icon, stroke, glow } = ACCENT[accent];
  return (
    <div className={`relative overflow-hidden bg-gradient-to-br ${glow} to-transparent bg-surface-card/60 backdrop-blur-md border border-white/5 rounded-2xl shadow-card p-4 md:p-5`}>
      <Sparkline values={trend} stroke={stroke} />
      <div className="relative">
        <div className="flex items-center gap-2 text-text-secondary text-xs font-semibold uppercase tracking-wider mb-2">
          <Icon size={16} className={icon} />
          {label}
        </div>
        <p className={`text-xl md:text-2xl font-extrabold ${valueCls}`}>{value}</p>
        {detail && <p className="text-xs text-text-secondary mt-1">{detail}</p>}
      </div>
    </div>
  );
}

export default function PortfolioKpis({ totalDeposited, totalRealValue, monthlySnapshots }: PortfolioKpisProps) {
  const gain = totalRealValue - totalDeposited;
  const gainPct = totalDeposited > 0 ? gain / totalDeposited : 0;

  // Último cierre de un mes anterior al actual (los snapshots llegan del más reciente al más antiguo)
  const { year, month } = mxToday();
  const previous = monthlySnapshots.find((s) => monthKey(s.year, s.month) < monthKey(year, month));
  const diff = previous ? totalRealValue - previous.totalRealValue : 0;
  const diffPct = previous && previous.totalRealValue > 0 ? diff / previous.totalRealValue : 0;

  // Hasta 12 cierres en orden cronológico + el valor actual al final
  const recent = monthlySnapshots.slice(0, 12).reverse();
  const realTrend = [...recent.map((s) => Number(s.totalRealValue)), totalRealValue];
  const depositedTrend = [...recent.map((s) => Number(s.totalDeposited)), totalDeposited];
  const gainTrend = [...recent.map((s) => Number(s.totalGain)), gain];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-6">
      <KpiCard icon={Wallet} label="Patrimonio total" value={formatCurrency(totalRealValue)}
        detail="Valor real de tu portafolio" trend={realTrend} />
      <KpiCard icon={Layers} label="Total depositado" value={formatCurrency(totalDeposited)}
        detail="Capital invertido" accent="blue" trend={depositedTrend} />
      <KpiCard
        icon={TrendingUp}
        label="Ganancia neta"
        value={signed(gain, formatCurrency(gain))}
        detail={<>Rendimiento <span className="font-bold text-white">{signed(gainPct, formatPercent(gainPct))}</span></>}
        tone={gain >= 0 ? 'positive' : 'negative'}
        trend={gainTrend}
      />
      {previous ? (
        <KpiCard
          icon={ArrowLeftRight}
          label="Variación vs. mes anterior"
          value={`${diff >= 0 ? '▲' : '▼'} ${signed(diffPct, formatPercent(diffPct))}`}
          detail={`${signed(diff, formatCurrency(diff))} vs. cierre de ${monthLabel(previous.year, previous.month)}`}
          tone={diff >= 0 ? 'positive' : 'negative'}
          trend={realTrend}
        />
      ) : (
        <KpiCard icon={ArrowLeftRight} label="Variación vs. mes anterior" value="—" detail="Sin cierres aún" />
      )}
    </div>
  );
}
