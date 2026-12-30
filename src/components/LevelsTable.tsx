import { useState } from 'react';
import { ChevronDown, ChevronUp, Lock } from 'lucide-react';
import { FREQUENCY_LABEL, type LoanLevelInfo } from '../hooks/useLoanLevels';
import { getLevelColor } from '../utils/levelStyles';

const COMPACT_COUNT = 5;

interface LevelsTableProps {
  levels: LoanLevelInfo[];
  currentLevel: string;
}

const fmtMxn = (v: number) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(v);

// Tabla de Niveles: por defecto los primeros 5 (más el nivel actual del usuario, si está más arriba)
export default function LevelsTable({ levels, currentLevel }: LevelsTableProps) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? levels : levels.filter((l, i) => i < COMPACT_COUNT || l.level === currentLevel);

  return (
    <section className="bg-surface-card border border-surface-border rounded-2xl overflow-hidden">
      <div className="px-5 py-4 border-b border-surface-border">
        <h3 className="text-sm font-bold text-text-primary uppercase tracking-wider">Tabla de Niveles</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm whitespace-nowrap">
          <thead>
            <tr className="border-b border-surface-border text-xs text-text-muted uppercase tracking-wider">
              <th className="text-left px-5 py-3">Nivel</th>
              <th className="text-right px-5 py-3">Puntos</th>
              <th className="text-right px-5 py-3">Límite</th>
              <th className="text-right px-5 py-3">Tasa</th>
              <th className="text-right px-5 py-3">Plazo</th>
              <th className="text-right px-5 py-3">Frecuencias</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((lvl) => {
              const isCurrent = lvl.level === currentLevel;
              const isLocked = !lvl.autoPromote && !isCurrent;
              const cell = isCurrent ? 'text-white' : isLocked ? 'text-text-muted' : 'text-text-secondary';
              return (
                <tr
                  key={lvl.level}
                  className={`border-b border-surface-border/50 transition-colors ${isCurrent ? 'bg-surface-elevated/40' : 'hover:bg-surface-elevated/20'}`}
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      {isCurrent && <div className="w-2 h-2 rounded-full bg-brand-green-light animate-pulse shrink-0" />}
                      <span className={`font-semibold ${isCurrent ? getLevelColor(lvl.level) : isLocked ? 'text-text-muted' : 'text-text-primary'}`}>
                        {lvl.name}
                      </span>
                      {isLocked && <Lock size={11} className="text-text-muted" />}
                    </div>
                  </td>
                  <td className={`px-5 py-3 text-right tabular-nums ${cell} ${isCurrent ? 'font-bold' : ''}`}>
                    {lvl.autoPromote ? `${lvl.minPoints.toLocaleString('es-MX')} pts` : '✦ Manual'}
                  </td>
                  <td className={`px-5 py-3 text-right tabular-nums font-semibold ${cell}`}>{fmtMxn(lvl.maxAmount)}</td>
                  <td className={`px-5 py-3 text-right tabular-nums ${isCurrent ? 'text-brand-green-light font-bold' : cell}`}>{lvl.interestRate}%</td>
                  <td className={`px-5 py-3 text-right tabular-nums ${cell}`}>{lvl.term} meses</td>
                  <td className={`px-5 py-3 text-right text-xs ${isCurrent ? 'text-brand-green-light font-semibold' : cell}`}>
                    {lvl.frequencies.map((f) => FREQUENCY_LABEL[f]).join(' · ')}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {levels.length > COMPACT_COUNT && (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          aria-expanded={showAll}
          className="w-full flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold text-text-secondary hover:text-white transition-colors"
        >
          {showAll ? <>Mostrar menos <ChevronUp size={14} /></> : <>Ver todos los niveles ({levels.length}) <ChevronDown size={14} /></>}
        </button>
      )}
      <ul className="px-5 py-3 border-t border-surface-border flex flex-wrap gap-x-5 gap-y-1 text-xs text-text-muted">
        <li>+10 pts por cada pago puntual</li>
        <li>+50 pts al liquidar un préstamo</li>
        <li>+20 pts por referido que liquida puntualmente su primer préstamo</li>
        <li>Atrasos &gt;15 días resetean a {levels[0]?.name ?? 'Novato I'}</li>
      </ul>
    </section>
  );
}
