import { Link } from 'react-router-dom';
import { useReadOnly } from '../../app/useReadOnly';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useI18n } from '../../i18n';
import { accounting } from '../../lib/api';
import { Modal, Card, INPUT, BTN, BTN_PRIMARY, TH, TD, errorMessage, today, monthStart } from './shared';

export function InvoicesPage() {
  const { workspace } = useAuth();
  const { t, tf } = useI18n();
  const readOnly = useReadOnly();
  const qc = useQueryClient();
  const wsId = workspace!.id;
  const [search] = useSearchParams();
  const [range, setRange] = useState({ start: search.get('start') || monthStart(), end: search.get('end') || today() });
  const [showNew, setShowNew] = useState(false);
  const [error, setError] = useState('');
  const refresh = () => { qc.invalidateQueries({ queryKey: ['invoices', wsId] }); qc.invalidateQueries({ queryKey: ['invoice-summary', wsId] }); };

  const list = useQuery({ queryKey: ['invoices', wsId, range], queryFn: () => accounting.listInvoices(wsId, range) });
  const summary = useQuery({ queryKey: ['invoice-summary', wsId, range], queryFn: () => accounting.invoiceSummary(wsId, range.start, range.end) });

  const remove = async (id: string) => {
    if (!confirm(t('inv.deleteConfirm'))) return;
    try { await accounting.deleteInvoice(wsId, id); refresh(); }
    catch (e) { setError(errorMessage(e, 'Delete failed')); }
  };

  const check = summary.data?.check;
  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold">{t('inv.title')}</h1><Link className="text-sm text-blue-600 underline" to="/operations?tab=documents">上传原件与识别复核</Link>
          <p className="text-sm text-gray-500 mt-1">{t('inv.subtitle')}</p>
        </div>
        <button disabled={readOnly} onClick={() => setShowNew(true)} className={`${BTN_PRIMARY} flex items-center gap-2`}><Plus size={16} />{t('inv.new')}</button>
      </div>
      {error && <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-700 text-sm rounded-lg">{error}</div>}

      <Card className="p-4 mb-4 flex flex-wrap items-end gap-3">
        <div><label className="block text-xs text-gray-500 mb-1">{t('led.from')}</label>
          <input type="date" value={range.start} onChange={e => setRange(r => ({ ...r, start: e.target.value }))} className={INPUT} /></div>
        <div><label className="block text-xs text-gray-500 mb-1">{t('led.to')}</label>
          <input type="date" value={range.end} onChange={e => setRange(r => ({ ...r, end: e.target.value }))} className={INPUT} /></div>
        {summary.data && (
          <div className="text-sm text-gray-600 dark:text-gray-300 ml-auto">
            {t('inv.sales')} <strong className="font-mono">{summary.data.summary.sales.total}</strong>
            <span className="ml-4">{t('inv.purchase')} <strong className="font-mono">{summary.data.summary.purchase.total}</strong></span>
          </div>
        )}
      </Card>

      {summary.data && (
        <div className={`mb-4 p-3 text-sm rounded-lg border ${!check ? 'bg-gray-50 dark:bg-gray-900 text-gray-500' : check.matches ? 'bg-green-50 dark:bg-green-900/20 text-green-700 border-green-100' : 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 border-amber-100'}`}>
            {check && <span>{check.basis_label} · </span>}
            {check
            ? (check.matches ? tf('inv.checkOk', { amount: check.sales_invoiced })
              : tf('inv.checkDiff', { invoiced: check.sales_invoiced, base: check.taxable_base, diff: check.difference }) + ` (${check.rule_name})`)
            : t('inv.noCalc')}
        </div>
      )}

      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-gray-500 border-b border-gray-100 dark:border-gray-800">
            <tr><th className={TH}>{t('inv.date')}</th><th className={TH}>{t('inv.no')}</th><th className={TH}>{t('inv.kind')}</th><th className={TH}>{t('inv.counterpart')}</th>
              <th className={`${TH} text-right`}>{t('inv.amount')}</th><th className={`${TH} text-right`}>{t('inv.tax')}</th><th className={`${TH} text-right`}>{t('inv.total')}</th><th className={TH}></th></tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {list.data?.items?.map((i: any) => (
              <tr key={i.id}>
                <td className={TD}>{i.invoice_date}</td><td className={`${TD} font-mono`}>{i.invoice_no}</td>
                <td className={TD}>{i.kind === 'sales' ? t('inv.sales') : t('inv.purchase')}</td><td className={TD}>{i.counterpart_name || ''}</td>
                <td className={`${TD} text-right font-mono`}>{i.amount}</td><td className={`${TD} text-right font-mono`}>{i.tax_amount}</td><td className={`${TD} text-right font-mono font-medium`}>{i.total}</td>
                <td className={TD}><button disabled={readOnly} onClick={() => remove(i.id)} className="p-1.5 hover:bg-red-50 dark:hover:bg-red-900/20 rounded text-red-500" title={t('common.delete')}><Trash2 size={14} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.data && list.data.items.length === 0 && <p className="p-8 text-center text-gray-400 text-sm">{t('inv.empty')}</p>}
      </Card>

      {showNew && <InvoiceForm wsId={wsId} onClose={() => setShowNew(false)} onSaved={() => { setShowNew(false); refresh(); }} onError={setError} />}
    </div>
  );
}

function InvoiceForm({ wsId, onClose, onSaved, onError }: { wsId: string; onClose: () => void; onSaved: () => void; onError: (m: string) => void }) {
  const { t } = useI18n();
  const readOnly = useReadOnly();
  const [f, setF] = useState({ invoice_no: '', kind: 'sales', counterpart_name: '', invoice_date: today(), amount: '', tax_amount: '' });
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF(x => ({ ...x, [k]: e.target.value }));
  const save = async () => {
    setSaving(true);
    try { await accounting.createInvoice(wsId, f); onSaved(); }
    catch (e) { onError(errorMessage(e, 'Save failed')); }
    finally { setSaving(false); }
  };
  return (
    <Modal title={t('inv.new')} onClose={onClose}>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="block text-xs text-gray-500 mb-1">{t('inv.no')}</label><input value={f.invoice_no} onChange={set('invoice_no')} className={INPUT} /></div>
        <div><label className="block text-xs text-gray-500 mb-1">{t('inv.kind')}</label>
          <select value={f.kind} onChange={set('kind')} className={INPUT}><option value="sales">{t('inv.sales')}</option><option value="purchase">{t('inv.purchase')}</option></select></div>
        <div><label className="block text-xs text-gray-500 mb-1">{t('inv.counterpart')}</label><input value={f.counterpart_name} onChange={set('counterpart_name')} className={INPUT} /></div>
        <div><label className="block text-xs text-gray-500 mb-1">{t('inv.date')}</label><input type="date" value={f.invoice_date} onChange={set('invoice_date')} className={INPUT} /></div>
        <div><label className="block text-xs text-gray-500 mb-1">{t('inv.amount')}</label><input inputMode="decimal" value={f.amount} onChange={set('amount')} className={INPUT} /></div>
        <div><label className="block text-xs text-gray-500 mb-1">{t('inv.tax')}</label><input inputMode="decimal" value={f.tax_amount} onChange={set('tax_amount')} className={INPUT} /></div>
      </div>
      <div className="flex justify-end gap-2 mt-5">
        <button onClick={onClose} className={BTN}>{t('common.cancel')}</button>
        <button onClick={save} disabled={readOnly || saving || !f.invoice_no || !(parseFloat(f.amount) >= 0)} className={BTN_PRIMARY}>{t('common.save')}</button>
      </div>
    </Modal>
  );
}
