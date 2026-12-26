import { Link } from 'react-router-dom';
import { useReadOnly } from '../../app/useReadOnly';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ReportTracePanel } from './TracePanel';
import { MonthEndReview } from './MonthEndReview';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../app/AuthContext';
import { useI18n, type TKey } from '../../i18n';
import { accounting, type ReportTraceRequest } from '../../lib/api';
import { Card, INPUT, TD, TH, BTN_PRIMARY, errorMessage, today } from './shared';

type Row = { code: string; name: string; amount: string };

function Rows({ title, rows, total, onTrace }: { title: string; rows: Row[]; total: string; onTrace: (code: string, title: string) => void }) {
  return (
    <div className="mb-6">
      <h3 className="text-sm font-semibold mb-2">{title}</h3>
      <table className="w-full text-sm">
        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
          {rows.map(r => (
            <tr key={r.code}><td className={`${TD} font-mono text-xs text-gray-500 w-20`}>{r.code}</td><td className={TD}>{r.name}</td><td className={`${TD} text-right font-mono`}><button className="text-blue-600 underline underline-offset-4" onClick={() => onTrace(r.code, r.name)}>{r.amount}</button></td></tr>
          ))}
          <tr className="font-semibold border-t border-gray-200 dark:border-gray-700"><td className={TD}></td><td className={TD}>{title}</td><td className={`${TD} text-right font-mono`}>{total}</td></tr>
        </tbody>
      </table>
    </div>
  );
}

export function ReportsPage() {
  const { workspace } = useAuth();
  const { t, tf, lang } = useI18n();
  const zh = lang === 'zh';
  const [search] = useSearchParams();
  const [trace, setTrace] = useState<{ request: ReportTraceRequest; title: string } | null>(null);
  const readOnly = useReadOnly();
  const wsId = workspace!.id;
  const [tab, setTab] = useState<'income' | 'balance' | 'cash' | 'periods'>(() => { const tab = search.get('tab'); return tab === 'balance' || tab === 'cash' || tab === 'periods' ? tab : 'income'; });
  const [start, setStart] = useState(search.get('start') || `${today().slice(0, 7)}-01`);
  const [end, setEnd] = useState(search.get('end') || today());
  const [asOf, setAsOf] = useState(search.get('end') || today());
  const qc = useQueryClient();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [transfer, setTransfer] = useState(false);
  const [closing, setClosing] = useState(false);

  const income = useQuery({ queryKey: ['income', wsId, start, end], queryFn: () => accounting.incomeStatement(wsId, start, end), enabled: tab === 'income' && !!start && !!end && start <= end });
  const balance = useQuery({ queryKey: ['balance', wsId, asOf], queryFn: () => accounting.balanceSheet(wsId, asOf), enabled: tab === 'balance' });
  const cash = useQuery({ queryKey: ['cash-flow', wsId, start, end], queryFn: () => accounting.cashFlow(wsId, start, end), enabled: tab === 'cash' && !!start && !!end && start <= end });
  const periods = useQuery({ queryKey: ['periods', wsId], queryFn: () => accounting.periods(wsId), enabled: tab === 'periods' });
  const tabCls = (on: boolean) => `px-4 py-2 text-sm rounded-lg ${on ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'}`;
  const FLOW_KEY = (k: string) => `rep.${k}` as TKey;

  const openTrace = (report: ReportTraceRequest['report'], code: string, title: string, direction?: string) => {
    setTrace({ title, request: { report, code, start, end: report === 'balance' ? asOf : end, direction } });
  };
  const runClosing = async () => {
    setClosing(true); setError(''); setNotice('');
    try {
      const r = await accounting.closingEntries(wsId, start, end, transfer);
      setNotice(tf('rep.ceDone', { n: r.vouchers.length }));
      qc.invalidateQueries({ queryKey: ['ledger', wsId] }); qc.invalidateQueries({ queryKey: ['balance', wsId] }); qc.invalidateQueries({ queryKey: ['month-end-review', wsId] });
    } catch (e) { setError(errorMessage(e, 'Closing failed')); }
    finally { setClosing(false); }
  };

  const closePeriod = async (period: string) => {
    if (!confirm(tf('rep.closeConfirm', { period }))) return;
    try { await accounting.closePeriod(wsId, period); qc.invalidateQueries({ queryKey: ['periods', wsId] }); qc.invalidateQueries({ queryKey: ['month-end-review', wsId] }); }
    catch (e) { setError(errorMessage(e, 'Close failed')); }
  };

  const reopenPeriod = async (period: string) => {
    if (!confirm(tf('rep.reopenConfirm', { period }))) return;
    try { await accounting.reopenPeriod(wsId, period); qc.invalidateQueries({ queryKey: ['periods', wsId] }); qc.invalidateQueries({ queryKey: ['month-end-review', wsId] }); }
    catch (e) { setError(errorMessage(e, 'Reopen failed')); }
  };

  return (
    <div className="p-8 max-w-5xl">
      <div className="mb-6">
        <h1 className="text-xl font-bold">{t('rep.title')}</h1><Link className="text-sm text-blue-600 underline" to="/operations?tab=analysis">期间对比、试算平衡与打印</Link>
        <div className="flex flex-wrap gap-2 mt-3">
          <button className={tabCls(tab === 'income')} onClick={() => setTab('income')}>{t('rep.income')}</button>
          <button className={tabCls(tab === 'balance')} onClick={() => setTab('balance')}>{t('rep.balance')}</button>
          <button className={tabCls(tab === 'cash')} onClick={() => setTab('cash')}>{t('rep.cashFlow')}</button>
          <button className={tabCls(tab === 'periods')} onClick={() => setTab('periods')}>{t('rep.periods')}</button>
        </div>
      </div>
      {start && end && start > end && <p role="alert" className="text-sm text-red-600 mb-4">{zh ? '结束日期不能早于开始日期' : 'End date must not precede start date'}</p>}
      {(income.error || balance.error || cash.error || periods.error) && <p role="alert" className="text-sm text-red-600 mb-4">{errorMessage(income.error || balance.error || cash.error || periods.error, zh ? '读取失败，请重试' : 'Unable to load reports')}</p>}
      {error && <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-700 text-sm rounded-lg">{error}</div>}
      {notice && <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/20 text-green-700 text-sm rounded-lg">{notice}</div>}

      <p className="text-xs text-gray-500 mb-4">{zh ? '点击蓝色金额查看取数明细，再点击凭证号核对分录与来源。' : 'Select a blue amount to inspect its entries, then a voucher number to review the source.'}</p>
      {trace && <ReportTracePanel request={trace.request} title={trace.title} onClose={() => setTrace(null)} />}
      {tab === 'income' && (
        <Card className="p-5">
          <div className="flex flex-wrap gap-3 mb-5">
            <div><label className="block text-xs text-gray-500 mb-1">{t('led.from')}</label>
              <input type="date" value={start} onChange={e => setStart(e.target.value)} className={INPUT} /></div>
            <div><label className="block text-xs text-gray-500 mb-1">{t('led.to')}</label>
              <input type="date" value={end} onChange={e => setEnd(e.target.value)} className={INPUT} /></div>
          </div>
          {income.data && (<>
            <Rows title={t('cat.income')} rows={income.data.groups.income} onTrace={(code, title) => openTrace('income', code, title)} total={income.data.income_total} />
            <Rows title={t('cat.expense')} rows={income.data.groups.expense} onTrace={(code, title) => openTrace('income', code, title)} total={income.data.expense_total} />
            <table className="w-full text-sm">
              <tbody>
                <tr><td className={TD}>{t('rep.incomeTotal')}</td><td className={`${TD} text-right font-mono`}><button className="text-blue-600 underline" onClick={() => openTrace('income', 'income-total', t('rep.incomeTotal'))}>{income.data.income_total}</button></td></tr>
                <tr><td className={TD}>{t('rep.expenseTotal')}</td><td className={`${TD} text-right font-mono`}><button className="text-blue-600 underline" onClick={() => openTrace('income', 'expense-total', t('rep.expenseTotal'))}>{income.data.expense_total}</button></td></tr>
                <tr className="font-semibold border-t border-gray-200 dark:border-gray-700"><td className={TD}>{t('rep.netProfit')}</td><td className={`${TD} text-right font-mono`}><button className="text-blue-600 underline" onClick={() => openTrace('income', 'net-profit', t('rep.netProfit'))}>{income.data.net_profit}</button></td></tr>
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
            <Rows title={t('rep.assets')} rows={balance.data.groups.asset} onTrace={(code, title) => openTrace('balance', code, title)} total={balance.data.totals.asset} />
            <Rows title={t('rep.liabilities')} rows={balance.data.groups.liability} onTrace={(code, title) => openTrace('balance', code, title)} total={balance.data.totals.liability} />
            <Rows title={t('rep.equity')} rows={balance.data.groups.equity} onTrace={(code, title) => openTrace('balance', code, title)} total={balance.data.totals.equity} />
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
                    <td className={`${TD} text-right font-mono`}><button className="text-blue-600 underline" onClick={() => openTrace('cash', k, t(FLOW_KEY(k)), 'inflow')}>{cash.data.flows[k].inflow}</button></td>
                    <td className={`${TD} text-right font-mono`}><button className="text-blue-600 underline" onClick={() => openTrace('cash', k, t(FLOW_KEY(k)), 'outflow')}>{cash.data.flows[k].outflow}</button></td>
                    <td className={`${TD} text-right font-mono`}><button className="text-blue-600 underline" onClick={() => openTrace('cash', k, t(FLOW_KEY(k)), 'net')}>{cash.data.flows[k].net}</button></td></tr>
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
          <MonthEndReview />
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
          <Card className="overflow-x-auto">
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
