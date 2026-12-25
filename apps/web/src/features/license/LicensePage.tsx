import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../app/AuthContext';
import { useI18n } from '../../i18n';
import { license, type LicenseStatus } from '../../lib/api';
import { INPUT, BTN_PRIMARY, errorMessage } from '../accounting/shared';
import { CommercialTerms } from './CommercialTerms';

function MachineCode({ status }: { status: LicenseStatus }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(status.machine_code || ''); setCopied(true); } catch {}
  };
  return (
    <div className="mb-4 bg-gray-50 dark:bg-gray-800 rounded-lg p-3">
      <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">{t('license.machineHint')}</p>
      {status.machine_code ? (
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-gray-500">{t('license.machineCode')}</span>
          <span className="flex items-center gap-3">
            <span className="font-mono text-lg font-bold tracking-widest">{status.machine_code}</span>
            <button onClick={copy} className="text-sm text-blue-600 hover:underline">{copied ? t('auth.copied') : t('auth.copyCode')}</button>
          </span>
        </div>
      ) : (
        <p className="text-sm text-red-600 dark:text-red-400">{t('license.machineUnavailable')}</p>
      )}
    </div>
  );
}

export function LicensePage({ status }: { status: LicenseStatus }) {
  const { logout, refreshWorkspaces } = useAuth();
  const { t } = useI18n();
  const qc = useQueryClient();
  const [key, setKey] = useState('');
  const [error, setError] = useState('');

  const activate = useMutation({
    mutationFn: () => license.activate(key.trim()),
    onSuccess: async (res) => {
      if (res.valid) {
        await refreshWorkspaces();
        qc.invalidateQueries({ queryKey: ['license'] });
      } else {
        setError(licenseMessage(res.code, res.message, t));
      }
    },
    onError: (e: Error) => setError(errorMessage(e, 'Activation failed')),
  });

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 px-4">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <span className="text-2xl font-bold text-blue-600">Taxfold</span>
          <p className="text-sm text-gray-500 mt-1">{t('license.subtitle')}</p>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
          <h1 className="text-lg font-semibold mb-2">{t('license.title')}</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">{t('license.hint')}</p>
          {(error || !status.valid) && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 text-sm rounded-lg">
              {error || licenseMessage(status.code, status.message, t)}
            </div>
          )}
          <MachineCode status={status} />
          <input
            value={key}
            onChange={e => { setKey(e.target.value); setError(''); }}
            placeholder={t('license.placeholder')}
            spellCheck={false}
            className={`${INPUT} font-mono text-xs`}
          />
          <button
            onClick={() => activate.mutate()}
            disabled={!key.trim() || activate.isPending}
            className={`${BTN_PRIMARY} w-full mt-4`}
          >
            {activate.isPending ? t('license.activating') : t('license.activate')}
          </button>
        </div>
        <div className="flex items-center justify-between mt-4 text-sm">
          <button onClick={logout} className="text-gray-500 hover:underline">{t('nav.logout')}</button>
        </div>
        <div className="mt-5"><CommercialTerms /></div>
      </div>
    </div>
  );
}

function licenseMessage(code: string | undefined, fallback: string | undefined, t: (k: 'license.missing' | 'license.invalid' | 'license.expired' | 'license.clock' | 'license.trialExpired' | 'license.wrongMachine' | 'license.unknown') => string) {
  switch (code) {
    case 'LICENSE_MISSING': return t('license.missing');
    case 'LICENSE_INVALID': return t('license.invalid');
    case 'LICENSE_EXPIRED': return t('license.expired');
    case 'LICENSE_CLOCK': return t('license.clock');
    case 'LICENSE_TRIAL_EXPIRED': return t('license.trialExpired');
    case 'LICENSE_WRONG_MACHINE': return t('license.wrongMachine');
    default: return fallback || t('license.unknown');
  }
}

export function LicenseSummary({ status }: { status: LicenseStatus }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [key, setKey] = useState('');
  const [error, setError] = useState('');
  const deactivate = useMutation({
    mutationFn: () => license.deactivate(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['license'] }),
  });
  const activate = useMutation({
    mutationFn: () => license.activate(key.trim()),
    onSuccess: (res) => {
      if (res.valid) {
        setKey('');
        qc.invalidateQueries({ queryKey: ['license'] });
      } else {
        setError(licenseMessage(res.code, res.message, t));
      }
    },
    onError: (e: Error) => setError(errorMessage(e, 'Activation failed')),
  });
  const expiring = status.days_left != null && status.days_left <= 30;
  return (
    <div className="text-sm">
      <MachineCode status={status} />
      <div>{!status.valid ? t('readonly.title') : status.trial ? t('license.trial') : `${t('license.licensee')}：${status.licensee}`}</div>
      {!status.valid && <p className="mt-2 text-amber-700 dark:text-amber-300">{t('readonly.message')}</p>}
      {status.valid && <div className={expiring ? 'text-amber-600' : ''}>
        {t('license.expires')}：{status.expires || t('license.permanent')}
        {status.days_left != null && `（${t('license.daysLeft')} ${status.days_left}）`}
      </div>}
      {status.trial || !status.valid ? (
        <div className="mt-3">
          <p className="text-gray-500 dark:text-gray-400 mb-2">{t('license.activateFromTrial')}</p>
          {error && <div className="mb-2 text-red-600 dark:text-red-400">{error}</div>}
          <div className="flex gap-2">
            <input
              value={key}
              onChange={e => { setKey(e.target.value); setError(''); }}
              placeholder={t('license.placeholder')}
              spellCheck={false}
              className={`${INPUT} font-mono text-xs`}
            />
            <button
              onClick={() => activate.mutate()}
              disabled={!key.trim() || activate.isPending}
              className={`${BTN_PRIMARY} shrink-0`}
            >
              {activate.isPending ? t('license.activating') : t('license.activate')}
            </button>
          </div>
        </div>
      ) : (
        <button onClick={() => { if (confirm(t('license.deactivateConfirm'))) deactivate.mutate(); }} className="text-xs text-gray-400 hover:text-red-500 mt-1">
          {t('license.deactivate')}
        </button>
      )}
    </div>
  );
}
