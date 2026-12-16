import { useMemo, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { CalendarCheck, Filter, History, Plus, Search, TrendingUp } from 'lucide-react';
import { usePortfolio } from './hooks/usePortfolio';
import PortfolioKpis from './components/PortfolioKpis';
import MonthlyCloseBanner from './components/MonthlyCloseBanner';
import AccountsTable from './components/AccountsTable';
import AccountDrawer from './components/AccountDrawer';
import MonthlyCloseDrawer from './components/MonthlyCloseDrawer';
import DistributionChart from './components/DistributionChart';
import ResetModuleModal, { ResetModuleButton } from '../../../components/ResetModuleModal';
import { institutionOf } from './institutions';
import { API, DEFAULT_TAB, PORTFOLIO_TABS, authHeaders, type PortfolioItem, type PortfolioTab } from './portfolio.config';

// Valor del filtro: '' = todas, `cat:<categoría>`, `tag:<etiqueta>` o NO_TAG_FILTER
const NO_TAG_FILTER = 'notag:';

const sortEs = (list: string[]) => [...new Set(list)].sort((a, b) => a.localeCompare(b, 'es'));
const normalize = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export default function Portfolio() {
  const { items, setItems, snapshotMap, monthlySnapshots, monitorMap, isLoading, refetch } = usePortfolio();
  const [searchParams, setSearchParams] = useSearchParams();

  const tabParam = searchParams.get('tab');
  const activeTab = PORTFOLIO_TABS.find((t) => t.key === tabParam) ?? PORTFOLIO_TABS.find((t) => t.key === DEFAULT_TAB)!;
  const setTab = (key: PortfolioTab) =>
    setSearchParams(key === DEFAULT_TAB ? {} : { tab: key }, { replace: true });

  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  // Drawer de cuenta: undefined = cerrado, null = crear, cuenta = editar
  const [drawerAccount, setDrawerAccount] = useState<PortfolioItem | null | undefined>(undefined);
  const [isCloseOpen, setIsCloseOpen] = useState(false);
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const tags = useMemo(() => sortEs(items.map((i) => i.tag).filter((t): t is string => !!t)), [items]);
  const hasUntagged = items.some((i) => !i.tag);

  const totalDeposited = items.reduce((acc, item) => acc + Number(item.deposited), 0);
  const totalRealValue = items.reduce((acc, item) => acc + Number(item.realValue), 0);

  const isSummary = activeTab.key === 'resumen';
  const tabItems = items.filter((item) => !activeTab.type || item.type === activeTab.type);
  const categories = sortEs(tabItems.map((i) => i.category));

  const query = normalize(search.trim());
  const visibleItems = tabItems.filter((item) => {
    if (filter.startsWith('cat:') && item.category !== filter.slice(4)) return false;
    if (filter.startsWith('tag:') && item.tag !== filter.slice(4)) return false;
    if (filter === NO_TAG_FILTER && item.tag) return false;
    if (!query) return true;
    return [item.name, institutionOf(item), item.category, item.tag]
      .some((field) => field && normalize(field).includes(query));
  });

  // Enlaces antiguos: el historial vive en su subpágina y el Monitor de Comisiones en el detalle de cada cuenta corriente
  if (tabParam === 'historial') return <Navigate to="/portfolio/history" replace />;
  if (tabParam === 'monitor') return <Navigate to="/portfolio?tab=corriente" replace />;

  const handleDelete = async (item: PortfolioItem) => {
    if (!window.confirm(`¿Eliminar la cuenta "${item.name}"? Esta acción no se puede deshacer.`)) return;
    try {
      await axios.delete(`${API}/financial-accounts/${item.id}`, authHeaders());
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      toast.success('Cuenta eliminada');
    } catch {
      toast.error('Error al eliminar la cuenta');
    }
  };

  const handleReset = async () => {
    setIsResetting(true);
    try {
      await axios.delete(`${API}/financial-accounts/reset`, authHeaders());
      setItems([]);
      setIsResetOpen(false);
      void refetch();
      toast.success('Portafolio reiniciado');
    } catch (e) {
      const message = axios.isAxiosError<{ message?: string }>(e) ? e.response?.data?.message : undefined;
      toast.error(message ?? 'Error al reiniciar el portafolio');
    } finally {
      setIsResetting(false);
    }
  };

  const tableHeader = (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-4 border-b border-surface-border">
      <div>
        <h2 className="text-lg font-bold text-white">
          Mis cuentas <span className="text-text-muted font-medium">({visibleItems.length})</span>
        </h2>
        <p className="text-xs text-text-muted">Detalle de tus cuentas e inversiones por institución</p>
      </div>
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar cuenta o institución..."
            className="w-full sm:w-64 bg-surface-base border border-surface-border text-white text-sm rounded-lg pl-9 pr-3 py-2 focus:outline-none focus:border-brand-green" />
        </div>
        <div className="relative">
          <Filter size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
          <select value={filter} onChange={(e) => setFilter(e.target.value)}
            className="w-full sm:w-auto bg-surface-base border border-surface-border text-white text-sm rounded-lg pl-9 pr-3 py-2 focus:outline-none focus:border-brand-green">
            <option value="">Todas las categorías</option>
            {categories.length > 0 && (
              <optgroup label="Categoría">
                {categories.map((c) => <option key={c} value={`cat:${c}`}>{c}</option>)}
              </optgroup>
            )}
            {tags.length > 0 && (
              <optgroup label="Etiqueta">
                {tags.map((t) => <option key={t} value={`tag:${t}`}>{t}</option>)}
                {hasUntagged && <option value={NO_TAG_FILTER}>Sin etiqueta</option>}
              </optgroup>
            )}
          </select>
        </div>
        {isSummary && (
          <>
            <button onClick={() => setIsCloseOpen(true)}
              className="flex items-center justify-center gap-2 border border-brand-green/30 text-brand-green-light hover:bg-brand-green/10 px-3 py-2 rounded-lg text-sm font-bold transition-colors whitespace-nowrap">
              <CalendarCheck size={15} />
              Guardar mes
            </button>
            <Link to="/portfolio/history"
              className="flex items-center justify-center gap-2 border border-brand-green/30 text-brand-green-light hover:bg-brand-green/10 px-3 py-2 rounded-lg text-sm font-bold transition-colors whitespace-nowrap">
              <History size={15} />
              Historial Mensual
            </Link>
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="p-4 md:p-8 text-white font-sans max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex items-start gap-3">
          <TrendingUp size={28} className="text-brand-green-light mt-1 shrink-0" />
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white">Portafolio</h1>
            <p className="text-text-secondary mt-1">Resumen global, valor real y cierres mensuales</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ResetModuleButton label="Reiniciar portafolio" title="Borrar cuentas, movimientos y cierres mensuales" onClick={() => setIsResetOpen(true)} />
          <button onClick={() => setDrawerAccount(null)}
            className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-brand-green hover:bg-brand-green-light text-white px-4 py-2 rounded-xl font-bold transition-all shadow-lg shadow-brand-green/20">
            <Plus size={16} />
            Nueva cuenta
          </button>
        </div>
      </div>

      <PortfolioKpis totalDeposited={totalDeposited} totalRealValue={totalRealValue} monthlySnapshots={monthlySnapshots} />

      {!isLoading && items.length > 0 && (
        <MonthlyCloseBanner monthlySnapshots={monthlySnapshots} onClose={() => setIsCloseOpen(true)} />
      )}

      {/* Pestañas */}
      {/* Subrayado activo con after: dentro del botón (sin -mb-px) para que nunca haya desborde vertical */}
      <div className="border-b border-surface-border mb-4 overflow-x-auto overflow-y-hidden overscroll-x-contain no-scrollbar">
        <nav className="flex gap-1 min-w-max">
          {PORTFOLIO_TABS.map((tab) => {
            const isActive = tab.key === activeTab.key;
            return (
              <button key={tab.key}
                onClick={() => { setTab(tab.key); setFilter(''); }}
                className={`relative px-3 md:px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:transition-colors ${
                  isActive
                    ? 'text-brand-green-light after:bg-brand-green-light'
                    : 'text-text-secondary hover:text-white after:bg-transparent'
                }`}>
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {isLoading ? (
        <div className="p-12 text-center text-text-secondary">Cargando portafolio...</div>
      ) : (
        <>
          <AccountsTable
            items={visibleItems}
            snapshotMap={snapshotMap}
            monitorMap={monitorMap}
            header={tableHeader}
            showYearReturn={isSummary}
            emptyMessage={items.length === 0 ? 'Sin cuentas registradas. Agrega tu primera cuenta.' : 'No hay cuentas con este filtro.'}
            onEdit={(item) => setDrawerAccount(item)}
            onDelete={(item) => void handleDelete(item)}
          />
          {isSummary && items.length > 0 && (
            <div className="mt-4">
              <DistributionChart items={items} />
            </div>
          )}
        </>
      )}

      {drawerAccount !== undefined && (
        <AccountDrawer
          account={drawerAccount}
          existingTags={tags}
          onSaved={refetch}
          onClose={() => setDrawerAccount(undefined)}
        />
      )}

      {isCloseOpen && (
        <MonthlyCloseDrawer
          items={items}
          monthlySnapshots={monthlySnapshots}
          onSaved={refetch}
          onClose={() => setIsCloseOpen(false)}
        />
      )}

      {isResetOpen && (
        <ResetModuleModal
          title="¿Reiniciar portafolio?"
          items={[
            'Todas tus cuentas e inversiones',
            'Todos sus movimientos (depósitos, retiros, gastos y transferencias)',
            'Los cortes por cuenta y todos tus cierres mensuales',
          ]}
          isSubmitting={isResetting}
          onConfirm={() => void handleReset()}
          onClose={() => setIsResetOpen(false)}
        />
      )}
    </div>
  );
}
