import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../app/AuthContext';
import { useI18n } from '../../i18n';
import { LangSwitch } from '../../app/LangSwitch';
import { loadRememberedEmail, loadRememberedPassword, saveRemembered } from './remember';
import { SESSION_NOTICE_KEY } from '../../lib/session';

const CHECKBOX = 'w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500';

export function LoginPage() {
  const { login } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [email, setEmail] = useState(loadRememberedEmail);
  const [password, setPassword] = useState('');
  const [rememberAccount, setRememberAccount] = useState(() => !!loadRememberedEmail());
  const [rememberPassword, setRememberPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [expired] = useState(() => sessionStorage.getItem(SESSION_NOTICE_KEY)==='expired');

  useEffect(() => {
    loadRememberedPassword().then(saved => {
      if (saved) {
        setPassword(saved);
        setRememberPassword(true);
      }
    });
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      await login(email, password);
      await saveRemembered(rememberAccount || rememberPassword ? email : '', rememberPassword ? password : null);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || t('auth.loginFailed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 px-4 relative">
      <div className="absolute top-4 right-4"><LangSwitch /></div>
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <span className="text-2xl font-bold text-blue-600">Taxfold</span>
          <p className="text-sm text-gray-500 mt-1">{t('auth.tagline')}</p>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
          <h1 className="text-lg font-semibold mb-4">{t('auth.login')}</h1>
          {expired&&<p role="status" className="mb-4 p-3 bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-200 text-sm rounded-lg">{t('auth.sessionExpired')}</p>}
          {error && <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 text-sm rounded-lg">{error}</div>}
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('auth.email')}</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('auth.password')}</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="flex items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-1.5 text-gray-600 dark:text-gray-400 cursor-pointer">
                  <input type="checkbox" checked={rememberAccount}
                    onChange={e => { setRememberAccount(e.target.checked); if (!e.target.checked) setRememberPassword(false); }} className={CHECKBOX} />
                  {t('auth.rememberAccount')}
                </label>
                <label className="flex items-center gap-1.5 text-gray-600 dark:text-gray-400 cursor-pointer">
                  <input type="checkbox" checked={rememberPassword}
                    onChange={e => { setRememberPassword(e.target.checked); if (e.target.checked) setRememberAccount(true); }} className={CHECKBOX} />
                  {t('auth.rememberPassword')}
                </label>
              </div>
              <Link to="/forgot-password" className="text-blue-600 hover:underline whitespace-nowrap">{t('auth.forgot')}</Link>
            </div>
            {rememberPassword && <p className="text-xs text-gray-400">{t('auth.rememberPasswordHint')}</p>}
            <button type="submit" disabled={loading}
              className="w-full py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg text-sm font-medium transition-colors">
              {loading ? t('auth.signingIn') : t('auth.login')}
            </button>
          </form>
          <p className="text-center text-sm text-gray-500 mt-4">
            {t('auth.noAccount')} <Link to="/register" className="text-blue-600 hover:underline">{t('auth.register')}</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
