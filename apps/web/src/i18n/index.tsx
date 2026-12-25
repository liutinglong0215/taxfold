import { createContext, useContext, useState, type ReactNode } from 'react';

export type Lang = 'zh' | 'en';

const STORAGE_KEY = 'taxfold_lang';
// The app was previously named ReconDesk; keep the language chosen under that name.
const PREVIOUS_STORAGE_KEYS = ['recondesk_lang'];

// [中文, English]
const dict = {
  'common.loading': ['加载中…', 'Loading…'],
  'common.cancel': ['取消', 'Cancel'],
  'common.back': ['返回', 'Back'],
  'common.close': ['关闭', 'Close'],
  'common.create': ['创建', 'Create'],
  'common.creating': ['创建中…', 'Creating…'],
  'common.review': ['审查', 'Review'],
  'common.delete': ['删除', 'Delete'],
  'common.deleteDataset': ['确定删除这个数据集吗？', 'Delete this dataset?'],
  'common.created': ['创建时间', 'Created'],
  'common.name': ['名称', 'Name'],
  'common.status': ['状态', 'Status'],
  'common.filter': ['筛选：', 'Filter:'],
  'common.all': ['全部', 'All'],

  'nav.overview': ['总览', 'Overview'],
  'nav.datasets': ['数据集', 'Datasets'],
  'nav.recon': ['对账', 'Reconciliation'],
  'nav.discrepancies': ['差异审查', 'Discrepancies'],
  'nav.light': ['浅色模式', 'Light mode'],
  'nav.dark': ['深色模式', 'Dark mode'],
  'nav.logout': ['退出登录', 'Logout'],

  'auth.tagline': ['记账报税与对账', 'Bookkeeping, tax and reconciliation'],
  'auth.login': ['登录', 'Sign in'],
  'auth.signingIn': ['登录中…', 'Signing in…'],
  'auth.loginFailed': ['登录失败', 'Login failed'],
  'auth.email': ['邮箱', 'Email'],
  'auth.password': ['密码', 'Password'],
  'auth.noAccount': ['还没有账号？', 'No account?'],
  'auth.register': ['注册', 'Register'],
  'auth.registerTagline': ['创建账号', 'Create your account'],
  'auth.displayName': ['显示名称', 'Display name'],
  'auth.passwordHint': ['密码（至少 8 位）', 'Password (min 8 chars)'],
  'auth.registerFailed': ['注册失败', 'Registration failed'],
  'auth.creatingAccount': ['创建中…', 'Creating account…'],
  'auth.createAccount': ['创建账号', 'Create account'],
  'auth.haveAccount': ['已有账号？', 'Already have an account?'],
  'auth.forgot': ['忘记密码？', 'Forgot password?'],
  'auth.rememberAccount': ['记住账号', 'Remember account'],
  'auth.rememberPassword': ['记住密码', 'Remember password'],
  'auth.rememberPasswordHint': ['“记住密码”会把密码保存在这台电脑上，只在自己专用的电脑上勾选。', '"Remember password" saves the password on this computer. Tick it only on a computer that you alone can access.'],
  'auth.forgotTitle': ['重置密码', 'Reset password'],
  'auth.forgotHint': ['软件不联网，密码只能在本机重置。输入注册时的邮箱，然后用自己的重置码、授权码，或软件提供方签发的密码重置码来设置新密码。', 'The app works offline, so a password can only be reset on this computer. Enter the email you registered with, then set a new password with your reset code, a license key, or a reset key issued by the software provider.'],
  'auth.accountCode': ['账号识别码', 'Account code'],
  'auth.accountCodeHint': ['重置码和授权码都丢了？把这个账号识别码发给软件提供方，对方核实后会给您一个密码重置码。', 'Lost your reset code and license key? Send this account code to the software provider. Once they have checked who you are, they will send you a reset key.'],
  'auth.resetMethod': ['验证方式', 'Verification'],
  'auth.method.reset_code': ['我的密码重置码', 'My reset code'],
  'auth.method.license': ['授权码', 'License key'],
  'auth.method.official': ['软件提供方签发的密码重置码', 'Reset key issued by the software provider'],
  'auth.codePlaceholder.reset_code': ['输入 8 位密码重置码，例如 7K3M-9QXD', 'Enter the 8-character reset code, e.g. 7K3M-9QXD'],
  'auth.codePlaceholder.license': ['在这里粘贴授权码', 'Paste your license key here'],
  'auth.codePlaceholder.official': ['在这里粘贴密码重置码', 'Paste the reset key here'],
  'auth.newPassword': ['新密码（至少 8 位）', 'New password (min 8 chars)'],
  'auth.confirmPassword': ['再输入一次新密码', 'Repeat the new password'],
  'auth.passwordMismatch': ['两次输入的密码不一致', 'The two passwords do not match'],
  'auth.resetBtn': ['重置密码', 'Reset password'],
  'auth.resetFailed': ['重置没有完成，请重试。', 'The reset could not be completed. Please try again.'],
  'auth.resetting': ['正在重置…', 'Resetting…'],
  'auth.resetDone': ['密码已重置', 'Password reset'],
  'auth.resetDoneHint': ['请用新密码登录。数据都还在，其他地方保存的旧密码已清除。', 'Sign in with your new password. All of your data is untouched and the old saved password has been removed.'],
  'auth.backToLogin': ['返回登录', 'Back to sign in'],
  'auth.next': ['下一步', 'Next'],
  'auth.lookupFailed': ['没有找到这个邮箱对应的账号，请核对后重试。', 'No account was found for this email. Check it and try again.'],
  'auth.resetCodeTitle': ['密码重置码', 'Password reset code'],
  'auth.resetCodeAbout': ['忘记密码时，用它在本机重置密码。请抄下来妥善保管，不要发给别人。', 'Use it to reset your password on this computer if you forget it. Write it down, keep it safe and do not share it.'],
  'auth.showResetCode': ['查看重置码', 'Show reset code'],
  'auth.newResetCode': ['重新生成重置码', 'Generate a new code'],
  'auth.regenerateConfirm': ['查看会生成一个新的重置码，旧的重置码立即失效。继续吗？', 'Showing the code generates a new one and the old code stops working. Continue?'],
  'auth.resetCodeAfterRegister': ['账号创建成功！这是你的密码重置码，忘记密码时需要用它。请记下来。', 'Your account is ready. This is your password reset code. You will need it if you forget your password, so write it down.'],
  'auth.copyCode': ['复制', 'Copy'],
  'auth.copied': ['已复制', 'Copied'],

  'dash.loading': ['正在加载总览…', 'Loading dashboard…'],
  'dash.loadFailed': ['总览加载失败：', 'Failed to load dashboard:'],
  'dash.noData': ['暂无数据，请先创建工作空间。', 'No data available. Create a workspace to get started.'],
  'dash.title': ['总览', 'Overview'],
  'dash.datasets': ['数据集', 'Datasets'],
  'dash.jobs': ['对账任务', 'Recon Jobs'],
  'dash.matched': ['已匹配', 'Matched'],
  'dash.pending': ['待审查', 'Pending Review'],
  'dash.matchRate': ['匹配率', 'Match Rate'],
  'dash.matchSummary': ['{matched} 条已匹配，共 {total} 条已处理（所有已完成任务）。', '{matched} matched / {total} total processed across all completed jobs.'],
  'dash.matchDef': ['口径：已匹配数 /（已匹配数 + 未匹配数）', 'Definition: matched_records / (matched_records + unmatched_records)'],
  'dash.recentJobs': ['最近的对账任务', 'Recent Reconciliation Jobs'],
  'dash.noJobs': ['还没有对账任务', 'No reconciliation jobs yet'],
  'dash.noJobsHint': ['导入数据集，创建你的第一个对账任务', 'Import datasets and create your first reconciliation job'],
  'dash.recon': ['数据对账', 'Reconciliation'],
  'dash.period': ['统计期间', 'Period'],
  'dash.period.month': ['本月', 'Month'],
  'dash.period.quarter': ['本季', 'Quarter'],
  'dash.period.year': ['本年', 'Year'],
  'dash.prev.month': ['上月', 'last month'],
  'dash.prev.quarter': ['上季', 'last quarter'],
  'dash.prev.year': ['上年', 'last year'],
  'dash.biz': ['经营概况', 'Business overview'],
  'dash.bizRange': ['{start} 至 {end}，来自记账凭证', '{start} to {end}, from vouchers'],
  'dash.income': ['营业收入', 'Revenue'],
  'dash.netProfit': ['净利润', 'Net profit'],
  'dash.refund': ['退款', 'Refunds'],
  'dash.tax': ['应缴税费', 'Tax due'],
  'dash.vsPrev': ['较{prev}同期', 'vs same days of {prev}'],
  'dash.profitMargin': ['利润率 {pct}%', 'Profit margin {pct}%'],
  'dash.refundCount': ['{count} 笔', '{count} vouchers'],
  'dash.refundPct': ['占收入 {pct}%', '{pct}% of revenue'],
  'dash.taxFoot': ['最近一次计算：{start} 至 {end}，{rule}', 'Latest calculation: {start} to {end}, {rule}'],
  'dash.taxNone': ['还没有计算过税费', 'No tax calculation yet'],
  'dash.noVouchers': ['还没有记账凭证。录入或导入凭证后，这里会显示收入、利润、退款等数据。', 'No vouchers yet. Enter or import vouchers to see revenue, profit and refunds here.'],
  'dash.trend': ['近 6 个月走势', 'Last 6 months'],
  'dash.expenses': ['费用构成', 'Expenses'],
  'dash.expenseShare': ['占收入的比例', 'share of revenue'],
  'dash.expenseNone': ['本期没有费用', 'No expenses in this period'],
  'dash.balances': ['资金与往来', 'Cash and receivables'],
  'dash.vouchers': ['本期凭证', 'Vouchers this period'],
  'dash.voucherUnit': ['张', ''],
  'dash.refundDef': ['口径：退款是本期收入科目的借方发生额（不含结转到本年利润的凭证），即退款和销售退回的金额。', 'Definition: refunds are this period\'s debits to income accounts (excluding carry-forward vouchers), i.e. refunds and sales returns.'],
  'dash.unit': ['元', 'CNY'],

  'ds.title': ['数据集', 'Datasets'],
  'ds.subtitle': ['导入 CSV、XLSX 或 JSON 文件用于对账', 'Import CSV, XLSX, or JSON files for reconciliation'],
  'ds.new': ['新建数据集', 'New Dataset'],
  'ds.empty': ['暂无数据集', 'No datasets yet'],
  'ds.emptyHint': ['创建数据集并导入数据，即可开始', 'Create a dataset and import your data to get started'],
  'ds.file': ['文件', 'File'],
  'ds.rows': ['行数', 'Rows'],
  'ds.uploadFile': ['上传文件', 'Upload file'],
  'ds.preview': ['预览数据', 'Preview data'],
  'ds.previewTitle': ['数据预览', 'Data preview'],
  'ds.previewTotal': ['共 {total} 行', '{total} rows'],
  'ds.noRows': ['还没有可显示的数据，请先上传并导入文件', 'No data to show yet; upload and import a file first'],
  'ds.newTitle': ['新建数据集', 'New Dataset'],
  'ds.namePlaceholder': ['数据集名称', 'Dataset name'],
  'ds.descPlaceholder': ['描述（可选）', 'Description (optional)'],
  'ds.importTitle': ['导入文件', 'Import File'],
  'ds.selectFile': ['选择 CSV、XLSX 或 JSON 文件（最大 50 MB）', 'Select CSV, XLSX, or JSON file (max 50 MB)'],
  'ds.selected': ['已选择：', 'Selected:'],
  'ds.uploading': ['上传中…', 'Uploading…'],
  'ds.uploadPreview': ['上传并预览', 'Upload & Preview'],
  'ds.rowsSuffix': [' 行', ' rows detected.'],
  'ds.warnings': ['警告：', 'Warnings:'],
  'ds.mapTitle': ['将源文件的列映射到标准字段', 'Map source columns to canonical fields'],
  'ds.skip': ['— 跳过 —', '— skip —'],
  'ds.keep': ['（保持原样）', ' (keep as-is)'],
  'ds.importing': ['导入中…', 'Importing…'],
  'ds.import': ['导入', 'Import'],
  'ds.importDone': ['导入已开始！', 'Import started successfully!'],
  'ds.importDoneHint': ['正在后台处理数据，刷新后可查看状态。', 'Processing rows in the background. Refresh to see the status.'],

  'recon.title': ['对账任务', 'Reconciliation Jobs'],
  'recon.subtitle': ['比较数据集并找出差异', 'Compare datasets and detect discrepancies'],
  'recon.new': ['新建任务', 'New Job'],
  'recon.empty': ['暂无对账任务', 'No jobs yet'],
  'recon.emptyHint': ['请先导入数据集，再创建对账任务', 'Import datasets first, then create a reconciliation job'],
  'recon.newTitle': ['新建对账任务', 'New Reconciliation Job'],
  'recon.jobNamePlaceholder': ['任务名称', 'Job name'],
  'recon.sourceA': ['数据源 A', 'Source A'],
  'recon.sourceB': ['数据源 B', 'Source B'],
  'recon.selectDataset': ['选择数据集…', 'Select dataset…'],
  'recon.matchFields': ['匹配字段（逗号分隔）', 'Match fields (comma-separated)'],
  'recon.amountTol': ['金额容差', 'Amount tolerance'],
  'recon.dateTol': ['日期容差（天）', 'Date tolerance (days)'],
  'recon.createJob': ['创建任务', 'Create Job'],
  'recon.run': ['运行', 'Run'],
  'recon.export': ['导出', 'Export'],
  'recon.results': ['结果', 'Results'],
  'recon.summary': ['{matched} 条已匹配 · {unmatched} 条未匹配 · {disc} 条差异', '{matched} matched · {unmatched} unmatched · {disc} discrepancies'],
  'recon.nRows': ['{n} 行', '{n} rows'],
  'recon.noResults': ['该筛选条件下没有结果', 'No results for this filter'],
  'recon.diffFields': ['差异字段：', 'Diff fields:'],

  'disc.title': ['差异审查', 'Discrepancies'],
  'disc.subtitle': ['审查并处理数据差异', 'Review and resolve data discrepancies'],
  'disc.category': ['类别', 'Category'],
  'disc.allCategories': ['全部类别', 'All categories'],
  'disc.allStatuses': ['全部状态', 'All statuses'],
  'disc.explanation': ['说明', 'Explanation'],
  'disc.total': ['共 {n} 条', '{n} total'],
  'disc.prev': ['上一页', 'Previous'],
  'disc.next': ['下一页', 'Next'],
  'disc.page': ['第 {page} 页，共 {pages} 页', 'Page {page} of {pages}'],
  'disc.empty': ['没有差异', 'No discrepancies'],
  'disc.emptyHint': ['当前筛选条件下全部正常', 'All clear for the selected filters'],
  'disc.reviewTitle': ['审查差异', 'Review Discrepancy'],
  'disc.notesPlaceholder': ['备注（可选）…', 'Optional notes…'],
  'disc.sourceA': ['数据源 A：', 'Source A:'],
  'disc.sourceB': ['数据源 B：', 'Source B:'],
  'disc.accept': ['接受', 'Accept'],
  'disc.reject': ['驳回', 'Reject'],
  'disc.resolve': ['标记已解决', 'Resolve'],

  'nav.vouchers': ['记账凭证', 'Vouchers'],
  'nav.ledger': ['账簿与科目', 'Ledger & Accounts'],
  'nav.reports': ['财务报表', 'Statements'],
  'nav.tax': ['税费计算', 'Taxes'],
  'nav.bookkeeping': ['记账报税', 'Bookkeeping'],
  'nav.sectionRecon': ['数据对账', 'Reconciliation'],
  'nav.about': ['关于与更新记录', 'About & release notes'],

  'about.title': ['关于 Taxfold', 'About Taxfold'],
  'about.version': ['当前版本', 'Version'],
  'about.current': ['当前版本', 'Current version'],
  'about.featuresTitle': ['功能介绍', 'What it does'],
  'about.n1': ['数据对账', 'Reconciliation'],
  'about.f1': ['导入两份数据，按单号逐条比较，找出金额、日期不一致和只有一边才有的记录', 'Import two datasets and compare them row by row to find amount and date mismatches and records missing on one side'],
  'about.n2': ['记账报税', 'Bookkeeping & tax'],
  'about.f2': ['录入记账凭证，查看账簿和财务报表，按规则计算税费并导出申报数据', 'Record vouchers, view the ledger and financial statements, calculate tax by rule and export filing data'],
  'about.n3': ['数据安全', 'Your data'],
  'about.f3': ['数据保存在本机，不联网也能使用；界面支持中英文切换', 'Data is stored on this computer and the app works offline; the interface supports Chinese and English'],
  'about.changelogTitle': ['版本更新记录', 'Release notes'],
  'about.whatsNewTitle': ['这个版本更新了什么', 'What’s new'],
  'about.disclaimer': ['内置税费模板的税率和计算口径仅供参考，使用前请由会计人员核对。本软件生成的是申报所需的数据，不能直接向税务部门申报。', 'Built-in tax rates are for reference only; have an accountant verify them. This app produces filing data and does not file directly with the tax authority.'],
  'about.dataLocation': ['数据保存位置', 'Data location'],
  'about.licenseTitle': ['授权信息', 'License'],

  'license.title': ['激活授权', 'Activate your license'],
  'license.subtitle': ['记账报税与对账', 'Bookkeeping, tax and reconciliation'],
  'license.hint': ['请输入授权码。授权码由软件提供方签发，包含授权对象和到期日期。', 'Enter the license key you received. It states who it is licensed to and when it expires.'],
  'license.placeholder': ['在这里粘贴授权码', 'Paste your license key here'],
  'license.activate': ['激活', 'Activate'],
  'license.activating': ['正在激活…', 'Activating…'],
  'license.missing': ['本机还没有激活授权，请输入授权码后继续使用。', 'This computer has no active license. Enter a license key to continue.'],
  'license.invalid': ['授权码无效，请核对后重新输入。', 'This license key is not valid. Check it and try again.'],
  'license.expired': ['授权已到期，请续期后再使用。', 'Your license has expired. Please renew it to continue.'],
  'license.clock': ['系统日期早于上次使用的日期，请把系统时间调准后再打开软件。', 'The system date is earlier than the last time the app was used. Correct the system clock and reopen the app.'],
  'license.unknown': ['授权不可用，请重新激活。', 'The license is not usable. Please activate it again.'],
  'license.trial': ['试用版', 'Trial'],
  'license.trialExpired': ['7 天试用期已结束，请输入授权码后继续使用。', 'Your 7-day trial has ended. Enter a license key to continue.'],
  'license.activateFromTrial': ['如需继续使用，请输入授权码转为正式版。', 'To keep using the app, enter a license key to activate it.'],
  'license.trialBanner': ['试用剩余', 'Trial'],
  'license.trialDays': ['天', 'days'],
  'license.wrongMachine': ['此授权码是授权给另一台电脑的。请把本机机器码发给软件提供方，重新获取授权码。', 'This license key was issued for another computer. Send the machine code above to the software provider to get a new key.'],
  'license.machineCode': ['本机机器码', 'Machine code'],
  'license.machineHint': ['把这个机器码发给软件提供方，获取针对这台电脑签发的授权码。', 'Send this code to the software provider to get a license key issued for this computer.'],
  'license.machineUnavailable': ['无法读取本机机器码，请联系软件提供方。', 'The machine code could not be read. Contact the software provider.'],
  'license.contact': ['如需购买或续期授权，请联系软件提供方（QQ：892719092）', 'To buy or renew a license, contact the software provider (QQ: 892719092)'],
  'license.licensee': ['授权给', 'Licensed to'],
  'license.expires': ['到期日期', 'Expires'],
  'license.permanent': ['永久', 'Never'],
  'license.daysLeft': ['剩余天数', 'Days left'],
  'license.deactivate': ['解除本机授权', 'Deactivate on this computer'],
  'license.deactivateConfirm': ['解除后本机将无法继续使用，确定解除吗？', 'After deactivating, the app cannot be used on this computer until it is activated again. Continue?'],

  'acc.date': ['日期', 'Date'],
  'acc.no': ['凭证号', 'No.'],
  'acc.summary': ['摘要', 'Summary'],
  'acc.account': ['科目', 'Account'],
  'acc.debit': ['借方', 'Debit'],
  'acc.credit': ['贷方', 'Credit'],
  'acc.amount': ['金额', 'Amount'],
  'acc.code': ['科目代码', 'Code'],
  'acc.name': ['名称', 'Name'],
  'acc.category': ['类别', 'Category'],
  'acc.save': ['保存', 'Save'],
  'acc.cancel2': ['取消', 'Cancel'],
  'acc.delete': ['删除', 'Delete'],
  'acc.addLine': ['添加一行', 'Add line'],
  'acc.removeLine': ['移除', 'Remove'],
  'acc.search': ['查询', 'Search'],
  'cat.asset': ['资产', 'Assets'],
  'cat.liability': ['负债', 'Liabilities'],
  'cat.equity': ['所有者权益', 'Equity'],
  'cat.income': ['收入', 'Income'],
  'cat.expense': ['费用', 'Expenses'],

  'vou.title': ['记账凭证', 'Vouchers'],
  'vou.subtitle': ['录入每一笔收支，系统会自动检查借贷是否平衡', 'Record income and expenses; debits and credits are checked for balance'],
  'vou.new': ['新建凭证', 'New voucher'],
  'vou.empty': ['还没有凭证', 'No vouchers yet'],
  'vou.emptyHint': ['点击“新建凭证”录入第一笔收支，或者批量导入', 'Create your first voucher or import from a file'],
  'vou.totalDebit': ['借方合计', 'Total debit'],
  'vou.totalCredit': ['贷方合计', 'Total credit'],
  'vou.balanced': ['已平衡', 'Balanced'],
  'vou.unbalanced': ['不平衡', 'Not balanced'],
  'vou.lines': ['至少两行，借方合计须等于贷方合计', 'At least two lines; total debit must equal total credit'],
  'vou.deleteConfirm': ['确定删除这张凭证吗？', 'Delete this voucher?'],
  'vou.import': ['批量导入', 'Import'],
  'vou.template': ['下载导入模板', 'Download template'],
  'vou.importHint': ['支持 CSV 和 Excel。列名为：凭证日期、凭证号、摘要、科目代码、借方金额、贷方金额。凭证号相同的行会合并成一张凭证，借贷不平衡的凭证会被跳过。', 'CSV or Excel with columns: voucher date, voucher no., summary, account code, debit, credit. Rows with the same voucher number form one voucher; unbalanced vouchers are skipped.'],
  'vou.importResult': ['已导入 {created} 张，跳过 {skipped} 张', 'Imported {created}, skipped {skipped}'],
  'vou.saved': ['凭证已保存', 'Voucher saved'],

  'led.title': ['账簿与科目', 'Ledger & Accounts'],
  'led.subtitle': ['查看各科目的期初余额、本期发生额和期末余额', 'Opening balance, period activity and closing balance by account'],
  'led.from': ['开始日期', 'From'],
  'led.to': ['结束日期', 'To'],
  'led.opening': ['期初余额', 'Opening'],
  'led.periodDebit': ['本期借方', 'Debit'],
  'led.periodCredit': ['本期贷方', 'Credit'],
  'led.closing': ['期末余额', 'Closing'],
  'led.detailTitle': ['明细账', 'Account detail'],
  'led.back': ['返回余额表', 'Back to summary'],
  'led.accountsTitle': ['会计科目', 'Chart of accounts'],
  'led.addAccount': ['新增科目', 'Add account'],
  'led.empty': ['该期间没有发生额', 'No activity in this period'],

  'rep.title': ['财务报表', 'Financial Statements'],
  'rep.income': ['利润表', 'Income statement'],
  'rep.balance': ['资产负债表', 'Balance sheet'],
  'rep.asOf': ['截至日期', 'As of'],
  'rep.incomeTotal': ['收入合计', 'Total income'],
  'rep.expenseTotal': ['费用合计', 'Total expenses'],
  'rep.netProfit': ['净利润', 'Net profit'],
  'rep.assets': ['资产', 'Assets'],
  'rep.liabilities': ['负债', 'Liabilities'],
  'rep.equity': ['所有者权益', 'Equity'],
  'rep.balancedOk': ['报表平衡：资产 = 负债 + 所有者权益', 'Balanced: assets = liabilities + equity'],
  'rep.balancedBad': ['报表不平衡：资产与“负债 + 所有者权益”不相等', 'Not balanced: assets differ from liabilities + equity'],

  'tax.title': ['税费计算', 'Taxes'],
  'tax.subtitle': ['按可自定义的规则计算应纳税额，并导出申报数据', 'Calculate tax due with customizable rules and export filing data'],
  'tax.rulesTitle': ['税费规则', 'Tax rules'],
  'tax.newRule': ['新建规则', 'New rule'],
  'tax.editRule': ['修改规则', 'Edit rule'],
  'tax.ruleName': ['规则名称', 'Name'],
  'tax.taxpayerType': ['适用纳税人', 'Taxpayer type'],
  'tax.rate': ['税率', 'Rate'],
  'tax.rateHint': ['填小数，例如 3% 填 0.03', 'As a decimal, e.g. 0.03 for 3%'],
  'tax.quickDeduction': ['速算扣除数', 'Quick deduction'],
  'tax.exemptionLimit': ['每月免税额度', 'Monthly exemption limit'],
  'tax.exemptionHint': ['计税依据不超过额度和月数之积时免税；留空表示没有免税', 'Exempt while the taxable amount is within limit × months; leave blank for none'],
  'tax.brackets': ['分级税率表', 'Brackets'],
  'tax.surcharges': ['附加税费', 'Surcharges'],
  'tax.bases': ['取数科目', 'Bases'],
  'tax.baseKey': ['标识', 'Key'],
  'tax.baseLabel': ['名称', 'Label'],
  'tax.baseCodes': ['科目代码（逗号分隔）', 'Account codes (comma-separated)'],
  'tax.inBase': ['计入计税依据', 'In taxable base'],
  'tax.reduceBase': ['从计税依据中扣减', 'Deducted'],
  'tax.version': ['规则版本', 'Version'],
  'tax.builtinNote': ['内置模板的税率仅供参考，使用前请由会计人员核对。', 'Built-in rates are for reference only; have an accountant verify them before use.'],
  'tax.invalidJson': ['分级税率表或附加税费不是有效的 JSON', 'Brackets or surcharges is not valid JSON'],
  'tax.calcTitle': ['计算税费', 'Calculate'],
  'tax.pickRule': ['选择规则', 'Rule'],
  'tax.calcBtn': ['计算', 'Calculate'],
  'tax.taxable': ['计税依据', 'Taxable amount'],
  'tax.taxDue': ['应纳税额', 'Tax'],
  'tax.totalDue': ['合计应缴', 'Total payable'],
  'tax.history': ['计算记录', 'History'],
  'tax.export': ['导出 Excel', 'Export Excel'],
  'tax.showDetail': ['查看取数明细', 'Show source lines'],
  'tax.hideDetail': ['收起取数明细', 'Hide source lines'],
  'tax.emptyHistory': ['还没有计算记录', 'No calculations yet'],
  'tax.step': ['计算步骤', 'Steps'],
  'tax.tplTitle': ['导出模板', 'Export templates'],
  'tax.tplIntro': ['用 Excel 做好版式，在格子里写占位符（例如 {{tax}} 表示应纳税额），导出时就会按模板填好数据。', 'Design the layout in Excel and put placeholders in the cells ({{tax}} for the tax due); exports then follow your template.'],
  'tax.tplSample': ['下载示例模板', 'Download sample template'],
  'tax.tplName': ['模板名称', 'Template name'],
  'tax.tplFile': ['Excel 模板文件', 'Excel template file'],
  'tax.tplUpload': ['上传模板', 'Upload template'],
  'tax.tplEmpty': ['还没有导出模板。可以先下载示例模板，照着修改后再上传。', 'No templates yet. Download the sample, adapt it and upload it.'],
  'tax.tplDownload': ['下载模板文件', 'Download template file'],
  'tax.tplDelete': ['删除', 'Delete'],
  'tax.tplDeleteConfirm': ['确定删除这个导出模板吗？', 'Delete this export template?'],
  'tax.tplUses': ['占位符', 'Placeholders'],
  'tax.exportFormat': ['导出格式', 'Export format'],
  'tax.defaultFormat': ['默认格式', 'Default layout'],

  'status.completed': ['已完成', 'completed'],
  'status.failed': ['失败', 'failed'],
  'status.processing': ['处理中', 'processing'],
  'status.pending': ['待处理', 'pending'],
  'status.completed_with_warnings': ['已完成（有警告）', 'completed with warnings'],
  'status.running': ['运行中', 'running'],
  'status.queued': ['排队中', 'queued'],
  'status.draft': ['草稿', 'draft'],
  'status.cancelled': ['已取消', 'cancelled'],
  'status.open': ['待处理', 'open'],
  'status.reviewed': ['已审查', 'reviewed'],
  'status.resolved': ['已解决', 'resolved'],
  'status.reopened': ['已重新打开', 'reopened'],

  'category.matched': ['已匹配', 'matched'],
  'category.missing_in_a': ['A 中缺失', 'missing in a'],
  'category.missing_in_b': ['B 中缺失', 'missing in b'],
  'category.amount_mismatch': ['金额不一致', 'amount mismatch'],
  'category.date_mismatch': ['日期不一致', 'date mismatch'],
  'category.reference_mismatch': ['关联号不一致', 'reference mismatch'],
  'category.ambiguous_match': ['匹配不唯一', 'ambiguous match'],
  'category.duplicate_candidate': ['疑似重复', 'duplicate candidate'],
  'category.invalid_record': ['无效记录', 'invalid record'],
} as const;

export type TKey = keyof typeof dict;
type Params = Record<string, string | number>;

function readInitialLang(): Lang {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
      ?? PREVIOUS_STORAGE_KEYS.map((k) => localStorage.getItem(k)).find((v) => v !== null);
    return stored === 'en' ? 'en' : 'zh';
  } catch {
    return 'zh';
  }
}

let current: Lang = readInitialLang();

export function t(key: TKey): string {
  return dict[key][current === 'zh' ? 0 : 1];
}

export function tf(key: TKey, params: Params): string {
  return t(key).replace(/\{(\w+)\}/g, (_, name: string) => String(params[name]));
}

function lookup(prefix: 'status' | 'category', value: string, fallback: string): string {
  const entry = (dict as Record<string, readonly [string, string]>)[`${prefix}.${value}`];
  return entry ? entry[current === 'zh' ? 0 : 1] : fallback;
}

export function tStatus(value: string): string {
  return lookup('status', value, value);
}

export function tCategory(value: string): string {
  return lookup('category', value, value.replace(/_/g, ' '));
}

const locale = () => (current === 'zh' ? 'zh-CN' : 'en-US');

export function fmtDate(value: string): string {
  return new Date(value).toLocaleDateString(locale());
}

export function fmtDateTime(value: string): string {
  return new Date(value).toLocaleString(locale(), { dateStyle: 'medium', timeStyle: 'short' });
}

interface I18nValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: TKey) => string;
  tf: (key: TKey, params: Params) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(current);

  const setLang = (next: Lang) => {
    current = next;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {}
    document.documentElement.lang = next === 'zh' ? 'zh-CN' : 'en';
    setLangState(next);
  };

  return <I18nContext.Provider value={{ lang, setLang, t, tf }}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
