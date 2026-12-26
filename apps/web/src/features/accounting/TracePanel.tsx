import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../app/AuthContext';
import { useI18n } from '../../i18n';
import { workflow, type ReportTraceRequest } from '../../lib/api';
import { Modal, TD, TH, errorMessage } from './shared';

export function VoucherTrace({ id, onClose }: { id: string; onClose: () => void }) {
  const { workspace } = useAuth();
  const { lang } = useI18n();
  const zh = lang === 'zh';
  const query = useQuery({ queryKey: ['voucher-trace', workspace!.id, id], queryFn: () => workflow.voucherTrace(workspace!.id, id) });
  return <Modal title={zh ? '凭证与业务来源' : 'Voucher and source records'} onClose={onClose} wide>
    {query.isPending && <p>{zh ? '正在读取…' : 'Loading…'}</p>}
    {query.error && <p role="alert" className="text-red-600">{errorMessage(query.error, 'Unable to load voucher')}</p>}
    {query.data && <>
      <p className="font-medium">{query.data.voucher.voucher_no} · {query.data.voucher.voucher_date}</p>
      <p className="text-sm text-gray-500 my-2">{query.data.voucher.summary}</p>
      <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr><th className={TH}>{zh ? '科目' : 'Account'}</th><th className={TH}>{zh ? '借方' : 'Debit'}</th><th className={TH}>{zh ? '贷方' : 'Credit'}</th></tr></thead><tbody>
        {query.data.voucher.lines.map(line => <tr key={line.id}><td className={TD}>{line.account_code} {line.account_name}</td><td className={`${TD} font-mono`}>{line.debit}</td><td className={`${TD} font-mono`}>{line.credit}</td></tr>)}
      </tbody></table></div>
      <h3 className="font-medium mt-5 mb-2">{zh ? '关联来源' : 'Linked sources'}</h3>
      <p className="text-xs text-gray-500 mb-3">{query.data.source_note}</p>
      {query.data.sources.length === 0 && <p className="text-sm text-gray-500">{zh ? '暂无关联的对账来源。请结合业务单据核对该凭证。' : 'No linked reconciliation records. Review this voucher against the business documents.'}</p>}
      {query.data.sources.map((source, index) => <section key={index} className="p-3 mb-3 rounded bg-gray-50 dark:bg-gray-800 text-sm">
        <p className="font-medium">{String(source.dataset_name || source.job_name || (zh ? '组合来源' : 'Grouped sources'))}</p>
        <p className="text-xs text-gray-500 mt-1">{String(source.filename || '')} {source.row_number ? `${zh ? '原表行' : 'Source row'} ${String(source.row_number)}` : ''}</p>
        {source.explanation ? <p className="text-xs my-2">{String(source.explanation)}</p> : null}
        {source.group_rows ? <pre className="text-xs whitespace-pre-wrap break-all">{JSON.stringify(source.group_rows, null, 2)}</pre> : <dl className="grid grid-cols-2 gap-2 mt-2 text-xs">{Object.entries((source.raw_data || source.data || {}) as Record<string, unknown>).map(([key, value]) => <div key={key}><dt className="text-gray-500">{key}</dt><dd className="break-all">{typeof value === 'object' ? JSON.stringify(value) : String(value ?? '—')}</dd></div>)}</dl>}
      </section>)}
      {query.data.invoices.map(invoice => <p key={invoice.invoice_no} className="text-sm mt-2">{zh ? '发票' : 'Invoice'} {invoice.invoice_no} · {invoice.invoice_date} · {invoice.amount} + {invoice.tax}</p>)}
    </>}
  </Modal>;
}

export function ReportTracePanel({ request, title, onClose }: { request: ReportTraceRequest; title: string; onClose: () => void }) {
  const { workspace } = useAuth();
  const { lang } = useI18n();
  const zh = lang === 'zh';
  const [voucher, setVoucher] = useState<string | null>(null);
  const query = useQuery({ queryKey: ['report-trace', workspace!.id, request], queryFn: () => workflow.reportTrace(workspace!.id, request) });
  if (voucher) return <VoucherTrace id={voucher} onClose={() => setVoucher(null)} />;
  return <>
    <Modal title={(zh ? '金额追溯 · ' : 'Trace amount · ') + title} onClose={onClose} wide>
      {query.isPending && <p>{zh ? '正在读取…' : 'Loading…'}</p>}
      {query.error && <p role="alert" className="text-red-600">{errorMessage(query.error, 'Unable to load sources')}</p>}
      {query.data && <>
        <p className="text-sm text-gray-500 mb-3">{query.data.basis}</p>
        <div className="flex flex-wrap gap-5 mb-4 text-sm"><span>{zh ? '期初贡献' : 'Opening contribution'} <strong className="font-mono">{query.data.opening}</strong></span><span>{zh ? '合计' : 'Total'} <strong className="font-mono">{query.data.total}</strong></span></div>
        <p className="text-xs text-gray-500 mb-2">{zh ? '点击凭证号查看分录与已关联的原始业务记录。' : 'Select a voucher number to inspect its entries and linked business records.'}</p>
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr>{(zh ? ['日期', '凭证', '科目与摘要', '贡献金额'] : ['Date', 'Voucher', 'Account and summary', 'Contribution']).map(text => <th key={text} className={TH}>{text}</th>)}</tr></thead><tbody>
          {query.data.items.map(line => <tr key={line.line_id} className="border-t border-gray-100 dark:border-gray-800"><td className={TD}>{line.voucher_date}</td><td className={TD}><button className="text-blue-600 underline" onClick={() => setVoucher(line.voucher_id)}>{line.voucher_no}</button></td><td className={TD}>{line.account_code} {line.account_name}<div className="text-xs text-gray-500">{line.summary}</div></td><td className={`${TD} font-mono text-right`}>{line.amount}</td></tr>)}
        </tbody></table></div>
        {query.data.items.length === 0 && <p className="text-sm text-gray-500 py-4">{zh ? '该项目没有期间凭证；金额可能来自期初余额。' : 'No voucher entries; the amount may come from opening balances.'}</p>}
      </>}
    </Modal>
  </>;
}
