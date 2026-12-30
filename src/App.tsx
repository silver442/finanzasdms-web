import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { Toaster } from 'sonner';
import Landing from './pages/public/Landing';
import Login from './pages/public/Login';
import Register from './pages/public/Register';
import ForgotPassword from './pages/public/ForgotPassword';
import ResetPassword from './pages/public/ResetPassword';
import VerifyEmail from './pages/public/VerifyEmail';
import Privacy from './pages/public/Privacy';
import Terms from './pages/public/Terms';
import Contact from './pages/public/Contact';
import ProtectedRoute from './components/ProtectedRoute';
import InstallPwaBanner from './components/InstallPwaBanner';
import PwaUpdatePrompt from './components/PwaUpdatePrompt';
import AdminSupport from './pages/admin/support/AdminSupport';
import Dashboard from './pages/user/Dashboard';
import Profile from './pages/user/Profile';
import ModuleStore from './pages/user/ModuleStore';
import Crypto from './pages/user/Crypto';
import Investments from './pages/user/Investments';
import InvestorApplicationPage from './pages/user/investments/InvestorApplicationPage';
import InvestorLayout from './pages/investor/InvestorLayout';
import InvestorWallet from './pages/investor/InvestorWallet';
import InvestorLend from './pages/investor/InvestorLend';
import InvestorLendDetail from './pages/investor/InvestorLendDetail';
import InvestorMyLoans from './pages/investor/InvestorMyLoans';
import InvestorMovements from './pages/investor/InvestorMovements';
import InvestorCalendar from './pages/investor/InvestorCalendar';
import InvestorProfile from './pages/investor/InvestorProfile';
import CreditCards from './pages/user/credit-cards/CreditCards';
import CreditCardDetail from './pages/user/credit-cards/CreditCardDetail';
import Subscriptions from './pages/user/subscriptions/Subscriptions';
import Loans from './pages/user/loans/Loans';
import LoanDetail from './pages/user/loans/LoanDetail';
import LoanSimulator from './pages/user/loans/LoanSimulator';
import LoanRequest from './pages/user/loans/LoanRequest';
import Portfolio from './pages/user/portfolio/Portfolio';
import PortfolioDetail from './pages/user/portfolio/PortfolioDetail';
import PortfolioHistory from './pages/user/portfolio/PortfolioHistory';
import AdminHome from './pages/admin/AdminHome';
import AdminRequests from './pages/admin/AdminRequests';
import AdminLoanDetail from './pages/admin/AdminLoanDetail';
import AdminPayments from './pages/admin/AdminPayments';
import AdminBanks from './pages/admin/AdminBanks';
import AdminMigration from './pages/admin/AdminMigration';
import AdminReferrals from './pages/admin/AdminReferrals';
import AdminUsers from './pages/admin/AdminUsers';
import AdminUserDetail from './pages/admin/AdminUserDetail';
import AdminAuditLogs from './pages/admin/AdminAuditLogs';
import AdminActiveLoans from './pages/admin/AdminActiveLoans';
import AdminLoanLevels from './pages/admin/loan-levels/AdminLoanLevels';
import AdminInvestorPayouts from './pages/admin/AdminInvestorPayouts';
import AdminPlatformConfig from './pages/admin/AdminPlatformConfig';
import AdminInvestorApplications from './pages/admin/AdminInvestorApplications';
import AdminWallets from './pages/admin/AdminWallets';
import ModulePlaceholder from './pages/user/ModulePlaceholder';
import CompoundInterest from './pages/user/compound-interest/CompoundInterest';
import Budget from './pages/user/budget/Budget';
import { isAdminRole, isInvestorAreaRole, isSuperAdminRole } from './utils/roles';
import { syncRoleFromServer } from './utils/userSync';
import { getUserFlags, type UserFlags } from './config/navigation';

function ModuleRoute({ flag }: { flag: keyof UserFlags }) {
  return getUserFlags()[flag] ? <Outlet /> : <Navigate to="/dashboard" replace />;
}

function AdminRoute() {
  let role: unknown = null;
  try { role = (JSON.parse(localStorage.getItem('user') ?? 'null') as Record<string, unknown> | null)?.role; } catch { /* sin user */ }
  return isAdminRole(typeof role === 'string' ? role : null) ? <Outlet /> : <Navigate to="/dashboard" replace />;
}

function SuperAdminRoute() {
  let role: unknown = null;
  try { role = (JSON.parse(localStorage.getItem('user') ?? 'null') as Record<string, unknown> | null)?.role; } catch { /* sin user */ }
  return isSuperAdminRole(typeof role === 'string' ? role : null) ? <Outlet /> : <Navigate to="/dashboard" replace />;
}

function getStoredRole(): string | null {
  try {
    const role = (JSON.parse(localStorage.getItem('user') ?? 'null') as Record<string, unknown> | null)?.role;
    return typeof role === 'string' ? role : null;
  } catch { return null; }
}

// Sección Inversionista: si el rol guardado aún no es INVESTOR (recién aprobado), se confirma con el servidor antes de expulsar
function InvestorRoute() {
  const [role, setRole] = useState<string | null | undefined>(() => (isInvestorAreaRole(getStoredRole()) ? getStoredRole() : undefined));

  useEffect(() => {
    if (role !== undefined) return;
    void syncRoleFromServer().then(setRole);
  }, [role]);

  if (role === undefined) return null;
  return isInvestorAreaRole(role) ? <Outlet /> : <Navigate to="/dashboard" replace />;
}

function App() {
  return (
    <BrowserRouter>
      <Toaster richColors theme="dark" position="top-right" />
      <InstallPwaBanner />
      <PwaUpdatePrompt />
      <Routes>
        {/* Rutas Públicas */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/contact" element={<Contact />} />
        
        {/* Rutas Protegidas (El Guardián envuelve todo lo que está adentro) */}
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />
          
          {/* Pantallas en construcción del Sidebar */}
          <Route element={<ModuleRoute flag="hasCreditCardsModule" />}>
            <Route path="/credit-cards" element={<CreditCards />} />
            <Route path="/credit-cards/:id" element={<CreditCardDetail />} />
          </Route>
          <Route element={<ModuleRoute flag="hasSubscriptionsModule" />}>
            <Route path="/subscriptions" element={<Subscriptions />} />
            <Route path="/subscriptions/shared" element={<Navigate to="/subscriptions?tab=compartidas" replace />} />
          </Route>
          <Route element={<ModuleRoute flag="hasLoansModule" />}>
            <Route path="/loans" element={<Loans />} />
            <Route path="/loans/simulator" element={<LoanSimulator />} />
            <Route path="/loans/request" element={<LoanRequest />} />
            <Route path="/loans/:id" element={<LoanDetail />} />
          </Route>
          <Route path="/portfolio" element={<Portfolio />} />
          <Route path="/portfolio/history" element={<PortfolioHistory />} />
          <Route path="/portfolio/:id" element={<PortfolioDetail />} />

          <Route element={<ModuleRoute flag="hasCryptoModule" />}>
            <Route path="/crypto" element={<Crypto />} />
          </Route>
          <Route element={<AdminRoute />}>
            <Route path="/admin/home" element={<AdminHome />} />
            <Route path="/admin/requests" element={<AdminRequests />} />
            <Route path="/admin/loans/:id" element={<AdminLoanDetail />} />
            <Route path="/admin/referrals" element={<AdminReferrals />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/users/:id" element={<AdminUserDetail />} />
            <Route path="/admin/investor-applications" element={<AdminInvestorApplications />} />
            <Route path="/admin/support" element={<AdminSupport />} />
          </Route>
          <Route element={<SuperAdminRoute />}>
            <Route path="/admin/active-loans" element={<AdminActiveLoans />} />
            <Route path="/admin/payments" element={<AdminPayments />} />
            <Route path="/admin/banks" element={<AdminBanks />} />
            <Route path="/admin/migration" element={<AdminMigration />} />
            <Route path="/admin/audit-logs" element={<AdminAuditLogs />} />
            <Route path="/admin/loan-levels" element={<AdminLoanLevels />} />
            <Route path="/admin/investor-payouts" element={<AdminInvestorPayouts />} />
            <Route path="/admin/platform-config" element={<AdminPlatformConfig />} />
            <Route path="/admin/wallets" element={<AdminWallets />} />
          </Route>
          <Route path="/profile" element={<Profile />} />
          <Route element={<InvestorRoute />}>
            <Route element={<InvestorLayout />}>
              <Route path="/investor/wallet" element={<InvestorWallet />} />
              <Route path="/investor/lend" element={<InvestorLend />} />
              <Route path="/investor/lend/:id" element={<InvestorLendDetail />} />
              <Route path="/investor/loans" element={<InvestorMyLoans />} />
              <Route path="/investor/movements" element={<InvestorMovements />} />
              <Route path="/investor/calendar" element={<InvestorCalendar />} />
              <Route path="/investor/profile" element={<InvestorProfile />} />
            </Route>
            {/* Rutas anteriores (avisos y enlaces ya enviados) */}
            <Route path="/investor" element={<Navigate to="/investor/wallet" replace />} />
            <Route path="/investor/requests" element={<Navigate to="/investor/lend" replace />} />
          </Route>
          <Route element={<ModuleRoute flag="hasMakeMoneyModule" />}>
            <Route path="/investments" element={<Investments />} />
            <Route path="/investments/apply" element={<InvestorApplicationPage />} />
          </Route>
          {/* Módulos aún sin contenido: página en blanco hasta que se construyan */}
          <Route element={<ModuleRoute flag="hasStockMarketModule" />}>
            <Route path="/stocks" element={<ModulePlaceholder title="Bolsa de Valores" />} />
          </Route>
          <Route element={<ModuleRoute flag="hasCompoundInterestModule" />}>
            <Route path="/compound-interest" element={<CompoundInterest />} />
          </Route>
          <Route element={<ModuleRoute flag="hasExternalDebtModule" />}>
            <Route path="/external-debt" element={<ModulePlaceholder title="Deuda Externa" />} />
          </Route>
          <Route element={<ModuleRoute flag="hasBudgetModule" />}>
            <Route path="/budget" element={<Budget />} />
          </Route>
          <Route element={<ModuleRoute flag="hasFinanceAcademyModule" />}>
            <Route path="/academy" element={<ModulePlaceholder title="Academia de Finanzas" />} />
          </Route>
          <Route path="/monitor-cuentas" element={<Navigate to="/portfolio?tab=corriente" replace />} />
          <Route path="/tienda" element={<ModuleStore />} />
        </Route>
        
        {/* Ruta comodín para URLs que de verdad no existen */}
        {/* Ruta desconocida: con sesión se vuelve al inicio de la app; sin sesión, al login */}
        <Route path="*" element={<Navigate to={localStorage.getItem('token') ? '/dashboard' : '/login'} replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;