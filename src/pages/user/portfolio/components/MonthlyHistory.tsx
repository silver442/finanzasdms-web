import { Fragment, useState } from 'react';
import { ChevronDown, History } from 'lucide-react';
import {
  TYPE_LABEL, formatCurrency, formatPercent, monthLabel, signed,
  type PortfolioMonthlySnapshot,
} from '../portfolio.config';

interface MonthlyHistoryProps {
  snapshots: PortfolioMonthlySnapshot[]; // del más reciente al más antiguo
}

export default function MonthlyHistory({ snapshots }: MonthlyHistoryProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (snapshots.length === 0) {
    return (
      <div className="bg-surface-card/60 backdrop-blur-md border border-white/5 rounded-2xl shadow-card p-10 text-center">
        <History size={28} className="text-text-muted mx-auto mb-3" />
        <p className="text-text-secondary text-sm">Aún no tienes cierres mensuales.</p>
        <p className="text-text-muted text-xs mt-1">
          Usa “Guardar cierre de mes” al final de cada mes; si lo olvidas, se guarda uno automático el día 1.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-surface-card/60 backdrop-blur-md border border-white/5 rounded-2xl shadow-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead>
            <tr className="bg-surface-base/80 text-text-primary uppercase tracking-wider border-b border-surface-border">
              <th className="p-4 font-semibold">Mes</th>
              <th className="p-4 font-semibold text-right">Patrimonio</th>
              <th className="p-4 font-semibold text-right">Ganancia</th>
              <th className="p-4 font-semibold text-right">vs. mes anterior</th>
              <th className="p-4 w-10"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/50">
            {snapshots.map((snap, i) => {
              const prev = snapshots[i + 1];
              const diff = prev ? snap.totalRealValue - prev.totalRealValue : null;
              const diffPct = prev && prev.totalRealValue > 0 && diff !== null ? diff / prev.totalRealValue : null;
              const isExpanded = expandedId === snap.id;

              return (
                <Fragment key={snap.id}>
                  <tr onClick={() => setExpandedId(isExpanded ? null : snap.id)}
                    className="hover:bg-surface-elevated/30 transition-colors cursor-pointer">
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white">{monthLabel(snap.year, snap.month)}</span>
                        {snap.isAutoSaved && (
                          <span className="bg-amber-500/10 text-amber-300 border border-amber-500/20 text-xs font-bold px-2 py-0.5 rounded-full">
                            Automático
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-4 text-right font-bold text-white">{formatCurrency(snap.totalRealValue)}</td>
                    <td className={`p-4 text-right font-medium ${snap.totalGain >= 0 ? 'text-brand-green-light' : 'text-red-400'}`}>
                      {signed(snap.totalGain, formatCurrency(snap.totalGain))}
                    </td>
                    <td className="p-4 text-right">
                      {diff === null ? (
                        <span className="text-text-muted">—</span>
                      ) : (
                        <span className={`font-bold ${diff >= 0 ? 'text-brand-green-light' : 'text-red-400'}`}>
                          {signed(diff, formatCurrency(diff))}
                          {diffPct !== null && <span className="text-xs font-medium ml-1.5">({signed(diffPct, formatPercent(diffPct))})</span>}
                        </span>
                      )}
                    </td>
                    <td className="p-4">
                      <ChevronDown size={16} className={`text-text-muted transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                    </td>
                  </tr>
                  {isExpanded && (
                    <tr>
                      <td colSpan={5} className="bg-surface-base/40 px-4 py-3">
                        <table className="w-full text-xs">
                          <thead className="text-text-muted uppercase">
                            <tr>
                              <th className="py-2 text-left font-semibold">Cuenta</th>
                              <th className="py-2 text-left font-semibold">Tipo</th>
                              <th className="py-2 text-right font-semibold">Depositado</th>
                              <th className="py-2 text-right font-semibold">Valor real</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-700/30">
                            {snap.breakdown.map((acc) => (
                              <tr key={acc.accountId}>
                                <td className="py-2 text-text-primary">
                                  {acc.name}
                                  {acc.tag && <span className="text-text-muted ml-1.5">· {acc.tag}</span>}
                                </td>
                                <td className="py-2 text-text-secondary">{TYPE_LABEL[acc.type] ?? acc.type} · {acc.category}</td>
                                <td className="py-2 text-right text-text-secondary">{formatCurrency(acc.deposited)}</td>
                                <td className="py-2 text-right text-white font-medium">{formatCurrency(acc.realValue)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
