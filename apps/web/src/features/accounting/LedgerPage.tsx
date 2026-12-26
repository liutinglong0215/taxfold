import { cents, decimalAmount } from '../../lib/amounts';
import { useReadOnly } from '../../app/useReadOnly';
import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { VoucherTrace } from './TracePanel';
import { Plus } from 'lucide-react';
import { Modal, BTN, errorMessage } from './shared';
import { useAuth } from '../../app/AuthContext';
import { useI18n, type TKey } from '../../i18n';
import { accounting } from '../../lib/api';
import { Card, INPUT, BTN_PRIMARY, TH, TD, num, today, monthStart } from './shared';

const CATEGORIES = ['asset', 'liability', 'equity', 'income', 'expense'];
const catKey = (c: string) => `cat.${c}` as TKey;

export function LedgerPage() {
  const { workspace } = useAuth();
  const { t, lang } = useI18n();
  const readOnly = useReadOnly();
  const qc = useQueryClient();
  const wsId = workspace!.id;
  const [search] = useSearchParams();
  const [voucherTrace, setVoucherTrace] = useState<string | null>(null);
  const [range, setRange] = useState({ start: search.get('start') || monthStart(), end: search.get('end') || today() });
  const [detailId, setDetailId] = useState<string | null>(null);
  const [newAccount, setNewAccount] = useState({ code: '', name: '', category: 'expense' });
  const [error, setError] = useState('');
  const [byAux, setByAux] = useState(false);
  const [showOpening, setShowOpening] = useState(false);

  const validRange = !!range.start && !!range.end && range.start <= range.end;
  const { data: ledger, error: ledgerError } = useQuery({ queryKey: ['ledger', wsId, range, byAux], queryFn: () => accounting.ledger(wsId, { ...range, by_auxiliary: byAux }), enabled: validRange });
  const { data: detail, error: detailError } = useQuery({
    queryKey: ['ledger-detail', wsId, range, detailId], queryFn: () => accounting.ledger(wsId, { ...range, account_id: detailId! }), enabled: !!detailId && validRange,
  });
  const { data: accounts } = useQuery({ queryKey: ['accounts', wsId], queryFn: () => accounting.listAccounts(wsId) });

  const add = useMutation({
    mutationFn: () => accounting.createAccount(wsId, newAccount),
    onSuccess: () => { setNewAccount({ code: '', name: '', category: 'expense' }); setError(''); qc.invalidateQueries({ queryKey: ['accounts', wsId] }); },
    onError: (e: Error) => setError(e.message),
  });

  const detailName = accounts?.find(a => a.id === detailId);

  return (
    <div className="p-8 max-w-5xl">
      <div className="mb-6 flex items-start justify-between gap-4 flex-wrap">
        <div>
        <h1 className="text-xl font-bold">{t('led.title')}</h1>
        <p className="text-sm text-gray-500 mt-1">{t('led.subtitle')}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowOpening(true)} className={BTN}>{t('led.openingBalances')}</button>
          <button onClick={() => setByAux(v => !v)} className={BTN}>{t('led.auxiliary')}</button>
        </div>
      </div>
      {voucherTrace && <VoucherTrace id={voucherTrace} onClose={() => setVoucherTrace(null)} />}
      {error && <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-700 text-sm rounded-lg">{error}</div>}
      {range.start && range.end && !validRange && <p role="alert" className="text-sm text-red-600 mb-4">{lang === 'zh' ? '结束日期不能早于开始日期' : 'End date must not precede start date'}</p>}
      {(ledgerError || detailError) && <p role="alert" className="text-sm text-red-600 mb-4">{errorMessage(detailError || ledgerError, 'Ledger could not be loaded')}</p>}
      {showOpening && <OpeningBalancesModal wsId={wsId} onClose={() => setShowOpening(false)}
        onSaved={() => { setShowOpening(false); qc.invalidateQueries({ queryKey: ['ledger', wsId] }); qc.invalidateQueries({ queryKey: ['balance', wsId] }); }} onError={setError} />}

      <Card className="p-4 mb-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">{t('led.from')}</label>
            <input type="date" value={range.start} onChange={e => setRange(r => ({ ...r, start: e.target.value }))} className={INPUT} />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">{t('led.to')}</label>
            <input type="date" value={range.end} onChange={e => setRange(r => ({ ...r, end: e.target.value }))} className={INPUT} />
          </div>
        </div>
      </Card>

      {detailId ? (
        <Card className="overflow-x-auto">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-800">
            <h2 className="text-sm font-semibold">{t('led.detailTitle')}：{detailName?.code} {detailName?.name}</h2>
            <button onClick={() => setDetailId(null)} className="text-sm text-blue-600">{t('led.back')}</button>
          </div>
          <table className="w-full text-sm">
            <thead className="text-gray-500 border-b border-gray-100 dark:border-gray-800">
              <tr><th className={TH}>{t('acc.date')}</th><th className={TH}>{t('acc.no')}</th><th className={TH}>{t('acc.summary')}</th><th className={`${TH} text-right`}>{t('acc.debit')}</th><th className={`${TH} text-right`}>{t('acc.credit')}</th></tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {detail?.items?.map((l: any) => (
                <tr key={l.line_id}>
                  <td className={TD}>{l.voucher_date}</td><td className={TD}><button className="text-blue-600 underline" onClick={() => setVoucherTrace(l.voucher_id)}>{l.voucher_no}</button></td><td className={TD}>{l.summary}</td>
                  <td className={`${TD} text-right font-mono`}>{num(l.debit) ? l.debit : ''}</td>
                  <td className={`${TD} text-right font-mono`}>{num(l.credit) ? l.credit : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {detail?.items?.length === 0 && <p className="p-6 text-center text-gray-400 text-sm">{t('led.empty')}</p>}
        </Card>
      ) : byAux ? (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-100 dark:border-gray-800 text-gray-500">
              <tr><th className={TH}>{t('acc.code')}</th><th className={TH}>{t('acc.name')}</th><th className={TH}>{t('led.auxName')}</th>
                <th className={`${TH} text-right`}>{t('led.opening')}</th><th className={`${TH} text-right`}>{t('led.periodDebit')}</th>
                <th className={`${TH} text-right`}>{t('led.periodCredit')}</th><th className={`${TH} text-right`}>{t('led.closing')}</th></tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {ledger?.items?.map((r: any, i: number) => (
                <tr key={i}><td className={`${TD} font-mono text-xs text-gray-500`}>{r.account_code}</td><td className={TD}>{r.account_name}</td>
                  <td className={TD}>{r.auxiliary}</td>
                  <td className={`${TD} text-right font-mono`}>{r.opening}</td><td className={`${TD} text-right font-mono`}>{r.debit}</td>
                  <td className={`${TD} text-right font-mono`}>{r.credit}</td><td className={`${TD} text-right font-mono font-medium`}>{r.closing}</td></tr>
              ))}
            </tbody>
          </table>
          {ledger?.items?.length === 0 && <p className="p-6 text-center text-gray-400 text-sm">{t('led.auxEmpty')}</p>}
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-100 dark:border-gray-800 text-gray-500">
              <tr>
                <th className={TH}>{t('acc.code')}</th><th className={TH}>{t('acc.name')}</th><th className={TH}>{t('acc.category')}</th>
                <th className={`${TH} text-right`}>{t('led.opening')}</th><th className={`${TH} text-right`}>{t('led.periodDebit')}</th>
                <th className={`${TH} text-right`}>{t('led.periodCredit')}</th><th className={`${TH} text-right`}>{t('led.closing')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {ledger?.items?.map((r: any) => (
                <tr key={r.account_id} onClick={() => setDetailId(r.account_id)} className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className={TD}><span className="font-mono text-xs">{r.account_code}</span></td>
                  <td className={TD}>{r.account_name}</td>
                  <td className={`${TD} text-gray-500`}>{t(catKey(r.category))}</td>
                  <td className={`${TD} text-right font-mono`}>{r.opening}</td>
                  <td className={`${TD} text-right font-mono`}>{r.debit}</td>
                  <td className={`${TD} text-right font-mono`}>{r.credit}</td>
                  <td className={`${TD} text-right font-mono font-medium`}>{r.closing}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {ledger?.items?.length === 0 && <p className="p-6 text-center text-gray-400 text-sm">{t('led.empty')}</p>}
        </Card>
      )}

      <h2 className="text-base font-semibold mt-8 mb-3">{t('led.accountsTitle')}</h2>
      <div className="flex flex-wrap items-end gap-3 mb-4">
        <div><label className="block text-xs text-gray-500 mb-1">{t('acc.code')}</label>
          <input value={newAccount.code} onChange={e => setNewAccount(a => ({ ...a, code: e.target.value }))} className={INPUT} placeholder="6601" /></div>
        <div><label className="block text-xs text-gray-500 mb-1">{t('acc.name')}</label>
          <input value={newAccount.name} onChange={e => setNewAccount(a => ({ ...a, name: e.target.value }))} className={INPUT} /></div>
        <div><label className="block text-xs text-gray-500 mb-1">{t('acc.category')}</label>
          <select value={newAccount.category} onChange={e => setNewAccount(a => ({ ...a, category: e.target.value }))} className={INPUT}>
            {CATEGORIES.map(c => <option key={c} value={c}>{t(catKey(c))}</option>)}
          </select></div>
        <button onClick={() => add.mutate()} disabled={readOnly || !newAccount.code || !newAccount.name || add.isPending} className={`${BTN_PRIMARY} flex items-center gap-2`}>
          <Plus size={16} />{t('led.addAccount')}
        </button>
      </div>

      {CATEGORIES.map(c => (
        <div key={c} className="mb-4">
          <h3 className="text-sm font-medium text-gray-500 mb-1">{t(catKey(c))}</h3>
          <div className="flex flex-wrap gap-2">
            {accounts?.filter(a => a.category === c).sort((a, b) => a.code.localeCompare(b.code)).map(a => (
              <span key={a.id} className="px-2 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 text-xs">
                <span className="font-mono text-gray-500 mr-2">{a.code}</span>{a.name}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function OpeningBalancesModal({ wsId, onClose, onSaved, onError }: {
  wsId: string; onClose: () => void; onSaved: () => void; onError: (m: string) => void;
}) {
  const { t } = useI18n();
  const readOnly = useReadOnly();
  const [items, setItems] = useState<{ account_code: string; account_name: string; balance: string; direction: string }[] | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    accounting.openingBalances(wsId).then((r: any) =>
      setItems(r.items.map((i: any) => ({ account_code: i.account_code, account_name: i.account_name, balance: i.balance, direction: i.direction }))))
      .catch((e: Error) => { onError(e.message); onClose(); });
  }, [wsId]);

  let debit = 0, credit = 0, valid = true;
  try {
    for (const item of items || []) {
      if (item.direction === 'debit') debit += cents(item.balance || '0');
      else credit += cents(item.balance || '0');
    }
  } catch { valid = false; }
  const balanced = valid && Number.isSafeInteger(debit) && Number.isSafeInteger(credit) && debit === credit;

  const save = async () => {
    setSaving(true);
    try {
      await accounting.setOpeningBalances(wsId, (items || []).map(i => ({ account_code: i.account_code, balance: i.balance || '0' })));
      onSaved();
    } catch (e) { onError(errorMessage(e, 'Save failed')); }
    finally { setSaving(false); }
  };

  return (
    <Modal title={t('led.obTitle')} onClose={onClose} wide>
      <p className="text-xs text-gray-500 mb-3">{t('led.obHint')}</p>
      <table className="w-full text-sm mb-3">
        <thead className="text-gray-500"><tr><th className={TH}>{t('acc.code')}</th><th className={TH}>{t('acc.name')}</th><th className={`${TH} text-right`}>{t('led.opening')}</th></tr></thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
          {(items || []).map(i => (
            <tr key={i.account_code}>
              <td className={`${TD} font-mono text-xs text-gray-500`}>{i.account_code}</td>
              <td className={TD}>{i.account_name}</td>
              <td className={TD}><input inputMode="decimal" value={i.balance} className={`${INPUT} text-right`}
                onChange={e => setItems(ls => ls!.map(x => x.account_code === i.account_code ? { ...x, balance: e.target.value } : x))} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex items-center justify-between text-sm gap-3 flex-wrap">
        <span>{t('led.obDebitTotal')} <strong className="font-mono">{decimalAmount(debit)}</strong>
          <span className="ml-4">{t('led.obCreditTotal')} <strong className="font-mono">{decimalAmount(credit)}</strong></span>
          <span className={`ml-4 ${balanced ? 'text-green-600' : 'text-red-600'}`}>{balanced ? t('vou.balanced') : t('vou.unbalanced')}</span></span>
        <div className="flex gap-2">
          <button onClick={onClose} className={BTN}>{t('common.cancel')}</button>
          <button onClick={save} disabled={readOnly || !items || !balanced || saving} className={BTN_PRIMARY}>{t('common.save')}</button>
        </div>
      </div>
    </Modal>
  );
}
