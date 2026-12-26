import { useEffect, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../app/AuthContext";
import { useReadOnly } from "../../app/useReadOnly";
import { accounting, workflow } from "../../lib/api";
import { operation, operationFile } from "../../lib/operations";
import {
  Card,
  Modal,
  INPUT,
  BTN,
  BTN_PRIMARY,
  TH,
  TD,
  today,
  monthStart,
  errorMessage,
} from "../accounting/shared";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="block text-gray-500 text-xs mb-1">{label}</span>
      {children}
    </label>
  );
}
function Grid({ children }: { children: ReactNode }) {
  return (
    <div className="grid gap-3 md:grid-cols-2 [&>*]:min-w-0">{children}</div>
  );
}
function Table({
  headings,
  children,
}: {
  headings: string[];
  children: ReactNode;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr>
            {headings.map((h) => (
              <th key={h} className={`${TH} whitespace-nowrap`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function OperationsPage() {
  const [search, setSearch] = useSearchParams();
  const tabs = [
    ["bank", "资金核对"],
    ["parties", "往来核销"],
    ["documents", "票据复核"],
    ["templates", "规则与模板"],
    ["analysis", "报表对比"],
    ["archive", "备份与月末"],
  ];
  const tab = tabs.some(([id]) => id === search.get("tab"))
    ? search.get("tab")!
    : "bank";
  return (
    <div className="p-6 max-w-7xl">
      <h1 className="text-xl font-bold">财务工作台</h1>
      <p className="text-sm text-gray-500 mt-1 mb-5">
        核对资金、处理未结往来和票据，再复核记账与归档
      </p>
      <nav className="flex flex-wrap gap-2 mb-6">
        {tabs.map(([id, name]) => (
          <button
            key={id}
            className={tab === id ? BTN_PRIMARY : BTN}
            onClick={() => setSearch({ tab: id })}
          >
            {name}
          </button>
        ))}
      </nav>
      <OperationContent key={tab} tab={tab} />
    </div>
  );
}

function OperationContent({ tab }: { tab: string }) {
  const { workspace } = useAuth();
  const ws = workspace!.id;
  const readOnly = useReadOnly();
  const qc = useQueryClient();
  const [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  const [detail, setDetail] = useState<{ title: string; data: any } | null>(
    null,
  );
  const [feeReviewed, setFeeReviewed] = useState(""),
    [refundReviewed, setRefundReviewed] = useState("");
  const [allocationKey, setAllocationKey] = useState(() => crypto.randomUUID());
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewName, setPreviewName] = useState("");
  const [reasonAction, setReasonAction] = useState<{
      title: string;
      route: string;
    } | null>(null),
    [reasonText, setReasonText] = useState("");
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );
  const [date, setDate] = useState(today()),
    [start, setStart] = useState(monthStart()),
    [end, setEnd] = useState(today());
  const [code, setCode] = useState("1002"),
    [statement, setStatement] = useState(""),
    [note, setNote] = useState(""),
    [checked, setChecked] = useState<string[]>([]);
  const [adjustments, setAdjustments] = useState<
    { side: string; amount: string; reason: string }[]
  >([]);
  const [name, setName] = useState(""),
    [partyKind, setPartyKind] = useState("customer"),
    [party, setParty] = useState(""),
    [line, setLine] = useState(""),
    [reference, setReference] = useState("");
  const [lineSearch, setLineSearch] = useState(""),
    [aliases, setAliases] = useState("");
  const [bankCode, setBankCode] = useState("1002"),
    [feeCode, setFeeCode] = useState("5603"),
    [bankSource, setBankSource] = useState(""),
    [feeReference, setFeeReference] = useState(""),
    [feeGross, setFeeGross] = useState(""),
    [refundValue, setRefundValue] = useState(""),
    [refundReference, setRefundReference] = useState("");
  const [charge, setCharge] = useState(""),
    [payment, setPayment] = useState(""),
    [amount, setAmount] = useState(""),
    [fee, setFee] = useState("0"),
    [net, setNet] = useState("");
  const [doc, setDoc] = useState<any>(null),
    [docFields, setDocFields] = useState<any>({});
  const [templateName, setTemplateName] = useState(""),
    [debit, setDebit] = useState("5602"),
    [credit, setCredit] = useState("1002"),
    [templateAmount, setTemplateAmount] = useState(""),
    [recurring, setRecurring] = useState(false),
    [ruleText, setRuleText] = useState("");
  const [backupDirectory, setBackupDirectory] = useState(""),
    [retention, setRetention] = useState("7"),
    [period, setPeriod] = useState(today().slice(0, 7)),
    [confirmations, setConfirmations] = useState<string[]>([]);
  const key = [
    "operations",
    ws,
    tab,
    date,
    code,
    start,
    end,
    period,
    lineSearch,
  ];
  const accounts = useQuery({
    queryKey: ["accounts", ws],
    queryFn: () => accounting.listAccounts(ws),
  });
  const data = useQuery({
    queryKey: key,
    queryFn: async () => {
      if (tab === "bank")
        return {
          bank: await operation(
            ws,
            `/bank-state?account_code=${encodeURIComponent(code)}&as_of=${date}`,
          ),
          reviews: await operation(ws, "/bank-reviews"),
        };
      if (tab === "parties")
        return {
          parties: await operation(ws, "/parties"),
          items: await operation(ws, "/open-items"),
          allocations: await operation(ws, "/allocations"),
          aging: await operation(ws, `/aging?as_of=${date}`),
          unregistered: await operation(
            ws,
            `/unregistered-lines?q=${encodeURIComponent(lineSearch)}`,
          ),
        };
      if (tab === "documents")
        return { documents: await operation(ws, "/documents") };
      if (tab === "templates")
        return {
          templates: await operation(ws, "/records/voucher-template"),
          rules: await operation(ws, "/records/classification-rule"),
        };
      if (tab === "analysis") {
        const report = await operation(
          ws,
          `/comparison?start=${start}&end=${end}`,
        );
        return {
          ...report,
          projects: await operation(
            ws,
            `/segment-profit?start=${start}&end=${end}&dimension=project`,
          ),
          departments: await operation(
            ws,
            `/segment-profit?start=${start}&end=${end}&dimension=department`,
          ),
        };
      }
      return {
        backups: await operation(ws, "/backups"),
        review: await workflow.periodReview(ws, period),
        history: await operation(ws, "/month-reviews"),
      };
    },
    retry: false,
  });
  async function act(work: () => Promise<any>, message = "操作完成") {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await work();
      setNotice(message);
      await qc.invalidateQueries({ queryKey: ["operations", ws] });
      await qc.invalidateQueries({ queryKey: ["vouchers", ws] });
      return result;
    } catch (e) {
      setError(errorMessage(e, "操作失败"));
    } finally {
      setBusy(false);
    }
  }
  const disabled = busy || readOnly;
  const feeBody = {
    charge_id: charge,
    gross: feeGross,
    net,
    fee,
    date,
    bank_reference: feeReference,
    bank_code: bankCode,
    fee_code: feeCode,
    bank_source_key: bankSource,
  };
  const feeSignature = JSON.stringify(feeBody);
  const refundBody = {
    payment_id: payment,
    amount: refundValue,
    date,
    bank_reference: refundReference,
    bank_code: bankCode,
    bank_source_key: bankSource,
  };
  const refundSignature = JSON.stringify(refundBody);
  const partyName = (id: string) =>
    data.data?.parties?.find((p: any) => p.id === id)?.name || "";
  const selectedCharge = data.data?.items?.find((i: any) => i.id === charge);
  const chooseAccount = (
    value: string,
    onChange: (value: string) => void,
    filter?: (a: any) => boolean,
  ) => (
    <select
      className={INPUT}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {accounts.data
        ?.filter((a) => a.is_active && (!filter || filter(a)))
        .map((a) => (
          <option key={a.code} value={a.code}>
            {a.code} {a.name}
          </option>
        ))}
    </select>
  );
  const rows = data.data;
  const savedBackupDirectory = rows?.backups?.policy?.directory,
    savedRetention = rows?.backups?.policy?.retention;
  useEffect(() => {
    setBackupDirectory(savedBackupDirectory || "");
    setRetention(String(savedRetention ?? 7));
  }, [savedBackupDirectory, savedRetention]);
  useEffect(() => {
    setChecked([]);
    setAdjustments([]);
  }, [code, date]);
  return (
    <div className="space-y-5">
      {(error || data.error) && (
        <p
          role="alert"
          className="rounded-lg p-3 bg-red-50 text-red-700 text-sm"
        >
          {error || errorMessage(data.error, "读取失败")}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="rounded-lg p-3 bg-green-50 text-green-700 text-sm"
        >
          {notice}
        </p>
      )}
      {data.isFetching && <p className="text-sm text-gray-500">正在读取…</p>}
      {tab === "bank" && (
        <>
          <Card className="p-5 space-y-4">
            <h2 className="font-semibold">银行与现金余额核对</h2>
            <Grid>
              <Field label="资金科目">
                {chooseAccount(
                  code,
                  (v) => {
                    setCode(v);
                    setChecked([]);
                  },
                  (a) => /^(1001|1002|1012)/.test(a.code),
                )}
              </Field>
              <Field label="对账单截止日">
                <input
                  className={INPUT}
                  type="date"
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setChecked([]);
                  }}
                />
              </Field>
              <Field label="账面余额">
                <output className="font-mono">
                  {rows?.bank.book_balance || "—"}
                </output>
              </Field>
              <Field label="银行对账单余额">
                <input
                  className={INPUT}
                  inputMode="decimal"
                  value={statement}
                  onChange={(e) => setStatement(e.target.value)}
                />
              </Field>
            </Grid>
            <button
              className={BTN}
              onClick={() =>
                setChecked(rows?.bank.items.map((r: any) => r.line_id) || [])
              }
            >
              核对以下全部分录
            </button>
            <Table headings={["核对", "日期", "凭证", "摘要", "收支金额"]}>
              {rows?.bank.items.map((r: any) => (
                <tr key={r.line_id}>
                  <td className={TD}>
                    <input
                      type="checkbox"
                      checked={checked.includes(r.line_id)}
                      onChange={(e) =>
                        setChecked((v) =>
                          e.target.checked
                            ? [...v, r.line_id]
                            : v.filter((x) => x !== r.line_id),
                        )
                      }
                    />
                  </td>
                  <td className={`${TD} whitespace-nowrap`}>{r.date}</td>
                  <td className={TD}>{r.voucher_no}</td>
                  <td className={TD}>{r.summary}</td>
                  <td className={`${TD} font-mono`}>{r.amount}</td>
                </tr>
              ))}
            </Table>
            <h3 className="font-medium text-sm">未达项与调整说明</h3>
            <p className="text-xs text-gray-500">
              仅用于核对调节，不会自动生成调整凭证。差额不为零不能完成。
            </p>
            {adjustments.map((a, i) => (
              <div key={i} className="flex gap-2 flex-wrap">
                <select
                  className={INPUT + " max-w-36"}
                  value={a.side}
                  onChange={(e) =>
                    setAdjustments((v) =>
                      v.map((x, n) =>
                        n === i ? { ...x, side: e.target.value } : x,
                      ),
                    )
                  }
                >
                  <option value="bank">调整银行余额</option>
                  <option value="book">调整账面余额</option>
                </select>
                <input
                  aria-label="未达项金额"
                  className={INPUT + " max-w-36"}
                  placeholder="有符号金额"
                  value={a.amount}
                  onChange={(e) =>
                    setAdjustments((v) =>
                      v.map((x, n) =>
                        n === i ? { ...x, amount: e.target.value } : x,
                      ),
                    )
                  }
                />
                <input
                  aria-label="未达项原因"
                  className={INPUT + " max-w-sm"}
                  placeholder="原因和单据"
                  value={a.reason}
                  onChange={(e) =>
                    setAdjustments((v) =>
                      v.map((x, n) =>
                        n === i ? { ...x, reason: e.target.value } : x,
                      ),
                    )
                  }
                />
                <button
                  className={BTN}
                  onClick={() =>
                    setAdjustments((v) => v.filter((_, n) => n !== i))
                  }
                >
                  移除
                </button>
              </div>
            ))}
            <div className="flex gap-2 flex-wrap">
              <button
                className={BTN}
                onClick={() =>
                  setAdjustments((v) => [
                    ...v,
                    { side: "bank", amount: "", reason: "" },
                  ])
                }
              >
                添加未达项
              </button>
              <input
                className={INPUT + " max-w-sm"}
                placeholder="核对备注"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              <button
                disabled={disabled || !statement}
                className={BTN_PRIMARY}
                onClick={() =>
                  act(
                    () =>
                      operation(ws, "/bank-reviews", {
                        account_code: code,
                        as_of: date,
                        statement_balance: statement,
                        checked_line_ids: checked,
                        adjustments,
                        note,
                      }),
                    "核对已保存，未新增银行分录",
                  )
                }
              >
                完成余额核对
              </button>
            </div>
          </Card>
          <Card className="p-5">
            <h2 className="font-semibold mb-3">核对历史</h2>
            <Table
              headings={["截止日", "科目", "账面", "银行", "状态", "操作"]}
            >
              {rows?.reviews.map((r: any) => (
                <tr key={r.id}>
                  <td className={TD}>{r.as_of}</td>
                  <td className={TD}>{r.account_code}</td>
                  <td className={TD}>{r.book_balance}</td>
                  <td className={TD}>{r.statement_balance}</td>
                  <td className={TD}>
                    {r.status === "completed"
                      ? "已核对"
                      : r.status === "stale"
                        ? "数据已变化，请复核"
                        : "已撤销"}
                  </td>
                  <td className={TD}>
                    <button
                      className={BTN}
                      disabled={disabled || r.status === "reopened"}
                      onClick={() => {
                        setReasonText("");
                        setReasonAction({
                          title: "撤销资金核对",
                          route: `/bank-reviews/${r.id}/reopen`,
                        });
                      }}
                    >
                      撤销核对
                    </button>
                  </td>
                </tr>
              ))}
            </Table>
          </Card>
        </>
      )}
      {tab === "parties" && (
        <>
          <Card className="p-5 space-y-3">
            <h2 className="font-semibold">客户与供应商</h2>
            <Grid>
              <Field label="名称">
                <input
                  className={INPUT}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
              <Field label="别名（逗号分隔，可选）">
                <input
                  className={INPUT}
                  value={aliases}
                  onChange={(e) => setAliases(e.target.value)}
                />
              </Field>
              <Field label="类型">
                <select
                  className={INPUT}
                  value={partyKind}
                  onChange={(e) => setPartyKind(e.target.value)}
                >
                  <option value="customer">客户</option>
                  <option value="supplier">供应商</option>
                </select>
              </Field>
            </Grid>
            <button
              disabled={disabled || !name.trim()}
              className={BTN_PRIMARY}
              onClick={() =>
                act(
                  () =>
                    operation(ws, "/parties", {
                      name,
                      kind: partyKind,
                      aliases: aliases
                        .split(/[,，]/)
                        .map((a) => a.trim())
                        .filter(Boolean),
                    }),
                  "往来单位已保存",
                )
              }
            >
              新增往来单位
            </button>
          </Card>
          <Card className="p-5 space-y-3">
            <h2 className="font-semibold">登记已记账凭证中的未结项</h2>
            <p className="text-xs text-gray-500">
              选择应收1122或应付2202分录。这里登记核销关系，不会重复生成收付款。
            </p>
            <Grid>
              <Field label="往来单位">
                <select
                  className={INPUT}
                  value={party}
                  onChange={(e) => setParty(e.target.value)}
                >
                  <option value="">请选择</option>
                  {rows?.parties.map((p: any) => (
                    <option value={p.id} key={p.id}>
                      {p.name}（{p.kind === "customer" ? "客户" : "供应商"}）
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="搜索凭证编号或摘要">
                <input
                  className={INPUT}
                  value={lineSearch}
                  onChange={(e) => setLineSearch(e.target.value)}
                />
                {rows?.unregistered.has_more && (
                  <span className="text-xs text-amber-700">
                    结果超过200条，请缩小搜索范围
                  </span>
                )}
              </Field>
              <Field label="已记账凭证行">
                <select
                  className={INPUT}
                  value={line}
                  onChange={(e) => setLine(e.target.value)}
                >
                  <option value="">请选择分录</option>
                  {rows?.unregistered.items.map((l: any) => (
                    <option key={l.id} value={l.id}>
                      {l.date} {l.voucher_no} {l.summary} {l.account_name} 借
                      {l.debit}/贷{l.credit}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="业务编号">
                <input
                  className={INPUT}
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                />
              </Field>
              <Field label="到期日">
                <input
                  type="date"
                  className={INPUT}
                  value={date}
                  onChange={(e) => (
                    setDate(e.target.value),
                    setAllocationKey(crypto.randomUUID())
                  )}
                />
              </Field>
            </Grid>
            <button
              className={BTN_PRIMARY}
              disabled={disabled || !party || !line}
              onClick={() =>
                act(() =>
                  operation(ws, "/open-items", {
                    party_id: party,
                    voucher_line_id: line,
                    reference,
                    due_date: date,
                  }),
                )
              }
            >
              登记未结项
            </button>
          </Card>
          <Card className="p-5">
            <h2 className="font-semibold mb-3">未结余额</h2>
            <Table
              headings={[
                "单位",
                "编号",
                "类型",
                "原额",
                "已核销",
                "剩余",
                "操作",
              ]}
            >
              {rows?.items.map((i: any) => (
                <tr key={i.id}>
                  <td className={TD}>
                    {rows.parties.find((p: any) => p.id === i.party_id)?.name}
                  </td>
                  <td className={TD}>{i.reference}</td>
                  <td className={TD}>
                    {(
                      {
                        receivable: "应收",
                        payable: "应付",
                        receipt: "收款/预收",
                        payment: "付款/预付",
                      } as Record<string, string>
                    )[i.kind] || i.kind}
                  </td>
                  <td className={TD}>{i.amount}</td>
                  <td className={TD}>{i.allocated}</td>
                  <td className={TD}>{i.remaining}</td>
                  <td className={TD}>
                    <button
                      disabled={disabled}
                      className={BTN}
                      onClick={() => {
                        if (confirm("仅解除无核销历史的登记，保留原凭证？"))
                          act(() =>
                            operation(
                              ws,
                              `/open-items/${i.id}`,
                              undefined,
                              "DELETE",
                            ),
                          );
                      }}
                    >
                      解除登记
                    </button>
                  </td>
                </tr>
              ))}
            </Table>
          </Card>
          <Card className="p-5 space-y-3">
            <h2 className="font-semibold">付款分配核销</h2>
            <Grid>
              <Field label="应收/应付">
                <select
                  className={INPUT}
                  value={charge}
                  onChange={(e) => (
                    setCharge(e.target.value),
                    setPayment(""),
                    setAllocationKey(crypto.randomUUID())
                  )}
                >
                  <option value="">请选择</option>
                  {rows?.items
                    .filter(
                      (i: any) =>
                        ["receivable", "payable"].includes(i.kind) &&
                        Number(i.remaining) > 0,
                    )
                    .map((i: any) => (
                      <option key={i.id} value={i.id}>
                        {partyName(i.party_id)} · {i.reference} 剩余
                        {i.remaining}
                      </option>
                    ))}
                </select>
              </Field>
              <Field label="收款/付款">
                <select
                  className={INPUT}
                  value={payment}
                  onChange={(e) => (
                    setPayment(e.target.value),
                    setAllocationKey(crypto.randomUUID())
                  )}
                >
                  <option value="">请选择</option>
                  {rows?.items
                    .filter(
                      (i: any) =>
                        ["receipt", "payment"].includes(i.kind) &&
                        Number(i.remaining) > 0 &&
                        (!selectedCharge ||
                          (i.party_id === selectedCharge.party_id &&
                            i.kind ===
                              (selectedCharge.kind === "receivable"
                                ? "receipt"
                                : "payment"))),
                    )
                    .map((i: any) => (
                      <option key={i.id} value={i.id}>
                        {partyName(i.party_id)} · {i.reference} 剩余
                        {i.remaining}
                      </option>
                    ))}
                </select>
              </Field>
              <Field label="本次核销">
                <input
                  className={INPUT}
                  value={amount}
                  onChange={(e) => (
                    setAmount(e.target.value),
                    setAllocationKey(crypto.randomUUID())
                  )}
                />
              </Field>
              <Field label="核销日期">
                <input
                  className={INPUT}
                  type="date"
                  value={date}
                  onChange={(e) => (
                    setDate(e.target.value),
                    setAllocationKey(crypto.randomUUID())
                  )}
                />
              </Field>
            </Grid>
            <button
              disabled={disabled || !charge || !payment || !amount}
              className={BTN_PRIMARY}
              onClick={() =>
                act(
                  () =>
                    operation(ws, "/allocations", {
                      charge_id: charge,
                      payment_id: payment,
                      amount,
                      date,
                      request_key: allocationKey,
                    }),
                  "核销完成，银行收支未重复记账",
                )
              }
            >
              确认核销
            </button>
            <Table headings={["核销日期", "金额", "状态", "操作"]}>
              {rows?.allocations.map((a: any) => (
                <tr key={a.id}>
                  <td className={TD}>{a.date}</td>
                  <td className={TD}>{a.amount}</td>
                  <td className={TD}>{a.is_reversed ? "已撤销" : "有效"}</td>
                  <td className={TD}>
                    <button
                      className={BTN}
                      disabled={disabled || a.is_reversed}
                      onClick={() => {
                        setReasonText("");
                        setReasonAction({
                          title: a.settlement_voucher_id
                            ? "撤销整笔收付款业务"
                            : "撤销核销",
                          route: a.settlement_voucher_id
                            ? `/settlements/${a.settlement_voucher_id}/reverse`
                            : `/allocations/${a.id}/reverse`,
                        });
                      }}
                    >
                      {a.settlement_voucher_id ? "撤销整笔业务" : "撤销核销"}
                    </button>
                  </td>
                </tr>
              ))}
            </Table>
          </Card>
          <Card className="p-5 space-y-3">
            <h2 className="font-semibold">到账与手续费</h2>
            <p className="text-xs text-gray-500">
              沿用上方选定应收。先预览借银行、借手续费、贷应收，再确认。此处用于尚未登记的收款。
            </p>
            <Grid>
              <Field label="核销应收总额">
                <input
                  className={INPUT}
                  value={feeGross}
                  onChange={(e) => setFeeGross(e.target.value)}
                />
              </Field>
              <Field label="实际到账">
                <input
                  className={INPUT}
                  value={net}
                  onChange={(e) => setNet(e.target.value)}
                />
              </Field>
              <Field label="手续费">
                <input
                  className={INPUT}
                  value={fee}
                  onChange={(e) => setFee(e.target.value)}
                />
              </Field>
              <Field label="银行唯一交易编号">
                <input
                  className={INPUT}
                  value={feeReference}
                  onChange={(e) => setFeeReference(e.target.value)}
                />
              </Field>
              <Field label="资金科目">
                {chooseAccount(bankCode, setBankCode, (a) =>
                  /^(1001|1002|1012)/.test(a.code),
                )}
              </Field>
              <Field label="手续费科目">
                {chooseAccount(
                  feeCode,
                  setFeeCode,
                  (a) => a.category === "expense",
                )}
              </Field>
              <Field label="资金来源标识（与银行导入时一致）">
                <input
                  className={INPUT}
                  value={bankSource}
                  placeholder="例如：工行基本户"
                  onChange={(e) => setBankSource(e.target.value)}
                />
              </Field>
            </Grid>
            <button
              className={BTN}
              disabled={busy || !charge}
              onClick={() =>
                act(async () => {
                  const result = await operation(ws, "/fee-preview", feeBody);
                  setDetail({ title: "手续费分录预览", data: result });
                  setFeeReviewed(feeSignature);
                }, "已生成预览，尚未记账")
              }
            >
              预览分录
            </button>
            <button
              className={BTN_PRIMARY + " ml-2"}
              disabled={
                disabled ||
                !feeReference ||
                !bankSource.trim() ||
                !charge ||
                feeReviewed !== feeSignature
              }
              onClick={() => {
                if (confirm("确认按当前金额入账并核销应收？"))
                  act(() => operation(ws, "/fee-receipts", feeBody));
              }}
            >
              确认到账与核销
            </button>
          </Card>
          <Card className="p-5 space-y-3">
            <h2 className="font-semibold">未分配预收 / 预付退款</h2>
            <p className="text-xs text-gray-500">
              选择上方收付款后，填写独立的退款金额和退款编号。业务日期沿用核销日期，资金科目沿用上方选择。已核销部分需先处理核销和退货业务。
            </p>
            <Grid>
              <Field label="本次退款金额">
                <input
                  className={INPUT}
                  value={refundValue}
                  onChange={(e) => setRefundValue(e.target.value)}
                />
              </Field>
              <Field label="退款唯一交易编号">
                <input
                  className={INPUT}
                  value={refundReference}
                  onChange={(e) => setRefundReference(e.target.value)}
                />
              </Field>
            </Grid>
            <div className="flex gap-2 flex-wrap">
              <button
                disabled={busy || !payment || !refundValue}
                className={BTN}
                onClick={() =>
                  act(async () => {
                    setDetail({
                      title: "退款分录预览",
                      data: await operation(ws, "/refunds/preview", refundBody),
                    });
                    setRefundReviewed(refundSignature);
                  }, "已生成预览")
                }
              >
                预览退款
              </button>
              <button
                className={BTN_PRIMARY}
                disabled={
                  disabled ||
                  !payment ||
                  !refundReference ||
                  !refundValue ||
                  refundReviewed !== refundSignature
                }
                onClick={() => {
                  if (confirm("确认按当前金额退款并生成反向收付款凭证？"))
                    act(() => operation(ws, "/refunds", refundBody));
                }}
              >
                确认退款
              </button>
            </div>
          </Card>
          <Card className="p-5">
            <h2 className="font-semibold mb-3">截至 {date} 的账龄</h2>
            <Table headings={["单位", "编号", "到期日", "区间", "剩余"]}>
              {rows?.aging.items.map((r: any) => (
                <tr key={r.id}>
                  <td className={TD}>{r.party}</td>
                  <td className={TD}>{r.reference}</td>
                  <td className={TD}>{r.due_date}</td>
                  <td className={TD}>{r.bucket}</td>
                  <td className={TD}>{r.remaining}</td>
                </tr>
              ))}
            </Table>
          </Card>
        </>
      )}
      {tab === "documents" && (
        <Card className="p-5 space-y-4">
          <h2 className="font-semibold">原件与待复核票据</h2>
          <p className="text-sm text-gray-500">
            支持 XML、OFD、PDF
            版面文字及扫描件本地OCR。识别不会自动记账，先核对原件和金额；旧原件可以重新解析。
          </p>
          <input
            aria-label="上传票据原件"
            disabled={disabled}
            type="file"
            accept=".xml,.ofd,.pdf,.png,.jpg,.jpeg,.bmp,.tif,.tiff"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                const form = new FormData();
                form.append("file", file);
                act(
                  () => operation(ws, "/documents", form),
                  "原件已处理，请进入复核",
                );
              }
              e.target.value = "";
            }}
          />
          <Table headings={["文件", "状态", "票号", "识别结果", "操作"]}>
            {rows?.documents.map((d: any) => (
              <tr key={d.id}>
                <td className={TD}>{d.filename}</td>
                <td className={TD}>
                  {(
                    {
                      review: "待复核",
                      confirmed: "已确认",
                      draft: "已生成草稿",
                      posted: "已记账",
                    } as Record<string, string>
                  )[d.status] || d.status}
                </td>
                <td className={TD}>
                  {d.confirmed?.invoice_no ||
                    d.extracted.fields?.invoice_no ||
                    "待填写"}
                </td>
                <td className={TD}>
                  {Object.keys(d.extracted?.fields || {}).length === 0
                    ? "未识别到字段"
                    : d.extracted?.missing_fields?.length
                      ? "部分识别，待补填"
                      : "已提取，待复核"}
                </td>
                <td className={TD}>
                  <div className="flex flex-wrap gap-2">
                    <button
                      className={BTN}
                      onClick={() => {
                        setDoc(d);
                        setDocFields({
                          kind: "purchase",
                          ...d.extracted.fields,
                          ...d.confirmed,
                        });
                      }}
                    >
                      复核字段
                    </button>
                    <button
                      className={BTN}
                      onClick={() =>
                        act(async () => {
                          const url = await operationFile(
                            ws,
                            `/documents/${d.id}/original`,
                          );
                          setPreviewUrl(url);
                          setPreviewName(d.filename);
                        }, "已打开原件")
                      }
                    >
                      查看原件
                    </button>
                    {d.status === "confirmed" && (
                      <button
                        disabled={disabled}
                        className={BTN}
                        onClick={() =>
                          act(
                            () =>
                              operation(
                                ws,
                                `/documents/${d.id}/draft`,
                                d.confirmed?.kind === "sales"
                                  ? { debit_code: "1122", credit_code: "5001" }
                                  : { debit_code: "5602", credit_code: "2202" },
                              ),
                            "已生成待复核草稿，请在凭证页复核税额及科目后记账",
                          )
                        }
                      >
                        {d.confirmed?.kind === "sales"
                          ? "生成销售草稿"
                          : "生成费用草稿"}
                      </button>
                    )}
                    {d.voucher_id && (
                      <Link className="text-blue-600 underline" to="/vouchers">
                        查看凭证
                      </Link>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        </Card>
      )}
      {doc && (
        <Modal title="票据字段复核" wide onClose={() => setDoc(null)}>
          <div className="space-y-3">
            <p className="text-sm">{doc.filename}</p>
            <p className="text-xs text-gray-500">
              识别方式：
              {(
                {
                  "pdf-text": "PDF版面文字",
                  "pdf-local-ocr": "PDF本地OCR",
                  "local-ocr": "图片本地OCR",
                  xml: "XML字段",
                  "ofd-text": "OFD文字",
                  "pdf-multiple-invoices": "多张发票，需拆分",
                } as Record<string, string>
              )[doc.extracted.method] || "待识别"}
            </p>
            {!doc.confirmed && (
              <button
                className={BTN}
                disabled={disabled}
                onClick={async () => {
                  const result = await act(
                    () => operation(ws, `/documents/${doc.id}/reextract`, {}),
                    "已重新解析，请核对字段",
                  );
                  if (result) {
                    setDoc((previous: any) => ({ ...previous, ...result }));
                    setDocFields({
                      kind: docFields.kind || "purchase",
                      ...result.extracted.fields,
                      counterpart_name:(docFields.kind==='sales'?result.extracted.fields.buyer_name:result.extracted.fields.seller_name)||result.extracted.fields.counterpart_name||'',
                    });
                  }
                }}
              >
                {busy ? "正在解析…" : "重新解析原件（刷新未确认字段）"}
              </button>
            )}
            {Object.keys(doc.extracted.fields || {}).length === 0 && (
              <p role="alert" className="text-sm text-red-600">
                未识别到有效字段，请重新解析或查看原件；当前未登记发票或生成凭证。
              </p>
            )}
            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}
            {doc.extracted.warnings?.map((w: string) => (
              <p key={w} className="text-xs text-amber-700">
                {w}
              </p>
            ))}
            {!doc.confirmed && doc.extracted.suggestions?.tax_amount && (
              <div className="rounded-lg bg-amber-50 dark:bg-amber-900/20 p-3 text-sm">
                <p>
                  根据“价税合计－金额”，差额为{" "}
                  {doc.extracted.suggestions.tax_amount}
                  。这是计算建议，原票未明确显示税额，请先核对口径。
                </p>
                <button
                  className={BTN + " mt-2"}
                  disabled={disabled}
                  onClick={() =>
                    setDocFields((v: any) => ({
                      ...v,
                      tax_amount: doc.extracted.suggestions.tax_amount,
                    }))
                  }
                >
                  核对后填入税额差额
                </button>
              </div>
            )}
            <Grid>
              {[
                ["invoice_no", "发票号码"],
                ["invoice_date", "开票日期"],
                ["counterpart_name", "对方名称"],
                ["amount", "不含税金额"],
                ["tax_amount", "税额"],
                ["total", "价税合计"],
              ].map(([key, label]) => (
                <Field key={key} label={label}>
                  <input
                    className={INPUT}
                    type={key === "invoice_date" ? "date" : "text"}
                    disabled={!!doc.confirmed}
                    value={docFields[key] || ""}
                    onChange={(e) =>
                      setDocFields((v: any) => ({
                        ...v,
                        [key]: e.target.value,
                      }))
                    }
                  />
                </Field>
              ))}
              <Field label="类型">
                <select
                  className={INPUT}
                  value={docFields.kind}
                  disabled={!!doc.confirmed}
                  onChange={(e) =>
                    setDocFields((v: any) => ({
                      ...v,
                      kind: e.target.value,
                      counterpart_name:
                        (e.target.value === "sales"
                          ? doc.extracted.fields?.buyer_name
                          : doc.extracted.fields?.seller_name) ||
                        v.counterpart_name,
                    }))
                  }
                >
                  <option value="purchase">进项</option>
                  <option value="sales">销项</option>
                </select>
              </Field>
            </Grid>
            <label className="text-sm block">
              <input
                type="checkbox"
                checked={!!docFields.link_existing}
                onChange={(e) =>
                  setDocFields((v: any) => ({
                    ...v,
                    link_existing: e.target.checked,
                  }))
                }
              />{" "}
              同票号且金额日期一致时关联现有发票
            </label>
            <details>
              <summary>提取原文及修改记录</summary>
              <pre className="text-xs whitespace-pre-wrap max-h-48 overflow-auto">
                {doc.extracted.text}
                {"\n"}
                {JSON.stringify(doc.history, null, 2)}
              </pre>
            </details>
            <button
              className={BTN_PRIMARY}
              disabled={
                disabled ||
                !!doc.confirmed ||
                [
                  "invoice_no",
                  "invoice_date",
                  "amount",
                  "tax_amount",
                  "total",
                ].some((key) => !String(docFields[key] ?? "").trim()) ||
                doc.extracted.method === "pdf-multiple-invoices"
              }
              onClick={async () => {
                const result = await act(
                  () =>
                    operation(ws, `/documents/${doc.id}/confirm`, docFields),
                  "字段已确认，发票台账已登记",
                );
                if (result) setDoc(null);
              }}
            >
              确认并登记发票
            </button>
          </div>
        </Modal>
      )}
      {tab === "templates" && (
        <>
          <Card className="p-5 space-y-3">
            <h2 className="font-semibold">常用凭证与周期草稿</h2>
            <Grid>
              <Field label="模板名称">
                <input
                  className={INPUT}
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                />
              </Field>
              <Field label="金额">
                <input
                  className={INPUT}
                  value={templateAmount}
                  onChange={(e) => setTemplateAmount(e.target.value)}
                />
              </Field>
              <Field label="借方科目">{chooseAccount(debit, setDebit)}</Field>
              <Field label="贷方科目">{chooseAccount(credit, setCredit)}</Field>
            </Grid>
            <label className="text-sm">
              <input
                type="checkbox"
                checked={recurring}
                onChange={(e) => setRecurring(e.target.checked)}
              />{" "}
              每月生成一次待复核草稿
            </label>
            <button
              className={BTN_PRIMARY + " block"}
              disabled={disabled || !templateName || !templateAmount}
              onClick={() =>
                act(() =>
                  operation(
                    ws,
                    `/records/voucher-template/${encodeURIComponent(templateName)}`,
                    {
                      summary: templateName,
                      recurring,
                      day: 1,
                      lines: [
                        {
                          account_code: debit,
                          debit: templateAmount,
                          credit: "0",
                        },
                        {
                          account_code: credit,
                          debit: "0",
                          credit: templateAmount,
                        },
                      ],
                    },
                    "PUT",
                  ),
                )
              }
            >
              保存模板
            </button>
            <Field label="生成日期">
              <input
                className={INPUT + " max-w-xs"}
                type="date"
                value={date}
                onChange={(e) => (
                  setDate(e.target.value),
                  setAllocationKey(crypto.randomUUID())
                )}
              />
            </Field>
            <Table headings={["模板", "周期", "操作"]}>
              {rows?.templates.map((r: any) => (
                <tr key={r.id}>
                  <td className={TD}>{r.key}</td>
                  <td className={TD}>
                    {r.data.recurring ? "每月一次" : "按需"}
                  </td>
                  <td className={TD}>
                    <button
                      disabled={disabled}
                      className={BTN}
                      onClick={() =>
                        act(
                          () =>
                            operation(ws, `/templates/${r.id}/generate`, {
                              date,
                              scheduled: !!r.data.recurring,
                            }),
                          "草稿已准备，可到凭证页复核",
                        )
                      }
                    >
                      生成草稿
                    </button>
                  </td>
                </tr>
              ))}
            </Table>
          </Card>
          <Card className="p-5 space-y-3">
            <h2 className="font-semibold">可解释的分类建议</h2>
            <p className="text-xs text-gray-500">
              规则只建议科目，不自动记账；借贷科目沿用上方选择。
            </p>
            <Grid>
              <Field label="规则名称">
                <input
                  className={INPUT}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
              <Field label="摘要包含">
                <input
                  className={INPUT}
                  value={ruleText}
                  onChange={(e) => setRuleText(e.target.value)}
                />
              </Field>
            </Grid>
            <button
              disabled={disabled || !name || !ruleText}
              className={BTN_PRIMARY}
              onClick={() =>
                act(() =>
                  operation(
                    ws,
                    `/records/classification-rule/${encodeURIComponent(name)}`,
                    {
                      contains: ruleText,
                      debit_code: debit,
                      credit_code: credit,
                      enabled: true,
                    },
                    "PUT",
                  ),
                )
              }
            >
              保存规则
            </button>
            <Table headings={["名称", "条件", "建议科目"]}>
              {rows?.rules.map((r: any) => (
                <tr key={r.id}>
                  <td className={TD}>{r.key}</td>
                  <td className={TD}>包含“{r.data.contains}”</td>
                  <td className={TD}>
                    {r.data.debit_code} / {r.data.credit_code}
                  </td>
                </tr>
              ))}
            </Table>
          </Card>
        </>
      )}
      {tab === "analysis" && (
        <Card className="p-5 space-y-4">
          <h2 className="font-semibold">期间对比与试算平衡</h2>
          <Grid>
            <Field label="开始日期">
              <input
                className={INPUT}
                type="date"
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </Field>
            <Field label="结束日期">
              <input
                className={INPUT}
                type="date"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </Field>
          </Grid>
          <p className="text-xs text-gray-500">
            对比上期 {rows?.previous_start} 至 {rows?.previous_end}
            ；仅取已记账凭证。
          </p>
          <Table
            headings={[
              "项目",
              "本期",
              "上期",
              "去年同期",
              "本年累计",
              "变动率",
            ]}
          >
            {rows?.income?.map((r: any) => (
              <tr key={r.key}>
                <td className={TD}>{r.name}</td>
                <td className={TD}>{r.current}</td>
                <td className={TD}>{r.previous}</td>
                <td className={TD}>{r.previous_year}</td>
                <td className={TD}>{r.year_to_date}</td>
                <td className={TD}>
                  {r.change_percent === null
                    ? "无可比基数"
                    : r.change_percent + "%"}
                </td>
              </tr>
            ))}
          </Table>
          <h3 className="font-medium">资产负债期初 / 期末</h3>
          <Table headings={["类别", "期初", "期末"]}>
            {rows?.balance?.map((r: any) => (
              <tr key={r.category}>
                <td className={TD}>
                  {
                    (
                      {
                        asset: "资产",
                        liability: "负债",
                        equity: "权益",
                      } as Record<string, string>
                    )[r.category]
                  }
                </td>
                <td className={TD}>{r.opening}</td>
                <td className={TD}>{r.closing}</td>
              </tr>
            ))}
          </Table>
          <h3 className="font-medium">
            试算平衡：借方 {rows?.trial_debit} / 贷方 {rows?.trial_credit}
          </h3>
          <Table headings={["科目", "名称", "期末借方", "期末贷方"]}>
            {rows?.trial?.map((r: any) => (
              <tr key={r.account_id}>
                <td className={TD}>{r.account_code}</td>
                <td className={TD}>{r.account_name}</td>
                <td className={TD}>{r.closing_debit}</td>
                <td className={TD}>{r.closing_credit}</td>
              </tr>
            ))}
          </Table>
          {[
            ["projects", "项目利润"],
            ["departments", "部门利润"],
          ].map(([key, label]) => (
            <div key={key}>
              <h3 className="font-medium">{label}</h3>
              <Table headings={["名称", "收入", "费用", "利润"]}>
                {rows?.[key]?.items.map((r: any) => (
                  <tr key={r.name}>
                    <td className={TD}>{r.name}</td>
                    <td className={TD}>{r.income}</td>
                    <td className={TD}>{r.expense}</td>
                    <td className={TD}>{r.profit}</td>
                  </tr>
                ))}
              </Table>
              <p className="text-xs text-gray-500">{rows?.[key]?.note}</p>
            </div>
          ))}
          <button
            className={BTN}
            disabled={busy}
            onClick={() =>
              act(async () => {
                const url = await operationFile(
                  ws,
                  `/comparison.pdf?start=${start}&end=${end}`,
                );
                setPreviewName("财务对比与试算平衡表.pdf");
                setPreviewUrl(url);
              }, "已打开PDF，可打印或保存")
            }
          >
            打印 / 导出 PDF
          </button>
        </Card>
      )}
      {tab === "archive" && (
        <>
          <Card className="p-5 space-y-3">
            <h2 className="font-semibold">自动备份</h2>
            <p className="text-sm text-gray-500 break-all">
              当前保存位置：{rows?.backups.directory}
              。每日首次检查生成完整备份，校验成功后才轮换。
            </p>
            <p
              role="status"
              className={
                rows?.backups.latest_attempt?.status === "failed"
                  ? "text-sm text-red-600"
                  : "text-sm text-gray-500"
              }
            >
              最近尝试：{rows?.backups.latest_attempt?.status || "暂无"}{" "}
              {rows?.backups.latest_attempt?.error || ""}
            </p>
            <Grid>
              <Field label="备份根目录（留空使用本地默认目录）">
                <input
                  className={INPUT}
                  value={backupDirectory}
                  onChange={(e) => setBackupDirectory(e.target.value)}
                />
              </Field>
              <Field label="保留份数（2至60）">
                <input
                  className={INPUT}
                  type="number"
                  min="2"
                  max="60"
                  value={retention}
                  onChange={(e) => setRetention(e.target.value)}
                />
              </Field>
            </Grid>
            <div className="flex gap-2 flex-wrap">
              <button
                className={BTN}
                disabled={disabled}
                onClick={() =>
                  act(
                    () =>
                      operation(
                        ws,
                        "/records/backup-policy/default",
                        {
                          enabled: true,
                          directory: backupDirectory,
                          retention: Number(retention),
                        },
                        "PUT",
                      ),
                    "自动备份设置已保存",
                  )
                }
              >
                启用并保存设置
              </button>
              <button
                className={BTN}
                disabled={disabled}
                onClick={() =>
                  act(
                    () =>
                      operation(
                        ws,
                        "/records/backup-policy/default",
                        {
                          enabled: false,
                          directory: backupDirectory,
                          retention: Number(retention),
                        },
                        "PUT",
                      ),
                    "自动备份已暂停，手动备份仍可使用",
                  )
                }
              >
                暂停自动备份
              </button>
              <button
                className={BTN_PRIMARY}
                disabled={disabled}
                onClick={() =>
                  act(
                    () => operation(ws, "/backups", {}),
                    "备份任务已完成，请查看状态",
                  )
                }
              >
                立即完整备份
              </button>
              <Link to="/data" className={BTN}>
                手动导出与恢复
              </Link>
            </div>
            <Table headings={["文件", "状态", "大小", "操作"]}>
              {rows?.backups.items.map((r: any) => (
                <tr key={r.filename}>
                  <td className={TD}>{r.filename}</td>
                  <td className={TD}>{r.status}</td>
                  <td className={TD}>{r.bytes}</td>
                  <td className={TD}>
                    <button
                      className={BTN}
                      disabled={disabled}
                      onClick={() =>
                        act(
                          () =>
                            operation(
                              ws,
                              `/backups/${encodeURIComponent(r.filename)}/verify`,
                              {},
                            ),
                          "校验与恢复演练通过，未新增持久账套",
                        )
                      }
                    >
                      校验并演练恢复
                    </button>
                  </td>
                </tr>
              ))}
            </Table>
          </Card>
          <Card className="p-5 space-y-3">
            <h2 className="font-semibold">保存月末复核记录</h2>
            <input
              className={INPUT + " max-w-xs"}
              type="month"
              value={period}
              onChange={(e) => {
                setPeriod(e.target.value);
                setConfirmations([]);
              }}
            />
            {rows?.review.issues.map((i: any) => (
              <p
                key={i.code}
                className={
                  i.blocking ? "text-red-600 text-sm" : "text-amber-700 text-sm"
                }
              >
                {i.message}
              </p>
            ))}
            {rows?.review.manual_checks.map((c: string) => (
              <label key={c} className="block text-sm">
                <input
                  type="checkbox"
                  checked={confirmations.includes(c)}
                  onChange={(e) =>
                    setConfirmations((v) =>
                      e.target.checked ? [...v, c] : v.filter((x) => x !== c),
                    )
                  }
                />{" "}
                {c}
              </label>
            ))}
            <button
              className={BTN_PRIMARY}
              disabled={disabled || !rows?.review.can_close}
              onClick={() =>
                act(
                  () =>
                    operation(ws, "/month-reviews", { period, confirmations }),
                  "复核记录及账务摘要已保存",
                )
              }
            >
              保存复核快照
            </button>
            <Table headings={["期间", "状态", "保存时间"]}>
              {rows?.history.map((r: any) => (
                <tr key={r.id}>
                  <td className={TD}>{r.period}</td>
                  <td className={TD}>
                    {r.status === "stale" ? "账务已变化，需重新复核" : "已确认"}
                  </td>
                  <td className={TD}>{r.created_at}</td>
                </tr>
              ))}
            </Table>
          </Card>
        </>
      )}
      {previewUrl && (
        <Modal title={previewName} wide onClose={() => setPreviewUrl("")}>
          <div className="space-y-3">
            {/\.(pdf|png|jpe?g|bmp)$/i.test(previewName) ? (
              <iframe
                title="原件或报表预览"
                className="w-full h-[60vh] border rounded"
                src={previewUrl}
              />
            ) : (
              <p className="text-sm text-gray-500">
                XML / OFD
                原件可保存到本机，提取文字与确认字段可在票据复核中查看。
              </p>
            )}
            <a className={BTN} href={previewUrl} download={previewName}>
              保存文件
            </a>
          </div>
        </Modal>
      )}
      {reasonAction && (
        <Modal title={reasonAction.title} onClose={() => setReasonAction(null)}>
          <div className="space-y-3">
            <p className="text-sm text-gray-500">
              整笔收付款撤销会生成反向凭证并恢复未结余额，原记录与历史账龄保留。普通核销撤销仅解除分配关系。
            </p>
            <p className="text-sm">撤销日期：{date}</p>
            <Field label="撤销原因">
              <input
                className={INPUT}
                value={reasonText}
                onChange={(e) => setReasonText(e.target.value)}
                maxLength={500}
              />
            </Field>
            <button
              className={BTN_PRIMARY}
              disabled={disabled || !reasonText.trim()}
              onClick={async () => {
                const result = await act(
                  () =>
                    operation(ws, reasonAction.route, {
                      note: reasonText,
                      date,
                    }),
                  "撤销完成，历史记录已保留",
                );
                if (result) setReasonAction(null);
              }}
            >
              确认撤销
            </button>
            {error && (
              <p role="alert" className="text-red-600 text-sm">
                {error}
              </p>
            )}
          </div>
        </Modal>
      )}
      {detail && (
        <Modal title={detail.title} onClose={() => setDetail(null)} wide>
          {detail.data?.lines ? (
            <div className="space-y-3">
              <p className="text-sm text-gray-500">
                请核对科目和借贷金额。关闭预览后，表单内容如有变更需重新预览。
              </p>
              <Table headings={["科目", "借方", "贷方"]}>
                {detail.data.lines.map((l: any, i: number) => (
                  <tr key={i}>
                    <td className={TD}>
                      {l.account_code}{" "}
                      {
                        accounts.data?.find((a) => a.code === l.account_code)
                          ?.name
                      }
                    </td>
                    <td className={TD}>{l.debit}</td>
                    <td className={TD}>{l.credit}</td>
                  </tr>
                ))}
              </Table>
            </div>
          ) : (
            <pre className="text-xs whitespace-pre-wrap overflow-auto max-h-96">
              {JSON.stringify(detail.data, null, 2)}
            </pre>
          )}
        </Modal>
      )}
    </div>
  );
}
