import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import axios from 'axios';
import {
  AlertTriangle, ArrowLeft, Blocks, Briefcase, Building2, Cake, CheckCircle2, CreditCard, Heart, Home,
  Landmark, MapPin, Pencil, Phone, Tag, Ticket, TrendingDown, TrendingUp, User, UserPlus, Users, XCircle,
} from 'lucide-react';
import LevelOverview from '../../components/LevelOverview';
import { userModules, type UserFlags } from '../../config/navigation';
import { useLoanLevels } from '../../hooks/useLoanLevels';
import { CLABE_BANK_CODES } from '../../utils/clabeBanks';
import { APP_TIME_ZONE } from '../../utils/dates';
import type { SavedProfile } from '../../utils/profileOptions';
import { isSuperAdminRole } from '../../utils/roles';
import AdjustPointsModal from './AdjustPointsModal';
import { InfoItem } from './LoanRequestTabs';

interface UserDetail extends SavedProfile, UserFlags {
  id: string;
  email: string;
  name: string | null;
  role: string;
  level: string;
  points: number;
  creditLimit: string | number;
  currentRate: string | number;
  isBlocked: boolean;
  isVerified: boolean;
  createdAt: string;
  familyCode: string | null;
  promoCode: string | null;
  referralCode: string | null;
  referredBy: { id: string; name: string | null; email: string; referralCode: string | null } | null;
  referralsCount: number;
  loanSummary: {
    totalLoans: number;
    paidLoans: number;
    activeLoans: number;
    defaultedLoans: number;
    lateInstallments: number;
  };
}

const ROLE_LABEL: Record<string, string> = {
  USER: 'Usuario',
  INVESTOR: 'Inversionista',
  ADMIN: 'Admin',
  SUPER_ADMIN: 'Super Admin',
};

const fmtMoney = (v?: string | number | null) =>
  v == null ? '—' : new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(Number(v));

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric', timeZone: APP_TIME_ZONE });

function getStoredRole(): string | null {
  try {
    const user = JSON.parse(localStorage.getItem('user') ?? 'null') as { role?: string } | null;
    return user?.role ?? null;
  } catch { return null; }
}

function Section({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="bg-surface-card/60 backdrop-blur-md border border-white/5 rounded-2xl shadow-card p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-lg font-bold text-white mb-5">
        <span className="text-brand-green-light">{icon}</span> {title}
      </h2>
      {children}
    </section>
  );
}

function BackLink() {
  return (
    <Link to="/admin/users" className="inline-flex items-center gap-2 text-text-secondary hover:text-white transition-colors mb-6">
      <ArrowLeft size={18} /> Volver a Usuarios
    </Link>
  );
}

// onAdjustPoints solo llega si quien consulta es SUPER_ADMIN
function DetailContent({ user, onAdjustPoints }: { user: UserDetail; onAdjustPoints?: () => void }) {
  const { levels } = useLoanLevels(true);
  const { loanSummary: loans, referredBy } = user;
  const activeModules = userModules.filter((m) => m.requiredFlag && user[m.requiredFlag]);
  const location = [user.state, user.country].filter(Boolean).join(', ');
  const bank = user.clabe ? CLABE_BANK_CODES[user.clabe.slice(0, 3)] : undefined;

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <header className="bg-surface-card/60 backdrop-blur-md border border-white/5 rounded-2xl shadow-card p-5 sm:p-6">
        <div className="flex items-center gap-4 min-w-0">
          <span className="bg-brand-green/10 border border-brand-green/20 rounded-xl p-3 shrink-0">
            <User size={26} className="text-brand-green-light" />
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold text-white break-words">{user.name || '—'}</h1>
            <p className="text-text-secondary text-sm break-all">{user.email}</p>
            <p className="text-text-muted text-xs mt-1">Registrado el {fmtDate(user.createdAt)}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 mt-4 text-xs font-semibold">
          {user.isBlocked
            ? <span className="bg-red-500/20 text-red-400 font-bold px-2 py-1 rounded-full">BLOQUEADO</span>
            : <span className="bg-brand-green/20 text-brand-green-light font-bold px-2 py-1 rounded-full">ACTIVO</span>}
          {!user.isVerified && (
            <span className="bg-amber-500/10 text-amber-400 px-2 py-1 rounded-full">Correo sin verificar</span>
          )}
          <span className="bg-surface-elevated/60 text-text-secondary px-2 py-1 rounded-full">
            {ROLE_LABEL[user.role] ?? user.role}
          </span>
          <span className="inline-flex items-center gap-1.5 bg-surface-elevated/60 text-text-secondary px-2 py-1 rounded-full">
            {user.familyCode
              ? <><CheckCircle2 size={13} className="text-brand-green-light" /> Trato familiar</>
              : <><XCircle size={13} className="text-text-muted" /> Sin trato familiar</>}
          </span>
        </div>
      </header>

      {/* Nivel y progreso: el margen inferior de LevelOverview se colapsa con el de space-y */}
      <div>
        <LevelOverview
          level={user.level}
          points={user.points}
          creditLimit={user.creditLimit}
          currentRate={user.currentRate}
          levels={levels}
          viewer="admin"
          pointsAction={onAdjustPoints && (
            <button
              type="button"
              onClick={onAdjustPoints}
              className="inline-flex items-center gap-1.5 mt-2 text-xs font-medium text-text-secondary hover:text-white border border-white/10 hover:border-white/20 hover:bg-white/5 rounded-lg px-2.5 py-1 transition-colors"
            >
              <Pencil size={12} /> Ajustar puntos
            </button>
          )}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Section icon={<Landmark size={20} />} title="Préstamos">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InfoItem icon={<Landmark size={16} />} label="Solicitudes en total">{loans.totalLoans}</InfoItem>
            <InfoItem icon={<TrendingUp size={16} />} label="Activos">{loans.activeLoans}</InfoItem>
            <InfoItem icon={<CheckCircle2 size={16} />} label="Liquidados">{loans.paidLoans}</InfoItem>
            <InfoItem icon={<AlertTriangle size={16} />} label="Cuotas con atraso">
              <span className={loans.lateInstallments > 0 ? 'text-red-400' : undefined}>{loans.lateInstallments}</span>
              {loans.defaultedLoans > 0 && (
                <p className="text-red-400 text-xs mt-0.5">
                  {loans.defaultedLoans} {loans.defaultedLoans === 1 ? 'préstamo' : 'préstamos'} en incumplimiento
                </p>
              )}
            </InfoItem>
          </div>
        </Section>

        <Section icon={<Ticket size={20} />} title="Códigos y Referidos">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InfoItem icon={<Tag size={16} />} label="Código promocional">
              {user.promoCode ? <span className="font-mono">{user.promoCode}</span> : '—'}
            </InfoItem>
            <InfoItem icon={<Ticket size={16} />} label="Código de referido">
              {user.referralCode ? <span className="font-mono">{user.referralCode}</span> : '—'}
              {!user.referralCode && (
                <p className="text-text-muted text-xs mt-0.5">
                  {loans.paidLoans > 0
                    ? 'Se genera cuando abra su sección de Préstamos'
                    : 'Disponible al liquidar su primer préstamo'}
                </p>
              )}
            </InfoItem>
            <InfoItem icon={<UserPlus size={16} />} label="Lo refirió">
              {referredBy ? (
                <Link to={`/admin/users/${referredBy.id}`} className="text-brand-green-light hover:underline">
                  {referredBy.name || referredBy.email}
                  {referredBy.referralCode && <span className="font-mono text-xs whitespace-nowrap"> ({referredBy.referralCode})</span>}
                </Link>
              ) : '—'}
            </InfoItem>
            <InfoItem icon={<Users size={16} />} label="Referidos">{user.referralsCount}</InfoItem>
          </div>
        </Section>
      </div>

      <Section icon={<Blocks size={20} />} title="Módulos habilitados">
        {activeModules.length === 0 ? (
          <p className="text-text-muted text-sm">Sin módulos activos.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {activeModules.map(({ name, path, icon: Icon }) => (
              <li
                key={path}
                className="inline-flex items-center gap-1.5 bg-brand-green/10 border border-brand-green/20 text-brand-green-light text-xs font-semibold px-3 py-1.5 rounded-full"
              >
                <Icon size={13} /> {name}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section icon={<User size={20} />} title="Perfil Personal y Financiero">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <InfoItem icon={<Cake size={16} />} label="Edad">{user.age != null ? `${user.age} años` : '—'}</InfoItem>
          <InfoItem icon={<Heart size={16} />} label="Estado civil">{user.maritalStatus || '—'}</InfoItem>
          <InfoItem icon={<Building2 size={16} />} label="Empresa">{user.employer || '—'}</InfoItem>
          <InfoItem icon={<Briefcase size={16} />} label="Puesto / Ocupación">{user.jobTitle || '—'}</InfoItem>
          <InfoItem icon={<CreditCard size={16} />} label="Tarjeta de crédito">
            {user.hasCreditCard == null ? '—' : user.hasCreditCard ? 'Sí' : 'No'}
          </InfoItem>
          <InfoItem icon={<Phone size={16} />} label="Teléfono">{user.phone || '—'}</InfoItem>
          <InfoItem icon={<MapPin size={16} />} label="Ubicación">{location || '—'}</InfoItem>
          <InfoItem icon={<Home size={16} />} label="Vivienda">{user.housingStatus || '—'}</InfoItem>
          <InfoItem icon={<TrendingUp size={16} />} label="Ingresos mensuales">{fmtMoney(user.income)}</InfoItem>
          <InfoItem icon={<TrendingDown size={16} />} label="Gastos mensuales">{fmtMoney(user.expenses)}</InfoItem>
          <InfoItem icon={<Landmark size={16} />} label="CLABE">
            {user.clabe ? <span className="font-mono text-sm">{user.clabe}</span> : '—'}
            {bank && <p className="text-brand-green-light text-xs mt-0.5">{bank}</p>}
          </InfoItem>
        </div>
      </Section>
    </div>
  );
}

function DetailLoader({ id }: { id: string }) {
  const [user, setUser] = useState<UserDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isAdjusting, setIsAdjusting] = useState(false);
  const isSuperAdmin = isSuperAdminRole(getStoredRole());

  useEffect(() => {
    let cancelled = false;
    axios.get<UserDetail>(`${import.meta.env.VITE_API_URL}/admin/users/${id}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
    })
      .then(({ data }) => { if (!cancelled) setUser(data); })
      .catch((e: unknown) => {
        if (cancelled) return;
        const notFound = axios.isAxiosError(e) && e.response?.status === 404;
        setError(notFound ? 'Usuario no encontrado.' : 'No se pudo cargar el usuario.');
      });
    return () => { cancelled = true; };
  }, [id]);

  if (error) return <p className="text-center py-20 text-text-muted">{error}</p>;
  if (!user) return <p className="text-center py-20 text-text-secondary">Cargando usuario...</p>;
  return (
    <>
      <DetailContent user={user} onAdjustPoints={isSuperAdmin ? () => setIsAdjusting(true) : undefined} />
      {isAdjusting && (
        <AdjustPointsModal
          user={user}
          onClose={() => setIsAdjusting(false)}
          onAdjusted={({ points, level, creditLimit, currentRate }) => {
            setUser({ ...user, points, level, creditLimit, currentRate });
            setIsAdjusting(false);
          }}
        />
      )}
    </>
  );
}

// [ADMIN] Detalle de un usuario, solo lectura salvo "Ajustar puntos" (SUPER_ADMIN); las demás acciones viven en Gestión de Usuarios
export default function AdminUserDetail() {
  const { id = '' } = useParams<{ id: string }>();
  return (
    <div className="p-4 sm:p-8 text-white font-sans max-w-5xl mx-auto">
      <BackLink />
      {/* key: al saltar a quien lo refirió se reinicia la carga */}
      <DetailLoader key={id} id={id} />
    </div>
  );
}
