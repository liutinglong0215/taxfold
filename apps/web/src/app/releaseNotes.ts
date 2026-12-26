export type ReleaseNote = { zh: string; en: string };
export type Release = { version: string; date: string; changes: ReleaseNote[]; beta?: boolean };

export function isBetaVersion(version: string): boolean {
  return releases.find(r => r.version === version)?.beta === true;
}

export const releases: Release[] = [
  {
    version: '1.2.4-beta', date: '2026-12-26', beta: true,
    changes: [
      {zh:'所有业务页面统一铺满侧栏右侧可用宽度，按窗口尺寸保留一致边距',en:'Business pages fill the available content width with responsive spacing'},
      {zh:'修复总览趋势图负值柱越界：收入与净利润共用零轴及比例，正负区域与月份标签分开',en:'Keep positive and negative trend bars within a shared scale and zero axis, separate from month labels'},
      {zh:'完善窄窗口图表排列，保留自动更新配置恢复和中文PDF解析修复',en:'Improve narrow-window chart layout while retaining updater recovery and Chinese PDF extraction fixes'},
    ],
  },
  {
    version: '1.2.3-beta', date: '2026-12-26', beta: true,
    changes: [
      {zh:'修复自动更新缺少 app-update.yml 时下载失败；目录打包及安装包均包含更新配置',en:'Include updater configuration in directory builds and installers to fix missing app-update.yml download failures'},
      {zh:'更新配置缺失时在用户目录恢复，保留已有配置；补充真实更新组件下载、缓存、校验和重试测试',en:'Recover missing configuration in the user profile while preserving existing settings; validate real updater downloads, cache, checksums and retries'},
      {zh:'保留中文PDF识别及原件重新解析修复；受影响旧版请手动覆盖安装本版一次',en:'Keep Chinese PDF extraction and re-extraction fixes; affected older builds require one manual installer update'},
    ],
  },
  {
    version: '1.2.2-beta', date: '2026-12-26', beta: true,
    changes: [
      {zh:'修复中文电子发票PDF字段为空：按版面关联标签与数值，兼容分散字符、合计金额和购销双方名称',en:'Read Chinese invoice PDFs by page layout, including spaced labels, totals and buyer/seller names'},
      {zh:'PDF文字不足时自动本地转图OCR，兼容扫描件与金额小数点间空白',en:'Locally render and OCR PDFs with insufficient text, including scanned invoices'},
      {zh:'未确认原件支持重新解析，保留原件与历史；旧文件重传可刷新旧识别结果',en:'Re-extract unconfirmed originals while preserving files and history; re-uploaded legacy files refresh extraction'},
      {zh:'星号税额保留人工复核，仅提供差额填入建议；增加缺失字段与多张发票提示',en:'Keep starred tax values for human review, offer explicit difference suggestions, and identify missing fields or multiple invoices'},
    ],
  },
  {
    version: '1.2.1-beta', date: '2026-12-26', beta: true,
    changes: [
      {zh:'修复登录到期后页面仍保留登录状态的问题：自动返回登录页并显示重新登录提示',en:'Expired sessions now return to sign-in automatically with a clear message'},
      {zh:'统一处理接口401，覆盖检查更新、上传、导出、备份、原件和PDF请求',en:'Unified 401 handling for update checks, uploads, exports, backups, originals and PDFs'},
      {zh:'修复检查更新失败无反馈；网络异常显示错误并允许重试',en:'Update-check failures now show an error and allow retry'},
      {zh:'退出时清理当前会话查询缓存，避免旧请求干扰重新登录；保留已保存账套与记住账号设置',en:'Clear session query cache and ignore stale requests while keeping saved accounting data and remembered sign-in preferences'},
    ],
  },
  {
    version: '1.2.0-beta', date: '2026-12-26', beta: true,
    changes: [
      {zh:'新增财务工作台：资金余额核对、未达项说明、客户供应商、部分核销、退款及账龄',en:'New finance workspace with balance reconciliation, parties, allocations, refunds and aging'},
      {zh:'导入增加来源模板、金额预检与重复检查，资金来源防止跨任务重复入账',en:'Reusable import mappings, amount previews, duplicate checks and source-level posting protection'},
      {zh:'新增原件保存、XML/OFD/PDF文字提取及图片本地OCR，确认后生成待复核草稿',en:'Original documents with local extraction and OCR, human confirmation and voucher drafts'},
      {zh:'凭证支持草稿记账、复制与修改记录，增加常用模板、周期草稿和分类建议',en:'Draft posting, copying, history, reusable templates, monthly drafts and classification suggestions'},
      {zh:'新增期间对比、试算平衡、项目部门利润、PDF打印及资产处置',en:'Comparative reports, trial balance, project and department profit, PDF exports and asset disposal'},
      {zh:'新增自动备份、保留策略、恢复演练和月末复核快照；升级启动刷新界面缓存',en:'Automatic verified backups, retention, restore rehearsal, month-end snapshots and fresh renderer loading'},
    ],
  },
  {
    version: '1.1.0', date: '2026-12-26',
    changes: [
      { zh: '测试版转为正式版：新增业务场景预设、全年示例、财务资料批量导出和月末检查', en: 'Promoted to stable with scenario presets, a full-year demo, batch financial exports and month-end review' },
      { zh: '报表金额可展开贡献分录，再查看凭证及关联业务来源；税费展示规则与取数快照', en: 'Trace report amounts to contributing entries, vouchers and linked sources, with tax-rule snapshots' },
      { zh: '修正经营所得 9 万元税档、折旧最后一期尾差、停用科目贷方发生额和账簿金额精度', en: 'Corrected the income-tax bracket, final depreciation rounding, credit-only inactive accounts and ledger precision' },
      { zh: '对账增加币种隔离和组合唯一性判断，避免跨币种冲抵及多解组合被自动判为匹配', en: 'Isolated currencies and required unique split groups to avoid unsupported automatic matches' },
      { zh: '金额输入按分校验，日期采用本地日历；优化弹窗键盘操作、表格滚动和错误提示', en: 'Validated integer-cent inputs, used local calendar dates, and improved keyboard dialogs, table scrolling and errors' },
      { zh: '正式版默认仅接收正式更新，保留备份恢复、到期查看与导出；全部改进经过回归与二进制验收', en: 'Stable-only updates by default, with backups and exports after expiry; changes verified with regression and binary acceptance checks' },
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
