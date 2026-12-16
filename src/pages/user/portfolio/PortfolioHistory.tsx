import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CalendarCheck } from 'lucide-react';
import { usePortfolio } from './hooks/usePortfolio';
import EvolutionChart from './components/EvolutionChart';
import DistributionChart from './components/DistributionChart';
import MonthlyHistory from './components/MonthlyHistory';
import MonthlyCloseDrawer from './components/MonthlyCloseDrawer';

// Subpágina /portfolio/history: gráficas del portafolio + cierres mensuales expandibles
export default function PortfolioHistory() {
  const { items, monthlySnapshots, isLoading, refetch } = usePortfolio();
  const [isCloseOpen, setIsCloseOpen] = useState(false);

  return (
    <div className="p-4 md:p-8 text-white font-sans max-w-7xl mx-auto">
      <Link to="/portfolio"
        className="inline-flex items-center gap-2 text-sm text-text-secondary hover:text-brand-green-light transition-colors mb-4">
        <ArrowLeft size={16} />
        Volver a Portafolio
      </Link>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white">Historial Mensual</h1>
          <p className="text-text-secondary mt-1">Evolución de tu patrimonio y cierres de cada mes</p>
        </div>
        <button onClick={() => setIsCloseOpen(true)}
          className="flex items-center justify-center gap-2 border border-brand-green/40 text-brand-green-light hover:bg-brand-green/10 px-4 py-2 rounded-xl font-bold transition-colors">
          <CalendarCheck size={16} />
          Guardar mes
        </button>
      </div>

      {isLoading ? (
        <div className="p-12 text-center text-text-secondary">Cargando historial...</div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
            <EvolutionChart snapshots={monthlySnapshots} />
            <DistributionChart items={items} />
          </div>
          <MonthlyHistory snapshots={monthlySnapshots} />
        </>
      )}

      {isCloseOpen && (
        <MonthlyCloseDrawer
          items={items}
          monthlySnapshots={monthlySnapshots}
          onSaved={refetch}
          onClose={() => setIsCloseOpen(false)}
        />
      )}
    </div>
  );
}
