# 1.1.0 正式版验收

新增开发线：[`1.2.0-beta` 三批功能验收](1.2.0-beta.md)。其结果与下方已发布 `1.1.0` 分开记录。

登录到期修复：[`1.2.1-beta` 验收与过期场景](1.2.1-beta.md)。

中文PDF解析修复：[`1.2.2-beta` 版面、扫描件与重新解析验收](1.2.2-beta.md)。

自动更新修复：[`1.2.3-beta` 配置、真实下载及恢复验收](1.2.3-beta.md)。

布局及趋势图修复：[`1.2.4-beta` 全宽页面及正负趋势验收](1.2.4-beta.md)。

本轮以最新源码和最终 Windows x64 打包程序验收。所有账号、凭证、CSV、发票和资产均为隔离合成数据，没有读取实际企业账套。

| 验证 | 结果 | 证据 |
| --- | --- | --- |
| 后端全量回归 | 209 passed，0 failed，0 skipped | [脱敏 JUnit](1.1.0-backend-tests.xml) |
| 前端单元与接口测试 | 27 passed | `cd apps/web; npm test` |
| 桌面启动、构建、更新下载 | 11 passed | `node --test apps/desktop/scripts/*.test.cjs` |
| 独立金额 oracle 对最终二进制 | 24 项通过 | [输入、参数与结果](1.1.0-accounting-oracle.json)、[可复跑脚本](../../samples/verify-accounting.py) |
| CSV、报表追溯、来源、月末工作流 | 23 项通过 | [二进制结果](1.1.0-packaged-workflow.json)、[脚本](../../samples/verify-workflow.py) |
| 全年报表、Excel/CSV、备份恢复、到期只读 | 11 项通过 | [隔离二进制验收](1.1.0-packaged-smoke.json) |
| 真实桌面布局与交互 | 15 项通过，47 个捕获状态 | [完整结果](1.1.0-desktop-ui.json)、[14 张公开截图及摘要](screenshots.json) |
| TypeScript/Vite | 构建通过 | 最终产物逐文件与包内文件对比 |
| ESLint | 0 errors，14 条既有 warnings | React refresh 文件结构和 Hook 依赖提示 |
| 安装包一致性 | 版本、ASAR、前端、后端与 SHA512 通过 | [制品清单](../releases/1.1.0-artifacts.json) |

## 金额正确性如何核对

使用固定随机种子生成 72 笔借贷平衡分录，涵盖销售、退款、费用、购置资产、借款、应收应付与折旧。独立台账仅用整数分计算，在三个期间逐项核对利润、资产/负债/权益、现金期初期末及各科目余额；不是仅比较同一业务接口的两个输出。

经营所得使用显式预期金额检查 3 万、9 万、10 万、30 万、50 万及临界后一分钱；折旧以 100 元分三期的 33.33、33.33、33.34 和带残值的计划为独立预期。退税优惠资格不由这些算例认定。

组合匹配回归另外检查币种隔离、多解、负数退款；用 100 组小规模随机输入与 `itertools.combinations` 穷举结果对照，计入后端 209 项中的匹配测试。金额非法、NaN/Infinity、超过范围、错误日期、残值和寿命亦有拒绝测试。

## 功能合理性与页面

覆盖导入、对账、差异审查、凭证、账簿、报表、税费、固定资产、发票、备份恢复、向导和关于页。真实打包应用自行启动后端，通过 CDP 在 1024×768、1280×800、1440×1000 内容视口检查十三个主页面，无整页横向溢出；金额表格可局部横向滚动。

实际点击场景预设、报表金额 → 凭证 → 原始业务行、月末检查，并验证三位小数输入阻断、日期倒置提示、Tab 焦点圈、Esc 返回、语言与深色刷新保存、正式版标识和 Beta 默认关闭。截图另作人工可读性检查。

备份验收在导出前后核对原账套，再恢复到新账套核对三大报表和原始来源；损坏备份不改变账套列表。到期后检查读取、导出和备份可用，写操作被拒绝。结账动作也检查损坏凭证，不仅依赖页面提示。

## 复跑最终二进制

Python 3.11+ 标准库即可运行公开二进制检查，无需后端源码：

```powershell
python samples/verify-accounting.py --backend <TaxfoldAPI.exe路径> --output accounting-result.json
python samples/verify-workflow.py --backend <TaxfoldAPI.exe路径> --output workflow-result.json
```

在维护者已安装桌面依赖的环境，Node.js 22+ 可运行真实应用验收。脚本新建独立 profile、只写合成数据并在结束时关闭自己启动的进程：

```powershell
node apps/desktop/scripts/acceptance-ui.cjs --app <win-unpacked/Taxfold.exe路径> --output desktop-ui.json
```

后端源码和后端回归工程采用商业许可，不随公开仓库分发；此处提供脱敏报告、公开样例及可复跑二进制脚本。

## 实际边界

单项及汇总金额绝对值小于 1 万亿元。组合匹配有 16 个候选及每组 5 行的搜索上限，只自动接受唯一组合。税费规则和企业资格仍需会计复核，不自动完成税局申报。

本轮未进行实际企业长期账务复算或外部税务认证。未完成 NSIS 安装器全部交互及真实机器完整升级的手工验收；已验证真实解包应用启动、更新调用控制、包内一致性和更新清单。生产构建保留超过 500 kB 的单包体积提示，后端依赖存在弃用提示，未造成测试失败。

`workflow-tests.xml`、`packaged-workflow.json` 和 `local-preview.json` 等为本轮之前的历史开发验证；最终交付请以 `1.1.0-*` 报告为准。[机器可读汇总](results.json)。

## 线上发布复核

[正式发布回执](../releases/1.1.0-publication.json)记录标签、提交和附件摘要。公开安装包完整下载后 SHA256 与本地验收制品一致，其余附件亦已下载校验。原 1.0.0 和 1.1.0-beta.1 在开启/关闭 Beta 两种偏好下，四种更新发现检查均指向 1.1.0，见[线上更新结果](1.1.0-online-update.json)。原 Beta Release 与标签已由正式版替代，当前保留 1.0.0 和 1.1.0，提交历史未改写。
