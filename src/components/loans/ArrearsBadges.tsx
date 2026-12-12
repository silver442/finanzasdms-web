import { AlertTriangle } from 'lucide-react';

interface ArrearsBadgesProps {
  daysLate: number;
  accumulatedLateFee: number;
}

const fmt = (v: number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(v);

// Píldoras del encabezado de la Tabla de Amortización: retraso y mora del préstamo
export default function ArrearsBadges({ daysLate, accumulatedLateFee }: ArrearsBadgesProps) {
  if (daysLate <= 0 && accumulatedLateFee <= 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {daysLate > 0 && (
        <span className="inline-flex items-center gap-1.5 bg-red-500/15 text-red-400 border border-red-500/20 text-xs font-bold px-2.5 py-1 rounded-full">
          <AlertTriangle size={12} /> {daysLate} {daysLate === 1 ? 'día' : 'días'} de retraso
        </span>
      )}
      {accumulatedLateFee > 0 && (
        <span className="inline-flex items-center bg-orange-500/15 text-orange-400 border border-orange-500/20 text-xs font-bold px-2.5 py-1 rounded-full">
          Mora acumulada: {fmt(accumulatedLateFee)}
        </span>
      )}
    </div>
  );
}
