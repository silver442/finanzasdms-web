import { useState, useEffect } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import axios from 'axios';
import { isAdminRole, isInvestorAreaRole, isSuperAdminRole } from '../utils/roles';
import { getUserFlags, userModules, type UserFlags } from '../config/navigation';
import { isStatusVisible, useModuleStatuses } from '../utils/moduleConfig';
import { useWallet } from '../hooks/useWallet';
import { PENDING_PAYMENTS_UPDATED_EVENT } from '../utils/pendingPayments';
import { SUPPORT_UPDATED_EVENT } from './support/supportTypes';
import {
  Landmark,
  ShieldCheck, ClipboardList, DatabaseZap, ClipboardCheck,
  TrendingUp, BarChart2, Users, ChevronDown, ShoppingBag,
  X, ScrollText, PanelLeftClose, PanelLeftOpen,
  KeyRound, SlidersHorizontal, HandCoins, Settings2, UserCheck, BadgeDollarSign, Wallet, Briefcase, MessageCircle,
} from 'lucide-react';

// ─── Helpers de localStorage ──────────────────────────────────────────────────

function getUserRole(): string {
  try {
    const raw = localStorage.getItem('user');
    if (!raw) return '';
    const p = JSON.parse(raw) as Record<string, unknown>;
    return typeof p.role === 'string' ? p.role : '';
  } catch { return ''; }
}

function getUserName(): string {
  try {
    const raw = localStorage.getItem('user');
    if (!raw) return '';
    const p = JSON.parse(raw) as Record<string, unknown>;
    return typeof p.name === 'string' ? p.name : '';
  } catch { return ''; }
}

// ─── Módulos ──────────────────────────────────────────────────────────────────

// Etiquetas cortas del menú; el título de cada página puede ser más largo

// ADMIN y SUPER_ADMIN (rutas protegidas con AdminRoute en App.tsx)
const adminModules = [
  { name: 'Panel',                  path: '/admin/home',         icon: BarChart2      },
  { name: 'Solicitudes',            path: '/admin/requests',     icon: ClipboardList  },
  { name: 'Referidos',              path: '/admin/referrals',    icon: TrendingUp     },
  { name: 'Usuarios',               path: '/admin/users',        icon: Users          },
  { name: 'Inversionistas',         path: '/admin/investor-applications', icon: UserCheck },
  { name: 'Soporte',                path: '/admin/support',      icon: MessageCircle  },
];

// Solo SUPER_ADMIN (rutas protegidas con SuperAdminRoute en App.tsx)
const superAdminModules = [
  { name: 'Validar Pagos',          path: '/admin/payments',     icon: ClipboardCheck    },
  { name: 'Cartera Activa',         path: '/admin/active-loans', icon: Briefcase         },
  { name: 'Bancos',                 path: '/admin/banks',        icon: Landmark          },
  { name: 'Migrar Datos',           path: '/admin/migration',    icon: DatabaseZap       },
  { name: 'Bitácora',               path: '/admin/audit-logs',   icon: ScrollText        },
  { name: 'Niveles y Mora',         path: '/admin/loan-levels',  icon: SlidersHorizontal },
  { name: 'Repartos',               path: '/admin/investor-payouts', icon: HandCoins },
  { name: 'Carteras',               path: '/admin/wallets',      icon: Wallet            },
  { name: 'Configuración',          path: '/admin/platform-config', icon: Settings2 },
];

// En modo colapsado (solo md+) el ítem se centra y pierde el padding horizontal
const navCls = (collapsed: boolean) => ({ isActive }: { isActive: boolean }) =>
  `relative flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-all active:scale-[0.98] ${
    collapsed ? 'md:justify-center md:px-0' : ''
  } ${
    isActive
      ? 'bg-brand-green/10 text-brand-green-light border border-brand-green/20 shadow-inner'
      : 'text-text-secondary hover:bg-surface-elevated hover:text-text-primary'
  }`;

// ─── Sección del acordeón a la que pertenece una ruta ─────────────────────────

type SectionKey = 'user' | 'admin' | 'superAdmin';

const matchesPath = (pathname: string, path: string) =>
  pathname === path || pathname.startsWith(`${path}/`);

function sectionForPath(pathname: string): SectionKey | null {
  if (superAdminModules.some((m) => matchesPath(pathname, m.path))) return 'superAdmin';
  if (adminModules.some((m) => matchesPath(pathname, m.path))) return 'admin';
  // Resto de /admin (ej. /admin/loans/:id) cae en Administración
  if (pathname.startsWith('/admin')) return 'admin';
  // /investor/* es un enlace directo (sin sección): no abre ningún acordeón
  if (userModules.some((m) => matchesPath(pathname, m.path))) return 'user';
  return null;
}

// ─── WalletMiniSummary — saldo de la cartera (perfil de inversionista) ────────

const fmtMxn = (v: number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(v);

function WalletMiniSummary({ isCollapsed, onNavigate }: { isCollapsed: boolean; onNavigate: () => void }) {
  const { wallet } = useWallet();
  const available = wallet ? fmtMxn(wallet.availableBalance) : '—';
  const total = wallet ? fmtMxn(wallet.totalAccountValue) : '—';
  return (
    <>
      <Link
        to="/investor/wallet" onClick={onNavigate}
        className={`mx-3 mb-3 block bg-surface-elevated/50 border border-surface-border hover:border-brand-green/30 rounded-2xl p-4 transition-colors ${isCollapsed ? 'md:hidden' : ''}`}
      >
        <div className="flex items-center gap-1.5 mb-2">
          <Wallet size={13} className="text-brand-green-light" />
          <span className="text-xs font-bold text-text-secondary">Mi cartera</span>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[11px] text-text-muted">Disponible</span>
          <span className="text-sm font-bold text-brand-green-light tabular-nums truncate">{available}</span>
        </div>
        <div className="flex items-baseline justify-between gap-2 mt-0.5">
          <span className="text-[11px] text-text-muted">Valor de tu cuenta</span>
          <span className="text-xs font-semibold text-text-primary tabular-nums truncate">{total}</span>
        </div>
      </Link>
      {isCollapsed && (
        <Link
          to="/investor/wallet" onClick={onNavigate}
          title={`Disponible: ${available} · Valor de tu cuenta: ${total}`}
          className="hidden mx-auto mb-3 w-11 h-11 md:flex items-center justify-center bg-surface-elevated/50 border border-surface-border rounded-xl"
        >
          <Wallet size={18} className="text-brand-green-light" />
        </Link>
      )}
    </>
  );
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────

type SidebarProps = {
  isOpen: boolean;
  onClose: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
};

export default function Sidebar({ isOpen, onClose, isCollapsed, onToggleCollapse }: SidebarProps) {
  const role = getUserRole();
  const name = getUserName();

  const [pendingCount, setPendingCount] = useState(0);
  const [supportUnread, setSupportUnread] = useState(0);
  const { pathname } = useLocation();
  // Acordeón exclusivo: solo una sección abierta a la vez (la de la ruta actual al navegar)
  const [openSection, setOpenSection] = useState<SectionKey | null>(() => sectionForPath(pathname));
  const [flags, setFlags]   = useState<UserFlags>(getUserFlags);
  const moduleStatuses = useModuleStatuses();

  const toggleSection = (section: SectionKey) =>
    setOpenSection((prev) => (prev === section ? null : section));

  // Al navegar se abre la sección de la nueva ruta (ajuste de estado en render, sin efecto)
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    const section = sectionForPath(pathname);
    if (section) setOpenSection(section);
  }

  useEffect(() => {
    const refresh = () => setFlags(getUserFlags());
    window.addEventListener('user-flags-updated', refresh);
    return () => window.removeEventListener('user-flags-updated', refresh);
  }, []);

  useEffect(() => {
    // Validar Pagos es exclusivo del SUPER_ADMIN
    if (!isSuperAdminRole(role)) return;
    const fetchCount = async () => {
      try {
        const { data } = await axios.get<{ count: number }>(
          `${import.meta.env.VITE_API_URL}/payment-requests/pending-count`,
          { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } },
        );
        setPendingCount(data.count);
      } catch { /* silencioso */ }
    };
    const refresh = () => void fetchCount();
    refresh();
    const interval = setInterval(refresh, 60_000);
    window.addEventListener(PENDING_PAYMENTS_UPDATED_EVENT, refresh);
    return () => {
      clearInterval(interval);
      window.removeEventListener(PENDING_PAYMENTS_UPDATED_EVENT, refresh);
    };
  }, [role]);

  // Conversaciones de soporte con mensajes sin leer (la bandeja avisa con SUPPORT_UPDATED_EVENT)
  useEffect(() => {
    if (!isAdminRole(role)) return;
    const fetchUnread = async () => {
      if (document.hidden) return;
      try {
        const { data } = await axios.get<{ count: number }>(
          `${import.meta.env.VITE_API_URL}/support/admin/unread-count`,
          { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } },
        );
        setSupportUnread(data.count);
      } catch { /* silencioso */ }
    };
    const refresh = () => void fetchUnread();
    refresh();
    const interval = setInterval(refresh, 60_000);
    window.addEventListener(SUPPORT_UPDATED_EVENT, refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(interval);
      window.removeEventListener(SUPPORT_UPDATED_EVENT, refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [role]);

  // Clases que solo aplican en escritorio cuando está colapsado (en móvil el drawer siempre va completo)
  const hideWhenCollapsed = isCollapsed ? 'md:hidden' : '';
  const itemCls = navCls(isCollapsed);
  // Colapsado no hay cabeceras de acordeón: en md+ las secciones se muestran siempre
  const sectionCls = (open: boolean) => `space-y-1 ${open ? '' : 'hidden'} ${isCollapsed ? 'md:block' : ''}`;
  // Activo en cualquier pestaña de la sección Inversionista
  const isInvestorPath = pathname === '/investor' || pathname.startsWith('/investor/');

  return (
    <aside className={`fixed md:relative inset-y-0 left-0 z-40 md:z-10 w-72 max-w-[85vw] ${isCollapsed ? 'md:w-20' : 'md:w-64'} shrink-0 bg-surface-card/90 backdrop-blur-md md:bg-surface-card border-r border-surface-border flex flex-col h-dvh md:h-full pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] md:pt-0 md:pb-0 shadow-2xl md:shadow-none transition-all duration-300 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>

      {/* ── Cabecera ── */}
      <div className={`p-6 border-b border-surface-border ${isCollapsed ? 'md:px-0' : ''}`}>
        <div className={`flex items-center justify-between gap-2 ${isCollapsed ? 'md:justify-center' : ''}`}>
          <Link to="/dashboard" onClick={onClose} className={`shrink-0 hover:opacity-90 transition-opacity ${hideWhenCollapsed}`}>
            <img src="/brand/cashi-logo.png" alt="Cashi" className="h-12 w-auto" />
          </Link>
          <button
            onClick={onToggleCollapse}
            className={`hidden md:flex p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-elevated/60 transition-colors ${isCollapsed ? '' : '-mr-2'}`}
            aria-label={isCollapsed ? 'Expandir menú' : 'Colapsar menú'}
            title={isCollapsed ? 'Expandir menú' : 'Colapsar menú'}
          >
            {isCollapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
          </button>
          <button
            onClick={onClose}
            className="md:hidden p-2 -mr-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-elevated/60 transition-colors"
            aria-label="Cerrar menú"
          >
            <X size={20} />
          </button>
        </div>
        {isCollapsed && (
          <Link to="/dashboard" className="hidden md:flex justify-center mt-3 hover:opacity-90 transition-opacity" title="Cashi">
            <img src="/brand/cashi-mark.png" alt="Cashi" className="h-10 w-10" />
          </Link>
        )}
        {name && (
          <p className={`text-text-secondary text-sm mt-1 truncate ${hideWhenCollapsed}`}>
            <span className="text-text-muted">Hola,</span> {name}
          </p>
        )}
      </div>

      {/* ── Navegación ── */}
      <nav className={`flex-1 p-4 space-y-1 overflow-y-auto overflow-x-hidden ${isCollapsed ? 'md:px-3' : ''}`}>

        {/* Mis Módulos */}
        <button
          onClick={() => toggleSection('user')}
          className={`w-full flex items-center justify-between px-2 py-2 text-xs font-bold text-text-muted uppercase tracking-wider hover:text-text-secondary transition-colors ${hideWhenCollapsed}`}
        >
          Mis Módulos
          <ChevronDown
            size={14}
            className={`transition-transform duration-200 ${openSection === 'user' ? 'rotate-180' : ''}`}
          />
        </button>

        <div className={sectionCls(openSection === 'user')}>
          {userModules
            .filter((m) => !m.requiredFlag || (flags[m.requiredFlag] && isStatusVisible(moduleStatuses[m.requiredFlag], isAdminRole(role))))
            .map(({ name: mName, path, icon: Icon }) => (
              <NavLink key={path} to={path} className={itemCls} onClick={onClose} title={isCollapsed ? mName : undefined}>
                <Icon size={20} className="shrink-0" />
                <span className={`truncate ${hideWhenCollapsed}`}>{mName}</span>
              </NavLink>
            ))}
        </div>

        {/* Inversionista — se habilita al aprobarse la solicitud (INVESTOR) y para ADMIN / SUPER_ADMIN.
            Enlace directo: la navegación interna son las pestañas de InvestorLayout */}
        {isInvestorAreaRole(role) && (
          <div className={`pt-2 ${isCollapsed ? 'md:mt-2 md:border-t md:border-surface-border md:pt-3' : ''}`}>
            <Link
              to="/investor/wallet"
              onClick={onClose}
              title={isCollapsed ? 'Inversionista' : undefined}
              aria-current={isInvestorPath ? 'page' : undefined}
              className={`group flex items-center gap-3 px-4 py-2.5 rounded-lg font-medium cursor-pointer transition-all active:scale-[0.98] ${
                isCollapsed ? 'md:justify-center md:px-0' : ''
              } ${
                isInvestorPath
                  ? 'bg-amber-500/10 text-amber-300 border border-amber-400/20 shadow-inner'
                  : 'border border-transparent text-text-secondary hover:bg-surface-elevated hover:text-text-primary'
              }`}
            >
              <span
                className={`shrink-0 flex items-center justify-center w-8 h-8 rounded-full border transition-colors ${
                  isInvestorPath
                    ? 'bg-amber-500/25 border-amber-400/50'
                    : 'bg-amber-500/15 border-amber-400/30 group-hover:bg-amber-500/20 group-hover:border-amber-400/40'
                }`}
              >
                <BadgeDollarSign size={18} className="text-amber-400" />
              </span>
              <span className={`truncate ${hideWhenCollapsed}`}>Inversionista</span>
            </Link>
          </div>
        )}

        {/* Administración — solo ADMIN / SUPER_ADMIN */}
        {isAdminRole(role) && (
          <div className={`pt-2 ${isCollapsed ? 'md:mt-2 md:border-t md:border-surface-border' : ''}`}>
            <button
              onClick={() => toggleSection('admin')}
              className={`w-full flex items-center justify-between px-2 py-2 text-xs font-bold text-text-muted uppercase tracking-wider hover:text-text-secondary transition-colors ${hideWhenCollapsed}`}
            >
              <span className="flex items-center gap-2">
                <ShieldCheck size={14} />
                Administración
              </span>
              <ChevronDown
                size={14}
                className={`transition-transform duration-200 ${openSection === 'admin' ? 'rotate-180' : ''}`}
              />
            </button>

            <div className={sectionCls(openSection === 'admin')}>
              {adminModules.map(({ name: mName, path, icon: Icon }) => (
                <NavLink key={path} to={path} className={itemCls} onClick={onClose} title={isCollapsed ? mName : undefined}>
                  <Icon size={20} className="shrink-0" />
                  <span className={`truncate ${hideWhenCollapsed}`}>{mName}</span>
                  {path === '/admin/support' && supportUnread > 0 && (
                    <span
                      aria-label={`${supportUnread} conversaciones sin leer`}
                      className={`ml-auto min-w-5 h-5 px-1.5 rounded-full bg-red-500 text-white text-xs font-bold leading-5 text-center ${isCollapsed ? 'md:absolute md:top-1 md:right-1' : ''}`}
                    >
                      {supportUnread > 99 ? '99+' : supportUnread}
                    </span>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        )}

        {/* SuperAdmin — solo SUPER_ADMIN */}
        {isSuperAdminRole(role) && (
          <div className={`pt-2 ${isCollapsed ? 'md:mt-2 md:border-t md:border-surface-border' : ''}`}>
            <button
              onClick={() => toggleSection('superAdmin')}
              className={`w-full flex items-center justify-between px-2 py-2 text-xs font-bold text-text-muted uppercase tracking-wider hover:text-text-secondary transition-colors ${hideWhenCollapsed}`}
            >
              <span className="flex items-center gap-2">
                <KeyRound size={14} />
                SuperAdmin
              </span>
              <ChevronDown
                size={14}
                className={`transition-transform duration-200 ${openSection === 'superAdmin' ? 'rotate-180' : ''}`}
              />
            </button>

            <div className={sectionCls(openSection === 'superAdmin')}>
              {superAdminModules.map(({ name: mName, path, icon: Icon }) => (
                <NavLink key={path} to={path} className={itemCls} onClick={onClose} title={isCollapsed ? mName : undefined}>
                  <Icon size={20} className="shrink-0" />
                  <span className={`truncate ${hideWhenCollapsed}`}>{mName}</span>
                  {path === '/admin/payments' && pendingCount > 0 && (
                    <span className={`ml-auto relative flex h-3 w-3 ${isCollapsed ? 'md:absolute md:top-1.5 md:right-1.5' : ''}`}>
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500" />
                    </span>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        )}

      </nav>

      {/* ── Parte inferior: Tienda y cartera (anclados al fondo; el nav es flex-1) ── */}
      <div className="shrink-0 pt-3 pb-3 border-t border-surface-border">
        {/* Tienda de Módulos */}
        <div className={`px-4 mb-3 ${isCollapsed ? 'md:px-3' : ''}`}>
          <NavLink to="/tienda" className={itemCls} onClick={onClose} title={isCollapsed ? 'Tienda' : undefined}>
            <ShoppingBag size={20} className="shrink-0 text-brand-violet-light" />
            <span className={`truncate ${hideWhenCollapsed}`}>Tienda</span>
          </NavLink>
        </div>

        {/* Resumen de cartera (perfil de inversionista) — último elemento */}
        {isInvestorAreaRole(role) && <WalletMiniSummary isCollapsed={isCollapsed} onNavigate={onClose} />}
      </div>

    </aside>
  );
}
