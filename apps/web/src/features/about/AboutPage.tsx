import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useI18n, type TKey } from '../../i18n';
import { releases, currentVersion, type Release, isBetaVersion } from '../../app/releaseNotes';
import { betaUpdatesEnabled, setBetaUpdatesEnabled } from '../../app/updatePrefs';
import { auth, license, update as updateApi } from '../../lib/api';
import { LicenseSummary } from '../license/LicensePage';
import { Card, BTN, errorMessage } from '../accounting/shared';
import { BTN_PRIMARY } from '../accounting/shared';
import { RefreshCw, Download } from 'lucide-react';
import wechatSupportQr from '../../assets/wechat-support.jpg';
import wechatDonationQr from '../../assets/wechat-donation.jpg';

const buildVersion = import.meta.env.VITE_APP_VERSION || currentVersion;
const betaBuild = isBetaVersion(buildVersion);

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
      <p className="text-sm text-gray-500 mt-1 flex items-center gap-2">{t('about.version')} v{buildVersion}{betaBuild && <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300 text-[11px] font-medium">Beta</span>}</p>

      <UpdateCard />
      <h2 className="text-base font-semibold mt-6 mb-3">{t('about.licenseTitle')}</h2>
      <Card className="p-5">
        {licenseQuery.data?.valid ? <LicenseSummary status={licenseQuery.data} /> : <p className="text-sm text-gray-500">{t('license.missing')}</p>}
      </Card>
      <Card className="p-5 mt-3">
        <p className="text-sm text-gray-600 dark:text-gray-300">{t('license.contact')}</p>
        <div className="mt-4 grid grid-cols-2 gap-4 max-w-md">
          <div className="text-center">
            <div className="h-72 flex items-center justify-center rounded-lg border border-gray-200 bg-white dark:border-gray-800">
              <img src={wechatSupportQr} alt={t('contact.support')} className="max-h-full max-w-full object-contain" />
            </div>
            <p className="mt-2 text-xs text-gray-500">{t('contact.support')}</p>
          </div>
          <div className="text-center">
            <div className="h-72 flex items-center justify-center rounded-lg border border-gray-200 bg-white dark:border-gray-800">
              <img src={wechatDonationQr} alt={t('contact.donation')} className="max-h-full max-w-full object-contain" />
            </div>
            <p className="mt-2 text-xs text-gray-500">{t('contact.donation')}</p>
          </div>
        </div>
      </Card>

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
            <span className="text-xs text-gray-500">{r.date}</span>{r.beta && <span className="px-2 py-0.5 rounded-full text-xs bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300">Beta</span>}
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
        <p className="text-sm text-gray-500 mb-3 flex items-center gap-2">Taxfold v{release.version} · {release.date}{release.beta && <span className="px-2 py-0.5 rounded-full text-xs bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300">Beta</span>}</p>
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
function UpdateCard() {
  const { t, tf } = useI18n();
  const [checking, setChecking] = useState(false);
  const [beta, setBeta] = useState(betaUpdatesEnabled);
  const [progress, setProgress] = useState<{ percent: number; ready?: boolean; error?: string } | null>(null);
  const updater = (window as any).taxfoldUpdate as
    | { downloadAndInstall: (beta: boolean) => Promise<{ started: boolean; error?: string }>; onProgress: (cb: (e: any) => void) => () => void }
    | undefined;
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['update-check'], queryFn: () => updateApi.check(false, beta), retry: false, refetchOnWindowFocus: false,
    staleTime: 6 * 60 * 60 * 1000, refetchInterval: 6 * 60 * 60 * 1000,
  });
  const checkNow = async () => {
    setChecking(true);
    try { qc.setQueryData(['update-check'], await updateApi.check(true, beta)); } catch {} finally { setChecking(false); }
  };
  const toggleBeta = async (checked: boolean) => {
    setBeta(checked); setBetaUpdatesEnabled(checked); setChecking(true);
    try { qc.setQueryData(['update-check'], await updateApi.check(true, checked)); } catch {} finally { setChecking(false); }
  };
  const install = async () => {
    if (!data?.has_update) return;
    if (!updater) {
      // Running outside the desktop app (development in a browser): fall back to the release page.
      window.open(data.page_url, '_blank');
      return;
    }
    const off = updater.onProgress(setProgress);
    setProgress({ percent: 0 });
    try {
      const r = await updater.downloadAndInstall(beta);
      if (!r.started) { setProgress({ percent: 0, error: r.error }); off(); }
      // On success the main process restarts the app into the installer; no further action here.
    } catch (e) {
      setProgress({ percent: 0, error: e instanceof Error ? e.message : String(e) });
      off();
    }
  };
  const checked = data && data.checked_at ? new Date(data.checked_at).toLocaleString() : '';
  return (
    <Card className="p-5 mt-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h2 className="text-base font-semibold">{t('upd.title')}</h2>
        <button onClick={checkNow} disabled={checking} className={`${BTN} flex items-center gap-2`}>
          <RefreshCw size={14} className={checking ? 'animate-spin' : ''} />{checking ? t('upd.checking') : t('upd.checkNow')}
        </button>
      </div>
      <p className="text-xs text-gray-500 mt-1 mb-3">{t('upd.autoHint')}</p>
      <label className='flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300 mb-3'><input type='checkbox' checked={beta} onChange={e => toggleBeta(e.target.checked)} /><span>{t('upd.beta')}</span></label>
      {data && !data.ok && <p className="text-sm text-red-600 mb-2">{t('upd.failed')}</p>}
      {data?.ok && (
        <div className={`text-sm rounded-lg p-3 mb-3 ${data.has_update ? 'bg-amber-50 text-amber-800 dark:bg-amber-900/20 dark:text-amber-200' : 'bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-200'}`}>
          {data.has_update ? tf('upd.available', { v: data.latest || '' }) : t('upd.upToDate')}{data.has_update && data.latest && isBetaVersion(data.latest) && <span className="ml-2 px-2 py-0.5 rounded-full text-xs bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200">Beta</span>}
          <span className="ml-3 font-mono text-xs">{t('upd.current')} {data.current} · {t('upd.latest')} {data.latest}</span>
        </div>
      )}
      {data?.has_update && (
        <>
          {data.notes && (
            <div className="mb-3">
              <div className="text-xs text-gray-500 mb-1">{t('upd.notes')}</div>
              <pre className="text-xs whitespace-pre-wrap font-sans text-gray-600 dark:text-gray-400 max-h-40 overflow-y-auto">{data.notes}</pre>
            </div>
          )}
          <button onClick={install} disabled={!!progress && !progress.error}
            className={`${BTN_PRIMARY} flex items-center gap-2 disabled:opacity-70`}>
            <Download size={14} className={progress && !progress.error && !progress.ready ? 'animate-pulse' : ''} />
            {progress?.ready ? t('upd.ready') : progress && !progress.error ? tf('upd.downloading', { pct: progress.percent }) : t('upd.install')}
          </button>
          {progress?.error && <p className="text-sm text-red-600 mt-2">{tf('upd.installFailed', { msg: progress.error })}</p>}
          {progress && !progress.error && !progress.ready && (
            <div className="mt-3 h-1.5 rounded bg-gray-200 dark:bg-gray-700 overflow-hidden">
              <div className="h-full bg-blue-600 transition-all" style={{ width: `${progress.percent}%` }} />
            </div>
          )}
        </>
      )}
      <p className="text-xs text-gray-400 mt-3">{data ? tf('upd.lastChecked', { time: checked }) : t('upd.never')}</p>
    </Card>
  );
}
