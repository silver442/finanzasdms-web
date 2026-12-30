import type { LoanFunding } from '../../components/loan-funding/fundingTypes';
import type { PaymentFrequency } from '../../hooks/useLoanLevels';

// Respuesta de GET /loans/admin/pending
export interface BorrowerHistory {
  paidLoans: number;
  activeLoans: number;
  defaultedLoans: number;
  lateInstallments: number;
  hasLatePayments: boolean;
  wasReferred: boolean;
}

export interface LoanUser {
  id: string;
  email: string;
  name?: string;
  phone?: string;
  income?: string | number | null;
  expenses?: string | number | null;
  housingStatus?: string;
  state?: string;
  country?: string;
  age?: number | null;
  maritalStatus?: string | null;
  employer?: string | null;
  jobTitle?: string | null;
  hasCreditCard?: boolean | null;
  currentRate?: string | number;
  creditLimit?: string | number;
  level?: string;
  points?: number;
  familyCode?: string | null;
  history?: BorrowerHistory;
}

export type LoanStatus =
  | 'REQUESTED' | 'ACTIVE' | 'PAID' | 'DEFAULTED' | 'REJECTED' | 'CANCELADO'
  | 'ESPERANDO_CONFIRMACION' | 'PENDIENTE_TRANSFERIR' | 'CANCELADO_POR_ADMIN';

// Posible vínculo del solicitante con otra cuenta (informativo: no bloquea la aprobación)
export interface RiskAlert {
  type: 'SAME_DEVICE' | 'SAME_CLABE' | 'SAME_PHONE' | 'SAME_IP' | 'SAME_SURNAME_LOCATION';
  severity: 'high' | 'medium';
  matchedUserId: string;
  matchedUserName: string;
  matchedLoanStatus: LoanStatus;
  matchedLoanAmount: number;
  daysAgo: number;
}

export interface AdminLoan {
  id: string;
  concept: string;
  amount: string | number;
  termQuantity: number;
  termUnit: string;
  paymentFrequency?: PaymentFrequency;
  interestRate?: string | number;
  startDate: string;
  status?: LoanStatus;
  referralCode?: string;
  disbursementAccount?: string;
  user: LoanUser;
  fundings?: LoanFunding[];
  riskAlerts?: RiskAlert[];
}

export const PERIODS_PER_MONTH: Record<PaymentFrequency, number> = { MENSUAL: 1, QUINCENAL: 2, SEMANAL: 4 };

// "1 mes", "6 meses", "3 semanas"
export function termLabel({ termQuantity, termUnit }: Pick<AdminLoan, 'termQuantity' | 'termUnit'>): string {
  const unit = termUnit === 'SEMANAS'
    ? termQuantity === 1 ? 'semana' : 'semanas'
    : termQuantity === 1 ? 'mes' : 'meses';
  return `${termQuantity} ${unit}`;
}
