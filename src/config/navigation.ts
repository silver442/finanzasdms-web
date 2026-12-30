import type React from 'react';
import {
  LayoutDashboard, CreditCard, CalendarClock, Landmark, PieChart, Bitcoin, TrendingUp,
  ChartLine, Calculator, HandCoins, Wallet, GraduationCap, UserRound, ArrowLeftRight, CalendarDays, Briefcase,
} from 'lucide-react';

// ─── Flags de módulos (localStorage.user) ─────────────────────────────────────

export type UserFlags = {
  hasCreditCardsModule: boolean;
  hasLoansModule: boolean;
  hasCryptoModule: boolean;
  hasStockMarketModule: boolean;
  hasCompoundInterestModule: boolean;
  hasSubscriptionsModule: boolean;
  hasMakeMoneyModule: boolean;
  hasExternalDebtModule: boolean;
  hasBudgetModule: boolean;
  hasFinanceAcademyModule: boolean;
};

function defaultFlags(): UserFlags {
  return { hasCreditCardsModule: false, hasLoansModule: true, hasCryptoModule: false, hasStockMarketModule: false, hasCompoundInterestModule: false, hasSubscriptionsModule: false, hasMakeMoneyModule: true, hasExternalDebtModule: false, hasBudgetModule: false, hasFinanceAcademyModule: false };
}

export function getUserFlags(): UserFlags {
  try {
    const raw = localStorage.getItem('user');
    if (!raw) return defaultFlags();
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return {
      hasCreditCardsModule:      parsed.hasCreditCardsModule     === true,
      hasLoansModule:            parsed.hasLoansModule           !== false,
      hasCryptoModule:           parsed.hasCryptoModule          === true,
      hasStockMarketModule:      parsed.hasStockMarketModule     === true,
      hasCompoundInterestModule: parsed.hasCompoundInterestModule === true,
      hasSubscriptionsModule:    parsed.hasSubscriptionsModule    === true,
      hasMakeMoneyModule:        parsed.hasMakeMoneyModule        !== false,
      hasExternalDebtModule:     parsed.hasExternalDebtModule     === true,
      hasBudgetModule:           parsed.hasBudgetModule           === true,
      hasFinanceAcademyModule:   parsed.hasFinanceAcademyModule   === true,
    };
  } catch { return defaultFlags(); }
}

// ─── Módulos de usuario (compartidos por Sidebar y BottomNav) ─────────────────
// `name` es la etiqueta corta del menú (el título de cada página puede ser más largo)

export type UserModule = {
  name: string;
  shortName: string;
  path: string;
  icon: React.ElementType;
  requiredFlag?: keyof UserFlags;
};

export const userModules: UserModule[] = [
  { name: 'Resumen',             shortName: 'Resumen',     path: '/dashboard',       icon: LayoutDashboard },
  { name: 'Tarjetas',            shortName: 'Tarjetas',    path: '/credit-cards',    icon: CreditCard,    requiredFlag: 'hasCreditCardsModule'     },
  { name: 'Suscripciones',       shortName: 'Suscrip.',    path: '/subscriptions',   icon: CalendarClock, requiredFlag: 'hasSubscriptionsModule'   },
  { name: 'Préstamos',           shortName: 'Préstamos',   path: '/loans',           icon: Landmark,      requiredFlag: 'hasLoansModule'           },
  { name: 'Portafolio',          shortName: 'Portafolio',  path: '/portfolio',       icon: PieChart                                                },
  { name: 'Cripto',              shortName: 'Cripto',      path: '/crypto',          icon: Bitcoin,       requiredFlag: 'hasCryptoModule'          },
  { name: 'Gana Dinero',         shortName: 'Gana Dinero', path: '/investments',     icon: TrendingUp,    requiredFlag: 'hasMakeMoneyModule'       },
  { name: 'Bolsa',               shortName: 'Bolsa',       path: '/stocks',            icon: ChartLine,     requiredFlag: 'hasStockMarketModule'      },
  { name: 'Interés Compuesto',   shortName: 'Interés',     path: '/compound-interest', icon: Calculator,    requiredFlag: 'hasCompoundInterestModule' },
  { name: 'Deudas',              shortName: 'Deudas',      path: '/external-debt',     icon: HandCoins,     requiredFlag: 'hasExternalDebtModule'     },
  { name: 'Presupuesto',         shortName: 'Presupuesto', path: '/budget',            icon: Wallet,        requiredFlag: 'hasBudgetModule'           },
  { name: 'Academia',            shortName: 'Academia',    path: '/academy',           icon: GraduationCap, requiredFlag: 'hasFinanceAcademyModule'   },
];

// ─── Sección Inversionista (rol INVESTOR / ADMIN / SUPER_ADMIN) ───────────────
// Pestañas de InvestorLayout (el Sidebar solo tiene un enlace directo a /investor/wallet).

export const investorModules: { name: string; path: string; icon: React.ElementType }[] = [
  { name: 'Cartera',         path: '/investor/wallet',    icon: Wallet         },
  { name: 'Ir a prestar',    path: '/investor/lend',      icon: HandCoins      },
  { name: 'Mis préstamos',   path: '/investor/loans',     icon: Briefcase      },
  { name: 'Mis movimientos', path: '/investor/movements', icon: ArrowLeftRight },
  { name: 'Calendario',      path: '/investor/calendar',  icon: CalendarDays   },
  { name: 'Datos de inversor', path: '/investor/profile',   icon: UserRound      },
];
