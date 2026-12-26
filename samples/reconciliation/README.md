# 可复算的对账样例

全部为合成数据，无客户信息。三列标准字段为 `reference_id`（关联号）、`transaction_date`（业务日期）、`amount`（带正负的金额）。

| 场景 | A 表 | B 表 | 应得到的结果 |
| --- | --- | --- | --- |
| 订单与收款 | [orders-A.csv](orders-A.csv) | [orders-B.csv](orders-B.csv) | 2 条匹配，1 条金额差异；200.00 与 198.00 的 2.00 差额须复核 |
| 跨月合并到账 | [settlement-A.csv](settlement-A.csv) | [settlement-B.csv](settlement-B.csv) | 同批次 60.00 + 40.00 匹配 100.00；3 月 31 日与 4 月 1 日原始日期保留 |
| 分次付款 | [invoices-A.csv](invoices-A.csv) | [invoices-B.csv](invoices-B.csv) | 同一应收关联号下，100.00 + 200.00 匹配 300.00 |

规则与预期结果提供为 [cases.json](cases.json)。在 1.1.0 正式版选择相应业务场景即可应用预设，也可按 JSON 手工配置。预设不会联网下载数据，也不会自动忽略手续费。

## 验证方式

前端样例与规则测试可在公开工程运行：

```powershell
cd apps/web
npm ci
npm test
```

持有包含本轮接口的后端程序时，可在项目根目录运行实际业务验收；脚本会创建临时目录、临时账号及合成账套，不读取真实账套：

```powershell
python samples/verify-workflow.py --backend apps/desktop/backend-dist/TaxfoldAPI/TaxfoldAPI.exe
```

结果及使用范围见[验收说明](../../docs/verification/README.md)。前端样例检查不替代后端引擎验收；二进制脚本会真正导入 CSV 并运行匹配。
