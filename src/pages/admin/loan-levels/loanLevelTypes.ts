export type PaymentFrequency = 'SEMANAL' | 'QUINCENAL' | 'MENSUAL';

// GET /loan-levels (Decimal llega como string)
export interface LoanLevel {
  id: string;
  level: string;
  name: string;
  minPoints: number;
  maxAmount: string | number;
  interestRate: string | number;
  term: number;
  frequencies: PaymentFrequency[];
  order: number;
  autoPromote: boolean;
  isActive: boolean;
}

export const FREQUENCIES: { value: PaymentFrequency; label: string }[] = [
  { value: 'SEMANAL', label: 'Semanal' },
  { value: 'QUINCENAL', label: 'Quincenal' },
  { value: 'MENSUAL', label: 'Mensual' },
];

// Mismas reglas que CreateLoanLevelDto y LEVEL_POINTS_STEP en el backend
export const LEVEL_CODE_PATTERN = '[A-Z][A-Z0-9]*(_[A-Z0-9]+)*';
export const LEVEL_POINTS_STEP = 50;

export const API = import.meta.env.VITE_API_URL;

export function authHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem('token')}` };
}

export const fmt = (v: number | string) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(Number(v));
