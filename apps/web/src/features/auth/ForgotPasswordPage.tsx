import { useState } from 'react';
import { Link } from 'react-router-dom';
import { auth } from '../../lib/api';
import { useI18n } from '../../i18n';
import { LangSwitch } from '../../app/LangSwitch';
import { INPUT, BTN, BTN_PRIMARY, errorMessage } from '../accounting/shared';
import { loadRememberedEmail, saveRemembered } from './remember';

type Method = 'reset_code' | 'license' | 'official';
const METHODS: Method[] = ['reset_code', 'license', 'official'];

export function ForgotPasswordPage() {
  const { t } = useI18n();
  const [step, setStep] = useState<'email' | 'verify' | 'done'>('email');
  const [email, setEmail] = useState(loadRememberedEmail);
  const [accountCode, setAccountCode] = useState('');
  const [hasResetCode, setHasResetCode] = useState(false);
  const [method, setMethod] = useState<Method>('reset_code');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const lookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      const res = await auth.lookupPassword(email.trim());
      setAccountCode(res.account_code);
      setHasResetCode(res.has_reset_code);
      setMethod(res.has_reset_code ? 'reset_code' : 'license');
      setStep('verify');
    } catch (err) {
      setError(errorMessage(err, t('auth.lookupFailed')));
    } finally {
      setBusy(false);
    }
  };

  const reset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) { setError(t('auth.passwordMismatch')); return; }
    setError(''); setBusy(true);
    try {
      await auth.resetPassword(email.trim(), method, code.trim(), password);
      await saveRemembered('', null);
      setStep('done');
    } catch (err) {
      setError(errorMessage(err, t('auth.resetFailed')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 px-4 relative">
      <div className="absolute top-4 right-4"><LangSwitch /></div>
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <span className="text-2xl font-bold text-blue-600">Taxfold</span>
          <p className="text-sm text-gray-500 mt-1">{t('auth.forgotTitle')}</p>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
          {step === 'done' ? (
            <div className="text-center py-6">
              <div className="text-green-500 text-4xl mb-3">✓</div>
              <p className="font-medium">{t('auth.resetDone')}</p>
              <p className="text-sm text-gray-500 mt-2">{t('auth.resetDoneHint')}</p>
              <Link to="/login" className={`${BTN_PRIMARY} inline-block mt-5`}>{t('auth.backToLogin')}</Link>
            </div>
          ) : (
            <form onSubmit={step === 'email' ? lookup : reset} className="space-y-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">{t('auth.forgotHint')}</p>
              {error && <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 text-sm rounded-lg">{error}</div>}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('auth.email')}</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} required disabled={step === 'verify'} className={INPUT} />
              </div>

              {step === 'verify' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('auth.resetMethod')}</label>
                    <div className="space-y-2">
                      {METHODS.filter(m => m !== 'reset_code' || hasResetCode).map(m => (
                        <label key={m} className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
                          <input type="radio" name="method" checked={method === m} onChange={() => { setMethod(m); setCode(''); setError(''); }} className="w-4 h-4 text-blue-600" />
                          {t(`auth.method.${m}`)}
                        </label>
                      ))}
                    </div>
                  </div>
                  <input value={code} onChange={e => { setCode(e.target.value); setError(''); }} required spellCheck={false}
                    placeholder={t(`auth.codePlaceholder.${method}`)} className={`${INPUT} font-mono text-xs`} />
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('auth.newPassword')}</label>
                    <input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={8} autoComplete="new-password" className={INPUT} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('auth.confirmPassword')}</label>
                    <input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} required autoComplete="new-password" className={INPUT} />
                  </div>
                </>
              )}

              <div className="flex justify-end gap-2">
                {step === 'verify' && <button type="button" onClick={() => { setStep('email'); setError(''); }} className={BTN}>{t('common.back')}</button>}
                <button type="submit" disabled={busy} className={BTN_PRIMARY}>{busy ? t('auth.resetting') : step === 'email' ? t('auth.next') : t('auth.resetBtn')}</button>
              </div>
            </form>
          )}

          {step === 'verify' && (
            <div className="mt-5 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg text-sm">
              <p className="text-gray-600 dark:text-gray-400 mb-2">{t('auth.accountCodeHint')}</p>
              <div className="flex items-center justify-between gap-3">
                <span className="text-gray-500">{t('auth.accountCode')}</span>
                <span className="font-mono font-semibold tracking-wider">{accountCode}</span>
              </div>
            </div>
          )}
          {step !== 'done' && (
            <p className="text-center text-sm text-gray-500 mt-4">
              <Link to="/login" className="text-blue-600 hover:underline">{t('auth.backToLogin')}</Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
