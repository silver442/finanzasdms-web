import axios from 'axios';
import { toMxIsoDate } from '../../../utils/dates';

export type AccountType = 'CASH' | 'EMERGENCY_FUND' | 'FIXED_INCOME' | 'VARIABLE_INCOME' | 'CRYPTO';

export interface PortfolioItem {
  id: string;
  name: string;
  category: string;
  type: AccountType;
  deposited: number;
  realValue: number;
  color: string;
  tag: string | null;
  institution: string | null;
}

export interface AccountSnapshot {
  id: string;
  accountId: string;
  date: string;
  deposited: number;
  realValue: number;
}

export interface SnapshotBreakdownItem {
  accountId: string;
  name: string;
  type: AccountType;
  category: string;
  tag: string | null;
  deposited: number;
  realValue: number;
}

export interface PortfolioMonthlySnapshot {
  id: string;
  year: number;
  month: number; // 1-12
  totalDeposited: number;
  totalRealValue: number;
  totalGain: number;
  breakdown: SnapshotBreakdownItem[];
  isAutoSaved: boolean;
  createdAt: string;
  updatedAt: string;
}

// Orden de pintado en el selector de tipo y en las pestañas
export const ACCOUNT_TYPES: AccountType[] = ['CASH', 'EMERGENCY_FUND', 'FIXED_INCOME', 'VARIABLE_INCOME', 'CRYPTO'];

export const TYPE_LABEL: Record<AccountType, string> = {
  CASH: 'Cuenta Corriente',
  EMERGENCY_FUND: 'Fondo de Emergencia',
  FIXED_INCOME: 'Renta Fija',
  VARIABLE_INCOME: 'Renta Variable',
  CRYPTO: 'Cripto',
};

// Color fijo por tipo en las gráficas (validado para daltonismo sobre surface-card; el orden de la dona es ACCOUNT_TYPES)
export const TYPE_CHART_COLOR: Record<AccountType, string> = {
  CASH: '#199E70',
  EMERGENCY_FUND: '#3987E5',
  FIXED_INCOME: '#D95926',
  VARIABLE_INCOME: '#9085E9',
  CRYPTO: '#C98500',
};

export const OTHER_CATEGORY = 'Otro...';

export const CATEGORIES_BY_TYPE: Record<AccountType, string[]> = {
  CASH: ['Débito', 'Ahorro', 'Nómina', OTHER_CATEGORY],
  EMERGENCY_FUND: ['Sofipo', 'Cetes', 'Cuenta de ahorro', 'Efectivo', OTHER_CATEGORY],
  FIXED_INCOME: ['Sofipo', 'Fintech', 'Cetes', OTHER_CATEGORY],
  VARIABLE_INCOME: ['Acciones', 'ETFs', 'Fibras', OTHER_CATEGORY],
  CRYPTO: ['Exchange', 'Wallet', OTHER_CATEGORY],
};

// Solo la cuenta corriente mantiene Valor Real = Depositado (se ajusta con movimientos)
export const isCashType = (type: AccountType) => type === 'CASH';

export type PortfolioTab =
  | 'resumen' | 'corriente' | 'emergencia' | 'fija' | 'variable' | 'cripto';

// Resumen es la pestaña por defecto aunque se pinte después de los tipos; el Historial Mensual vive en /portfolio/history
export const DEFAULT_TAB: PortfolioTab = 'resumen';

export const PORTFOLIO_TABS: { key: PortfolioTab; label: string; type?: AccountType }[] = [
  { key: 'corriente', label: 'Cuenta Corriente', type: 'CASH' },
  { key: 'emergencia', label: 'Fondo de Emergencia', type: 'EMERGENCY_FUND' },
  { key: 'fija', label: 'Renta Fija', type: 'FIXED_INCOME' },
  { key: 'variable', label: 'Renta Variable', type: 'VARIABLE_INCOME' },
  { key: 'cripto', label: 'Cripto', type: 'CRYPTO' },
  { key: 'resumen', label: 'Resumen' },
];

export const SHORT_MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
export const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

export const API = import.meta.env.VITE_API_URL;
export const authHeaders = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });

// Mensaje del backend (NestJS) o el texto de respaldo
export const apiErrorMessage = (err: unknown, fallback: string) => {
  const message = axios.isAxiosError<{ message?: string | string[] }>(err) ? err.response?.data?.message : undefined;
  return (Array.isArray(message) ? message[0] : message) ?? fallback;
};

export const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(amount);
export const formatPercent = (percent: number) =>
  new Intl.NumberFormat('es-MX', { style: 'percent', minimumFractionDigits: 2 }).format(percent);
export const signed = (v: number, text: string) => `${v >= 0 ? '+' : ''}${text}`;

export const badgeStyle = (color: string) => ({
  backgroundColor: color + '33',
  color,
  borderColor: color + '66',
});

// Hoy en hora de México como { year, month (1-12), day, daysInMonth }
export function mxToday() {
  const [year, month, day] = toMxIsoDate(new Date()).split('-').map(Number);
  return { year, month, day, daysInMonth: new Date(Date.UTC(year, month, 0)).getUTCDate() };
}

export const monthKey = (year: number, month: number) => year * 12 + (month - 1);
export const monthLabel = (year: number, month: number) => `${MONTHS[month - 1]} ${year}`;

/**
 * Día (YYYY-MM-DD) de un movimiento. Las fechas capturadas sin hora llegan como medianoche UTC
 * y cuentan como ese día; el resto se lee en hora de México.
 */
export function txDayKey(iso: string): string {
  const d = new Date(iso);
  const isBareDate = d.getUTCHours() === 0 && d.getUTCMinutes() === 0 && d.getUTCSeconds() === 0 && d.getUTCMilliseconds() === 0;
  return isBareDate ? iso.slice(0, 10) : toMxIsoDate(d);
}

// Estado del periodo de corte de una cuenta (GET /financial-accounts/monitoring/status)
export interface AccountMonitorStatus {
  id: string;
  name: string;
  type: AccountType;
  periodStartDay: number;
  periodStart: string;
  periodEnd: string;
  daysElapsed: number;
  daysRemaining: number;
  totalDays: number;
  currentBalance: number;
  currentAverageBalance: number;
  minAverageBalance: number;
  currentSpend: number;
  minMonthlySpend: number;
  requiredDailyBalance: number | null;
  dailyBalances: {
    date: string;
    closingBalance: number;
    transactions: { id: string; amount: number; type: string; description: string }[];
  }[];
}

/**
 * Reglas de comisión de una cuenta corriente: null si no tiene ninguna configurada,
 * 'met' si ya cumple todas las metas del periodo y 'pending' si le falta alguna.
 */
export function commissionState(status: AccountMonitorStatus | undefined): 'met' | 'pending' | null {
  if (!status || status.type !== 'CASH') return null;
  const hasAvg = status.minAverageBalance > 0;
  const hasSpend = status.minMonthlySpend > 0;
  if (!hasAvg && !hasSpend) return null;
  const avgOk = !hasAvg || status.currentAverageBalance >= status.minAverageBalance;
  const spendOk = !hasSpend || status.currentSpend >= status.minMonthlySpend;
  return avgOk && spendOk ? 'met' : 'pending';
}
