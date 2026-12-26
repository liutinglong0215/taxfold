import { useReadOnly } from '../../app/useReadOnly';
import { useState } from 'react';
import { VoucherTrace } from './TracePanel';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Download, Trash2, ChevronDown, ChevronUp, BookOpen } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useI18n } from '../../i18n';
import { accounting, exportTemplates, type ExportTemplate, type TaxRule } from '../../lib/api';
import { Modal, Card, INPUT, BTN, BTN_PRIMARY, TH, TD, errorMessage, today, monthStart } from './shared';

type BaseDef = { key: string; label: string; account_codes: string[] };
type RuleForm = {
  name: string; taxpayer_type: string; bases: BaseDef[]; base_keys: string[]; reduce_keys: string[];
  rate: string; quick_deduction: string; exemption_limit: string; brackets: string; surcharges: string; note: string;
};

const EMPTY_FORM: RuleForm = {
  name: '', taxpayer_type: '', bases: [{ key: 'income', label: '', account_codes: [] }],
  base_keys: ['income'], reduce_keys: [], rate: '0', quick_deduction: '0', exemption_limit: '',
  brackets: '', surcharges: '', note: '',
};

function toForm(rule?: TaxRule): RuleForm {
  if (!rule) return structuredClone(EMPTY_FORM);
  const d = rule.definition;
  return {
    name: rule.name, taxpayer_type: rule.taxpayer_type,
    bases: d.bases.map((b: any) => ({ key: b.key, label: b.label, account_codes: b.account_codes })),
    base_keys: [...d.base_keys], reduce_keys: [...(d.reduce_keys || [])],
    rate: String(d.rate ?? '0'), quick_deduction: String(d.quick_deduction ?? '0'),
    exemption_limit: d.exemption?.limit_per_month ?? '',
    brackets: d.brackets ? JSON.stringify(d.brackets, null, 1) : '',
    surcharges: d.surcharges?.length ? JSON.stringify(d.surcharges, null, 1) : '',
    note: rule.note || '',
  };
}

function toDefinition(f: RuleForm) {
  let brackets = null;
  let surcharges: any[] = [];
  if (f.brackets.trim()) brackets = JSON.parse(f.brackets);
  if (f.surcharges.trim()) surcharges = JSON.parse(f.surcharges);
  return {
    bases: f.bases, base_keys: f.base_keys, reduce_keys: f.reduce_keys,
    rate: f.rate || '0', quick_deduction: f.quick_deduction || '0', brackets,
    exemption: f.exemption_limit ? { limit_per_month: f.exemption_limit } : null,
    surcharges,
  };
}

export function TaxPage() {
  const { workspace } = useAuth();
  const { t, lang } = useI18n();
  const [voucherTrace, setVoucherTrace] = useState<string | null>(null);
  const readOnly = useReadOnly();
  const qc = useQueryClient();
  const wsId = workspace!.id;
  const [editing, setEditing] = useState<TaxRule | null | 'new'>(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState<RuleId | null>(null);
  const [period, setPeriod] = useState(() => {
    const current = today();
    const [year, month] = current.split('-').map(Number);
    return { start: monthStart(), end: `${current.slice(0, 7)}-${new Date(year, month, 0).getDate()}` };
  });
  const [adjustments, setAdjustments] = useState({ tax_increase: '0', tax_decrease: '0', loss_carryforward: '0', prepaid_tax: '0' });
  const [openId, setOpenId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  const rules = useQuery({ queryKey: ['tax-rules', wsId], queryFn: () => accounting.listTaxRules(wsId) });
  const history = useQuery({ queryKey: ['tax-calcs', wsId], queryFn: () => accounting.listCalculations(wsId) });
  const templates = useQuery({ queryKey: ['export-templates', wsId], queryFn: () => exportTemplates.list(wsId) });
  const [exportFormat, setExportFormat] = useState('');

  const calc = useMutation({
    mutationFn: () => accounting.calculate(wsId, { rule_set_id: form!, period_start: period.start, period_end: period.end, ...(['cit', 'iit'].includes(rules.data?.find(item => item.id === form)?.tax_type || '') ? adjustments : {}) }),
    onSuccess: (res) => { setError(''); setOpenId(res.id); qc.invalidateQueries({ queryKey: ['tax-calcs', wsId] }); },
    onError: (e: Error) => setError(e.message),
  });

  const saveBlob = (blob: Blob, filename: string) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const doExport = async (id: string) => {
    try {
      const tpl = templates.data?.find(x => x.id === exportFormat);
      const blob = await accounting.exportCalculation(wsId, id, tpl?.id);
      saveBlob(blob, tpl ? tpl.filename.replace(/\.xlsx$/i, '') + `-${id.slice(0, 8)}.xlsx` : `tax-${id.slice(0, 8)}.xlsx`);
    } catch (e) {
      setError(errorMessage(e, 'Export failed'));
    }
  };

  const makeVoucher = async (id: string) => {
    try {
      await accounting.taxVoucher(wsId, id);
      setNotice(t('tax.voucherDone')); setError('');
      qc.invalidateQueries({ queryKey: ['vouchers', wsId] });
    } catch (e) { setError(errorMessage(e, 'Book voucher failed')); }
  };

  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold">{t('tax.title')}</h1>
          <p className="text-sm text-gray-500 mt-1">{t('tax.subtitle')}</p>
        </div>
      </div>
      {error && <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-700 text-sm rounded-lg">{error}</div>}
      {notice && <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/20 text-green-700 text-sm rounded-lg">{notice}</div>}
      <p className="mb-4 text-xs text-amber-700 dark:text-amber-400">{t('tax.builtinNote')}</p>

      <div className="flex items-center justify-between mb-3">
        <h2 className="text-base font-semibold">{t('tax.rulesTitle')}</h2>
        <button onClick={() => { setEditing('new'); setForm(null); }} className={`${BTN_PRIMARY} flex items-center gap-2`}><Plus size={16} />{t('tax.newRule')}</button>
      </div>
      <div className="grid md:grid-cols-2 gap-3 mb-8">
        {rules.data?.map(r => (
          <Card key={r.id} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-medium text-sm">{r.name}</div>
                <div className="text-xs text-gray-500 mt-1">{r.taxpayer_type} · {t('tax.version')} v{r.version}</div>
              </div>
              <button disabled={readOnly} onClick={() => setEditing(r)} className="flex items-center gap-1 text-xs text-blue-600"><Pencil size={12} />{t('tax.editRule')}</button>
            </div>
            <div className="text-xs text-gray-500 mt-3 space-y-0.5">
              {r.definition.bases.map((b: any) => (
                <div key={b.key}>
                  {b.label}：{b.account_codes.join('、')}
                  <span className="ml-2">{r.definition.base_keys.includes(b.key) ? `→ ${t('tax.inBase')}` : `→ ${t('tax.reduceBase')}`}</span>
                </div>
              ))}
              <div>{t('tax.rate')}：{r.definition.brackets ? t('tax.brackets') : r.definition.rate}</div>
              {r.definition.exemption && <div>{t('tax.exemptionLimit')}：{r.definition.exemption.limit_per_month}</div>}
            </div>
          </Card>
        ))}
      </div>

      <ExportTemplatesCard templates={templates.data} onError={setError} />

      <Card className="p-4 mb-8">
        <h2 className="text-base font-semibold mb-3">{t('tax.calcTitle')}</h2>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">{t('tax.pickRule')}</label>
            <select value={form ?? ''} onChange={e => setForm(e.target.value || null)} className={INPUT}>
              <option value="">—</option>
              {rules.data?.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </div>
          <div><label className="block text-xs text-gray-500 mb-1">{t('led.from')}</label>
            <input type="date" value={period.start} onChange={e => setPeriod(p => ({ ...p, start: e.target.value }))} className={INPUT} /></div>
          <div><label className="block text-xs text-gray-500 mb-1">{t('led.to')}</label>
            <input type="date" value={period.end} onChange={e => setPeriod(p => ({ ...p, end: e.target.value }))} className={INPUT} /></div>
          <button onClick={() => calc.mutate()} disabled={readOnly || !form || calc.isPending} className={BTN_PRIMARY}>{t('tax.calcBtn')}</button>
        </div>
        {['cit', 'iit'].includes(rules.data?.find(item => item.id === form)?.tax_type || '') && <>
          <p className="text-xs text-gray-500 mt-4 mb-3">{t('tax.cumulativeHint')}</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {(['tax_increase', 'tax_decrease', 'loss_carryforward', 'prepaid_tax'] as const).map(key => <label key={key} className="text-xs text-gray-500">
              {t(`tax.${key}`)}<input type="number" min="0" step="0.01" className={`${INPUT} mt-1`} value={adjustments[key]}
                onChange={event => setAdjustments(previous => ({ ...previous, [key]: event.target.value }))} />
            </label>)}
          </div>
        </>}
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <h2 className="text-base font-semibold">{t('tax.history')}</h2>
        {!!templates.data?.length && (
          <div className="flex items-center gap-2">
            <label className="text-xs text-gray-500">{t('tax.exportFormat')}</label>
            <select value={exportFormat} onChange={e => setExportFormat(e.target.value)} className={`${INPUT} !w-auto`}>
              <option value="">{t('tax.defaultFormat')}</option>
              {templates.data.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </div>
        )}
      </div>
      {history.data?.length === 0 && <p className="text-gray-400 text-sm">{t('tax.emptyHistory')}</p>}
      {voucherTrace && <VoucherTrace id={voucherTrace} onClose={() => setVoucherTrace(null)} />}
      {history.data?.map((c: any) => (
        <Card key={c.id} className="p-4 mb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm">
              <span className="font-medium">{c.rule_name}</span>
              <span className="text-gray-500 ml-3">{c.period_start} ~ {c.period_end}</span>
              <span className="text-gray-500 ml-3">{t('tax.version')} v{c.rule_version}</span>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => doExport(c.id)} className={`${BTN} flex items-center gap-1 text-xs`}><Download size={12} />{t('tax.export')}</button>
              <button disabled={readOnly} onClick={() => makeVoucher(c.id)} className={`${BTN} flex items-center gap-1 text-xs`}><BookOpen size={12} />{t('tax.makeVoucher')}</button>
              <button onClick={() => setOpenId(openId === c.id ? null : c.id)} className={`${BTN} flex items-center gap-1 text-xs`}>
                {openId === c.id ? <ChevronUp size={12} /> : <ChevronDown size={12} />}{openId === c.id ? t('tax.hideDetail') : t('tax.showDetail')}
              </button>
            </div>
          </div>
          <div className="mt-3 text-sm space-y-1">
            <div>{t('tax.taxable')}：<span className="font-mono">{c.result.taxable}</span></div>
            {c.result.lines.map((l: any, i: number) => (l.amount !== undefined || l.rate) && (
              <div key={i} className="text-gray-600 dark:text-gray-400">
                {l.name}{l.formula ? `（${l.formula}）` : ''}{l.amount !== undefined ? <>：<span className="font-mono">{l.amount}</span></> : null}
              </div>
            ))}
            {c.result.surcharges.map((s: any) => (
              <div key={s.name} className="text-gray-600 dark:text-gray-400">{s.name}（{s.formula}）：<span className="font-mono">{s.amount}</span></div>
            ))}
            <div className="font-semibold">{t('tax.totalDue')}：<span className="font-mono">{c.result.total}</span></div>
          </div>
          {openId === c.id && <div className="mt-4 p-3 rounded bg-gray-50 dark:bg-gray-800 text-xs space-y-2">
            <p>{lang === 'zh' ? '历史规则快照 / 适用对象' : 'Historical rule / taxpayer'}：{c.rule_snapshot?._taxpayer_type || '—'} · v{c.rule_version}</p>
            <p>{lang === 'zh' ? '规则有效期' : 'Rule validity'}：{c.rule_snapshot?._effective_from || (lang === 'zh' ? '未设置' : 'Not set')} ~ {c.rule_snapshot?._effective_to || (lang === 'zh' ? '未设置' : 'Not set')}</p>
            <p>{lang === 'zh' ? '实际取数期间' : 'Calculation period'}：{c.result.calculation_start || c.period_start} ~ {c.result.calculation_end || c.period_end}</p>
            {c.result.notes?.map((note: string, index: number) => <p key={index}>{note}</p>)}
            <p>{lang === 'zh' ? '下方为计算时的取数快照；点凭证号查看当前分录，后续修改不会重写历史测算。' : 'Rows are calculation-time snapshots. Voucher links show current entries; later edits do not rewrite historical estimates.'}</p>
          </div>}
          {openId === c.id && c.result.detail?.length > 0 && (
            <table className="w-full text-xs mt-3">
              <thead className="text-gray-500 border-b border-gray-100 dark:border-gray-800">
                <tr><th className={TH}>{t('acc.date')}</th><th className={TH}>{t('acc.no')}</th><th className={TH}>{t('acc.summary')}</th><th className={TH}>{t('acc.account')}</th><th className={`${TH} text-right`}>{t('acc.amount')}</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {c.result.detail.map((d: any, i: number) => (
                  <tr key={i}><td className={TD}>{d.voucher_date}</td><td className={TD}>{d.voucher_id ? <button className="text-blue-600 underline" onClick={() => setVoucherTrace(d.voucher_id)}>{d.voucher_no}</button> : d.voucher_no}</td><td className={TD}>{d.summary}</td>
                    <td className={TD}>{d.account_code} {d.account_name}</td><td className={`${TD} text-right font-mono`}>{d.amount}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      ))}

      {editing && <RuleModal rule={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)}
        onDone={() => { setEditing(null); setError(''); qc.invalidateQueries({ queryKey: ['tax-rules', wsId] }); }} onError={setError} />}
    </div>
  );
}

function ExportTemplatesCard({ templates, onError }: { templates?: ExportTemplate[]; onError: (m: string) => void }) {
  const { workspace } = useAuth();
  const { t } = useI18n();
  const readOnly = useReadOnly();
  const qc = useQueryClient();
  const wsId = workspace!.id;
  const [name, setName] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = () => qc.invalidateQueries({ queryKey: ['export-templates', wsId] });

  const upload = async () => {
    setBusy(true);
    try {
      await exportTemplates.upload(wsId, name, file!);
      setName(''); setFile(null); onError(''); await refresh();
    } catch (e) {
      onError(errorMessage(e, 'Upload failed'));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm(t('tax.tplDeleteConfirm'))) return;
    try { await exportTemplates.remove(wsId, id); await refresh(); }
    catch (e) { onError(errorMessage(e, 'Delete failed')); }
  };

  return (
    <Card className="p-4 mb-8">
      <h2 className="text-base font-semibold">{t('tax.tplTitle')}</h2>
      <p className="text-xs text-gray-500 mt-1 mb-3">{t('tax.tplIntro')}</p>
      <div className="flex flex-wrap items-end gap-3">
        <div><label className="block text-xs text-gray-500 mb-1">{t('tax.tplName')}</label>
          <input value={name} onChange={e => setName(e.target.value)} className={INPUT} /></div>
        <div><label className="block text-xs text-gray-500 mb-1">{t('tax.tplFile')}</label>
          <input type="file" disabled={readOnly} accept=".xlsx" onChange={e => setFile(e.target.files?.[0] ?? null)} className={`${INPUT} !w-auto`} /></div>
        <button onClick={upload} disabled={readOnly || !name.trim() || !file || busy} className={BTN_PRIMARY}>{t('tax.tplUpload')}</button>
        <button onClick={async () => { try { const a = document.createElement('a'); a.href = URL.createObjectURL(await exportTemplates.sample(wsId)); a.download = '税费导出模板示例.xlsx'; a.click(); URL.revokeObjectURL(a.href); } catch (e) { onError(errorMessage(e, 'Download failed')); } }} className={BTN}>{t('tax.tplSample')}</button>
      </div>
      {templates && templates.length === 0 && <p className="text-gray-400 text-sm mt-4">{t('tax.tplEmpty')}</p>}
      {templates?.map(x => (
        <div key={x.id} className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-gray-100 dark:border-gray-800 text-sm">
          <div>
            <span className="font-medium">{x.name}</span>
            <span className="text-gray-500 ml-3 text-xs">{x.filename}</span>
            <div className="text-xs text-gray-400 mt-1">{t('tax.tplUses')}：{x.placeholders.join('、')}</div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={async () => { try { const a = document.createElement('a'); a.href = URL.createObjectURL(await exportTemplates.download(wsId, x.id)); a.download = x.filename; a.click(); URL.revokeObjectURL(a.href); } catch (e) { onError(errorMessage(e, 'Download failed')); } }} className={`${BTN} flex items-center gap-1 text-xs`}><Download size={12} />{t('tax.tplDownload')}</button>
            <button disabled={readOnly} onClick={() => remove(x.id)} className={`${BTN} flex items-center gap-1 text-xs text-red-600`}><Trash2 size={12} />{t('tax.tplDelete')}</button>
          </div>
        </div>
      ))}
    </Card>
  );
}

type RuleId = string;

function RuleModal({ rule, onClose, onDone, onError }: { rule?: TaxRule; onClose: () => void; onDone: () => void; onError: (m: string) => void }) {
  const { workspace } = useAuth();
  const { t } = useI18n();
  const readOnly = useReadOnly();
  const [f, setF] = useState<RuleForm>(() => toForm(rule));
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<RuleForm>) => setF(prev => ({ ...prev, ...patch }));
  const toggle = (list: string[], key: string) => (list.includes(key) ? list.filter(k => k !== key) : [...list, key]);

  const save = async () => {
    setSaving(true);
    try {
      const definition = toDefinition(f);
      const body = { name: f.name, taxpayer_type: f.taxpayer_type, definition, note: f.note };
      if (rule) await accounting.updateTaxRule(workspace!.id, rule.id, body);
      else await accounting.createTaxRule(workspace!.id, { ...body, tax_type: 'custom' });
      onDone();
    } catch (e) {
      const msg = errorMessage(e, 'Save failed');
      onError(e instanceof SyntaxError ? t('tax.invalidJson') : msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={rule ? t('tax.editRule') : t('tax.newRule')} onClose={onClose} wide>
      <div className="grid md:grid-cols-2 gap-3 mb-4">
        <div><label className="block text-xs text-gray-500 mb-1">{t('tax.ruleName')}</label>
          <input value={f.name} onChange={e => set({ name: e.target.value })} className={INPUT} /></div>
        <div><label className="block text-xs text-gray-500 mb-1">{t('tax.taxpayerType')}</label>
          <input value={f.taxpayer_type} onChange={e => set({ taxpayer_type: e.target.value })} className={INPUT} /></div>
      </div>

      <h3 className="text-sm font-medium mb-2">{t('tax.bases')}</h3>
      <table className="w-full text-sm mb-4">
        <thead className="text-gray-500">
          <tr><th className={TH}>{t('tax.baseKey')}</th><th className={TH}>{t('tax.baseLabel')}</th><th className={TH}>{t('tax.baseCodes')}</th><th className={TH}>{t('tax.inBase')}</th><th className={TH}>{t('tax.reduceBase')}</th></tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
          {f.bases.map((b, i) => (
            <tr key={i}>
              <td className={TD}><input value={b.key} onChange={e => set({ bases: f.bases.map((x, idx) => idx === i ? { ...x, key: e.target.value } : x) })} className={INPUT} /></td>
              <td className={TD}><input value={b.label} onChange={e => set({ bases: f.bases.map((x, idx) => idx === i ? { ...x, label: e.target.value } : x) })} className={INPUT} /></td>
              <td className={TD}><input value={b.account_codes.join(',')} onChange={e => set({ bases: f.bases.map((x, idx) => idx === i ? { ...x, account_codes: e.target.value.split(/[，,]/).map(s => s.trim()).filter(Boolean) } : x) })} className={INPUT} placeholder="5001, 5051" /></td>
              <td className={TD}><input type="checkbox" checked={f.base_keys.includes(b.key)} onChange={() => set({ base_keys: toggle(f.base_keys, b.key) })} /></td>
              <td className={TD}><input type="checkbox" checked={f.reduce_keys.includes(b.key)} onChange={() => set({ reduce_keys: toggle(f.reduce_keys, b.key) })} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <button onClick={() => set({ bases: [...f.bases, { key: `base${f.bases.length + 1}`, label: '', account_codes: [] }] })} className="text-sm text-blue-600 mb-4">{t('acc.addLine')}</button>

      <div className="grid md:grid-cols-3 gap-3 mb-4">
        <div><label className="block text-xs text-gray-500 mb-1">{t('tax.rate')}</label>
          <input value={f.rate} onChange={e => set({ rate: e.target.value })} className={INPUT} placeholder="0.03" /><p className="text-xs text-gray-400 mt-1">{t('tax.rateHint')}</p></div>
        <div><label className="block text-xs text-gray-500 mb-1">{t('tax.quickDeduction')}</label>
          <input value={f.quick_deduction} onChange={e => set({ quick_deduction: e.target.value })} className={INPUT} /></div>
        <div><label className="block text-xs text-gray-500 mb-1">{t('tax.exemptionLimit')}</label>
          <input value={f.exemption_limit} onChange={e => set({ exemption_limit: e.target.value })} className={INPUT} placeholder="100000" /><p className="text-xs text-gray-400 mt-1">{t('tax.exemptionHint')}</p></div>
      </div>

      <div className="grid md:grid-cols-2 gap-3 mb-4">
        <div><label className="block text-xs text-gray-500 mb-1">{t('tax.brackets')}</label>
          <textarea value={f.brackets} onChange={e => set({ brackets: e.target.value })} rows={4} className={`${INPUT} font-mono text-xs`} placeholder={'[{"up_to": "30000", "rate": "0.05", "quick_deduction": "0"}, {"up_to": null, "rate": "0.35", "quick_deduction": "65500"}]'} /></div>
        <div><label className="block text-xs text-gray-500 mb-1">{t('tax.surcharges')}</label>
          <textarea value={f.surcharges} onChange={e => set({ surcharges: e.target.value })} rows={4} className={`${INPUT} font-mono text-xs`} placeholder={'[{"name": "城市维护建设税", "rate": "0.07", "base": "tax"}]'} /></div>
      </div>

      <div className="mb-4"><label className="block text-xs text-gray-500 mb-1">{t('disc.notesPlaceholder')}</label>
        <textarea value={f.note} onChange={e => set({ note: e.target.value })} rows={2} className={INPUT} /></div>

      <div className="flex justify-end gap-2">
        <button onClick={onClose} className={BTN}>{t('acc.cancel2')}</button>
        <button onClick={save} disabled={readOnly || !f.name || saving || f.base_keys.length === 0} className={BTN_PRIMARY}>{t('acc.save')}</button>
      </div>
    </Modal>
  );
}
