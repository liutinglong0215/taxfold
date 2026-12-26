import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../app/AuthContext';
import { dashboard, type DashboardPeriod } from '../../lib/api';
import { useI18n, tStatus, fmtDate } from '../../i18n';
import { CheckCircle, AlertTriangle, Database, GitMerge, TrendingUp, CircleDollarSign, Undo2, Percent } from 'lucide-react';

type Period = DashboardPeriod;
const PERIODS: { key: Period; label: 'dash.period.month' | 'dash.period.quarter' | 'dash.period.year'; prev: 'dash.prev.month' | 'dash.prev.quarter' | 'dash.prev.year' }[] = [
  { key: 'month', label: 'dash.period.month', prev: 'dash.prev.month' },
  { key: 'quarter', label: 'dash.period.quarter', prev: 'dash.prev.quarter' },
  { key: 'year', label: 'dash.period.year', prev: 'dash.prev.year' },
];

const CARD = 'bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl';
const CHIP = {
  blue: 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400',
  green: 'bg-green-50 text-green-600 dark:bg-green-900/20 dark:text-green-400',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400',
  red: 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400',
};

function StatCard({ label, value, icon: Icon, color = 'blue', foot }: { label: string; value?: React.ReactNode; icon: any; color?: keyof typeof CHIP; foot?: React.ReactNode }) {
  return (
    <div className={`${CARD} p-5`}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-gray-500 dark:text-gray-400">{label}</span>
        <span className={`p-2 rounded-lg ${CHIP[color]}`}><Icon size={16} /></span>
      </div>
      <div className="text-2xl font-bold">{value ?? '—'}</div>
      {foot && <div className="text-xs text-gray-400 mt-1">{foot}</div>}
    </div>
  );
}

const UP = 'text-green-600 dark:text-green-400';
const DOWN = 'text-red-600 dark:text-red-400';

export function DashboardPage() {
  const { workspace } = useAuth();
  const { t, tf, lang } = useI18n();
  const [period, setPeriod] = useState<Period>('month');
  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard', workspace?.id, period],
    queryFn: () => dashboard.get(workspace!.id, period),
    enabled: !!workspace,
  });

  if (isLoading) return <div className="p-8 text-gray-400">{t('dash.loading')}</div>;
  if (error) return <div className="p-8 text-red-500">{t('dash.loadFailed')} {(error as Error).message}</div>;
  if (!data) return <div className="p-8 text-gray-400">{t('dash.noData')}</div>;

  const d = data as any;
  const a = d.accounting;
  const matchRate = (d.match_rate * 100).toFixed(1);
  const locale = lang === 'zh' ? 'zh-CN' : 'en-US';
  const amount = (v: unknown) => Number(v ?? 0).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const money = (v: unknown) => <>{amount(v)} <small className="text-sm font-medium text-gray-400">{t('dash.unit')}</small></>;
  const pct = (v: unknown) => (v === null || v === undefined ? null : Number(v).toFixed(1));
  const current = PERIODS.find((p) => p.key === period)!;
  const monthLabel = (m: string) => new Date(`${m}-01T00:00:00`).toLocaleDateString(locale, { month: 'short' });

  const change = pct(a.income_change_pct);
  const incomeFoot = change === null ? null : (
    <>{tf('dash.vsPrev', { prev: t(current.prev) })} <span className={Number(change) >= 0 ? UP : DOWN}>{Number(change) >= 0 ? '▲' : '▼'} {Math.abs(Number(change)).toFixed(1)}%</span></>
  );
  const margin = pct(a.profit_margin_pct);
  const refundPct = pct(a.refund_pct);
  const refundFoot = refundPct === null ? tf('dash.refundCount', { count: a.refund_count })
    : `${tf('dash.refundCount', { count: a.refund_count })} · ${tf('dash.refundPct', { pct: refundPct })}`;

  const trend = (a.trend ?? []) as { month: string; income_total: string; net_profit: string }[];
  const trendMax = Math.max(0, ...trend.map((m) => Math.max(Number(m.income_total), Math.abs(Number(m.net_profit)))));
  const bar = (v: number) => (trendMax > 0 ? (Math.abs(v) / trendMax) * 120 : 0);
  const expenseMax = Math.max(0, ...a.expenses.map((e: any) => Number(e.amount)));

  return (
    <div className="p-8 max-w-5xl">
      {!a.has_vouchers && <div className="mb-5 text-sm p-4 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-800 dark:text-blue-200">
        <Link to="/start" className="underline">{lang === 'zh' ? '首次使用：体验全年示例账套，或建立我的账套' : 'Get started: explore a full-year demo or create your workspace'}</Link>
      </div>}
      <div className="flex items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold">{t('dash.title')}</h1>
          <Link to="/reports?tab=periods" className="inline-block mt-2 text-sm text-blue-600 underline">{lang === 'zh' ? '月末检查 →' : 'Month-end review →'}</Link>
          <p className="text-sm text-gray-500 mt-1">{workspace?.name}</p>
        </div>
        <div className="flex rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-1" role="group" aria-label={t('dash.period')}>
          {PERIODS.map((p) => (
            <button key={p.key} onClick={() => setPeriod(p.key)}
              className={`px-4 py-1.5 text-sm rounded-md ${p.key === period ? 'bg-blue-600 text-white font-medium' : 'text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800'}`}>
              {t(p.label)}
            </button>
          ))}
        </div>
      </div>

      <h2 className="text-sm font-semibold mb-3">{t('dash.recon')}</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard label={t('dash.datasets')} value={d.total_datasets} icon={Database} color="blue" />
        <StatCard label={t('dash.jobs')} value={d.total_jobs} icon={GitMerge} color="blue" />
        <StatCard label={t('dash.matched')} value={d.matched_records} icon={CheckCircle} color="green" />
        <StatCard label={t('dash.pending')} value={d.pending_review} icon={AlertTriangle} color="amber" />
      </div>

      <div className="flex items-baseline gap-3 mb-3">
        <h2 className="text-sm font-semibold">{t('dash.biz')}</h2>
        {a.has_vouchers && (
          <span className="text-xs text-gray-400">{tf('dash.bizRange', { start: fmtDate(a.start), end: fmtDate(a.end) })}</span>
        )}
      </div>

      {!a.has_vouchers ? (
        <div className={`${CARD} p-8 text-center text-sm text-gray-400 mb-8`}>{t('dash.noVouchers')}</div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <StatCard label={t('dash.income')} value={money(a.income_total)} icon={TrendingUp} color="blue" foot={incomeFoot} />
            <StatCard label={t('dash.netProfit')} value={money(a.net_profit)} icon={CircleDollarSign} color="green"
              foot={margin === null ? undefined : tf('dash.profitMargin', { pct: margin })} />
            <StatCard label={t('dash.refund')} value={money(a.refund_amount)} icon={Undo2} color="red"
              foot={refundFoot} />
            <StatCard label={t('dash.tax')} value={a.tax ? money(a.tax.amount) : undefined} icon={Percent} color="amber"
              foot={a.tax ? tf('dash.taxFoot', { start: fmtDate(a.tax.period_start), end: fmtDate(a.tax.period_end), rule: a.tax.rule_name }) : t('dash.taxNone')} />
          </div>

          <div className="grid md:grid-cols-5 gap-4">
            <div className={`${CARD} p-5 md:col-span-3`}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold">{t('dash.trend')}</h3>
                <div className="flex gap-4 text-xs text-gray-500">
                  <span><i className="inline-block w-2.5 h-2.5 rounded-sm bg-blue-500 mr-1.5 align-middle" />{t('dash.income')}</span>
                  <span><i className="inline-block w-2.5 h-2.5 rounded-sm bg-green-500 mr-1.5 align-middle" />{t('dash.netProfit')}</span>
                </div>
              </div>
              <div className="flex items-end gap-3">
                {trend.map((m) => {
                  const income = Number(m.income_total);
                  const profit = Number(m.net_profit);
                  return (
                    <div key={m.month} className="flex-1 flex flex-col items-center gap-2">
                      <div className="h-[120px] flex items-end gap-1">
                        <div className="w-5 rounded-t bg-blue-500" style={{ height: bar(income) }} title={amount(m.income_total)} />
                        {profit >= 0
                          ? <div className="w-5 rounded-t bg-green-500" style={{ height: bar(profit) }} title={amount(m.net_profit)} />
                          : <div className="w-5" />}
                      </div>
                      <div className="h-8 flex items-start gap-1">
                        {profit < 0 && <div className="w-5 rounded-b bg-red-400" style={{ height: bar(profit) }} title={amount(m.net_profit)} />}
                      </div>
                      <span className="text-xs text-gray-400">{monthLabel(m.month)}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className={`${CARD} p-5 md:col-span-2`}>
              <h3 className="text-sm font-semibold mb-1">{t('dash.expenses')}</h3>
              <p className="text-xs text-gray-400 mb-3">{t('dash.expenseShare')}</p>
              {a.expenses.length === 0 ? (
                <p className="text-sm text-gray-400 py-8 text-center">{t('dash.expenseNone')}</p>
              ) : (
                a.expenses.map((e: any) => (
                  <div key={e.code} className="grid grid-cols-[6.5rem_1fr_5.5rem] items-center gap-3 my-3">
                    <span className="text-sm text-gray-500 truncate" title={e.name}>{e.name}</span>
                    <div className="h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                      <div className="h-full rounded-full bg-blue-500" style={{ width: `${expenseMax > 0 ? (Number(e.amount) / expenseMax) * 100 : 0}%` }} />
                    </div>
                    <span className="text-sm text-right">{amount(e.amount)}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className={`${CARD} mt-4 grid grid-cols-2 md:grid-cols-5 divide-y md:divide-y-0 md:divide-x divide-gray-100 dark:divide-gray-800 overflow-hidden`}>
            {a.balances.map((b: any) => (
              <div key={b.code} className="p-4">
                <div className="text-xs text-gray-500">{b.name}</div>
                <div className="text-lg font-semibold mt-1">{amount(b.amount)}</div>
              </div>
            ))}
            <div className="p-4">
              <div className="text-xs text-gray-500">{t('dash.vouchers')}</div>
              <div className="text-lg font-semibold mt-1">{a.voucher_count} <span className="text-xs font-normal text-gray-400">{t('dash.voucherUnit')}</span></div>
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-2 mb-8">{t('dash.refundDef')}</p>
        </>
      )}

      {d.total_processed > 0 && (
        <div className={`${CARD} p-5 mb-8`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">{t('dash.matchRate')}</span>
            <span className="text-lg font-bold text-green-600">{matchRate}%</span>
          </div>
          <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-2">
            <div className="bg-green-500 rounded-full h-2 transition-all" style={{ width: `${matchRate}%` }} />
          </div>
          <p className="text-xs text-gray-400 mt-2">
            {tf('dash.matchSummary', { matched: d.matched_records, total: d.total_processed })}
          </p>
          <p className="text-xs text-gray-400">{t('dash.matchDef')}</p>
        </div>
      )}

      {d.recent_jobs?.length > 0 && (
        <div className={`${CARD} p-5`}>
          <h2 className="text-sm font-semibold mb-4">{t('dash.recentJobs')}</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b border-gray-100 dark:border-gray-800">
                <th className="pb-2 font-medium">{t('common.name')}</th>
                <th className="pb-2 font-medium">{t('common.status')}</th>
                <th className="pb-2 font-medium">{t('common.created')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {d.recent_jobs.map((j: any) => (
                <tr key={j.id}>
                  <td className="py-2 font-medium">{j.name}</td>
                  <td className="py-2">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      j.status === 'completed' ? 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400' :
                      j.status === 'failed' ? 'bg-red-50 text-red-700' :
                      j.status === 'completed_with_warnings' ? 'bg-amber-50 text-amber-700' :
                      'bg-gray-100 text-gray-600'
                    }`}>{tStatus(j.status)}</span>
                  </td>
                  <td className="py-2 text-gray-500">{fmtDate(j.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {d.total_jobs === 0 && (
        <div className="text-center py-16 text-gray-400">
          <GitMerge size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">{t('dash.noJobs')}</p>
          <p className="text-sm mt-1">{t('dash.noJobsHint')}</p>
        </div>
      )}
    </div>
  );
}
