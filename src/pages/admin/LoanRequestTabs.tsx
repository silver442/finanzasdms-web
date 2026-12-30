import { useState } from 'react';
import type { ReactNode } from 'react';
import {
  AlertTriangle, Briefcase, Building2, Cake, CheckCircle2, CreditCard, Heart, Home,
  MapPin, Phone, Star, Trophy, UserPlus, Wallet,
} from 'lucide-react';
import { CLABE_BANK_CODES } from '../../utils/clabeBanks';
import { PERIODS_PER_MONTH, type AdminLoan } from './loanRequestTypes';

type TabKey = 'solicitud' | 'perfil' | 'historial';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'solicitud', label: 'Solicitud' },
  { key: 'perfil', label: 'Perfil' },
  { key: 'historial', label: 'Historial' },
];

const FREQUENCY_ADJECTIVE = { SEMANAL: 'semanal', QUINCENAL: 'quincenal', MENSUAL: 'mensual' } as const;

const fmt = (v: string | number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(Number(v));

const pct = (v?: string | number) => `${Number(v ?? 0).toFixed(0)}%`;

export function InfoItem({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3 min-w-0">
      <div className="w-8 h-8 rounded-lg bg-surface-elevated flex items-center justify-center shrink-0 text-text-primary">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs text-text-muted font-semibold uppercase tracking-wider">{label}</p>
        <div className="text-white break-words">{children}</div>
      </div>
    </div>
  );
}

function RequestTab({ loan }: { loan: AdminLoan }) {
  const { user } = loan;
  const hasIncome = user.income != null;
  const hasExpenses = user.expenses != null;
  const free = Number(user.income ?? 0) - Number(user.expenses ?? 0);

  // Interés simple anual: por debajo de 12 meses se cobra la anualidad completa
  const months = loan.termUnit === 'SEMANAS' ? loan.termQuantity / 4 : loan.termQuantity;
  const timeFactor = months >= 12 ? months / 12 : 1;
  const total = Number(loan.amount) * (1 + (Number(user.currentRate ?? 50) / 100) * timeFactor);
  // En plazos menores a un mes todo se paga dentro de ese mes
  const monthlyEst = total / Math.max(months, 1);
  const frequency = loan.paymentFrequency ?? 'MENSUAL';
  const periods = Math.max(Math.round(months * PERIODS_PER_MONTH[frequency]), 1);
  const canAfford = free >= monthlyEst;
  const bank = loan.disbursementAccount ? CLABE_BANK_CODES[loan.disbursementAccount.slice(0, 3)] : undefined;

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-lg bg-surface-elevated flex items-center justify-center shrink-0">
          <Wallet size={16} className="text-text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-text-muted font-semibold uppercase tracking-wider mb-2">Capacidad de Pago</p>
          <div className="grid grid-cols-3 gap-2 text-sm">
            <div className="bg-surface-base rounded-lg p-2 text-center">
              <p className="text-text-muted text-xs mb-0.5">Ingresos</p>
              <p className="text-brand-green-light font-bold break-words">{hasIncome ? fmt(user.income ?? 0) : '—'}</p>
            </div>
            <div className="bg-surface-base rounded-lg p-2 text-center">
              <p className="text-text-muted text-xs mb-0.5">Gastos</p>
              <p className="text-red-400 font-bold break-words">{hasExpenses ? fmt(user.expenses ?? 0) : '—'}</p>
            </div>
            <div className={`rounded-lg p-2 text-center ${canAfford ? 'bg-brand-green/10' : 'bg-red-500/10'}`}>
              <p className="text-text-muted text-xs mb-0.5">Libre</p>
              <p className={`font-bold break-words ${canAfford ? 'text-brand-green-light' : 'text-red-400'}`}>
                {hasIncome ? fmt(free) : '—'}
              </p>
            </div>
          </div>
          <div className={`mt-2 flex items-start gap-1.5 text-xs ${canAfford ? 'text-brand-green-light' : 'text-red-400'}`}>
            {canAfford
              ? <CheckCircle2 size={12} className="shrink-0 mt-0.5" />
              : <AlertTriangle size={12} className="shrink-0 mt-0.5" />}
            <span>
              Cuota estimada {fmt(total / periods)} {FREQUENCY_ADJECTIVE[frequency]}
              {frequency !== 'MENSUAL' && ` (${fmt(monthlyEst)}/mes)`}
              {canAfford ? ' — dentro de capacidad' : ' — supera capacidad'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-sm">
        <div className="bg-surface-base rounded-lg p-3">
          <p className="text-text-muted text-xs mb-0.5">Límite Global del Usuario</p>
          <p className="text-white font-bold">{fmt(user.creditLimit ?? 0)}</p>
        </div>
        <div className="bg-surface-base rounded-lg p-3">
          <p className="text-text-muted text-xs mb-0.5">Tasa Personalizada</p>
          <p className="text-white font-bold">{pct(loan.interestRate)}</p>
          <p className="text-text-muted text-xs mt-0.5">Sugerida: {pct(user.currentRate)}</p>
        </div>
      </div>

      {loan.disbursementAccount && (
        <InfoItem icon={<CreditCard size={16} />} label="CLABE de Depósito">
          <p className="font-mono text-sm">{loan.disbursementAccount}</p>
          {bank && <p className="text-brand-green-light text-xs mt-0.5">{bank}</p>}
        </InfoItem>
      )}
    </div>
  );
}

function ProfileTab({ loan: { user } }: { loan: AdminLoan }) {
  const location = [user.state, user.country].filter(Boolean).join(', ');
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <InfoItem icon={<Cake size={16} />} label="Edad">{user.age != null ? `${user.age} años` : '—'}</InfoItem>
      <InfoItem icon={<Heart size={16} />} label="Estado Civil">{user.maritalStatus || '—'}</InfoItem>
      <InfoItem icon={<Building2 size={16} />} label="Empresa">{user.employer || '—'}</InfoItem>
      <InfoItem icon={<Briefcase size={16} />} label="Puesto / Ocupación">{user.jobTitle || '—'}</InfoItem>
      <InfoItem icon={<CreditCard size={16} />} label="Tarjeta de Crédito">
        {user.hasCreditCard == null ? '—' : user.hasCreditCard ? 'Sí' : 'No'}
      </InfoItem>
      <InfoItem icon={<Phone size={16} />} label="Teléfono">{user.phone || '—'}</InfoItem>
      <InfoItem icon={<MapPin size={16} />} label="Ubicación">{location || '—'}</InfoItem>
      <InfoItem icon={<Home size={16} />} label="Estado de Vivienda">{user.housingStatus || '—'}</InfoItem>
    </div>
  );
}

function HistoryTab({ loan: { user }, levelName }: { loan: AdminLoan; levelName: string }) {
  const history = user.history;
  const late = history?.lateInstallments ?? 0;
  const disbursed = history ? history.paidLoans + history.activeLoans + history.defaultedLoans : 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <InfoItem icon={<Trophy size={16} />} label="Nivel Actual">{levelName}</InfoItem>
      <InfoItem icon={<Star size={16} />} label="Puntos Acumulados">
        {(user.points ?? 0).toLocaleString('es-MX')} pts
      </InfoItem>
      <InfoItem icon={<CheckCircle2 size={16} />} label="Préstamos Liquidados">
        {history ? history.paidLoans : '—'}
        {!!history?.activeLoans && (
          <p className="text-text-secondary text-xs mt-0.5">
            {history.activeLoans} {history.activeLoans === 1 ? 'activo' : 'activos'}
          </p>
        )}
        {!!history?.defaultedLoans && (
          <p className="text-red-400 text-xs mt-0.5">{history.defaultedLoans} en incumplimiento</p>
        )}
      </InfoItem>
      <InfoItem icon={<AlertTriangle size={16} />} label="Historial de Atrasos">
        {!history ? '—' : disbursed === 0 ? (
          <span className="text-text-secondary">Sin préstamos previos</span>
        ) : late > 0 ? (
          <span className="text-red-400">{late} {late === 1 ? 'cuota con atraso' : 'cuotas con atraso'}</span>
        ) : (
          <span className="text-brand-green-light">Sin atrasos</span>
        )}
      </InfoItem>
      <InfoItem icon={<UserPlus size={16} />} label="Llegó por Referido">
        {history ? (history.wasReferred ? 'Sí' : 'No') : '—'}
      </InfoItem>
    </div>
  );
}

// Pestañas internas de cada tarjeta de Solicitudes Pendientes
export default function LoanRequestTabs({ loan, levelName }: { loan: AdminLoan; levelName: string }) {
  const [tab, setTab] = useState<TabKey>('solicitud');

  return (
    <div className="flex-1 flex flex-col">
      <div role="tablist" aria-label="Detalle de la solicitud" className="flex border-b border-surface-border px-5">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`px-4 py-3 -mb-px text-sm font-semibold border-b-2 transition-colors ${
              tab === key
                ? 'border-brand-green text-brand-green-light'
                : 'border-transparent text-text-secondary hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="p-5 flex-1">
        {tab === 'solicitud' && <RequestTab loan={loan} />}
        {tab === 'perfil' && <ProfileTab loan={loan} />}
        {tab === 'historial' && <HistoryTab loan={loan} levelName={levelName} />}
      </div>
    </div>
  );
}
