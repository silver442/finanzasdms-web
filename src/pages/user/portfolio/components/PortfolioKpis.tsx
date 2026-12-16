import type React from 'react';
import { ArrowLeftRight, PiggyBank, TrendingUp, Wallet } from 'lucide-react';
import {
  formatCurrency, formatPercent, monthKey, monthLabel, mxToday, signed,
  type PortfolioMonthlySnapshot,
} from '../portfolio.config';

interface PortfolioKpisProps {
  totalDeposited: number;
  totalRealValue: number;
  monthlySnapshots: PortfolioMonthlySnapshot[];
}

function KpiCard({ icon: Icon, label, value, detail, tone = 'neutral' }: {
  icon: React.ElementType;
  label: string;
  value: string;
  detail?: string;
  tone?: 'neutral' | 'positive' | 'negative';
}) {
  const valueCls = tone === 'positive' ? 'text-brand-green-light' : tone === 'negative' ? 'text-red-400' : 'text-white';
  return (
    <div className="bg-surface-card/60 backdrop-blur-md border border-white/5 rounded-2xl shadow-card p-4 md:p-5">
      <div className="flex items-center gap-2 text-text-secondary text-xs font-medium uppercase tracking-wider mb-2">
        <Icon size={14} className="text-text-muted" />
        {label}
      </div>
      <p className={`text-xl md:text-2xl font-extrabold ${valueCls}`}>{value}</p>
      {detail && <p className="text-xs text-text-muted mt-1">{detail}</p>}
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

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-6">
      <KpiCard icon={Wallet} label="Patrimonio Total" value={formatCurrency(totalRealValue)} detail="Valor real" />
      <KpiCard icon={PiggyBank} label="Total Depositado" value={formatCurrency(totalDeposited)} />
      <KpiCard
        icon={TrendingUp}
        label="Ganancia"
        value={signed(gain, formatCurrency(gain))}
        detail={`Rendimiento ${signed(gainPct, formatPercent(gainPct))}`}
        tone={gain >= 0 ? 'positive' : 'negative'}
      />
      {previous ? (
        <KpiCard
          icon={ArrowLeftRight}
          label="vs. Mes Anterior"
          value={signed(diff, formatCurrency(diff))}
          detail={`${signed(diffPct, formatPercent(diffPct))} vs. cierre de ${monthLabel(previous.year, previous.month)}`}
          tone={diff >= 0 ? 'positive' : 'negative'}
        />
      ) : (
        <KpiCard icon={ArrowLeftRight} label="vs. Mes Anterior" value="—" detail="Sin cierres aún" />
      )}
    </div>
  );
}
