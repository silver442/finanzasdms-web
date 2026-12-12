// Atraso y mora a nivel préstamo (el backend cobra la mora una sola vez por día, no por cuota).
// amountDue de cada cuota ya incluye su lateFeeAmount.

export interface ArrearsInstallment {
  id: string;
  number: number;
  dueDate: string;
  amountDue: string | number;
  amountPaid: string | number;
  status: string;
  lateFeeAmount?: string | number;
}

export interface LoanArrears {
  /** Días de retraso de la cuota sin pagar más antigua */
  daysLate: number;
  /** Σ lateFeeAmount de las cuotas sin pagar */
  accumulatedLateFee: number;
  /** Cuotas vencidas sin pagar, en orden */
  overdue: ArrearsInstallment[];
  /** Σ saldo de las vencidas (incluye la mora): lo que hay que depositar hoy */
  amountDueToday: number;
  /** Cuota vigente hacia la que se acumulan las vencidas (la última si ya vencieron todas) */
  anchorId: string | null;
}

const DAY_MS = 1000 * 60 * 60 * 24;

const balance = (i: ArrearsInstallment) => Math.max(0, Number(i.amountDue) - Number(i.amountPaid));

export function getLoanArrears(installments: ArrearsInstallment[]): LoanArrears {
  const now = Date.now();
  const unpaid = [...installments].filter(i => i.status !== 'PAID').sort((a, b) => a.number - b.number);
  const overdue = unpaid.filter(i => new Date(i.dueDate).getTime() < now);

  const oldest = overdue[0];
  const daysLate = oldest ? Math.floor((now - new Date(oldest.dueDate).getTime()) / DAY_MS) : 0;
  const anchor = unpaid.find(i => new Date(i.dueDate).getTime() >= now) ?? unpaid[unpaid.length - 1];

  return {
    daysLate,
    accumulatedLateFee: unpaid.reduce((a, i) => a + Number(i.lateFeeAmount ?? 0), 0),
    overdue,
    amountDueToday: parseFloat(overdue.reduce((a, i) => a + balance(i), 0).toFixed(2)),
    anchorId: overdue.length > 0 ? (anchor?.id ?? null) : null,
  };
}

/** Base pactada (sin mora) de todas las cuotas */
export function totalScheduledDebt(installments: ArrearsInstallment[]): number {
  return installments.reduce((a, i) => a + Number(i.amountDue) - Number(i.lateFeeAmount ?? 0), 0);
}
