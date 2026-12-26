import { scenarios, scenarioRules } from './scenarios';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../app/AuthContext';
import { accounting, reconciliation, datasets, type Account } from '../../lib/api';
import { useI18n, tStatus, tCategory, fmtDateTime } from '../../i18n';
import { Plus, Play, GitMerge, Download, ChevronRight, Copy, RotateCcw, BookOpen, FileSpreadsheet } from 'lucide-react';
import { Modal, BTN, BTN_PRIMARY, INPUT, errorMessage } from '../accounting/shared';

function StatusBadge({ status }: { status: string }) {
  const cls: Record<string, string> = {
    completed: 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400',
    completed_with_warnings: 'bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400',
    failed: 'bg-red-50 text-red-700',
    running: 'bg-blue-50 text-blue-700 dark:bg-blue-900/20',
    queued: 'bg-gray-100 text-gray-600',
    draft: 'bg-gray-100 text-gray-600',
    cancelled: 'bg-gray-100 text-gray-500',
  };
  return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${cls[status] || cls.draft}`}>{tStatus(status)}</span>;
}

function CreateJobModal({ wsId, onClose }: { wsId: string; onClose: () => void }) {
  const qc = useQueryClient();
  const { t, tf, lang } = useI18n();
  const [scenarioId, setScenarioId] = useState('custom');
  const scenario = scenarios.find(item => item.id === scenarioId);
  const { data: dsList } = useQuery({
    queryKey: ['datasets', wsId],
    queryFn: () => datasets.list(wsId),
  });

  const [name, setName] = useState('');
  const [dsA, setDsA] = useState('');
  const [dsB, setDsB] = useState('');
  const [matchFields, setMatchFields] = useState('reference_id');
  const [amountTol, setAmountTol] = useState('');
  const [dateTol, setDateTol] = useState('0');
  const [split, setSplit] = useState(false);
  const [offset, setOffset] = useState(true);
  const [fuzzy, setFuzzy] = useState(false);
  const [error, setError] = useState('');

  const chooseScenario = (id: string) => {
    setScenarioId(id);
    const selected = scenarios.find(item => item.id === id);
    setMatchFields('reference_id'); setAmountTol('0.00');
    setDateTol(String(selected?.dateDays || 0)); setSplit(selected?.split || false);
    setOffset(selected?.offset || false); setFuzzy(false);
    if (selected) {
      const rules = scenarioRules(selected);
      setAmountTol(rules.amount_tolerance);
      setName(lang === 'zh' ? selected.title : selected.en);
    }
  };
  const downloadSample = (side: 'A' | 'B') => {
    if (!scenario) return;
    const url = URL.createObjectURL(new Blob(['\ufeff', side === 'A' ? scenario.sampleA : scenario.sampleB], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = `Taxfold-${scenario.id}-${side}.csv`; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const mut = useMutation({
    mutationFn: () => reconciliation.create(wsId, {
      name,
      dataset_a_id: dsA,
      dataset_b_id: dsB,
      matching_rules: {
        match_fields: matchFields.split(',').map(s => s.trim()).filter(Boolean),
        strategy: 'exact',
        amount_tolerance: amountTol || null,
        date_tolerance_days: parseInt(dateTol) || 0,
        case_sensitive: false,
        null_handling: 'exclude',
        amount_field: 'amount',
        date_field: 'transaction_date',
        fuzzy_threshold: 0.85,
        split_matching: split,
        offset_matching: offset,
        fuzzy_candidates: fuzzy,
      },
    }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['recon', wsId] }); onClose(); },
    onError: (e: Error) => setError(e.message),
  });

  const readyDatasets = dsList?.filter(d => d.import_status === 'completed') || [];

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 w-full max-w-xl p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <h2 className="text-base font-semibold mb-4">{t('recon.newTitle')}</h2>
        {error && <div className="mb-3 p-3 bg-red-50 dark:bg-red-900/20 text-red-700 text-sm rounded-lg">{error}</div>}
        <div className="space-y-3">
          <label className="block text-xs text-gray-500">{lang === 'zh' ? '业务场景' : 'Business scenario'}
            <select className={`${INPUT} mt-1`} value={scenarioId} onChange={event => chooseScenario(event.target.value)}>
              <option value="custom">{lang === 'zh' ? '自定义规则' : 'Custom rules'}</option>
              {scenarios.map(item => <option key={item.id} value={item.id}>{lang === 'zh' ? item.title : item.en}</option>)}
            </select>
          </label>
          {scenario && <div className="p-3 rounded bg-blue-50 dark:bg-blue-950 text-xs space-y-2">
            <p>{lang === 'zh' ? `${scenario.sourceA} → ${scenario.sourceB}` : scenario.en}</p>
            <p>{lang === 'zh' ? scenario.hint : scenario.hintEn}</p>
            <p>{lang === 'zh' ? '先下载示例或导入实际文件，确认关联号、金额和日期的字段映射，再选择下方两个数据集。模板仅预设规则，不会连接平台或银行。' : 'Import samples or your files, map reference, amount and date, then select both datasets. Presets do not connect to a platform or bank.'}</p>
            <div className="flex gap-4"><button className="text-blue-600 underline" onClick={() => downloadSample('A')}>{lang === 'zh' ? '下载 A 表示例' : 'Download sample A'}</button><button className="text-blue-600 underline" onClick={() => downloadSample('B')}>{lang === 'zh' ? '下载 B 表示例' : 'Download sample B'}</button></div>
          </div>}
          <input placeholder={t('recon.jobNamePlaceholder')} value={name} onChange={e => setName(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />

          <div>
            <label className="block text-xs text-gray-500 mb-1">{t('recon.sourceA')}</label>
            <select value={dsA} onChange={e => setDsA(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">{t('recon.selectDataset')}</option>
              {readyDatasets.map(d => <option key={d.id} value={d.id}>{d.name} ({tf('recon.nRows', { n: d.row_count })})</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs text-gray-500 mb-1">{t('recon.sourceB')}</label>
            <select value={dsB} onChange={e => setDsB(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">{t('recon.selectDataset')}</option>
              {readyDatasets.map(d => <option key={d.id} value={d.id}>{d.name} ({tf('recon.nRows', { n: d.row_count })})</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs text-gray-500 mb-1">{t('recon.matchFields')}</label>
            <input value={matchFields} onChange={e => setMatchFields(e.target.value)}
              placeholder="reference_id, transaction_date"
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs text-gray-500 mb-1">{t('recon.amountTol')}</label>
              <input value={amountTol} onChange={e => setAmountTol(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">{t('recon.dateTol')}</label>
              <input type="number" value={dateTol} onChange={e => setDateTol(e.target.value)} min="0"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>

          <div className="space-y-1.5 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={split} onChange={e => setSplit(e.target.checked)} />{t('recon.split')}</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={offset} onChange={e => setOffset(e.target.checked)} />{t('recon.offset')}</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={fuzzy} onChange={e => setFuzzy(e.target.checked)} />{t('recon.fuzzy')}</label>
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <button onClick={onClose} className="px-4 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800">{t('common.cancel')}</button>
          <button onClick={() => mut.mutate()} disabled={!name.trim() || !dsA || !dsB || dsA === dsB || !matchFields.trim() || !Number.isFinite(Number(amountTol || '0')) || Number(amountTol || '0') < 0 || !/^\d+$/.test(dateTol) || mut.isPending}
            className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg">
            {mut.isPending ? t('common.creating') : t('recon.createJob')}
          </button>
        </div>
      </div>
    </div>
  );
}

function ResultsPanel({ wsId, jobId }: { wsId: string; jobId: string }) {
  const { t } = useI18n();
  const [category, setCategory] = useState('');
  const { data } = useQuery({
    queryKey: ['recon-results', wsId, jobId, category],
    queryFn: () => reconciliation.results(wsId, jobId, 1, category || undefined),
  });

  const categories = ['matched', 'missing_in_a', 'missing_in_b', 'amount_mismatch', 'date_mismatch', 'ambiguous_match'];

  return (
    <div className="mt-4">
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <span className="text-sm font-medium">{t('common.filter')}</span>
        <button onClick={() => setCategory('')} className={`px-2 py-1 text-xs rounded-full ${!category ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>{t('common.all')}</button>
        {categories.map(c => (
          <button key={c} onClick={() => setCategory(c)}
            className={`px-2 py-1 text-xs rounded-full ${category === c ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
            {tCategory(c)}
          </button>
        ))}
      </div>

      <div className="space-y-2 max-h-80 overflow-y-auto">
        {data?.results?.map((r: any, i: number) => (
          <div key={i} className={`p-3 rounded-lg border text-xs ${
            r.category === 'matched' ? 'border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-900/10' :
            r.category?.includes('missing') ? 'border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-900/10' :
            'border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/10'
          }`}>
            <div className="font-medium mb-1">{tCategory(r.category)}</div>
            <div className="text-gray-600 dark:text-gray-400">{r.explanation}</div>
            {r.diff_fields?.length > 0 && (
              <div className="mt-1 text-gray-500">{t('recon.diffFields')} {r.diff_fields.join(', ')}</div>
            )}
          </div>
        ))}
        {data?.results?.length === 0 && <div className="text-gray-400 text-center py-4">{t('recon.noResults')}</div>}
      </div>
    </div>
  );
}

export function ReconciliationPage() {
  const { workspace } = useAuth();
  const { t, tf } = useI18n();
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [selectedJob, setSelectedJob] = useState<string | null>(null);
  const [voucherJob, setVoucherJob] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const { data: jobs, isLoading } = useQuery({
    queryKey: ['recon', workspace?.id],
    queryFn: () => reconciliation.list(workspace!.id),
    enabled: !!workspace,
    refetchInterval: 5000,
  });

  const runMut = useMutation({
    mutationFn: (jobId: string) => reconciliation.run(workspace!.id, jobId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['recon', workspace?.id] }),
  });

  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold">{t('recon.title')}</h1>
          <p className="text-sm text-gray-500 mt-1">{t('recon.subtitle')}</p>
        </div>
        <button onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium">
          <Plus size={16} />{t('recon.new')}
        </button>
      </div>

      {error && <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-700 text-sm rounded-lg">{error}</div>}
      {notice && <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/20 text-green-700 text-sm rounded-lg">{notice}</div>}

      {isLoading && <div className="text-gray-400">{t('common.loading')}</div>}

      {!isLoading && jobs?.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <GitMerge size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">{t('recon.empty')}</p>
          <p className="text-sm mt-1">{t('recon.emptyHint')}</p>
        </div>
      )}

      <div className="space-y-3">
        {jobs?.map(job => (
          <div key={job.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium">{job.name}</span>
                  <StatusBadge status={job.status} />
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  {fmtDateTime(job.created_at)}
                  {job.total_processed > 0 && (
                    <span className="ml-2">
                      · {tf('recon.summary', { matched: job.matched_count, unmatched: job.unmatched_count, disc: job.discrepancy_count })}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {job.status === 'draft' && (
                  <button onClick={() => runMut.mutate(job.id)} disabled={runMut.isPending}
                    className="flex items-center gap-1 px-3 py-1.5 bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white rounded-lg text-xs font-medium">
                    <Play size={12} />{t('recon.run')}
                  </button>
                )}
                {(job.status === 'completed' || job.status === 'completed_with_warnings' || job.status === 'failed') && (
                  <button onClick={() => runMut.mutate(job.id)} disabled={runMut.isPending} title={t('recon.rerun')}
                    className="flex items-center gap-1 px-3 py-1.5 border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg text-xs">
                    <RotateCcw size={12} />{t('recon.rerun')}
                  </button>
                )}
                <button onClick={async () => { try { await reconciliation.duplicate(workspace!.id, job.id); qc.invalidateQueries({ queryKey: ['recon', workspace!.id] }); } catch (e) { setError((e as Error).message); } }} title={t('recon.copy')}
                  className="flex items-center gap-1 px-3 py-1.5 border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg text-xs">
                  <Copy size={12} />{t('recon.copy')}
                </button>
                {(job.status === 'completed' || job.status === 'completed_with_warnings') && (
                  <>
                    <button onClick={() => reconciliation.export(workspace!.id, job.id, 'xlsx', undefined, job.name)}
                      className="flex items-center gap-1 px-3 py-1.5 border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg text-xs">
                      <FileSpreadsheet size={12} />{t('recon.exportXlsx')}
                    </button>
                    <button onClick={() => reconciliation.export(workspace!.id, job.id, 'csv', undefined, job.name)}
                      className="flex items-center gap-1 px-3 py-1.5 border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg text-xs">
                      <Download size={12} />{t('recon.exportCsv')}
                    </button>
                    <button onClick={() => setVoucherJob(job.id)}
                      className="flex items-center gap-1 px-3 py-1.5 border border-blue-300 dark:border-blue-800 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg text-xs">
                      <BookOpen size={12} />{t('recon.toVouchers')}
                    </button>
                    <button onClick={() => setSelectedJob(selectedJob === job.id ? null : job.id)}
                      className="flex items-center gap-1 px-3 py-1.5 border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg text-xs">
                      <ChevronRight size={12} className={selectedJob === job.id ? 'rotate-90' : ''} />{t('recon.results')}
                    </button>
                  </>
                )}
              </div>
            </div>
            {selectedJob === job.id && <ResultsPanel wsId={workspace!.id} jobId={job.id} />}
          </div>
        ))}
      </div>

      {showCreate && <CreateJobModal wsId={workspace!.id} onClose={() => setShowCreate(false)} />}
      {voucherJob && <GenerateVouchersModal wsId={workspace!.id} jobId={voucherJob} onClose={() => setVoucherJob(null)}
        onDone={msg => { setVoucherJob(null); setNotice(msg); qc.invalidateQueries({ queryKey: ['vouchers', workspace!.id] }); }} onError={setError} />}
    </div>
  );
}

function GenerateVouchersModal({ wsId, jobId, onClose, onDone, onError }: {
  wsId: string; jobId: string; onClose: () => void; onDone: (msg: string) => void; onError: (m: string) => void;
}) {
  const { t, tf } = useI18n();
  const { data: accounts } = useQuery({ queryKey: ['accounts', wsId], queryFn: () => accounting.listAccounts(wsId) });
  const [debit, setDebit] = useState('1002');
  const [bankSide,setBankSide]=useState('B');
  const [credit, setCredit] = useState('1122');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [busy, setBusy] = useState(false);
  const options = (accounts || []).filter(a => a.is_active).sort((a, b) => a.code.localeCompare(b.code));
  const pick = (v: string, set: (s: string) => void) => (
    <select value={v} onChange={e => set(e.target.value)} className={INPUT}>
      {options.map((a: Account) => <option key={a.id} value={a.code}>{a.code} {a.name}</option>)}
    </select>
  );
  const run = async () => {
    setBusy(true);
    try {
      const r = await reconciliation.generateVouchers(wsId, jobId, {
        debit_account_code: debit, credit_account_code: credit, from_date: from || undefined, to_date: to || undefined,bank_side:bankSide,
      });
      onDone(tf('recon.tvDone', { created: r.created, skipped: r.skipped })+(r.details?.length?'：'+r.details.map(d=>d.reason).slice(0,5).join('；'):''));
    } catch (e) { onError(errorMessage(e, 'Generate failed')); }
    finally { setBusy(false); }
  };
  return (
    <Modal title={t('recon.tvTitle')} onClose={onClose}>
      <p className="text-xs text-gray-500 mb-3">{t('recon.tvHint')}</p>
      <div className="space-y-3">
        <label className="block text-xs text-gray-500">资金流水所在表<select className={INPUT} value={bankSide} onChange={e=>setBankSide(e.target.value)}><option value="B">B 表（默认）</option><option value="A">A 表</option></select></label>
        <p className="text-xs text-gray-500">按资金流水日期记账。容差差额、多日组合和外币需先复核处理，跳过原因会显示在操作结果中。</p>
        <div><label className="block text-xs text-gray-500 mb-1">{t('recon.tvDebit')}</label>{pick(debit, setDebit)}</div>
        <div><label className="block text-xs text-gray-500 mb-1">{t('recon.tvCredit')}</label>{pick(credit, setCredit)}</div>
        <div className="grid grid-cols-2 gap-2">
          <div><label className="block text-xs text-gray-500 mb-1">{t('recon.tvFrom')}</label><input type="date" value={from} onChange={e => setFrom(e.target.value)} className={INPUT} /></div>
          <div><label className="block text-xs text-gray-500 mb-1">{t('recon.tvTo')}</label><input type="date" value={to} onChange={e => setTo(e.target.value)} className={INPUT} /></div>
        </div>
      </div>
      <div className="flex justify-end gap-2 mt-5">
        <button onClick={onClose} className={BTN}>{t('common.cancel')}</button>
        <button onClick={run} disabled={busy} className={BTN_PRIMARY}>{t('recon.toVouchers')}</button>
      </div>
    </Modal>
  );
}
