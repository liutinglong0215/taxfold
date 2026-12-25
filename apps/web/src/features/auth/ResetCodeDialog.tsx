import { useState } from 'react';
import { useI18n } from '../../i18n';
import { BTN_PRIMARY } from '../accounting/shared';

export function ResetCodeDialog({ code, text, onClose }: { code: string; text: string; onClose: () => void }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setCopied(true); } catch {}
  };
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4" onClick={onClose}>
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 w-full max-w-md p-6 shadow-xl" onClick={e => e.stopPropagation()}>
        <h2 className="text-base font-semibold mb-2">{t('auth.resetCodeTitle')}</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400">{text}</p>
        <div className="mt-4 flex items-center justify-between gap-3 bg-gray-50 dark:bg-gray-800 rounded-lg px-4 py-3">
          <span className="font-mono text-2xl font-bold tracking-widest">{code}</span>
          <button onClick={copy} className="text-sm text-blue-600 hover:underline shrink-0">{copied ? t('auth.copied') : t('auth.copyCode')}</button>
        </div>
        <p className="text-xs text-gray-400 mt-3">{t('auth.resetCodeAbout')}</p>
        <div className="flex justify-end mt-5">
          <button onClick={onClose} className={BTN_PRIMARY}>{t('common.close')}</button>
        </div>
      </div>
    </div>
  );
}
