# Taxfold

**本地运行的业务数据对账与记账报税软件**

[![Release](https://img.shields.io/badge/Releases-下载安装包-brightgreen)](../../releases)
[![License](https://img.shields.io/badge/前端与桌面外壳-MIT-blue.svg)](LICENSE)

Taxfold 是一款 Windows 桌面应用，包含两部分功能：**数据对账**（比较两份数据，找出差异）和**记账报税**（记账、出报表、计算税费并导出申报数据）。数据保存在本机，运行时不需要联网。

![总览页面](docs/screenshots/dashboard.png)

## 下载与试用

1. 在本仓库的 [Releases](../../releases) 页面下载最新版安装包（文件名形如 `Taxfold Setup x.y.z.exe`）。
2. 双击安装。安装后可以完全离线使用，不需要另外安装 Python 或 Node.js。
3. 从本机第一次打开软件起可以**免费试用 7 天**，试用期内全部功能可用，侧边栏会显示剩余天数。
4. 试用结束后需要输入授权码才能继续使用。购买或续期授权请联系软件提供方：**QQ 892719092**。

安装包没有做代码签名，所以首次运行时 Windows SmartScreen 会弹出警告，选择“更多信息”后点击“仍要运行”即可。

## 使用场景

- 将销售系统的交易记录与支付渠道的对账单进行核对
- 将支付渠道的结算记录与银行流水进行核对
- 用客户付款记录验证发票数据
- 发现重复、缺失或对不上的交易
- 在任意两份数据之间找出金额、日期或关联编号上的差异

## 功能

- **数据导入**：支持 CSV、XLSX、JSON，自动识别表结构、映射列、校验数据
- **对账引擎**：精确匹配、组合键匹配、金额容差、日期容差
- **差异识别**：共 9 类，包括已匹配、缺失、金额/日期/关联编号不一致、疑似重复、匹配不唯一、无效记录
- **结果可解释**：每一条匹配或不匹配都附有文字说明
- **审查流程**：可以接受、驳回或标记差异为已解决，全程留痕
- **导出**：支持 CSV 和 JSON 导出，并做了公式注入防护
- **审计日志**：每个工作空间的完整操作记录
- **多租户**：工作空间相互隔离，用户只能看到自己的数据
- **权限控制**：所有者、管理员、分析员、只读用户四种角色，权限由后端强制执行
- **数据预览**：导入后的表格可以在界面上直接查看，支持分页

## 记账报税

- **会计科目**：内置一套小企业常用科目，可以新增
- **记账凭证**：在界面上录入，或用 CSV、Excel 批量导入；系统自动检查借贷是否平衡
- **账簿**：科目余额表和明细账，可以按期间查询
- **财务报表**：利润表、资产负债表
- **税费计算**：税费规则可以自定义，包括取数科目、税率、速算扣除数、分级税率表、免税额度和附加税费。内置 5 套模板作为起点
- **申报数据导出**：导出 Excel，包含申报表、计算过程和取数明细，每个数字都能追溯到凭证

**重要说明**：内置模板的税率和计算口径仅供参考，使用前必须由会计人员核对并按实际情况修改。本软件生成的是申报所需的数据，不能直接向税务部门申报。

## 授权

软件提供 7 天试用，试用结束后需要输入授权码才能使用。授权码里写着授权给谁、到哪天到期，由软件提供方签发。

- **试用**：从本机第一次打开软件算起可以试用 7 天，侧边栏会显示剩余天数；试用期结束后需要输入授权码才能继续使用
- **试用不可重置**：试用开始日期同时记录在用户目录、`%LOCALAPPDATA%` 和注册表（`HKCU\Software\Taxfold`）中，删除数据目录或其中任一处都不会重新计算试用期
- **激活**：登录后如果没有有效授权，会进入激活页面，粘贴授权码后点击“激活”。
- **到期**：授权到期后软件不能继续使用，需要输入新的授权码续期。
- **查看**：“关于与更新记录”页面显示授权对象、到期日期和剩余天数；剩余不足 30 天时会标黄提示。
- **离线验证**：授权码的验证完全在本机完成，不需要联网。
- **绑定电脑**：授权码只能在被授权的那台电脑上使用。激活页面和“关于与更新记录”页面都会显示本机机器码，把它发给软件提供方，签发时会写进授权码。
- **换电脑**：新电脑需要重新签发授权码。在新电脑的激活页面查看机器码并发给软件提供方；旧电脑上的授权码仍留在旧电脑上，可以在“关于”页面解除。

**获取授权码**：通过 QQ（892719092）联系软件提供方，说明授权对象和使用期限，并提供本机机器码。

## 忘记密码

软件不联网，密码只能在本机重置。登录页点击“忘记密码”，可以用三种方式验证：

- **密码重置码**：注册时显示的 8 位码，在“关于”页可以随时查看。这是最常用的方式。
- **授权码**：输入任意一个有效的授权码。
- **官方密码重置码**：重置码和授权码都丢失时使用。把“忘记密码”页面上显示的**账号识别码**发给软件提供方（QQ 892719092），核实身份后会签发一个重置码。它只对该账号有效，7 天内有效，只能使用一次。

## 界面截图

### 1. 总览与指标看板

实时查看整体匹配率、数据集数量、对账任务的结果以及差异的分布情况。

![总览与指标看板](docs/screenshots/dashboard.png)

### 2. 数据集管理与导入向导

对 CSV、Excel（XLSX）和 JSON 文件自动识别表头、推断字段类型（文本、数字、日期、货币），并映射到标准字段。

![数据集管理与导入向导](docs/screenshots/datasets.png)

### 3. 对账执行与结果说明

按规则确定性地执行匹配，支持金额容差和日期范围，并给出清晰易懂的文字说明。

![对账执行与结果说明](docs/screenshots/reconciliation.png)

### 4. 差异审查与处理

并排对比对不上的记录，按类别汇总，可以人工判定，并在处理时填写备注。

![差异审查与处理](docs/screenshots/discrepancies.png)

### 5. 审计记录与操作日志

完整记录每一次操作、操作人、操作对象以及脱敏后的附加信息，满足合规要求。

![审计记录与操作日志](docs/screenshots/audit-trail.png)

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
| GET | /api/v1/workspaces/{id}/reconciliation/jobs/{id}/export | 导出 CSV/JSON |
| GET | /api/v1/workspaces/{id}/dashboard | 总览指标 |

完整的接口文档见 `/api/docs`。

## 安全

- 使用 JWT 令牌登录认证（不保存明文密码）
- 密码使用 bcrypt 哈希
- 权限由后端强制校验
- 工作空间相互隔离，防止越权访问他人的数据
- 导出时做了 CSV 公式注入防护
- 上传文件会校验类型和大小，并防止路径穿越
- 通过 SQLAlchemy ORM 使用参数化查询

安全策略和已知限制见 [SECURITY.md](SECURITY.md)。

## 后续计划

### 第一阶段：最小可用版本（已完成）

- 登录认证、工作空间管理
- 数据导入（CSV、XLSX、JSON）
- 表结构识别与字段映射
- 对账引擎（精确匹配、组合键、金额容差、日期容差）
- 差异识别（9 类）
- 审查流程和审计日志
- CSV/JSON 导出

### 第二阶段：进阶功能（计划中）

- 文本字段的模糊匹配
- 定时对账任务
- XLSX 导出
- 多份数据联合对账

### 第三阶段：外部集成（计划中）

- 数据库连接（PostgreSQL、MySQL）
- REST API 数据源
- 兼容 S3 的对象存储

### 第四阶段：企业版（计划中）

- 单点登录
- 更细的权限控制
- 数据保留策略
- 运行监控

## 参与贡献

见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 许可证

- **开源部分**：前端（`apps/web`）、桌面外壳与打包脚本（`apps/desktop`）、`docs`、`samples`、`test-data` 采用 [MIT 许可证](LICENSE)，可以自由使用、修改和分发。
- **闭源部分**：后端程序（`TaxfoldAPI`）及其源码、授权签发工具不公开，只随安装包以二进制形式提供，适用独立的商业许可，条款见 [LICENSE-BACKEND.md](LICENSE-BACKEND.md)。

安装包可以自由分享。软件提供 7 天试用，试用期后需要授权码才能继续使用。
