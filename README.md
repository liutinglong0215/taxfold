# Taxfold

**本地对账与记账软件：核对订单和流水，复核凭证与报表，整理报税准备资料。**

[![Release](https://img.shields.io/badge/Releases-下载安装包-brightgreen)](../../releases)
[![License](https://img.shields.io/badge/前端与桌面外壳-MIT-blue.svg)](LICENSE)

Taxfold 面向需要核对订单、收款和银行流水的小微企业经营者、出纳及会计，把 **数据导入 → 对账与差异复核 → 记账凭证 → 财务报表 → 报税准备资料导出** 放在同一个 Windows 桌面工作台中。业务数据保存在本机，日常核算可以离线进行。

免费试用 **30 天**，标准价 **¥299/年 · 单台电脑**；到期保留历史资料查看与导出。前端与桌面外壳开源，商业后端以编译程序提供。

## 为什么考虑 Taxfold

| 你的任务 | Taxfold 的处理方式 | 可以核对的证据 |
| --- | --- | --- |
| 找出订单、收款和银行到账的差异 | 精确匹配、金额/日期容差、组合匹配；差异保留说明和审查记录 | [对账页面源码](apps/web/src/features/reconciliation/ReconciliationPage.tsx)、[场景样例](samples/reconciliation/README.md) |
| 在对账后继续记账和出报表 | 对账结果可生成凭证，再按凭证汇总账簿、三大报表和税费测算 | [凭证页面](apps/web/src/features/accounting/VouchersPage.tsx)、[财务报表页面](apps/web/src/features/accounting/ReportsPage.tsx) |
| 核对金额从哪里来 | 1.1.0 正式版支持报表金额展开到分录，再查看凭证及已关联的原始业务记录；税费展示历史规则快照 | [金额追溯说明](docs/product/workflow.md#金额追溯)、[验收记录](docs/verification/README.md) |
| 在结账前集中发现问题 | 1.1.0 正式版汇总损益结转、报表平衡、折旧、凭证编号、发票关联与未复核差异 | [月末检查说明](docs/product/workflow.md#月末检查) |
| 保存和交接财务资料 | 单账套备份、恢复到新账套，1.1.0 提供 Excel/CSV 财务资料批量导出 | [数据管理页面](apps/web/src/features/accounting/DataPage.tsx)、[下载版本验收](docs/releases/acceptance.md) |

**当前正式版：1.1.0**。场景化对账、报表金额追溯、月末检查、开始使用向导和财务资料批量导出均已交付。[能力与版本清单](docs/product/capabilities.json)列出范围；[1.1.0 更新说明](docs/releases/1.1.0.md)列出核算及体验修复。

**最新测试版：[1.2.4-beta](https://github.com/liutinglong0215/taxfold/releases/tag/v1.2.4-beta)**。所有业务页面铺满侧栏右侧可用宽度；修复趋势图负值柱越界，正负金额共用零轴和比例，窄窗口卡片按两列排列。[本版更新](docs/releases/1.2.4-beta.md) · [本版验收](docs/verification/1.2.4-beta.md)。正式版保持1.1.0。

本版验证前端45项、桌面回归17项、真实桌面44项及136个页面状态，覆盖800至2560像素的六档窗口及七类趋势数据。此前自动更新配置恢复、中文PDF识别和原件重新解析继续保留。旧版出现`app-update.yml`缺失错误时，请下载安装包覆盖安装一次。

![Taxfold 总览](docs/screenshots/1.2.4-beta/dashboard.png)

*界面来自1.2.4-beta实际打包程序，使用独立合成账套；正式版1.1.0的界面与验收见[历史记录](docs/verification/README.md)。*

<details>
<summary>查看 1.2.0-beta 新增复核流程界面</summary>

![1.2.0-beta 手续费收款分录预览](docs/screenshots/1.2.0-beta/fee-preview.png)

*来自 1.2.0-beta 实际打包程序，使用隔离合成账套；更多界面见[财务工作台说明](docs/product/finance-workspace.md)。*

</details>

<details>
<summary>查看 1.2.2-beta 中文PDF复核界面</summary>

![1.2.2-beta 中文PDF字段复核](docs/screenshots/1.2.2-beta/invoice-pdf-review.png)

*来自1.2.2-beta实际打包程序，票据与账套均为合成数据。*

</details>

<details>
<summary>查看1.2.4-beta全宽凭证与负值趋势图</summary>

![全宽凭证](docs/screenshots/1.2.4-beta/vouchers.png)

![亏损趋势](docs/screenshots/1.2.4-beta/trend-loss-only.png)

*均为实际打包程序与合成数据。*

</details>

## 下载与试用

1. 体验财务工作台及最新修复可下载 [1.2.4-beta 测试版](https://github.com/liutinglong0215/taxfold/releases/tag/v1.2.4-beta)；日常正式版下载 [1.1.0 正式版](https://github.com/liutinglong0215/taxfold/releases/tag/v1.1.0)。[1.0.0](https://github.com/liutinglong0215/taxfold/releases/tag/v1.0.0) 保留作为基础版本。
2. 双击安装。安装后可以完全离线使用，不需要另外安装 Python 或 Node.js。
3. 从本机第一次打开软件起可以**免费试用 30 天**，试用期内全部功能可用，侧边栏会显示剩余天数。
4. 试用结束后进入历史资料只读模式，仍可查看、导出 Excel/CSV 和备份；新增、修改和重新计算需有效授权。标准价 **¥299/年 · 单台电脑**，详见[价格与服务](#价格与服务)。

软件启动时会检查有没有新版本，之后每 6 小时自动检查一次，也可以在“关于与更新记录”页手动检查。发现新版本时侧边栏和“关于”页会提示，点击“立即更新并重启”即可自动下载、重启并完成安装。

更多功能说明见 [功能介绍与亮点](docs/功能介绍与亮点.md)。遇到问题或有建议，可以在本仓库提 [Issue](../../issues)，或按[价格与服务](#价格与服务)中的方式联系软件提供方。

## 按一条业务流程开始

1. **导入业务数据**：准备订单、收款或结算与银行流水，确认关联号、金额和日期的字段映射。
2. **核对并复核差异**：选择相应业务场景，检查退款、手续费差额、分批到账和跨月日期。预设不会自动忽略手续费或连接平台、银行。
3. **核对记账凭证**：将已匹配结果生成凭证，检查科目及借贷方向；未匹配的记录保留人工处理。
4. **核对报表与税费**：查看账簿、利润表、资产负债表和现金流量表。1.1.0 正式版可点击金额查看贡献分录及凭证来源。
5. **检查、结账与导出**：先处理月末检查提示，复核适用税费规则，再完成结转、结账和资料导出。实际税务申报由用户完成。

建议先使用[三组可复算样例](samples/reconciliation/README.md)体验退款与手续费差额、跨月合并到账和分次付款，再导入自己的业务数据。新功能范围与验证方式见[使用流程说明](docs/product/workflow.md)。

## 数据对账

- **数据导入**：支持 CSV、XLSX、JSON，自动识别表结构、推断字段类型、映射列并校验数据
- **数据预览**：导入后的表格可以在界面上直接查看，支持分页
- **编码识别**：CSV 自动识别 UTF-8 和 GBK/GB18030 编码，也可以手动指定；日期支持 `20260115`、`2026/01/15` 和 Excel 序列号
- **对账引擎**：精确匹配、组合键匹配、金额容差、日期容差；支持组合匹配（一笔收款对应多笔订单，或一笔订单由多笔付款组成）和正负冲抵（同一编号、金额相反的两条记录视为匹配）
- **差异识别**：共 9 类，包括已匹配、缺失、金额/日期/关联编号不一致、疑似重复、匹配不唯一、无效记录
- **结果可解释**：每一条匹配或不匹配都附有文字说明
- **疑似重复与候选**：同一编号在一边多出的记录标为「疑似重复」；未匹配的记录给出疑似候选供人工确认
- **审查流程**：可以接受、驳回或标记差异为已解决，并在处理时填写备注
- **结果导出**：支持导出 Excel（差异明细 + 汇总两个工作表）和 CSV（两边字段按列平铺），并做了公式注入防护
- **生成凭证**：已匹配的对账结果一键生成记账凭证；对账任务可以重新运行和复制

## 记账与报税准备

- **会计科目与期初余额**：内置《小企业会计准则》常用科目，可以新增；支持录入期初余额
- **记账凭证**：在界面上录入，或用 CSV、Excel 批量导入，自动检查借贷是否平衡；凭证可以修改，冲销会生成一张借贷相反的反向分录凭证，并保护原凭证不被修改
- **辅助核算**：凭证行可以填写客户或供应商
- **账簿**：科目余额表、明细账和跨期汇总，可以按期间查询
- **财务报表**：利润表、资产负债表（自动检查是否平衡）和现金流量表（经营、投资、筹资三类活动）
- **结账管理**：按月结账后锁定该期间的凭证，可以反结账；期末结转损益和本年利润
- **税费计算**：税费规则可以自定义，包括取数科目、税率、速算扣除数、分级税率表、免税额度和附加税费，内置 5 套模板作为起点；计算结果列出公式和取数快照；1.1.0 正式版支持从取数行打开当前凭证，并显示规则快照的适用期间
- **申报数据导出**：导出 Excel，支持默认格式，也可以用自定义 Excel 模板（在格子里写占位符）导出
- **缴税凭证**：税费计算结果可以一键生成计提凭证
- **固定资产**：登记固定资产，按月计提折旧并自动生成凭证
- **发票台账**：登记销项和进项发票，并与同期申报计税依据核对
- **数据管理**：1.1.0 支持 Excel/CSV 财务资料批量导出；单账套备份包含业务数据、历史版本、规则和现存原文件；恢复到新账套，不覆盖其他账套和账号；原文件清理需确认

**金额范围**：单项及汇总金额绝对值须小于 1 万亿元，金额按分处理；无效或超限输入明确拒绝。组合匹配仅在限定候选中找到唯一组合时自动确认，跨币种不组合；退款、冲抵及多解须复核。

**重要说明**：内置模板的税率和计算口径仅供参考，使用前必须由会计人员核对并按实际情况修改。本软件生成的是申报所需的数据，不能直接向税务部门申报。

## 授权

软件提供 30 天试用，试用结束后查看和导出仍可使用，新增、修改和重新计算需要有效授权。授权码里写着授权给谁、到哪天到期，由软件提供方签发。

- **试用**：从本机第一次打开软件算起可以试用 30 天，侧边栏会显示剩余天数；试用期结束后可继续查看和导出历史资料，新增或修改业务需要有效授权
- **试用不可重置**：试用开始日期同时记录在用户目录、`%LOCALAPPDATA%` 和注册表（`HKCU\Software\Taxfold`）中，删除数据目录或其中任一处都不会重新计算试用期
- **激活**：登录后如果没有有效授权，会进入激活页面，粘贴授权码后点击“激活”。
- **到期**：授权到期后保留历史资料查看、Excel/CSV 导出和完整账套备份；新增、修改和重新计算需续期。
- **查看**：“关于与更新记录”页面显示授权对象、到期日期和剩余天数；剩余不足 30 天时会标黄提示。
- **离线验证**：授权码的验证完全在本机完成，不需要联网。
- **绑定电脑**：授权码只能在被授权的那台电脑上使用。激活页面和“关于与更新记录”页面都会显示本机机器码，把它发给软件提供方，签发时会写进授权码。
- **换电脑**：新电脑需要重新签发授权码。在新电脑的激活页面查看机器码并发给软件提供方；旧电脑上的授权码仍留在旧电脑上，可以在“关于”页面解除。

**获取授权码**：按[价格与服务](#价格与服务)中的方式联系软件提供方，说明授权对象和使用期限，并提供本机机器码。

## 忘记密码

软件不联网，密码只能在本机重置。登录页点击“忘记密码”，可以用三种方式验证：

- **密码重置码**：注册时显示的 8 位码，在“关于”页可以随时查看。这是最常用的方式。
- **授权码**：输入任意一个有效的授权码。
- **官方密码重置码**：重置码和授权码都丢失时使用。把“忘记密码”页面上显示的**账号识别码**发给软件提供方（[价格与服务](#价格与服务)），核实身份后会签发一个重置码。它只对该账号有效，7 天内有效，只能使用一次。

## 界面截图

### 1. 总览与经营概况

实时查看整体匹配率、数据集数量、对账任务结果和差异分布；下方按本月、本季或本年显示营业收入、净利润、应缴税费，以及近 6 个月的走势和各项费用占比。

![总览与经营概况](docs/screenshots/dashboard.png)

### 2. 数据集管理

对 CSV、Excel（XLSX）和 JSON 文件自动识别表头、推断字段类型（文本、数字、日期、货币），并映射到标准字段。

![数据集管理](docs/screenshots/datasets.png)

### 3. 对账执行与结果说明

按规则确定性地执行匹配，支持金额容差、日期范围、组合匹配和正负冲抵，并给出清晰易懂的文字说明。

![对账执行与结果说明](docs/screenshots/reconciliation.png)

### 4. 差异审查与处理

并排对比对不上的记录，按类别汇总，可以人工判定，并在处理时填写备注。

![差异审查与处理](docs/screenshots/discrepancies.png)

### 5. 记账凭证

在界面上录入或批量导入凭证，系统自动检查借贷是否平衡；支持修改、红冲和辅助核算。

![记账凭证](docs/screenshots/vouchers.png)

### 6. 账簿与科目

查看科目余额表、明细账和跨期汇总，可以按期间查询；期初余额在这里录入。

![账簿与科目](docs/screenshots/ledger.png)

### 7. 财务报表

自动生成利润表、资产负债表和现金流量表，报表数据全部来自凭证。

![财务报表](docs/screenshots/reports.png)

### 8. 税费计算与申报数据导出

按可自定义的规则计算应纳税额，计算结果可以追溯到凭证，并导出申报数据。

![税费计算与申报数据导出](docs/screenshots/tax.png)

### 9. 开始使用与全年示例（1.1.0）

按向导完成账套设置与业务核对，也可以打开独立的全年合成示例，先熟悉流程和报表。

![开始使用与全年示例](docs/screenshots/getting-started.png)

### 10. 财务资料批量导出（1.1.0）

将账套中的财务资料导出为 Excel 工作簿或 CSV 文件包，配合备份和恢复完成资料归档与交接。

![财务资料导出与备份](docs/screenshots/data-management.png)

### 11. 场景化对账（1.1.0 正式版）

选择订单收款、结算到账或应收付款场景，下载双方样例后确认字段映射；差额仍保留人工复核。

![业务场景与样例下载](docs/screenshots/scenario-presets.png)

### 12. 月末检查（1.1.0 正式版）

按月份区分结账阻断项和待复核事项，保留人工核对银行、单据和适用政策的步骤。

![月末检查与处理入口](docs/screenshots/month-end-review.png)

### 13. 金额与凭证来源追溯（1.1.0 正式版）

从报表金额展开实际贡献分录，再从凭证号查看业务来源，核对原始数据与账务之间的关系。

![报表金额追溯](docs/screenshots/report-trace.png)

![凭证与原始业务行](docs/screenshots/voucher-source.png)

## 技术栈

| 层 | 技术 |
|-------|-----------|
| 桌面外壳 | Electron、electron-builder |
| 前端 | React 19、TypeScript、Vite、Tailwind CSS、TanStack Query |
| 后端 | Python 3.11+、FastAPI、SQLAlchemy 2.x、Alembic |
| 数据库 | SQLite |
| 登录认证 | JWT（python-jose）、bcrypt |

## 桌面应用（Windows 和 macOS）

桌面应用把后端和前端一起打进安装包，目标电脑上不需要安装 Python 或 Node.js，并且可以完全离线启动。

- **数据位置**：数据库、上传的文件、密钥和授权信息保存在 `%APPDATA%\Taxfold\data`（macOS 上是 `~/Library/Application Support/Taxfold/data`）。新安装时数据库是空的，不会读取也不会影响开发目录里的数据。
- **只在本机可用**：后端只监听 `127.0.0.1`，每次启动时自动选择一个空闲端口，局域网里的其他电脑访问不到。
- **语言**：界面默认是中文。侧边栏底部（登录页在右上角）有语言开关，可以切换成英文，选择会被记住。
- **名称与图标**：应用名称、窗口标题和图标在 `apps/desktop/package.json` 和 `apps/desktop/build/icon.ico` 中配置。

### 打包安装包

本仓库只包含前端和桌面外壳的源码，后端不提供源码，因此无法从本仓库完整编译安装包。普通用户请直接到 [Releases](../../releases) 下载。

如果你要基于本仓库自行打包，需要先取得后端程序，放到 `apps/desktop/backend-dist/TaxfoldAPI/`（Windows 下应能看到 `TaxfoldAPI.exe`）。后端程序可以从 Releases 下载，也可以从已安装的软件目录 `resources\backend\TaxfoldAPI\` 复制。然后准备好 Node.js 18+，执行：

```bash
cd apps/desktop
npm install
npm run dist
```

生成的安装包在 `apps/desktop/release/` 目录下。

### 安装、升级与卸载

用户数据保存在 `%APPDATA%\Taxfold\data`，安装、升级、覆盖安装和卸载都不会删除它。

| 情况 | 安装程序的行为 |
|---|---|
| 本机没有安装 | 直接安装 |
| 已安装相同版本 | 弹出提示，可选择“覆盖安装”“卸载”或“取消” |
| 已安装旧版本 | 弹出提示，确认后更新安装到新版本，数据保留 |
| 安装包比已安装的版本旧 | 弹出提示并说明是降级，确认后才会安装 |

以静默方式安装（命令行加 `/S`）时不弹提示，一律按更新安装处理。

如果从 GitHub 下载超时，可以在当前终端里临时指定国内镜像：

```powershell
$env:ELECTRON_MIRROR='https://npmmirror.com/mirrors/electron/'
$env:ELECTRON_BUILDER_BINARIES_MIRROR='https://npmmirror.com/mirrors/electron-builder-binaries/'
```

升级安装会沿用原来安装时的目录。软件早期叫 ReconDesk，因此在这之前安装过的电脑升级后，安装目录名仍然是 ReconDesk；全新安装的目录名是 Taxfold。这只影响文件夹名称，不影响功能，用户数据保存在另一个位置，不受影响。

### 在 macOS 上打包

macOS 版必须在 Mac 电脑上打包，Windows 和 Linux 无法代替，因为后端程序需要针对 macOS 单独编译。

需要先准备好：

- Node.js 18+
- macOS 版后端程序，放到 `apps/desktop/backend-dist/TaxfoldAPI/`

```bash
cd apps/desktop
npm install
npm run dist:mac
```

生成的文件在 `apps/desktop/release/` 目录下：`.dmg` 是安装镜像，`-mac.zip` 是压缩包版本。默认按打包这台 Mac 的芯片类型（Intel 或 Apple 芯片）生成；要同时生成两种，在 `apps/desktop` 目录下执行 `npm run build && npx electron-builder --mac --x64 --arm64`。

**关于 macOS 的安全提示**：没有经过苹果签名和公证的应用，首次打开时系统会提示“无法打开”或“来自身份不明的开发者”。此时可以在该应用上点击右键选择“打开”，或在“系统设置”的“隐私与安全性”中点“仍要打开”。正式对外分发的话，需要加入 Apple 开发者计划，给应用做签名和公证，这一步需要在 macOS 上配置 Apple 开发的证书。

### 不打包，直接运行

需要先把后端程序放到 `apps/desktop/backend-dist/TaxfoldAPI/`（见上面的说明），然后：

```bash
cd apps/desktop
npm install
npm run build
npm start
```

## 开发环境

### 环境要求

- Node.js 18+
- Git

### 前端开发环境

前端需要连接后端才能登录和使用。本仓库不包含后端源码，开发时使用已编译的后端程序：先按「打包安装包」的说明把后端程序放到 `apps/desktop/backend-dist/TaxfoldAPI/`。

启动后端（Windows，在项目根目录执行；macOS 或 Linux 去掉 `.exe`）：

```bash
apps\desktop\backend-dist\TaxfoldAPI\TaxfoldAPI.exe --port 8000
```

另开一个终端启动前端：

```bash
cd apps/web
npm install
# 创建 .env.local：
echo "VITE_API_URL=http://localhost:8000/api/v1" > .env.local
npm run dev
```

前端页面：http://localhost:5173 ，后端接口文档：http://localhost:8000/api/docs

## 代码检查

```bash
cd apps/web
npm run lint
npm run build
```

## 项目结构

```
taxfold/
├── apps/
│   ├── web/                    # React 前端
│   │   └── src/
│   │       ├── app/            # 应用外壳、登录状态、语言开关
│   │       ├── i18n/           # 中英文文案
│   │       ├── features/       # 登录注册、总览、数据集、对账、差异审查、记账报税、授权
│   │       └── lib/            # 接口调用
│   └── desktop/                # Electron 外壳和打包脚本
├── samples/                    # 演示用的示例 CSV
│   ├── sample_sales.csv
│   └── sample_payments.csv
├── test-data/                  # 对账功能的测试数据
└── docs/                       # 截图、操作视频与文档
```

后端（Python、FastAPI）不包含在本仓库中，以编译好的程序随安装包提供，详见下面的「许可证」。

## 示例数据

可以用 `samples/` 目录里的示例文件试用：

- `sample_sales.csv`：销售交易记录（数据源 A）
- `sample_payments.csv`：支付渠道记录（数据源 B）

其中包含：完全匹配、金额不一致、日期不一致、记录缺失、重复记录和无效记录。

## 架构

```mermaid
graph TB
    Web[React 前端] --> API[FastAPI 后端]
    API --> Auth[JWT 登录认证]
    API --> Engine[对账引擎]
    API --> Ingest[文件导入]
    API --> DB[(SQLite)]
    Engine --> Norm[数据标准化]
    Engine --> Match[匹配策略]
    Engine --> Detect[差异识别]
```

## 接口列表

| 方法 | 路径 | 说明 |
|--------|------|-------------|
| POST | /api/v1/auth/register | 注册用户 |
| POST | /api/v1/auth/login | 登录 |
| GET | /api/v1/workspaces | 查询工作空间列表 |
| POST | /api/v1/workspaces/{id}/datasets | 创建数据集 |
| POST | /api/v1/workspaces/{id}/datasets/{id}/upload | 上传文件 |
| POST | /api/v1/workspaces/{id}/datasets/{id}/import | 按字段映射导入 |
| POST | /api/v1/workspaces/{id}/reconciliation/jobs | 创建对账任务 |
| POST | /api/v1/workspaces/{id}/reconciliation/jobs/{id}/run | 运行对账任务 |
| GET | /api/v1/workspaces/{id}/reconciliation/jobs/{id}/results | 查看对账结果 |
| GET | /api/v1/workspaces/{id}/discrepancies | 查询差异列表 |
| POST | /api/v1/workspaces/{id}/discrepancies/{id}/review | 审查差异 |
| GET | /api/v1/workspaces/{id}/reconciliation/jobs/{id}/export | 导出 Excel / CSV |
| GET | /api/v1/workspaces/{id}/dashboard | 总览指标 |
| PUT | /api/v1/workspaces/{id}/accounting/vouchers/{id} | 修改凭证 |
| POST | /api/v1/workspaces/{id}/accounting/vouchers/{id}/reverse | 红冲凭证 |
| PUT | /api/v1/workspaces/{id}/accounting/opening-balances | 保存期初余额 |
| GET/POST/DELETE | /api/v1/workspaces/{id}/accounting/periods | 结账管理 |
| POST | /api/v1/workspaces/{id}/accounting/closing-entries | 期末结转 |
| GET | /api/v1/workspaces/{id}/accounting/cash-flow | 现金流量表 |
| CRUD | /api/v1/workspaces/{id}/accounting/fixed-assets | 固定资产 |
| POST | /api/v1/workspaces/{id}/accounting/fixed-assets/depreciate | 计提折旧 |
| CRUD | /api/v1/workspaces/{id}/accounting/invoices | 发票台账 |
| POST | /api/v1/workspaces/{id}/accounting/tax-calculations/{id}/voucher | 生成缴税凭证 |
| POST | /api/v1/workspaces/{id}/reconciliation/jobs/{id}/vouchers | 对账结果生成凭证 |
| GET | /api/v1/workspaces/{id}/backup | 导出备份 |
| POST | /api/v1/workspaces/{id}/backup/restore | 从备份恢复 |

完整的接口文档见 `/api/docs`。

## 安全

- 后端只监听 `127.0.0.1`，只允许本机访问；软件运行不需要联网
- 登录使用 JWT 令牌，密码使用 bcrypt 哈希，不保存明文密码
- 授权码使用 Ed25519 签名，签发私钥不随软件分发
- 上传文件会校验类型和大小，并防止路径穿越
- 导出时做了 CSV 公式注入防护
- 通过 SQLAlchemy ORM 使用参数化查询

安全策略和已知限制见 [SECURITY.md](SECURITY.md)。

## 后续计划

### 已交付功能

- 数据导入（CSV、XLSX、JSON）、表结构识别、字段映射与数据预览
- 对账引擎：精确匹配、组合键、金额容差、日期容差、组合匹配、正负冲抵、疑似重复与候选
- 差异审查、Excel / CSV 导出、对账结果一键生成凭证
- 记账报税：会计科目、期初余额、记账凭证（批量导入、修改、红冲、辅助核算）、账簿
- 财务报表：利润表、资产负债表、现金流量表
- 税费计算与申报数据导出（自定义 Excel 模板）、缴税凭证
- 固定资产折旧、发票台账、月度结账、期末结转
- 数据备份与恢复

### 计划中

- 文本字段的模糊匹配（名称相似度）
- 定时对账任务
- 多份数据联合对账（三份及以上）
- 外部数据源：数据库连接（PostgreSQL、MySQL）、REST API
- 兼容 S3 的对象存储

## 价格与服务

| 项目 | 规则 |
| --- | --- |
| 标准价与续期 | ¥299/年，单台电脑，包含全部已交付功能 |
| 试用 | 30 天；沿用原首次使用日期，不因升级重新计时 |
| 授权期间 | 软件更新与使用支持；不包含代理记账、税务代申报或税务咨询 |
| 到期后 | 历史资料仍可查看，允许 Excel/CSV 导出和完整账套备份 |
| 换机 | 可申请将剩余授权迁移到新电脑，原电脑授权同时终止 |
| 退款 | 激活后 7 天内可申请退款；退款完成后授权终止 |
| 购买与售后 | QQ：892719092；购买时提供授权对象与机器码，书面确认期限和订单 |

请勿把完整账套、授权码或个人身份信息提交到公开 Issue。程序内不展示微信二维码。

## 版本与验收

1.1.0 新增功能见[场景化对账、金额追溯与月末检查](docs/changes/workflow-improvements.md)。验证证据集中在[功能验收目录](docs/verification/README.md)。

| 版本 | 定位 | 主要内容 |
| --- | --- | --- |
| [1.0.0](docs/releases/1.0.0.md) | 正式版 | 数据导入、对账审查、凭证账簿、财务报表、税费测算、资产发票与备份恢复 |
| [1.1.0](docs/releases/1.1.0.md) | 正式版：复核工作流 | 新增场景预设、金额与来源追溯、月末检查、向导与批量导出，修复税档、折旧尾差和匹配边界 |

推荐使用 1.1.0 正式版。原 1.1.0-beta.1 已转正，提交历史保留；当前下载页仅保留 1.0.0 和 1.1.0。正式版默认仅接受正式更新，可在“关于”修改。

测试范围、核对数字与使用边界见[验收说明](docs/releases/acceptance.md)。税费结果用于人工复核与报税准备，不会向税务机关自动申报。

## 参与贡献

见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 许可证

- **开源部分**：前端（`apps/web`）、桌面外壳与打包脚本（`apps/desktop`）、`docs`、`samples`、`test-data` 采用 [MIT 许可证](LICENSE)，可以自由使用、修改和分发。
- **闭源部分**：后端程序（`TaxfoldAPI`）及其源码、授权签发工具不公开，只随安装包以二进制形式提供，适用独立的商业许可，条款见 [LICENSE-BACKEND.md](LICENSE-BACKEND.md)。

安装包可以自由分享。软件提供 30 天试用，到期后保留历史资料查看和导出；新增、修改和重新计算需有效授权。
