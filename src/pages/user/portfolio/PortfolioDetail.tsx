import { Fragment, useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { ArrowLeft, ChevronDown, ListOrdered, ShieldCheck } from 'lucide-react';
import CommissionRulesTab from './components/CommissionRulesTab';
import { todayMx } from '../../../utils/dates';
import { MONTHS, TYPE_LABEL, apiErrorMessage, isCashType, txDayKey, type PortfolioItem } from './portfolio.config';

interface AccountTransaction {
  id: string;
  amount: number;
  type: 'DEPOSIT' | 'WITHDRAW' | 'EXPENSE' | 'LOAN_PAYMENT';
  description: string;
  date: string;
}

interface AccountSnapshot {
  id: string;
  accountId: string;
  date: string;
  deposited: number;
  realValue: number;
}

const TX_TYPE_LABEL: Record<string, string> = {
  DEPOSIT: 'Depósito',
  WITHDRAW: 'Retiro',
  EXPENSE: 'Gasto',
  LOAN_PAYMENT: 'Pago préstamo',
};

const MOV_TYPE_MAP: Record<string, 'DEPOSIT' | 'WITHDRAW' | 'EXPENSE'> = {
  'Depósito': 'DEPOSIT',
  'Retiro': 'WITHDRAW',
  'Gasto': 'EXPENSE',
};

type HistoryView = 'individual' | 'week' | 'month';

// Pestañas del detalle; solo las cuentas corrientes tienen "Reglas y Comisiones"
type DetailTab = 'movimientos' | 'reglas';

const DETAIL_TABS: { key: DetailTab; label: string; icon: typeof ListOrdered }[] = [
  { key: 'movimientos', label: 'Movimientos', icon: ListOrdered },
  { key: 'reglas', label: 'Reglas y Comisiones', icon: ShieldCheck },
];

const HISTORY_VIEWS: { key: HistoryView; label: string }[] = [
  { key: 'individual', label: 'Individual' },
  { key: 'week', label: 'Por semana' },
  { key: 'month', label: 'Por mes' },
];

interface PeriodGroup {
  key: string;
  label: string;
  income: number;
  outcome: number;
  transactions: AccountTransaction[];
}

const SHORT_MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

// Agrupa movimientos por semana (lun–dom) o por mes; conserva el orden (más reciente primero)
function groupTransactions(transactions: AccountTransaction[], view: 'week' | 'month'): PeriodGroup[] {
  const groups = new Map<string, PeriodGroup>();
  for (const tx of transactions) {
    const [y, m, d] = txDayKey(tx.date).split('-').map(Number);
    let key: string;
    let label: string;
    if (view === 'month') {
      key = `${y}-${m}`;
      label = `${MONTHS[m - 1]} ${y}`;
    } else {
      const day = new Date(Date.UTC(y, m - 1, d));
      const monday = new Date(day.getTime() - ((day.getUTCDay() + 6) % 7) * 86_400_000);
      const sunday = new Date(monday.getTime() + 6 * 86_400_000);
      const part = (dt: Date) => `${String(dt.getUTCDate()).padStart(2, '0')} ${SHORT_MONTHS[dt.getUTCMonth()]}`;
      key = monday.toISOString().slice(0, 10);
      label = `${part(monday)} – ${part(sunday)} ${sunday.getUTCFullYear()}`;
    }
    const group = groups.get(key) ?? { key, label, income: 0, outcome: 0, transactions: [] };
    if (tx.type === 'DEPOSIT') group.income += Number(tx.amount);
    else group.outcome += Number(tx.amount);
    group.transactions.push(tx);
    groups.set(key, group);
  }
  return [...groups.values()];
}

const API = import.meta.env.VITE_API_URL;
const authHeaders = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });

const fmt = (v: number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(v);
const fmtPct = (v: number) =>
  new Intl.NumberFormat('es-MX', { style: 'percent', minimumFractionDigits: 2 }).format(v);
const fmtDate = (iso: string) => {
  const [y, m, d] = txDayKey(iso).split('-');
  return `${d}/${m}/${y.slice(2)}`;
};

function TransactionRow({ tx, nested = false }: { tx: AccountTransaction; nested?: boolean }) {
  const isIncome = tx.type === 'DEPOSIT';
  const amount = isIncome ? Number(tx.amount) : -Number(tx.amount);
  const cell = nested ? 'px-4 py-2 text-xs' : 'p-4';
  return (
    <tr className={nested ? 'bg-surface-base/40' : 'hover:bg-surface-elevated/30'}>
      <td className={`${cell} text-text-primary ${nested ? 'pl-8' : ''}`}>{fmtDate(tx.date)}</td>
      <td className={`${cell} font-medium ${isIncome ? 'text-brand-green-light' : 'text-red-400'}`}>
        {TX_TYPE_LABEL[tx.type] ?? tx.type}
      </td>
      <td className={`${cell} text-text-secondary text-xs`} colSpan={nested ? 1 : undefined}>{tx.description}</td>
      <td className={`${cell} text-right font-bold ${amount >= 0 ? 'text-brand-green-light' : 'text-red-400'}`}>
        {amount >= 0 ? '+' : ''}{fmt(amount)}
      </td>
      {nested && <td className={cell}></td>}
    </tr>
  );
}

function RendimientoRow({ open, close, label }: { open: number; close: number; label: string }) {
  const gain = close - open;
  const rend = open > 0 ? gain / open : 0;
  const isPos = gain >= 0;
  return (
    <tr className="hover:bg-surface-elevated/30">
      <td className="p-3 text-text-primary font-medium">{label}</td>
      <td className="p-3 text-right text-text-secondary">{fmt(open)}</td>
      <td className="p-3 text-right text-white font-medium">{fmt(close)}</td>
      <td className={`p-3 text-right font-medium ${isPos ? 'text-brand-green-light' : 'text-red-400'}`}>
        {isPos ? '+' : ''}{fmt(gain)}
      </td>
      <td className={`p-3 text-right font-bold ${isPos ? 'text-brand-green-light' : 'text-red-400'}`}>
        {isPos ? '+' : ''}{fmtPct(rend)}
      </td>
    </tr>
  );
}

export default function PortfolioDetail() {
  const { id } = useParams<{ id: string }>();

  const [account, setAccount] = useState<PortfolioItem | null>(null);
  const [transactions, setTransactions] = useState<AccountTransaction[]>([]);
  const [snapshots, setSnapshots] = useState<AccountSnapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({ date: todayMx(), type: 'Depósito', amount: '' });
  const [historyView, setHistoryView] = useState<HistoryView>('individual');
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>('movimientos');

  const fetchAll = useCallback(async () => {
    if (!id) return;
    try {
      const [accRes, txRes, snapRes] = await Promise.all([
        axios.get(`${API}/financial-accounts/${id}`, authHeaders()),
        axios.get(`${API}/financial-accounts/${id}/transactions`, authHeaders()),
        axios.get(`${API}/financial-accounts/${id}/snapshots`, authHeaders()),
      ]);
      setAccount(accRes.data);
      setTransactions(txRes.data);
      setSnapshots(snapRes.data);
    } catch {
      toast.error('Error al cargar los datos de la cuenta');
    } finally {
      setLoading(false);
    }
  }, [id]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial
  useEffect(() => { void fetchAll(); }, [fetchAll]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!account) return;
    const amount = Math.abs(parseFloat(form.amount) || 0);
    if (amount === 0) { toast.error('El importe debe ser mayor a cero'); return; }

    setSaving(true);
    try {
      await axios.post(
        `${API}/financial-accounts/${account.id}/transactions`,
        { amount, type: MOV_TYPE_MAP[form.type], date: form.date },
        authHeaders(),
      );
      toast.success('Movimiento registrado');
      setForm((p) => ({ ...p, amount: '' }));
      await fetchAll();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Error al registrar el movimiento'));
    } finally {
      setSaving(false);
    }
  };

  // ── Cómputo de rendimiento anual ──
  const buildAnnualRows = () => {
    if (!account) return [];
    const now = new Date();
    const currentYear = now.getFullYear();

    // Mapa: año → snapshot de enero de ese año (día 1)
    const janSnap: Record<number, AccountSnapshot> = {};
    snapshots.forEach((s) => {
      const d = new Date(s.date);
      if (d.getMonth() === 0) janSnap[d.getFullYear()] = s;
    });

    const years = Object.keys(janSnap).map(Number).sort();
    if (years.length === 0) return [];

    const rows: { label: string; open: number; close: number }[] = [];
    for (const year of years) {
      const openVal = Number(janSnap[year].realValue);
      let closeVal: number | null = null;

      if (year === currentYear) {
        closeVal = Number(account.realValue);
      } else if (janSnap[year + 1]) {
        closeVal = Number(janSnap[year + 1].realValue);
      }

      if (closeVal !== null) {
        rows.push({ label: String(year), open: openVal, close: closeVal });
      }
    }
    return rows;
  };

  // ── Cómputo de rendimiento mensual del año en curso ──
  const buildMonthlyRows = () => {
    if (!account) return [];
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    // Mapa: mes (0-11) → snapshot del año en curso
    const monthSnap: Record<number, AccountSnapshot> = {};
    snapshots.forEach((s) => {
      const d = new Date(s.date);
      if (d.getFullYear() === currentYear) monthSnap[d.getMonth()] = s;
    });

    const rows: { label: string; open: number; close: number }[] = [];
    for (let m = 0; m <= currentMonth; m++) {
      if (!monthSnap[m]) continue;
      const openVal = Number(monthSnap[m].realValue);
      const closeVal = m === currentMonth
        ? Number(account.realValue)
        : monthSnap[m + 1] ? Number(monthSnap[m + 1].realValue) : null;

      if (closeVal !== null) {
        rows.push({ label: MONTHS[m], open: openVal, close: closeVal });
      }
    }
    return rows;
  };

  if (loading) {
    return (
      <div className="p-8 text-white font-sans max-w-7xl mx-auto">
        <div className="text-center text-text-secondary py-20">Cargando cuenta...</div>
      </div>
    );
  }

  if (!account) {
    return (
      <div className="p-8 text-white font-sans max-w-7xl mx-auto">
        <div className="text-center text-text-secondary py-20">Cuenta no encontrada.</div>
        <div className="text-center mt-4">
          <Link to="/portfolio" className="text-brand-green-light hover:underline">← Volver al Portafolio</Link>
        </div>
      </div>
    );
  }

  const deposited = Number(account.deposited);
  const realValue = Number(account.realValue);
  const isCash = isCashType(account.type);
  const gain = isCash ? 0 : realValue - deposited;
  const color = account.color ?? '#10B981';
  const label = TYPE_LABEL[account.type] ?? account.type;
  const groups = historyView === 'individual' ? [] : groupTransactions(transactions, historyView);

  const annualRows = buildAnnualRows();
  const monthlyRows = buildMonthlyRows();

  const rendTableHead = (
    <thead className="text-text-secondary bg-surface-base/50 text-xs uppercase">
      <tr>
        <th className="p-3 font-semibold">Período</th>
        <th className="p-3 font-semibold text-right">Valor Inicio</th>
        <th className="p-3 font-semibold text-right">Valor Fin</th>
        <th className="p-3 font-semibold text-right">Ganancia</th>
        <th className="p-3 font-semibold text-right">Rendimiento</th>
      </tr>
    </thead>
  );

  return (
    <div className="p-8 text-white font-sans max-w-7xl mx-auto">
      {/* HEADER */}
      <div className="mb-8">
        <Link to="/portfolio"
          className="inline-flex items-center gap-2 text-text-secondary hover:text-white transition-colors mb-4 text-sm font-medium">
          <ArrowLeft size={16} />
          Portafolio
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-3xl font-extrabold text-white">{account.name}</h1>
              <span className="px-3 py-1 rounded-full text-xs font-bold border"
                style={{ backgroundColor: color + '33', color, borderColor: color + '66' }}>
                {label}
              </span>
              {account.tag && (
                <span className="bg-white/5 border border-white/10 text-text-secondary text-xs px-2 py-0.5 rounded-full">
                  {account.tag}
                </span>
              )}
            </div>
            <p className="text-text-secondary text-sm">{account.category}</p>
          </div>

          <div className="flex gap-6">
            <div className="text-right">
              <p className="text-xs text-text-secondary font-medium uppercase tracking-wider">Depositado</p>
              <p className="text-xl font-bold text-text-200">{fmt(deposited)}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-text-secondary font-medium uppercase tracking-wider">Valor Real</p>
              <p className="text-xl font-bold text-white">{fmt(realValue)}</p>
            </div>
            {!isCash && (
              <div className="text-right">
                <p className="text-xs text-text-secondary font-medium uppercase tracking-wider">Ganancia</p>
                <p className={`text-xl font-extrabold ${gain >= 0 ? 'text-brand-green-light' : 'text-red-400'}`}>
                  {gain >= 0 ? '+' : ''}{fmt(gain)}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {isCash && (
        <div className="flex gap-1 bg-surface-card/60 border border-white/5 rounded-xl p-1 w-fit mb-6">
          {DETAIL_TABS.map(({ key, label, icon: Icon }) => (
            <button key={key} type="button" onClick={() => setDetailTab(key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                detailTab === key
                  ? 'bg-brand-green/10 text-brand-green-light border border-brand-green/20'
                  : 'text-text-secondary hover:text-white border border-transparent'
              }`}>
              <Icon size={15} />
              {label}
            </button>
          ))}
        </div>
      )}

      {isCash && detailTab === 'reglas' ? (
        <CommissionRulesTab accountId={account.id} />
      ) : (
      <>
      {/* DOS COLUMNAS — Movimiento + Historial */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* COLUMNA IZQ — Formulario inline */}
        <div className="bg-surface-card rounded-2xl border border-surface-border p-6 h-fit">
          <h2 className="text-lg font-bold text-white mb-5">Registrar Movimiento</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex bg-surface-base rounded-lg p-1 border border-surface-border">
              {['Depósito', 'Retiro', 'Gasto'].map((type) => (
                <button key={type} type="button"
                  onClick={() => setForm((p) => ({ ...p, type }))}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${
                    form.type === type
                      ? type === 'Depósito' ? 'bg-brand-green text-white shadow' : 'bg-red-500 text-white shadow'
                      : 'text-text-secondary hover:text-white'
                  }`}>
                  {type}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-text-secondary text-sm font-medium mb-1">Fecha</label>
              <input type="date" required value={form.date}
                onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                className="w-full bg-surface-base border border-surface-border text-white rounded-lg px-4 py-2 focus:outline-none focus:border-brand-green cursor-pointer" />
            </div>

            <div>
              <label className="block text-text-secondary text-sm font-medium mb-1">Importe (MXN)</label>
              <input type="number" step="0.01" placeholder="Ej. 1500" required
                value={form.amount}
                onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
                className="w-full bg-surface-base border border-surface-border text-white rounded-lg px-4 py-2 focus:outline-none focus:border-brand-green" />
            </div>

            <button type="submit" disabled={saving}
              className="w-full bg-brand-green hover:bg-brand-green-light disabled:opacity-50 text-white py-2.5 rounded-lg font-bold transition-colors mt-2">
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
          </form>
        </div>

        {/* COLUMNA DER — Historial de movimientos */}
        <div className="lg:col-span-2 bg-surface-card rounded-2xl border border-surface-border overflow-hidden">
          <div className="p-5 border-b border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-white">Historial de Movimientos</h2>
            <div className="flex bg-surface-base rounded-lg p-1 border border-surface-border">
              {HISTORY_VIEWS.map((v) => (
                <button key={v.key} type="button" onClick={() => { setHistoryView(v.key); setExpandedGroup(null); }}
                  className={`flex-1 px-3 py-1 text-xs font-medium rounded-md transition-all whitespace-nowrap ${
                    historyView === v.key ? 'bg-brand-green text-white shadow' : 'text-text-secondary hover:text-white'
                  }`}>
                  {v.label}
                </button>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto">
            {historyView === 'individual' ? (
              <table className="w-full text-left text-sm">
                <thead className="text-text-secondary bg-surface-base/50">
                  <tr>
                    <th className="p-4 font-semibold">Fecha</th>
                    <th className="p-4 font-semibold">Tipo</th>
                    <th className="p-4 font-semibold">Descripción</th>
                    <th className="p-4 font-semibold text-right">Importe</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50">
                  {transactions.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-8 text-center text-text-muted">Sin movimientos registrados</td>
                    </tr>
                  ) : (
                    transactions.map((tx) => <TransactionRow key={tx.id} tx={tx} />)
                  )}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="text-text-secondary bg-surface-base/50">
                  <tr>
                    <th className="p-4 font-semibold">{historyView === 'week' ? 'Semana' : 'Mes'}</th>
                    <th className="p-4 font-semibold text-right">Entradas</th>
                    <th className="p-4 font-semibold text-right">Salidas</th>
                    <th className="p-4 font-semibold text-right">Neto</th>
                    <th className="p-4 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50">
                  {groups.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-text-muted">Sin movimientos registrados</td>
                    </tr>
                  ) : (
                    groups.map((g) => {
                      const net = g.income - g.outcome;
                      const isExpanded = expandedGroup === g.key;
                      return (
                        <Fragment key={g.key}>
                          <tr onClick={() => setExpandedGroup(isExpanded ? null : g.key)}
                            className="hover:bg-surface-elevated/30 cursor-pointer">
                            <td className="p-4">
                              <p className="text-text-primary font-medium whitespace-nowrap">{g.label}</p>
                              <p className="text-xs text-text-muted">{g.transactions.length} {g.transactions.length === 1 ? 'movimiento' : 'movimientos'}</p>
                            </td>
                            <td className="p-4 text-right text-brand-green-light whitespace-nowrap">{g.income > 0 ? `+${fmt(g.income)}` : '—'}</td>
                            <td className="p-4 text-right text-red-400 whitespace-nowrap">{g.outcome > 0 ? fmt(-g.outcome) : '—'}</td>
                            <td className={`p-4 text-right font-bold whitespace-nowrap ${net >= 0 ? 'text-brand-green-light' : 'text-red-400'}`}>
                              {net >= 0 ? '+' : ''}{fmt(net)}
                            </td>
                            <td className="p-4">
                              <ChevronDown size={16} className={`text-text-muted transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                            </td>
                          </tr>
                          {isExpanded && g.transactions.map((tx) => <TransactionRow key={tx.id} tx={tx} nested />)}
                        </Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* TABLAS DE RENDIMIENTO */}
      {snapshots.length === 0 ? (
        <div className="bg-surface-card rounded-2xl border border-surface-border p-8 text-center">
          <p className="text-text-secondary text-sm">Los cortes mensuales se registran automáticamente el día 1 de cada mes.</p>
          <p className="text-text-muted text-xs mt-1">Las tablas de rendimiento aparecerán aquí una vez se genere el primer snapshot.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Rendimiento Anual */}
          <div className="bg-surface-card rounded-2xl border border-surface-border overflow-hidden">
            <div className="p-5 border-b border-surface-border">
              <h2 className="text-lg font-bold text-white">Rendimiento Anual</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                {rendTableHead}
                <tbody className="divide-y divide-slate-700/50">
                  {annualRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-text-muted text-xs">
                        Sin datos anuales aún
                      </td>
                    </tr>
                  ) : (
                    annualRows.map((row) => (
                      <RendimientoRow key={row.label} label={row.label} open={row.open} close={row.close} />
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Rendimiento Mensual — Año en curso */}
          <div className="bg-surface-card rounded-2xl border border-surface-border overflow-hidden">
            <div className="p-5 border-b border-surface-border">
              <h2 className="text-lg font-bold text-white">
                Rendimiento Mensual <span className="text-text-secondary font-normal text-sm">({new Date().getFullYear()})</span>
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                {rendTableHead}
                <tbody className="divide-y divide-slate-700/50">
                  {monthlyRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-text-muted text-xs">
                        Sin datos mensuales para el año en curso
                      </td>
                    </tr>
                  ) : (
                    monthlyRows.map((row) => (
                      <RendimientoRow key={row.label} label={row.label} open={row.open} close={row.close} />
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      </>
      )}
    </div>
  );
}
