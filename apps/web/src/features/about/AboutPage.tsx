import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useI18n, type TKey } from '../../i18n';
import { releases, currentVersion, type Release } from '../../app/releaseNotes';
import { auth, license } from '../../lib/api';
import { LicenseSummary } from '../license/LicensePage';
import { Card, BTN, errorMessage } from '../accounting/shared';

const buildVersion = import.meta.env.VITE_APP_VERSION || currentVersion;

const FEATURES: { name: TKey; desc: TKey }[] = [
  { name: 'about.n1', desc: 'about.f1' },
  { name: 'about.n2', desc: 'about.f2' },
  { name: 'about.n3', desc: 'about.f3' },
];

export function AboutPage() {
  const { t, lang } = useI18n();
  const licenseQuery = useQuery({ queryKey: ['license'], queryFn: license.status, retry: false });
  return (
    <div className="p-8 max-w-3xl">
      <h1 className="text-xl font-bold">{t('about.title')}</h1>
      <p className="text-sm text-gray-500 mt-1">{t('about.version')} v{buildVersion}</p>

      <h2 className="text-base font-semibold mt-6 mb-3">{t('about.licenseTitle')}</h2>
      <Card className="p-5">
        {licenseQuery.data?.valid ? <LicenseSummary status={licenseQuery.data} /> : <p className="text-sm text-gray-500">{t('license.missing')}</p>}
      </Card>
      <p className="text-sm text-gray-500 mt-3">{t('license.contact')}</p>

      <h2 className="text-base font-semibold mt-6 mb-3">{t('auth.resetCodeTitle')}</h2>
      <ResetCodeCard />

      <h2 className="text-base font-semibold mt-6 mb-3">{t('about.featuresTitle')}</h2>
      <Card className="p-5">
        <dl className="text-sm space-y-3">
          {FEATURES.map(f => (
            <div key={f.name} className="flex gap-3">
              <dt className="font-medium shrink-0 w-20">{t(f.name)}</dt>
              <dd className="text-gray-600 dark:text-gray-400">{t(f.desc)}</dd>
            </div>
          ))}
        </dl>
      </Card>
      <p className="text-xs text-amber-700 dark:text-amber-400 mt-3">{t('about.disclaimer')}</p>
      <p className="text-xs text-gray-500 mt-1">{t('about.dataLocation')}：%APPDATA%\Taxfold\data</p>

      <h2 className="text-base font-semibold mt-8 mb-3">{t('about.changelogTitle')}</h2>
      {releases.map(r => (
        <div key={r.version} className="mb-5">
          <div className="flex items-baseline gap-3 mb-1">
            <span className="font-semibold">v{r.version}</span>
            <span className="text-xs text-gray-500">{r.date}</span>
            {r.version === buildVersion && (
              <span className="px-2 py-0.5 rounded-full text-xs bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400">{t('about.current')}</span>
            )}
          </div>
          <ul className="text-sm text-gray-600 dark:text-gray-400 space-y-1 list-disc pl-5">
            {r.changes.map((c, i) => <li key={i}>{lang === 'zh' ? c.zh : c.en}</li>)}
          </ul>
        </div>
      ))}
    </div>
  );
}

function ResetCodeCard() {
  const { t } = useI18n();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const show = async () => {
    if (code && !confirm(t('auth.regenerateConfirm'))) return;
    setError('');
    try {
      setCode((await auth.resetCode()).code);
    } catch (e) {
      setError(errorMessage(e, t('auth.resetFailed')));
    }
  };
  return (
    <Card className="p-5">
      <p className="text-sm text-gray-600 dark:text-gray-400">{t('auth.resetCodeAbout')}</p>
      {code && <div className="mt-3 font-mono text-2xl font-bold tracking-widest">{code}</div>}
      {error && <div className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</div>}
      <div className="mt-3">
        <button onClick={show} className={BTN}>{code ? t('auth.newResetCode') : t('auth.showResetCode')}</button>
      </div>
    </Card>
  );
}

export function WhatsNewDialog({ release, onClose }: { release: Release; onClose: () => void }) {
  const { t, lang } = useI18n();
  const [open, setOpen] = useState(true);
  if (!open) return null;
  const close = () => { setOpen(false); onClose(); };
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4" onClick={close}>
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 w-full max-w-lg p-6 shadow-xl" onClick={e => e.stopPropagation()}>
        <h2 className="text-base font-semibold mb-1">{t('about.whatsNewTitle')}</h2>
        <p className="text-sm text-gray-500 mb-3">Taxfold v{release.version} · {release.date}</p>
        <ul className="text-sm space-y-2 list-disc pl-5 mb-5">
          {release.changes.map((c, i) => <li key={i}>{lang === 'zh' ? c.zh : c.en}</li>)}
        </ul>
        <div className="flex justify-end">
          <button onClick={close} className="px-4 py-2 text-sm rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium">{t('common.close')}</button>
        </div>
      </div>
    </div>
  );
}
