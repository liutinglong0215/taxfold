import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Upload, Trash2 } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useI18n } from '../../i18n';
import { maintenance } from '../../lib/api';
import { Card, BTN, errorMessage } from './shared';

const mb = (bytes: number) => (bytes / 1024 / 1024).toFixed(2) + ' MB';

export function DataPage() {
  const { workspace } = useAuth();
  const { t, tf } = useI18n();
  const qc = useQueryClient();
  const wsId = workspace!.id;
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const { data: storage, refetch } = useQuery({ queryKey: ['storage', wsId], queryFn: () => maintenance.storage(wsId) });

  const backup = async () => {
    setBusy(true); setError('');
    try {
      const blob = await maintenance.backup(wsId);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `taxfold-backup-${new Date().toISOString().slice(0, 10)}.zip`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (e) { setError(errorMessage(e, 'Backup failed')); }
    finally { setBusy(false); }
  };

  const restore = async (file: File) => {
    if (!confirm(t('dat.restoreConfirm'))) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await maintenance.restore(wsId, file);
      setNotice(t('dat.restored'));
      qc.invalidateQueries();
      refetch();
    } catch (e) { setError(errorMessage(e, 'Restore failed')); }
    finally { setBusy(false); }
  };

  const clean = async () => {
    setBusy(true); setError('');
    try {
      const r = await maintenance.cleanUploads(wsId);
      setNotice(tf('dat.cleaned', { n: r.removed }));
      refetch();
    } catch (e) { setError(errorMessage(e, 'Clean failed')); }
    finally { setBusy(false); }
  };

  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-6">
        <h1 className="text-xl font-bold">{t('dat.title')}</h1>
        <p className="text-sm text-gray-500 mt-1">{t('dat.subtitle')}</p>
      </div>
      {error && <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-700 text-sm rounded-lg">{error}</div>}
      {notice && <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/20 text-green-700 text-sm rounded-lg">{notice}</div>}
      <p className="mb-4 text-xs text-gray-500">{t('dat.ownerOnly')}</p>

      <Card className="p-5 mb-4">
        <h2 className="text-base font-semibold mb-1">{t('dat.backup')}</h2>
        <p className="text-sm text-gray-500 mb-3">{t('dat.backupHint')}</p>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={backup} disabled={busy} className={`${BTN} flex items-center gap-2`}><Download size={16} />{t('dat.backup')}</button>
          <label className={`${BTN} flex items-center gap-2 cursor-pointer`}>
            <Upload size={16} />{t('dat.restore')}
            <input type="file" accept=".zip" className="hidden" disabled={busy}
              onChange={e => { const f = e.target.files?.[0]; if (f) restore(f); e.target.value = ''; }} />
          </label>
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="text-base font-semibold mb-3">{t('dat.storage')}</h2>
        <div className="grid grid-cols-2 gap-4 text-sm mb-4">
          <div className="rounded-lg bg-gray-50 dark:bg-gray-800 p-3">
            <div className="text-xs text-gray-500">{t('dat.uploads')}</div>
            <div className="font-mono text-lg">{storage ? mb(storage.upload_bytes) : '…'}</div>
          </div>
          <div className="rounded-lg bg-gray-50 dark:bg-gray-800 p-3">
            <div className="text-xs text-gray-500">{t('dat.dbSize')}</div>
            <div className="font-mono text-lg">{storage ? mb(storage.db_bytes) : '…'}</div>
          </div>
        </div>
        <p className="text-sm text-gray-500 mb-3">{t('dat.cleanHint')}</p>
        <button onClick={clean} disabled={busy || !storage?.upload_bytes} className={`${BTN} flex items-center gap-2`}><Trash2 size={16} />{t('dat.clean')}</button>
      </Card>
    </div>
  );
}
