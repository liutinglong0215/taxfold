export type ReleaseNote = { zh: string; en: string };
export type Release = { version: string; date: string; changes: ReleaseNote[]; beta?: boolean };

// 新版本发布时在这里最上面加一条，并把 apps/desktop/package.json 的 version 改成相同的版本号。
export function isBetaVersion(version: string): boolean {
  const found = releases.filter(function (r) { return r.version === version; });
  if (found.length === 0) return false;
  return found[0].beta === true;
}

export const releases: Release[] = [
  {
    "version": "1.5.4-beta.1",
    "beta": true,
    "date": "2026-12-26",
    "changes": [
      {
        "zh": "修复账簿贷方余额方向、累计折旧净额、末级科目结转和现金流收支净额混淆",
        "en": "Corrected credit balances, contra-asset presentation, posting-account closing and gross cash flows"
      },
      {
        "zh": "修复增值税留抵接续、发票核对口径及税费分录；所得税增加累计预缴与纳税调整取数",
        "en": "Fixed VAT credits, invoice comparisons and tax entries; added cumulative income-tax adjustments and prepayments"
      },
      {
        "zh": "凭证编号防重复，修改保留历史；自动凭证撤销联动台账，结账增加前置检查",
        "en": "Reserved voucher numbers, revision history, register-aware removal and pre-close checks"
      },
      {
        "zh": "试用延长至 30 天；到期后仍可查看历史资料、导出 Excel/CSV 和完整账套备份",
        "en": "30-day trial; historical records, Excel/CSV exports and complete workspace backups remain available after expiry"
      },
      {
        "zh": "新增全年合成示例账套和开始使用入口；明确价格、续期、换机和服务范围",
        "en": "Added a full-year synthetic demo and getting-started page, with clear pricing and service terms"
      },
      {
        "zh": "备份按账套隔离并包含现存原文件，恢复为新账套，保留原有数据和账号",
        "en": "Workspace-scoped backups include available source files; restoration creates a new workspace without overwriting data"
      },
      {
        "zh": "修复更新下载重复触发和差分回退二次下载；侧栏简化为“关于”",
        "en": "Prevented duplicate downloads and differential fallback re-downloads; simplified the About navigation item"
      },
      {
        "zh": "移除程序内微信售后与授权二维码和联系文案",
        "en": "Removed in-app WeChat support and license QR/contact content"
      }
    ]
  },
  {  
    version: '1.5.3',
    beta: true,
    date: '2026-12-25',  
    changes: [  
      { zh: '修复：检查更新可能提示“无法连接 GitHub”（GitHub 接口限流导致），现在改从不受限流的发布源获取最新版本；手动点“检查更新”会立即重新获取', en: 'Fixed: update checks could report GitHub as unreachable because of GitHub API rate limits; the check now uses the release feed, and manual checks always refresh' },  
      { zh: '修复：点击“立即更新并重启”时提示“Please check update first”，无法下载更新', en: 'Fixed: clicking Update and restart could fail with Please check update first and never start the download' },
      { zh: '新增“接受测试版（Beta）”设置：在“关于”页的版本更新卡片中开启后，会提示测试版更新；未开启时只提示正式版', en: 'Added an Accept beta versions setting to the update card on the About page; when it is off, only stable releases are offered' },
      { zh: '测试版本会在侧边栏和“关于与更新记录”页的版本号旁显示 Beta 标记', en: 'Beta builds now show a Beta label next to the version number in the sidebar and on the About page' },
      { zh: '下载新版本时会显示下载进度条和百分比，下载完成后自动重启并安装', en: 'Downloading a new version shows a progress bar and percentage, then restarts into the installer automatically' },
    ],  
  },
  {
    version: '1.5.2',
    date: '2026-12-25',
    changes: [
      { zh: '修复：在“数据管理”点击“导出备份”会清空当前数据的问题。请立即更新，更新前不要点击“导出备份”', en: 'Fixed: "Export backup" in Data management erased the current data. Update now and do not use "Export backup" before updating' },
      { zh: '修复：部分请求参数不正确时软件报错，现在会给出明确的提示', en: 'Fixed: some invalid requests caused an internal error; they now return a clear message' },
      { zh: '导入数据时，某一列为空不再导致整行被判定为无效', en: 'An empty cell no longer makes the whole row invalid when importing' },
      { zh: '修复：登记或删除发票后，发票台账顶部的销项/进项汇总没有立即更新', en: 'Fixed: the sales and purchase totals at the top of the invoice register did not refresh after adding or deleting an invoice' },
    ],
  },
  {
    version: '1.5.1',
    date: '2026-12-25',
    changes: [
      { zh: '新增检查更新：启动时检查一次，之后每 6 小时自动检查有没有新版本，也可以在“关于”页手动检查。发现新版本时侧边栏和“关于”页会提示，点击“立即更新并重启”即可自动下载、重启并完成安装', en: 'Added update checks: the app looks for a newer release when it starts and then every 6 hours, or on demand from the About page. When one is available the sidebar and About page say so, and "Update and restart" downloads it, restarts and installs it for you' },
    ],
  },
  {
    version: '1.5.0',
    date: '2026-12-25',
    changes: [
      { zh: '对账引擎新增组合匹配：一笔收款可以对应多笔订单，一笔订单也可以由多笔付款组成', en: 'Split matching: one payout can cover several orders, and one order can be paid in several instalments' },
      { zh: '对账引擎新增正负冲抵：同一编号、金额相反的两条记录（如销售与退款）视为匹配', en: 'Offset matching: two records with the same key and opposite amounts, such as a sale and its refund, count as matched' },
      { zh: '未匹配的记录可以给出疑似候选，由人工确认；同一编号有多条记录时按金额和日期自动区分', en: 'Unmatched rows can get suggested candidates for manual review; rows sharing a key are told apart by amount and date' },
      { zh: '疑似重复：同一编号在一边出现多次、另一边较少时，多出的记录标为“疑似重复”而不是“缺失”', en: 'Duplicate candidates: when a key occurs more often on one side, the extra rows are flagged as duplicates instead of missing' },
      { zh: '导入 CSV 自动识别 GBK/GB18030 编码，也可以手动指定；日期支持 20260115、2026/01/15 和 Excel 序列号', en: 'CSV imports detect GBK/GB18030 encoding automatically or use a chosen one; dates accept 20260115, 2026/01/15 and Excel serial numbers' },
      { zh: '对账结果可以导出 Excel（差异明细和汇总两个工作表），CSV 导出按列平铺两边字段', en: 'Reconciliation results export to Excel with detail and summary sheets; the CSV export spreads both sides into columns' },
      { zh: '对账任务可以重新运行和复制；已匹配的结果可以一键生成记账凭证', en: 'Reconciliation jobs can be re-run and copied; matched results can be turned into bookkeeping vouchers in one step' },
      { zh: '记账凭证支持修改和红冲，凭证行可以填写辅助核算（客户/供应商）', en: 'Vouchers can be edited and reversed with a red-letter voucher; lines can carry an auxiliary label such as a customer or supplier' },
      { zh: '新增期初余额录入，账簿、资产负债表和现金流量表都计入期初余额', en: 'Opening balances can be entered and are included in the ledger, balance sheet and cash flow statement' },
      { zh: '新增结账管理：按月结账后锁定该期间的凭证，可反结账；新增期末结转和本年利润结转到利润分配', en: 'Period closing locks a month\'s vouchers until it is reopened; closing entries carry income and expense to 本年利润 and on to 利润分配' },
      { zh: '新增现金流量表（经营活动、投资活动、筹资活动）', en: 'Added a cash flow statement for operating, investing and financing activities' },
      { zh: '新增固定资产：登记资产、按月计提折旧并自动生成凭证', en: 'Added fixed assets: register assets, depreciate monthly and create the vouchers automatically' },
      { zh: '新增发票台账：登记销项和进项发票，并与同期申报计税依据核对', en: 'Added an invoice register for sales and purchase invoices, checked against the taxable base of the same period' },
      { zh: '税费计算结果可以一键生成缴税凭证', en: 'A tax calculation can be booked as a payable voucher in one step' },
      { zh: '新增数据管理：导出备份、从备份恢复、清理已导入的原始文件', en: 'Added data management: export a backup, restore from it and remove imported source files' },
    ],
  },
  {
    version: '1.4.2',
    date: '2026-12-25',
    changes: [
      { zh: '修复：勾选“记住账号”“记住密码”后，重新打开软件没有记住的问题。深色模式、语言等设置同样会在重新打开后保留', en: 'Fixed: "Remember account" and "Remember password" were not applied after reopening the app. Dark mode, language and other settings now also survive a restart' },
    ],
  },
  {
    version: '1.4.1',
    date: '2026-12-25',
    changes: [
      { zh: '授权码支持绑定电脑：激活页面和“关于”页显示本机机器码，授权码只能在签发时指定的电脑上使用', en: 'License keys can be bound to one computer: the activation page and the About page show the machine code, and a key only works on the computer it was issued for' },
      { zh: '新增“忘记密码”：可以用密码重置码或授权码在本机重置密码；两者都丢失时，可由软件提供方签发密码重置码', en: 'Added "Forgot password": reset the password on this computer with a reset code or a license key, or with a reset key issued by the software provider if both are lost' },
      { zh: '注册后会显示密码重置码，在“关于”页可以随时查看', en: 'Registration shows a password reset code, which can also be viewed on the About page' },
      { zh: '登录页可以记住账号和密码', en: 'The sign-in page can remember the account and password' },
    ],
  },
  {
    version: '1.4.0',
    date: '2026-12-24',
    changes: [
      { zh: '税费计算支持自定义导出模板：用 Excel 做好版式，在格子里写占位符（例如 {{tax}} 表示应纳税额），导出时按模板填入数据', en: 'Tax exports can follow your own Excel template: design the layout, put placeholders in the cells ({{tax}} for tax due) and the export fills it in' },
      { zh: '导出模板可以设置数字显示格式、按凭证条数自动重复取数明细行、在金额为 0 时隐藏所在行；可以保存多个模板，导出时选择', en: 'Templates can format numbers, repeat a row once per source voucher and hide rows whose amount is zero; save several and pick one when exporting' },
      { zh: '提供示例模板和占位符说明，可以下载后照着修改', en: 'A sample template with a placeholder reference is available to download and adapt' },
    ],
  },
  {
    version: '1.3.0',
    date: '2026-12-24',
    changes: [
      { zh: '总览页新增经营概况：按本月、本季或本年显示营业收入、净利润、退款和应缴税费，数据来自记账凭证，与利润表的口径一致', en: 'The overview now shows a business summary for the month, quarter or year: revenue, net profit, refunds and tax due, taken from vouchers using the same basis as the income statement' },
      { zh: '总览页显示近 6 个月的收入和净利润走势、各项费用及其占收入的比例', en: 'The overview shows a 6-month revenue and profit trend and each expense with its share of revenue' },
      { zh: '总览页显示银行存款、库存现金、应收账款、应付账款的余额和本期凭证数', en: 'The overview shows bank, cash, receivable and payable balances and the number of vouchers in the period' },
    ],
  },
  {
    version: '1.2.1',
    date: '2026-12-24',
    changes: [
      { zh: '新增 7 天试用：首次使用起可试用 7 天，试用结束后需要输入授权码；删除数据或重装软件不会重新计算试用期', en: 'Added a 7-day trial: the app can be tried for 7 days from first use, after which a license key is required; deleting data or reinstalling does not restart the trial' },
      { zh: '试用期内可以在“关于”页直接输入授权码转为正式版', en: 'A license key can be entered on the About page during the trial to switch to the full version' },
      { zh: '“关于”页显示软件提供方的联系方式', en: 'The About page shows how to contact the software provider' },
    ],
  },
  {
    version: '1.2.0',
    date: '2026-12-24',
    changes: [
      { zh: '软件更名为 Taxfold，原有数据、登录状态和设置会自动沿用', en: 'Renamed the app to Taxfold; existing data, sign-in and settings carry over automatically' },
      { zh: '新增授权激活：输入授权码后才能使用，授权码包含授权对象和到期日期', en: 'Added license activation: a license key is required and carries the licensee and expiry date' },
      { zh: '工程支持在 macOS 上打包', en: 'The project can now be packaged on macOS' },
    ],
  },
  {
    version: '1.1.0',
    date: '2026-12-24',
    changes: [
      { zh: '新增记账报税：会计科目、记账凭证、账簿、利润表和资产负债表', en: 'Added bookkeeping: chart of accounts, vouchers, ledger, income statement and balance sheet' },
      { zh: '记账凭证支持用 CSV、Excel 批量导入，系统自动检查借贷是否平衡', en: 'Vouchers can be imported from CSV or Excel, with automatic debit and credit balance checks' },
      { zh: '新增税费计算：税费规则可以自定义，内置 5 套模板，并可导出申报 Excel', en: 'Added tax calculation with customizable rules, 5 built-in templates and Excel export' },
      { zh: '数据集页面可以直接预览导入的表格数据', en: 'Imported tables can be previewed on the Datasets page' },
      { zh: '安装包支持升级安装并保留数据；重复安装时会提示覆盖安装或卸载', en: 'The installer upgrades in place and keeps data; reinstalling offers repair or uninstall' },
      { zh: '新增“关于与更新记录”页面，可以查看功能介绍和版本更新内容', en: 'Added the About page with a feature overview and release notes' },
    ],
  },
  {
    version: '1.0.0',
    date: '2026-12-23',
    changes: [
      { zh: '首个桌面版本：数据导入、数据对账、差异审查和总览看板', en: 'First desktop release: data import, reconciliation, discrepancy review and dashboard' },
      { zh: '界面支持中英文切换，默认中文', en: 'Chinese and English interface, Chinese by default' },
      { zh: '可以完全离线运行，数据保存在本机', en: 'Runs fully offline; data stays on this computer' },
    ],
  },
];

export const currentVersion = releases[0].version;
