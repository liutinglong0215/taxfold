export type ReleaseNote = { zh: string; en: string };
export type Release = { version: string; date: string; changes: ReleaseNote[]; beta?: boolean };

export function isBetaVersion(version: string): boolean {
  return releases.find(r => r.version === version)?.beta === true;
}

export const releases: Release[] = [
  {
    version: '1.1.0-beta.1', beta: true, date: '2026-12-26',
    changes: [
      { zh: '新增开始使用向导，串联科目与期初设置、数据导入、凭证复核和月度结账流程', en: 'Added a getting-started guide covering opening balances, imports, voucher review and period closing' },
      { zh: '新增全年示例账套入口，使用独立合成数据演示收支、退款、折旧、税费及结转，便于核对报表结果', en: 'Added a full-year demo workspace with separate synthetic transactions, refunds, depreciation, taxes and closing entries' },
      { zh: '新增财务资料批量导出，支持 Excel 工作簿和 CSV 文件包，便于复核、归档与交接', en: 'Added batch financial exports as an Excel workbook or CSV archive for review, archiving and handover' },
      { zh: '完善核算校验，覆盖借贷余额方向、累计折旧、增值税留抵、所得税累计取数和现金流收支口径', en: 'Strengthened accounting validation for balances, accumulated depreciation, VAT credits, cumulative income tax and cash flows' },
      { zh: '加强凭证与结账保护，完善编号唯一性、修改留痕、冲销关联、折旧撤销及结账前检查', en: 'Strengthened voucher numbering, revision history, reversal links, depreciation rollback and pre-close checks' },
      { zh: '优化更新体验，修复重复下载与差分回退二次下载；测试通道支持记住选择并正确识别转正式版', en: 'Improved updates with download deduplication, no differential fallback re-downloads, remembered channel preferences and correct prerelease ordering' },
    ],
  },
  {
    version: '1.0.0', date: '2026-12-26',
    changes: [
      { zh: '首个正式版本，提供本地离线运行的数据对账与记账工作台，业务资料保存在本机', en: 'First stable release of the offline reconciliation and bookkeeping workspace, with data stored locally' },
      { zh: '支持 CSV、Excel 和 JSON 导入，提供字段映射、格式校验与数据预览', en: 'CSV, Excel and JSON imports with field mapping, validation and data preview' },
      { zh: '支持精确匹配、组合匹配、金额与日期容差、正负冲抵和差异审查，可导出对账结果', en: 'Exact and split matching, amount and date tolerances, offsets, discrepancy review and reconciliation exports' },
      { zh: '提供会计科目、期初余额、记账凭证、辅助核算、账簿、月度结账及期末结转', en: 'Accounts, opening balances, vouchers, auxiliary records, ledgers, monthly closing and period-end transfers' },
      { zh: '提供利润表、资产负债表和现金流量表，支持固定资产折旧与发票台账管理', en: 'Income statement, balance sheet and cash flow statement, fixed-asset depreciation and invoice registers' },
      { zh: '支持自定义税费规则、取数追溯和申报资料导出；税费结果用于人工复核与报税准备', en: 'Custom tax rules, source tracing and filing-preparation exports for manual review' },
      { zh: '提供多账套、备份恢复、离线授权、中英文界面和深色模式', en: 'Workspaces, backup and restore, offline licensing, Chinese and English interfaces and dark mode' },
    ],
  },
];

export const currentVersion = releases[0].version;
