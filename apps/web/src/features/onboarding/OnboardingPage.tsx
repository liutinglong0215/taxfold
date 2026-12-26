import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { enhancedWorkflowEnabled } from '../../app/releaseFeatures';
import { useAuth } from '../../app/AuthContext';
import { useI18n } from '../../i18n';
import { workspaces, license } from '../../lib/api';
import { Card, BTN_PRIMARY, INPUT, errorMessage } from '../accounting/shared';

export function OnboardingPage() {
  const { setActiveWorkspace } = useAuth();
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { data: status } = useQuery({ queryKey: ['license'], queryFn: license.status });
  const readOnly = !!status && !status.valid;
  const zh = lang === 'zh';
  const open = async (demo: boolean) => {
    if (busy) return;
    setBusy(true); setError('');
    try {
      const workspace = demo ? await workspaces.demo(new Date().getFullYear()) : await workspaces.create(name.trim());
      setActiveWorkspace(workspace);
      await qc.invalidateQueries({ queryKey: ['workspaces'] });
      navigate(demo ? '/reports' : '/ledger');
    } catch (e) { setError(errorMessage(e, 'Unable to create workspace')); }
    finally { setBusy(false); }
  };
  return (
    <div className="p-8 max-w-4xl">
      <h1 className="text-xl font-bold">{enhancedWorkflowEnabled ? t('start.title') : zh ? '建立账套' : 'Create a workspace'}</h1>
      <p className="text-sm text-gray-500 mt-2 mb-6">{enhancedWorkflowEnabled ? (zh ? '从完整示例了解结果，或为自己的企业建立独立账套。' : 'Explore a complete synthetic example, or start a separate workspace for your company.') : (zh ? '为企业建立独立账套，开始导入和记账。' : 'Create a separate workspace to start importing and bookkeeping.')}</p>
      {error && <p role="alert" className="mb-4 text-sm text-red-600">{error}</p>}
      {readOnly && <p className="mb-4 text-sm text-amber-700">{t('readonly.message')}</p>}
      <div className={enhancedWorkflowEnabled ? "grid md:grid-cols-2 gap-5" : "max-w-xl"}>
        {enhancedWorkflowEnabled && <Card className="p-6">
          <h2 className="font-semibold mb-3">{zh ? '体验示例账套' : 'Explore a demo workspace'}</h2>
          <p className="text-sm text-gray-500 mb-5">{zh ? '12 个月合成数据，包含对账来源、销售退款、费用、固定资产折旧、税费测算与月末结转。与真实账套分开，可练习查看、导出及反结账。' : 'Twelve synthetic months with reconciliation sources, refunds, expenses, depreciation, a tax estimate and closing entries. Kept separate from your company data.'}</p>
          <button className={BTN_PRIMARY} disabled={busy || readOnly} onClick={() => open(true)}>{busy ? t('common.creating') : zh ? '打开完整示例' : 'Open demo'}</button>
        </Card>}
        <Card className="p-6">
          <h2 className="font-semibold mb-3">{zh ? '建立我的账套' : 'Create my workspace'}</h2>
          <label className="block text-sm mb-2" htmlFor="workspace-name">{zh ? '企业或账套名称' : 'Company or workspace name'}</label>
          <input id="workspace-name" className={INPUT} value={name} maxLength={100} onChange={event => setName(event.target.value)} />
          <p className="text-xs text-gray-500 my-4">{zh ? '创建后先核对科目和期初余额，再导入流水、复核凭证。税费模板须按企业实际政策核对后使用。' : 'Check accounts and opening balances, then import transactions and review vouchers. Verify tax rules for your company before calculating.'}</p>
          <button className={BTN_PRIMARY} disabled={busy || readOnly || !name.trim()} onClick={() => open(false)}>{t('common.create')}</button>
        </Card>
      </div>
      {enhancedWorkflowEnabled && <ol className="mt-7 text-sm text-gray-600 dark:text-gray-400 space-y-3 list-decimal pl-5">
        <li>{zh ? '科目与期初 → 导入流水或凭证 → 对账和差异复核。' : 'Set accounts and opening balances, import transactions, reconcile and review differences.'}</li>
        <li>{zh ? '检查凭证与报表 → 计提折旧和税费 → 结转损益 → 按月结账。' : 'Check vouchers and reports, book depreciation and taxes, carry profit forward and close each month.'}</li>
        <li>{zh ? '导出报税准备资料和完整账套备份；实际税务申报由用户自行完成。' : 'Export filing preparation documents and a complete backup. Submit actual tax returns yourself.'}</li>
      </ol>}
      <div className="flex flex-wrap gap-4 mt-5 text-sm text-blue-600">
        <Link to="/reconciliation" className="underline">{zh ? '选择对账场景 →' : 'Choose a reconciliation scenario →'}</Link>
        <Link to="/reports?tab=periods" className="underline">{zh ? '打开月末检查 →' : 'Open month-end review →'}</Link>
      </div>
      <Link className="inline-block mt-6 text-sm text-blue-600 underline" to="/about">{zh ? '查看价格、授权和版本说明' : 'Pricing, license and release details'}</Link>
    </div>
  );
}
