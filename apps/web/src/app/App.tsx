import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, NavLink, Link, useNavigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './AuthContext';
import { I18nProvider, useI18n } from '../i18n';
import { LangSwitch } from './LangSwitch';
import { betaUpdatesEnabled } from './updatePrefs';
import { applyTheme } from './theme';
import { enhancedWorkflowEnabled } from './releaseFeatures';
import { license, update as updateApi, workspaces } from '../lib/api';
import { OnboardingPage } from '../features/onboarding/OnboardingPage';
import { LicensePage } from '../features/license/LicensePage';
import { LoginPage } from '../features/auth/LoginPage';
import { RegisterPage } from '../features/auth/RegisterPage';
import { ForgotPasswordPage } from '../features/auth/ForgotPasswordPage';
import { ResetCodeDialog } from '../features/auth/ResetCodeDialog';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { DatasetsPage } from '../features/datasets/DatasetsPage';
import { ReconciliationPage } from '../features/reconciliation/ReconciliationPage';
import { DiscrepanciesPage } from '../features/discrepancies/DiscrepanciesPage';
import { VouchersPage } from '../features/accounting/VouchersPage';
import { LedgerPage } from '../features/accounting/LedgerPage';
import { ReportsPage } from '../features/accounting/ReportsPage';
import { TaxPage } from '../features/accounting/TaxPage';
import { AssetsPage } from '../features/accounting/AssetsPage';
import { InvoicesPage } from '../features/accounting/InvoicesPage';
import { DataPage } from '../features/accounting/DataPage';
import { AboutPage, WhatsNewDialog } from '../features/about/AboutPage';
import { OperationsPage } from '../features/operations/OperationsPage';
import { releases, currentVersion } from './releaseNotes';
import {
  LayoutDashboard, Database, GitMerge, AlertCircle,
  LogOut, Moon, Sun, BookOpen, Scale, FileText, Calculator, Info, Landmark, Receipt, Archive,
} from 'lucide-react';

const qc = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } });
const buildVersion = import.meta.env.VITE_APP_VERSION || currentVersion;
const SEEN_VERSION_KEY = 'taxfold_seen_version';
// The app was previously named ReconDesk; settings saved under that name still count.
const PREVIOUS_SEEN_VERSION_KEYS = ['recondesk_seen_version'];

function readSeenVersion(): string | null {
  try {
    return localStorage.getItem(SEEN_VERSION_KEY)
      ?? PREVIOUS_SEEN_VERSION_KEYS.map((k) => localStorage.getItem(k)).find((v) => v !== null) ?? null;
  } catch {
    return null;
  }
}

function Nav() {
  const { workspace, logout, setActiveWorkspace } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  // Checked once when the app opens and then every 6 hours; only reports, never downloads.
  const updateQuery = useQuery({
    queryKey: ['update-check'], queryFn: () => updateApi.check(false, betaUpdatesEnabled()), retry: false, refetchOnWindowFocus: false,
    staleTime: 6 * 60 * 60 * 1000, refetchInterval: 6 * 60 * 60 * 1000,
  });
  const licenseQuery = useQuery({
    queryKey: ['license'], queryFn: license.status, retry: false, refetchOnWindowFocus: false, staleTime: 60_000,
  });
  const trialStatus = licenseQuery.data?.valid && licenseQuery.data.trial ? licenseQuery.data : null;
  const readOnly = !!licenseQuery.data && !licenseQuery.data.valid;
  const workspaceQuery = useQuery({ queryKey: ['workspaces'], queryFn: workspaces.list });
  const [dark, setDark] = React.useState(() => document.documentElement.classList.contains('dark'));
  // Show "what's new" the first time each version is opened.
  const [showNews, setShowNews] = React.useState(() => {
    try { return readSeenVersion() !== buildVersion; } catch { return false; }
  });
  // Registration hands over the account's reset code once; show it before anything else.
  const [newResetCode, setNewResetCode] = React.useState(() => sessionStorage.getItem('dl_new_reset_code') || '');

  const toggleDark = () => {
    applyTheme(!dark);
    setDark(!dark);
  };

  const navCls = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
      isActive
        ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
        : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'
    }`;

  return (
    <div className="flex h-screen">
      {/* Sidebar */}
      <aside className="w-56 shrink-0 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 flex flex-col">
        <div className="px-4 py-5 border-b border-gray-200 dark:border-gray-800">
          <span className="text-lg font-bold text-blue-600 dark:text-blue-400">Taxfold</span>
          <select className="text-xs text-gray-500 mt-1 w-full bg-transparent truncate" value={workspace?.id || ''}
            aria-label={t('start.switch')} onChange={event => {
              const selected = workspaceQuery.data?.find(item => item.id === event.target.value);
              if (selected) { setActiveWorkspace(selected); navigate('/dashboard'); }
            }}>
            {workspaceQuery.data?.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          <NavLink to="/dashboard" className={navCls}><LayoutDashboard size={16} />{t('nav.overview')}</NavLink>
          {enhancedWorkflowEnabled && <NavLink to="/start" className={navCls}><BookOpen size={16} />{t('start.title')}</NavLink>}
          <div className="pt-3 pb-1 px-3 text-xs text-gray-400">{t('nav.sectionRecon')}</div>
          <NavLink to="/datasets" className={navCls}><Database size={16} />{t('nav.datasets')}</NavLink>
          <NavLink to="/reconciliation" className={navCls}><GitMerge size={16} />{t('nav.recon')}</NavLink>
          <NavLink to="/discrepancies" className={navCls}><AlertCircle size={16} />{t('nav.discrepancies')}</NavLink>
          <div className="pt-3 pb-1 px-3 text-xs text-gray-400">{t('nav.bookkeeping')}</div>
          <NavLink to="/operations" className={navCls}><Scale size={16} />财务工作台</NavLink>
          <NavLink to="/vouchers" className={navCls}><BookOpen size={16} />{t('nav.vouchers')}</NavLink>
          <NavLink to="/ledger" className={navCls}><Scale size={16} />{t('nav.ledger')}</NavLink>
          <NavLink to="/reports" className={navCls}><FileText size={16} />{t('nav.reports')}</NavLink>
          <NavLink to="/tax" className={navCls}><Calculator size={16} />{t('nav.tax')}</NavLink>
          <NavLink to="/assets" className={navCls}><Landmark size={16} />{t('nav.assets')}</NavLink>
          <NavLink to="/invoices" className={navCls}><Receipt size={16} />{t('nav.invoices')}</NavLink>
          <NavLink to="/data" className={navCls}><Archive size={16} />{t('nav.data')}</NavLink>
        </nav>
        <div className="p-3 border-t border-gray-200 dark:border-gray-800 space-y-1">
          {trialStatus && (
            <div className="px-3 py-2 text-xs rounded-md bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400">
              {t('license.trialBanner')} {trialStatus.days_left} {t('license.trialDays')}
            </div>
          )}
          <LangSwitch />
          <NavLink to="/about" className={({ isActive }) => `w-full flex items-center justify-between px-3 py-2 text-sm rounded-md ${isActive ? 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'}`}>
            <span className="flex items-center gap-2 whitespace-nowrap"><Info size={16} className="shrink-0" />{t('nav.about')}</span>
            {updateQuery.data?.has_update && <span className="text-xs shrink-0 px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">{t('nav.update')}</span>}
          </NavLink>
          <button onClick={toggleDark} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md">
            {dark ? <Sun size={16} /> : <Moon size={16} />}
            {dark ? t('nav.light') : t('nav.dark')}
          </button>
          <button onClick={() => { logout(); navigate('/login'); }} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md">
            <LogOut size={16} />{t('nav.logout')}
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0 overflow-auto bg-gray-50 dark:bg-gray-950">
        {readOnly && <div role="status" className="px-6 py-3 text-sm bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          {t('readonly.message')} <Link to="/about" className="underline whitespace-nowrap">{t('readonly.renew')}</Link>
        </div>}
        <Routes>
          <Route path="/start" element={enhancedWorkflowEnabled ? <OnboardingPage /> : <Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/datasets/*" element={<DatasetsPage />} />
          <Route path="/reconciliation/*" element={<ReconciliationPage />} />
          <Route path="/discrepancies" element={<DiscrepanciesPage />} />
          <Route path="/vouchers" element={<VouchersPage />} />
          <Route path="/operations" element={<OperationsPage />} />
          <Route path="/ledger" element={<LedgerPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/tax" element={<TaxPage />} />
          <Route path="/assets" element={<AssetsPage />} />
          <Route path="/invoices" element={<InvoicesPage />} />
          <Route path="/data" element={<DataPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>
      {newResetCode && (
        <ResetCodeDialog code={newResetCode} text={t('auth.resetCodeAfterRegister')}
          onClose={() => { sessionStorage.removeItem('dl_new_reset_code'); setNewResetCode(''); }} />
      )}
      {showNews && !newResetCode && (
        <WhatsNewDialog release={releases.find(r => r.version === buildVersion) || releases[0]}
          onClose={() => { try { localStorage.setItem(SEEN_VERSION_KEY, buildVersion); } catch {} setShowNews(false); }} />
      )}
    </div>
  );
}

function ProtectedLayout() {
  const { user, workspace, loading } = useAuth();
  const { t } = useI18n();
  const licenseQuery = useQuery({
    queryKey: ['license'], queryFn: license.status, retry: false, refetchOnWindowFocus: false, staleTime: 60_000,
  });
  if (loading || (user && licenseQuery.isLoading)) {
    return <div className="h-screen flex items-center justify-center text-gray-500">{t('common.loading')}</div>;
  }
  if (!user) return <Navigate to="/login" replace />;
  if (!workspace) return licenseQuery.data && !licenseQuery.data.valid
    ? <LicensePage status={licenseQuery.data} /> : <OnboardingPage />;
  return <Nav />;
}

export function App() {
  return (
    <QueryClientProvider client={qc}>
      <I18nProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/*" element={<ProtectedLayout />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}
