import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../app/AuthContext';
import { useI18n } from '../../i18n';
import { accounting } from '../../lib/api';
import { Card, INPUT, TD, today } from './shared';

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
  const { t } = useI18n();
  const wsId = workspace!.id;
  const [tab, setTab] = useState<'income' | 'balance'>('income');
  const [start, setStart] = useState(`${today().slice(0, 7)}-01`);
  const [end, setEnd] = useState(today());
  const [asOf, setAsOf] = useState(today());

  const income = useQuery({ queryKey: ['income', wsId, start, end], queryFn: () => accounting.incomeStatement(wsId, start, end), enabled: tab === 'income' });
  const balance = useQuery({ queryKey: ['balance', wsId, asOf], queryFn: () => accounting.balanceSheet(wsId, asOf), enabled: tab === 'balance' });
  const tabCls = (on: boolean) => `px-4 py-2 text-sm rounded-lg ${on ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'}`;

  return (
    <div className="p-8 max-w-5xl">
      <div className="mb-6">
        <h1 className="text-xl font-bold">{t('rep.title')}</h1>
        <div className="flex gap-2 mt-3">
          <button className={tabCls(tab === 'income')} onClick={() => setTab('income')}>{t('rep.income')}</button>
          <button className={tabCls(tab === 'balance')} onClick={() => setTab('balance')}>{t('rep.balance')}</button>
        </div>
      </div>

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
    </div>
  );
}
