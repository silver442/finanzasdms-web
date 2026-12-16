import { CalendarClock } from 'lucide-react';
import { MONTHS, mxToday, type PortfolioMonthlySnapshot } from '../portfolio.config';

const DAYS_BEFORE_MONTH_END = 3;

interface MonthlyCloseBannerProps {
  monthlySnapshots: PortfolioMonthlySnapshot[];
  onClose: () => void;
}

// Recordatorio discreto: fin de mes sin cierre manual, o cierre del mes pasado guardado automáticamente
export default function MonthlyCloseBanner({ monthlySnapshots, onClose }: MonthlyCloseBannerProps) {
  const { year, month, day, daysInMonth } = mxToday();
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;

  const current = monthlySnapshots.find((s) => s.year === year && s.month === month);
  const previous = monthlySnapshots.find((s) => s.year === prevYear && s.month === prevMonth);

  let message: string | null = null;
  if (previous?.isAutoSaved) {
    message = `El cierre de ${MONTHS[prevMonth - 1]} se guardó automáticamente. Actualiza el valor real de tus cuentas (especialmente renta fija) y vuelve a guardarlo si quieres ajustarlo.`;
  } else if (daysInMonth - day < DAYS_BEFORE_MONTH_END && !(current && !current.isAutoSaved)) {
    message = `${MONTHS[month - 1]} está por terminar. Actualiza el valor real de tus cuentas y guarda el cierre del mes.`;
  }
  if (!message) return null;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 bg-amber-500/5 border border-amber-500/20 rounded-xl px-4 py-3 mb-6">
      <CalendarClock size={18} className="text-amber-400 shrink-0" />
      <p className="text-sm text-text-secondary flex-1">{message}</p>
      <button
        onClick={onClose}
        className="text-sm font-bold text-amber-300 hover:text-amber-200 border border-amber-500/30 hover:bg-amber-500/10 rounded-lg px-3 py-1.5 transition-colors whitespace-nowrap"
      >
        Guardar cierre
      </button>
    </div>
  );
}
