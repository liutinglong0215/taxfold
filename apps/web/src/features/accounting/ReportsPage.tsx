import { useReadOnly } from '../../app/useReadOnly';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../app/AuthContext';
import { useI18n, type TKey } from '../../i18n';
import { accounting } from '../../lib/api';
import { Card, INPUT, TD, TH, BTN_PRIMARY, errorMessage, today } from './shared';

type Row = { code: string; name: string; amount: string };

function Rows({ title, rows, total }: { title: string; rows: Row[]; total: string }) {
  return (
    <div className="mb-6">
      <h3 className="text-sm font-semibold mb-2">{title}</h3>
      <table className="w-full text-sm">
        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
          {rows.map(r => (
            <tr key={r.code}><td className={`${TD} font-mono text-xs text-gray-500 w-20`}>{r.code}</td><td className={TD}>{r.name}</td><td className={`${TD} text-right font-mono`}>{r.amount}</td></tr>
          ))}
          <tr className="font-semibold border-t border-gray-200 dark:border-gray-700"><td className={TD}></td><td className={TD}>{title}</td><td className={`${TD} text-right font-mono`}>{total}</td></tr>
        </tbody>
      </table>
    </div>
  );
}

export function ReportsPage() {
  const { workspace } = useAuth();
  const { t, tf } = useI18n();
  const readOnly = useReadOnly();
  const wsId = workspace!.id;
  const [tab, setTab] = useState<'income' | 'balance' | 'cash' | 'periods'>('income');
  const [start, setStart] = useState(`${today().slice(0, 7)}-01`);
  const [end, setEnd] = useState(today());
  const [asOf, setAsOf] = useState(today());
  const qc = useQueryClient();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [transfer, setTransfer] = useState(false);
  const [closing, setClosing] = useState(false);

  const income = useQuery({ queryKey: ['income', wsId, start, end], queryFn: () => accounting.incomeStatement(wsId, start, end), enabled: tab === 'income' });
  const balance = useQuery({ queryKey: ['balance', wsId, asOf], queryFn: () => accounting.balanceSheet(wsId, asOf), enabled: tab === 'balance' });
  const cash = useQuery({ queryKey: ['cash-flow', wsId, start, end], queryFn: () => accounting.cashFlow(wsId, start, end), enabled: tab === 'cash' });
  const periods = useQuery({ queryKey: ['periods', wsId], queryFn: () => accounting.periods(wsId), enabled: tab === 'periods' });
  const tabCls = (on: boolean) => `px-4 py-2 text-sm rounded-lg ${on ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'}`;
  const FLOW_KEY = (k: string) => `rep.${k}` as TKey;

  const runClosing = async () => {
    setClosing(true); setError(''); setNotice('');
    try {
      const r = await accounting.closingEntries(wsId, start, end, transfer);
      setNotice(tf('rep.ceDone', { n: r.vouchers.length }));
      qc.invalidateQueries({ queryKey: ['ledger', wsId] }); qc.invalidateQueries({ queryKey: ['balance', wsId] });
    } catch (e) { setError(errorMessage(e, 'Closing failed')); }
    finally { setClosing(false); }
  };

  const closePeriod = async (period: string) => {
    if (!confirm(tf('rep.closeConfirm', { period }))) return;
    try { await accounting.closePeriod(wsId, period); qc.invalidateQueries({ queryKey: ['periods', wsId] }); }
    catch (e) { setError(errorMessage(e, 'Close failed')); }
  };

  const reopenPeriod = async (period: string) => {
    if (!confirm(tf('rep.reopenConfirm', { period }))) return;
    try { await accounting.reopenPeriod(wsId, period); qc.invalidateQueries({ queryKey: ['periods', wsId] }); }
    catch (e) { setError(errorMessage(e, 'Reopen failed')); }
  };

  return (
    <div className="p-8 max-w-5xl">
      <div className="mb-6">
        <h1 className="text-xl font-bold">{t('rep.title')}</h1>
        <div className="flex gap-2 mt-3">
          <button className={tabCls(tab === 'income')} onClick={() => setTab('income')}>{t('rep.income')}</button>
          <button className={tabCls(tab === 'balance')} onClick={() => setTab('balance')}>{t('rep.balance')}</button>
          <button className={tabCls(tab === 'cash')} onClick={() => setTab('cash')}>{t('rep.cashFlow')}</button>
          <button className={tabCls(tab === 'periods')} onClick={() => setTab('periods')}>{t('rep.periods')}</button>
        </div>
      </div>
      {error && <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-700 text-sm rounded-lg">{error}</div>}
      {notice && <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/20 text-green-700 text-sm rounded-lg">{notice}</div>}

      {tab === 'income' && (
        <Card className="p-5">
          <div className="flex flex-wrap gap-3 mb-5">
            <div><label className="block text-xs text-gray-500 mb-1">{t('led.from')}</label>
              <input type="date" value={start} onChange={e => setStart(e.target.value)} className={INPUT} /></div>
            <div><label className="block text-xs text-gray-500 mb-1">{t('led.to')}</label>
              <input type="date" value={end} onChange={e => setEnd(e.target.value)} className={INPUT} /></div>
          </div>
          {income.data && (<>
            <Rows title={t('cat.income')} rows={income.data.groups.income} total={income.data.income_total} />
            <Rows title={t('cat.expense')} rows={income.data.groups.expense} total={income.data.expense_total} />
            <table className="w-full text-sm">
              <tbody>
                <tr><td className={TD}>{t('rep.incomeTotal')}</td><td className={`${TD} text-right font-mono`}>{income.data.income_total}</td></tr>
                <tr><td className={TD}>{t('rep.expenseTotal')}</td><td className={`${TD} text-right font-mono`}>{income.data.expense_total}</td></tr>
                <tr className="font-semibold border-t border-gray-200 dark:border-gray-700"><td className={TD}>{t('rep.netProfit')}</td><td className={`${TD} text-right font-mono`}>{income.data.net_profit}</td></tr>
              </tbody>
            </table>
          </>)}
        </Card>
      )}

      {tab === 'balance' && (
        <Card className="p-5">
          <div className="mb-5">
            <label className="block text-xs text-gray-500 mb-1">{t('rep.asOf')}</label>
            <input type="date" value={asOf} onChange={e => setAsOf(e.target.value)} className={INPUT} />
          </div>
          {balance.data && (<>
            <Rows title={t('rep.assets')} rows={balance.data.groups.asset} total={balance.data.totals.asset} />
            <Rows title={t('rep.liabilities')} rows={balance.data.groups.liability} total={balance.data.totals.liability} />
            <Rows title={t('rep.equity')} rows={balance.data.groups.equity} total={balance.data.totals.equity} />
            <p className={`text-sm ${balance.data.balanced ? 'text-green-600' : 'text-red-600'}`}>
              {balance.data.balanced ? t('rep.balancedOk') : t('rep.balancedBad')}
            </p>
          </>)}
        </Card>
      )}

      {tab === 'cash' && (
        <Card className="p-5">
          <div className="flex flex-wrap gap-3 mb-5">
            <div><label className="block text-xs text-gray-500 mb-1">{t('led.from')}</label>
              <input type="date" value={start} onChange={e => setStart(e.target.value)} className={INPUT} /></div>
            <div><label className="block text-xs text-gray-500 mb-1">{t('led.to')}</label>
              <input type="date" value={end} onChange={e => setEnd(e.target.value)} className={INPUT} /></div>
          </div>
          {cash.data && (<>
            <table className="w-full text-sm mb-5">
              <thead className="text-gray-500 border-b border-gray-100 dark:border-gray-800">
                <tr><th className={TH}></th><th className={`${TH} text-right`}>{t('rep.inflow')}</th><th className={`${TH} text-right`}>{t('rep.outflow')}</th><th className={`${TH} text-right`}>{t('rep.netChange')}</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {(['operating', 'investing', 'financing'] as const).map(k => (
                  <tr key={k}><td className={TD}>{t(FLOW_KEY(k))}</td>
                    <td className={`${TD} text-right font-mono`}>{cash.data.flows[k].inflow}</td>
                    <td className={`${TD} text-right font-mono`}>{cash.data.flows[k].outflow}</td>
                    <td className={`${TD} text-right font-mono`}>{cash.data.flows[k].net}</td></tr>
                ))}
              </tbody>
            </table>
            <table className="w-full text-sm">
              <tbody>
                <tr><td className={TD}>{t('rep.cashOpening')}</td><td className={`${TD} text-right font-mono`}>{cash.data.opening}</td></tr>
                <tr className="font-semibold border-t border-gray-200 dark:border-gray-700"><td className={TD}>{t('rep.cashClosing')}</td><td className={`${TD} text-right font-mono`}>{cash.data.closing}</td></tr>
              </tbody>
            </table>
          </>)}
        </Card>
      )}

      {tab === 'periods' && (
        <>
          <Card className="p-5 mb-4">
            <h3 className="text-sm font-semibold mb-2">{t('rep.closingEntries')}</h3>
            <div className="flex flex-wrap items-end gap-3 mb-3">
              <div><label className="block text-xs text-gray-500 mb-1">{t('led.from')}</label>
                <input type="date" value={start} onChange={e => setStart(e.target.value)} className={INPUT} /></div>
              <div><label className="block text-xs text-gray-500 mb-1">{t('led.to')}</label>
                <input type="date" value={end} onChange={e => setEnd(e.target.value)} className={INPUT} /></div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={transfer} onChange={e => setTransfer(e.target.checked)} />{t('rep.ceTransfer')}</label>
              <button onClick={runClosing} disabled={readOnly || closing} className={BTN_PRIMARY}>{t('rep.ceRun')}</button>
            </div>
          </Card>
          <Card className="overflow-hidden">
            <table className="w-full text-sm">
              <thead className="text-gray-500 border-b border-gray-100 dark:border-gray-800">
                <tr><th className={TH}>{t('ast.period')}</th><th className={TH}>{t('common.status')}</th><th className={TH}>{t('common.actions')}</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {periods.data?.months?.map((m: any) => (
                  <tr key={m.period}>
                    <td className={`${TD} font-mono`}>{m.period} <span className="text-xs text-gray-500 ml-2">{tf('rep.voucherCount', { n: m.vouchers })}</span></td>
                    <td className={TD}>{m.is_closed ? <span className="px-2 py-0.5 rounded-full text-xs bg-green-50 text-green-700">{t('rep.closed')}</span> : <span className="px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-600">{t('rep.open')}</span>}</td>
                    <td className={TD}>
                      {m.is_closed
                        ? <button disabled={readOnly} onClick={() => reopenPeriod(m.period)} className="text-sm text-blue-600">{t('rep.reopen')}</button>
                        : <button disabled={readOnly} onClick={() => closePeriod(m.period)} className="text-sm text-blue-600">{t('rep.close')}</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {periods.data?.months?.length === 0 && <p className="p-6 text-center text-gray-400 text-sm">{t('rep.noMonths')}</p>}
          </Card>
        </>
      )}
    </div>
  );
}
