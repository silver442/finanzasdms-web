import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Zap, Shield, Star, Crown } from 'lucide-react';
import { useLoanLevels } from '../hooks/useLoanLevels';

function getLevelVisual(level: string): {
  Icon: React.ElementType;
  color: string;
  bar: string;
  glow: string;
} {
  if (level.startsWith('NOVATO'))    return { Icon: Zap,    color: 'text-slate-400',         bar: 'bg-slate-400',   glow: ''                                       };
  if (level.startsWith('CUMPLIDOR')) return { Icon: Shield, color: 'text-brand-green-light', bar: 'bg-brand-green', glow: 'shadow-[0_0_8px_rgba(16,185,129,0.4)]'  };
  if (level.startsWith('SOCIO'))     return { Icon: Star,   color: 'text-cyan-400',          bar: 'bg-cyan-500',    glow: 'shadow-[0_0_8px_rgba(34,211,238,0.4)]'  };
  if (level.startsWith('ELITE'))     return { Icon: Crown,  color: 'text-amber-400',         bar: 'bg-amber-400',   glow: 'shadow-[0_0_8px_rgba(251,191,36,0.5)]'  };
  return { Icon: Zap, color: 'text-slate-400', bar: 'bg-slate-400', glow: '' };
}

interface LevelProgressCardProps {
  level: string;
  points: number;
  className?: string;
}

// Tarjeta compacta de gamificación (nivel, barra de progreso y puntos); lleva al perfil
export default function LevelProgressCard({ level, points, className = '' }: LevelProgressCardProps) {
  const { levels } = useLoanLevels();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Pequeño delay para que la transición CSS se anime al montar
    const t = setTimeout(() => setMounted(true), 80);
    return () => clearTimeout(t);
  }, []);

  const currentIdx = levels.findIndex((l) => l.level === level);
  const current    = levels[currentIdx];
  // Los niveles manuales no se alcanzan por puntos: el siguiente siempre es uno automático
  const next       = current?.autoPromote ? levels.slice(currentIdx + 1).find((l) => l.autoPromote) ?? null : null;
  const isTop      = !!current && !next;

  const pct = isTop
    ? 100
    : current && next
      ? Math.min(100, Math.max(0, Math.round(
          ((points - current.minPoints) / (next.minPoints - current.minPoints)) * 100
        )))
      : 0;

  const { Icon, color, bar, glow } = getLevelVisual(level);
  const remaining = next ? next.minPoints - points : 0;

  return (
    <Link
      to="/profile"
      title="Ver tabla de niveles"
      className={`flex flex-col justify-center min-w-[210px] px-3 py-1.5 bg-surface-elevated/50 border border-surface-border hover:border-brand-green/30 rounded-xl transition-colors ${className}`}
    >
      {/* Nivel + puntos */}
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-1.5 min-w-0">
          <Icon size={13} className={`shrink-0 ${color}`} />
          <span className={`text-xs font-bold truncate ${color}`}>{current?.name ?? level}</span>
        </span>
        <span className="text-xs font-bold text-text-primary tabular-nums whitespace-nowrap">
          {points.toLocaleString('es-MX')} <span className="font-normal text-text-muted">pts</span>
        </span>
      </div>

      {/* Barra de progreso */}
      <div className="h-1.5 bg-surface-800 rounded-full overflow-hidden my-1">
        <div
          className={`h-full rounded-full transition-all duration-1000 ease-out ${bar} ${mounted && pct > 5 ? glow : ''}`}
          style={{ width: mounted ? `${pct}%` : '0%' }}
        />
      </div>

      {/* Siguiente nivel + porcentaje */}
      <div className="flex items-center justify-between gap-3 text-[10px] leading-none">
        {isTop ? (
          <span className="font-bold text-amber-400">{current.autoPromote ? 'Tope por puntos' : 'Nivel exclusivo'}</span>
        ) : next && remaining > 0 ? (
          <span className="text-text-muted truncate">
            {remaining.toLocaleString('es-MX')} para {next.name}
          </span>
        ) : next ? (
          <span className={`font-bold ${color}`}>¡Listo para subir!</span>
        ) : (
          <span />
        )}
        <span className="font-semibold text-text-muted tabular-nums">{pct}%</span>
      </div>
    </Link>
  );
}
