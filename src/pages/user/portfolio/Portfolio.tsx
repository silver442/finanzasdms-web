import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { CalendarCheck, Plus } from 'lucide-react';
import { usePortfolio } from './hooks/usePortfolio';
import PortfolioKpis from './components/PortfolioKpis';
import MonthlyCloseBanner from './components/MonthlyCloseBanner';
import AccountsTable from './components/AccountsTable';
import AccountDrawer from './components/AccountDrawer';
import QuickMovementModal from './components/QuickMovementModal';
import MonthlyCloseDrawer from './components/MonthlyCloseDrawer';
import MonthlyHistory from './components/MonthlyHistory';
import MonitorTab from './components/MonitorTab';
import { API, PORTFOLIO_TABS, authHeaders, type PortfolioItem, type PortfolioTab } from './portfolio.config';

const ALL_TAGS = '__all__';
const NO_TAG = '__none__';

export default function Portfolio() {
  const { items, setItems, snapshotMap, monthlySnapshots, isLoading, refetch } = usePortfolio();
  const [searchParams, setSearchParams] = useSearchParams();

  const tabParam = searchParams.get('tab');
  const activeTab = PORTFOLIO_TABS.find((t) => t.key === tabParam) ?? PORTFOLIO_TABS[0];
  const setTab = (key: PortfolioTab) =>
    setSearchParams(key === 'resumen' ? {} : { tab: key }, { replace: true });

  const [tagFilter, setTagFilter] = useState(ALL_TAGS);
  // Drawer de cuenta: undefined = cerrado, null = crear, cuenta = editar
  const [drawerAccount, setDrawerAccount] = useState<PortfolioItem | null | undefined>(undefined);
  const [movementAccount, setMovementAccount] = useState<PortfolioItem | null>(null);
  const [isCloseOpen, setIsCloseOpen] = useState(false);

  const tags = useMemo(
    () => [...new Set(items.map((i) => i.tag).filter((t): t is string => !!t))].sort((a, b) => a.localeCompare(b, 'es')),
    [items],
  );
  const hasUntagged = items.some((i) => !i.tag);

  const totalDeposited = items.reduce((acc, item) => acc + Number(item.deposited), 0);
  const totalRealValue = items.reduce((acc, item) => acc + Number(item.realValue), 0);

  const isAccountsTab = activeTab.key !== 'historial' && activeTab.key !== 'monitor';
  const visibleItems = items.filter((item) => {
    if (activeTab.type && item.type !== activeTab.type) return false;
    if (tagFilter === NO_TAG) return !item.tag;
    if (tagFilter !== ALL_TAGS) return item.tag === tagFilter;
    return true;
  });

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

  const chipCls = (active: boolean) =>
    `px-3 py-1 rounded-full text-xs font-medium border transition-colors whitespace-nowrap ${
      active
        ? 'bg-brand-green/10 text-brand-green-light border-brand-green/30'
        : 'text-text-secondary border-surface-border hover:text-white'
    }`;

  return (
    <div className="p-4 md:p-8 text-white font-sans max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-brand-green-light">Portafolio de Inversiones</h1>
          <p className="text-text-secondary mt-1">Resumen global, valor real y cierres mensuales</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <button onClick={() => setIsCloseOpen(true)}
            className="flex items-center justify-center gap-2 border border-brand-green/40 text-brand-green-light hover:bg-brand-green/10 px-4 py-2 rounded-xl font-bold transition-colors">
            <CalendarCheck size={16} />
            Guardar cierre de mes
          </button>
          <button onClick={() => setDrawerAccount(null)}
            className="flex items-center justify-center gap-2 bg-brand-green hover:bg-brand-green-light text-white px-4 py-2 rounded-xl font-bold transition-all shadow-lg shadow-brand-green/20">
            <Plus size={16} />
            Nueva Cuenta
          </button>
        </div>
      </div>

      <PortfolioKpis totalDeposited={totalDeposited} totalRealValue={totalRealValue} monthlySnapshots={monthlySnapshots} />

      {!isLoading && items.length > 0 && (
        <MonthlyCloseBanner monthlySnapshots={monthlySnapshots} onClose={() => setIsCloseOpen(true)} />
      )}

      {/* Pestañas */}
      <div className="border-b border-surface-border mb-4 overflow-x-auto">
        <nav className="flex gap-1 min-w-max">
          {PORTFOLIO_TABS.map((tab) => {
            const isActive = tab.key === activeTab.key;
            return (
              <button key={tab.key} onClick={() => setTab(tab.key)}
                className={`px-3 md:px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors whitespace-nowrap ${
                  isActive
                    ? 'border-brand-green-light text-brand-green-light'
                    : 'border-transparent text-text-secondary hover:text-white'
                }`}>
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Filtro por etiqueta */}
      {isAccountsTab && tags.length > 0 && (
        <div className="flex items-center gap-2 mb-4 overflow-x-auto pb-1">
          <span className="text-xs text-text-muted uppercase tracking-wider mr-1">Etiqueta</span>
          <button onClick={() => setTagFilter(ALL_TAGS)} className={chipCls(tagFilter === ALL_TAGS)}>Todas</button>
          {tags.map((tag) => (
            <button key={tag} onClick={() => setTagFilter(tag)} className={chipCls(tagFilter === tag)}>{tag}</button>
          ))}
          {hasUntagged && (
            <button onClick={() => setTagFilter(NO_TAG)} className={chipCls(tagFilter === NO_TAG)}>Sin etiqueta</button>
          )}
        </div>
      )}

      {activeTab.key === 'historial' ? (
        <MonthlyHistory snapshots={monthlySnapshots} />
      ) : activeTab.key === 'monitor' ? (
        <MonitorTab />
      ) : isLoading ? (
        <div className="p-12 text-center text-text-secondary">Cargando portafolio...</div>
      ) : (
        <AccountsTable
          items={visibleItems}
          snapshotMap={snapshotMap}
          emptyMessage={items.length === 0 ? 'Sin cuentas registradas. Agrega tu primera cuenta.' : 'No hay cuentas con este filtro.'}
          onEdit={(item) => setDrawerAccount(item)}
          onDelete={(item) => void handleDelete(item)}
          onMovement={setMovementAccount}
        />
      )}

      {drawerAccount !== undefined && (
        <AccountDrawer
          account={drawerAccount}
          existingTags={tags}
          onSaved={refetch}
          onClose={() => setDrawerAccount(undefined)}
        />
      )}

      {movementAccount && (
        <QuickMovementModal account={movementAccount} onSaved={refetch} onClose={() => setMovementAccount(null)} />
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
