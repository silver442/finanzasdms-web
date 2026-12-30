import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { HelpCircle } from 'lucide-react';

const WIDTH = 224; // w-56
const MARGIN = 8;

interface InfoTooltipProps {
  text: string;
  /** Concepto que explica (para lectores de pantalla), ej. "Comisión". */
  label?: string;
  size?: number;
}

// Ícono (?) con explicación al pasar el cursor, enfocar o tocar. Se pinta en un portal para que
// no lo recorten las tablas con scroll ni las tarjetas con overflow oculto.
export default function InfoTooltip({ text, label, size = 13 }: InfoTooltipProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number; below: boolean } | null>(null);

  const show = () => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const center = rect.left + rect.width / 2;
    const below = rect.top < 120; // sin espacio arriba
    setPos({
      left: Math.max(MARGIN, Math.min(center - WIDTH / 2, window.innerWidth - WIDTH - MARGIN)),
      top: below ? rect.bottom + MARGIN : rect.top - MARGIN,
      below,
    });
  };
  const hide = () => setPos(null);

  const isOpen = pos !== null;
  useEffect(() => {
    if (!isOpen) return;
    const close = () => setPos(null);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [isOpen]);

  return (
    <>
      <button
        ref={ref}
        type="button"
        aria-label={`${label ? `${label}: ` : ''}${text}`}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); show(); }}
        onKeyDown={(e) => { if (e.key === 'Escape') hide(); }}
        className="inline-flex ml-1 align-middle rounded-full text-text-muted hover:text-text-primary focus-visible:text-text-primary cursor-help transition-colors"
      >
        <HelpCircle size={size} />
      </button>
      {pos && createPortal(
        <span
          role="tooltip"
          style={{ left: pos.left, top: pos.top }}
          className={`fixed w-56 ${pos.below ? '' : '-translate-y-full'} bg-surface-elevated border border-surface-border text-text-primary text-xs font-normal normal-case tracking-normal rounded-lg px-3 py-2 leading-snug shadow-xl z-[70] pointer-events-none text-center`}
        >
          {text}
        </span>,
        document.body,
      )}
    </>
  );
}
