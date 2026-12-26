import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../app/AuthContext';
import { useI18n } from '../../i18n';
import { workflow } from '../../lib/api';
import { Card, BTN, INPUT, errorMessage, today } from './shared';

export function MonthEndReview() {
  const { workspace } = useAuth();
  const { lang } = useI18n();
  const zh = lang === 'zh';
  const [search] = useSearchParams();
  const [period, setPeriod] = useState((search.get('start') || today()).slice(0, 7));
  const query = useQuery({ queryKey: ['month-end-review', workspace!.id, period], queryFn: () => workflow.periodReview(workspace!.id, period), enabled: /^\d{4}-\d{2}$/.test(period) });
  return <Card className="p-5 mb-5">
    <div className="flex flex-wrap items-end gap-3 justify-between">
      <div><h2 className="font-semibold">{zh ? '月末检查' : 'Month-end review'}</h2><p className="text-xs text-gray-500 mt-1">{zh ? '先复核异常，再计提、结转与结账。检查本身不会修改账务。' : 'Review issues before depreciation, transfers and closing. Checks do not change accounting records.'}</p></div>
      <div className="flex gap-2"><label className="text-xs"><span className="sr-only">{zh ? '检查月份' : 'Review month'}</span><input aria-label={zh ? '检查月份' : 'Review month'} type="month" className={INPUT} value={period} onChange={e => setPeriod(e.target.value)} /></label><button className={BTN} disabled={query.isFetching || !period} onClick={() => query.refetch()}>{zh ? '重新检查' : 'Refresh'}</button></div>
    </div>
    {query.isPending && <p className="text-sm mt-4">{zh ? '正在检查…' : 'Checking…'}</p>}
    {query.error && <p role="alert" className="text-red-600 text-sm mt-4">{errorMessage(query.error, 'Review failed')}</p>}
    {query.data && <>
      <p className="text-sm mt-4">{query.data.period} · {query.data.voucher_count} {zh ? '张凭证' : 'vouchers'} · {query.data.is_closed ? (zh ? '已结账' : 'Closed') : (zh ? '未结账' : 'Open')}</p>
      <p className={`text-sm my-3 ${query.data.can_close ? 'text-green-700' : 'text-red-600'}`}>{query.data.can_close ? (zh ? '当前结账阻断项：0；仍需完成下方业务复核。' : 'No blocking checks; complete the business review below.') : (zh ? '存在结账阻断项，请先处理。' : 'Resolve blocking items before closing.')}</p>
      <ul className="space-y-2">{query.data.issues.map((issue, index) => <li key={issue.code + index} className={`p-3 rounded text-sm ${issue.blocking ? 'bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200' : 'bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200'}`}><span className="font-semibold mr-2">{issue.blocking ? (zh ? '需处理' : 'Blocked') : (zh ? '待复核' : 'Review')}</span>{issue.message}<Link to={`${issue.path}${issue.path.includes('?') ? '&' : '?'}start=${query.data!.start}&end=${query.data!.end}`} className="ml-3 underline">{zh ? '查看处理' : 'Open'}</Link></li>)}</ul>
      <details className="text-xs text-gray-500 mt-4"><summary className="cursor-pointer">{zh ? '本次自动检查范围' : 'Automated checks'}</summary><p className="mt-2">{query.data.checked.join(' · ')}</p></details>
      <h3 className="text-sm font-medium mt-4 mb-2">{zh ? '还需人工确认' : 'Manual review'}</h3>
      <ul className="list-disc pl-5 text-sm text-gray-600 dark:text-gray-400 space-y-1">{query.data.manual_checks.map(text => <li key={text}>{text}</li>)}</ul>
      <p className="mt-3 text-xs text-gray-500">{query.data.note}</p>
      <Link to="/data" className="inline-block mt-3 text-sm text-blue-600 underline">{zh ? '导出资料与备份' : 'Exports and backups'}</Link>
    </>}
  </Card>;
}
