import { cents, decimalAmount } from "../../lib/amounts";
import { useReadOnly } from "../../app/useReadOnly";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { operation } from "../../lib/operations";
import { useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Upload, Download, Trash2, Pencil, Undo2 } from "lucide-react";
import { useAuth } from "../../app/AuthContext";
import { useI18n, type TKey } from "../../i18n";
import { accounting, type Account, type Voucher } from "../../lib/api";
import {
  Modal,
  Card,
  INPUT,
  BTN,
  BTN_PRIMARY,
  TH,
  TD,
  num,
  money,
  errorMessage,
  today,
} from "./shared";

type DraftLine = {
  account_code: string;
  debit: string;
  credit: string;
  summary: string;
  auxiliary: string;
  project: string;
  department: string;
};
const emptyLine = (): DraftLine => ({
  account_code: "",
  debit: "",
  credit: "",
  summary: "",
  auxiliary: "",
  project: "",
  department: "",
});
const SOURCE_KEY = (s?: string) => `vou.source.${s || "manual"}` as TKey;

const TEMPLATE =
  "凭证日期,凭证号,摘要,科目代码,借方金额,贷方金额\n2026-01-10,记-202601-01,示例：销售收款,1002,1130,\n2026-01-10,记-202601-01,示例：销售收款,5001,,1000\n2026-01-10,记-202601-01,示例：销售收款,22210102,,130\n";

export function VouchersPage() {
  const { workspace } = useAuth();
  const { t, tf } = useI18n();
  const readOnly = useReadOnly();
  const qc = useQueryClient();
  const wsId = workspace!.id;
  const [search] = useSearchParams();
  const [range, setRange] = useState({
    start: search.get("start") || "",
    end: search.get("end") || "",
  });
  const [page, setPage] = useState(1);
  const [showNew, setShowNew] = useState(false);
  const [editing, setEditing] = useState<Voucher | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [history, setHistory] = useState<any[] | null>(null);
  const [filter, setFilter] = useState(
    () => localStorage.getItem(`taxfold_voucher_filter_${wsId}`) || "",
  );
  useEffect(
    () =>
      setFilter(localStorage.getItem(`taxfold_voucher_filter_${wsId}`) || ""),
    [wsId],
  );

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["vouchers", wsId, range, page],
    queryFn: () => accounting.listVouchers(wsId, { ...range, page }),
  });
  const { data: accounts } = useQuery({
    queryKey: ["accounts", wsId],
    queryFn: () => accounting.listAccounts(wsId),
  });

  const remove = useMutation({
    mutationFn: (id: string) => accounting.deleteVoucher(wsId, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vouchers", wsId] }),
    onError: (e: Error) => setError(e.message),
  });

  const reverse = async (v: Voucher) => {
    if (!confirm(t("vou.reverseConfirm"))) return;
    try {
      await accounting.reverseVoucher(wsId, v.id);
      setNotice(t("vou.source.reversal"));
      setError("");
      qc.invalidateQueries({ queryKey: ["vouchers", wsId] });
    } catch (e) {
      setError(errorMessage(e, "Reverse failed"));
    }
  };

  const importFile = async (file: File) => {
    setError("");
    setNotice("");
    try {
      const res = await accounting.importVouchers(wsId, file);
      setNotice(
        tf("vou.importResult", { created: res.created, skipped: res.skipped }) +
          (res.errors.length
            ? "：" +
              res.errors
                .map((e) => `${t("acc.no")} ${e.row}: ${e.error}`)
                .join("；")
            : ""),
      );
      await refetch();
    } catch (e) {
      setError(errorMessage(e, "Import failed"));
    }
  };

  const downloadTemplate = () => {
    const blob = new Blob(["\ufeff" + TEMPLATE], {
      type: "text/csv;charset=utf-8",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "vouchers-template.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold">{t("vou.title")}</h1>
          <p className="text-sm text-gray-500 mt-1">{t("vou.subtitle")}</p>
        </div>
        <div className="flex gap-2">
          <label className={`${BTN} flex items-center gap-2 cursor-pointer`}>
            <Upload size={16} />
            {t("vou.import")}
            <input
              type="file"
              disabled={readOnly}
              accept=".csv,.xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importFile(f);
                e.target.value = "";
              }}
            />
          </label>
          <button
            onClick={downloadTemplate}
            className={`${BTN} flex items-center gap-2`}
          >
            <Download size={16} />
            {t("vou.template")}
          </button>
          <button
            disabled={readOnly}
            onClick={() => setShowNew(true)}
            className={`${BTN_PRIMARY} flex items-center gap-2`}
          >
            <Plus size={16} />
            {t("vou.new")}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-700 text-sm rounded-lg">
          {error}
        </div>
      )}
      {notice && (
        <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/20 text-green-700 text-sm rounded-lg">
          {notice}
        </div>
      )}

      <Card className="p-4 mb-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">
              {t("led.from")}
            </label>
            <input
              type="date"
              value={range.start}
              onChange={(e) => {
                setRange((r) => ({ ...r, start: e.target.value }));
                setPage(1);
              }}
              className={INPUT}
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">
              {t("led.to")}
            </label>
            <input
              type="date"
              value={range.end}
              onChange={(e) => {
                setRange((r) => ({ ...r, end: e.target.value }));
                setPage(1);
              }}
              className={INPUT}
            />
          </div>
        </div>
        <p className="text-xs text-gray-400 mt-3">{t("vou.importHint")}</p>
      </Card>

      <div className="flex gap-3 flex-wrap mb-4">
        <input
          aria-label="搜索凭证"
          className={INPUT + " max-w-sm"}
          placeholder="当前页搜索：编号、摘要、科目或金额"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            localStorage.setItem(
              `taxfold_voucher_filter_${wsId}`,
              e.target.value,
            );
          }}
        />
        <Link className={BTN} to="/operations?tab=templates">
          常用模板与周期草稿
        </Link>
      </div>
      {history && (
        <Modal title="凭证修改记录" wide onClose={() => setHistory(null)}>
          <div className="space-y-3">
            {history.map((r, i) => (
              <details key={i} open={i === history.length - 1}>
                <summary className="text-sm">
                  {r.created_at} ·{" "}
                  {(
                    {
                      create: "创建",
                      before_update: "修改前",
                      after_update: "修改后",
                      before_post: "记账前",
                      posted: "已记账",
                      before_delete: "删除前",
                    } as Record<string, string>
                  )[r.action] || r.action}
                </summary>
                <div className="space-y-2 mt-2">
                  <p className="text-sm">
                    {r.snapshot.voucher_date} · {r.snapshot.voucher_no} ·{" "}
                    {r.snapshot.summary} ·{" "}
                    {r.snapshot.status === "draft" ? "草稿" : "已记账"}
                    {r.snapshot.is_deleted ? " · 已删除" : ""}
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr>
                          {["科目", "摘要", "借方", "贷方", "项目", "部门"].map(
                            (h) => (
                              <th key={h} className={TH}>
                                {h}
                              </th>
                            ),
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {r.snapshot.lines?.map((l: any, index: number) => {
                          const account = data?.items
                            .flatMap((v) => v.lines)
                            .find((a) => a.account_id === l.account_id);
                          return (
                            <tr key={index}>
                              <td className={TD}>
                                {account?.account_code || "历史科目"}{" "}
                                {account?.account_name}
                              </td>
                              <td className={TD}>{l.summary}</td>
                              <td className={TD}>{l.debit}</td>
                              <td className={TD}>{l.credit}</td>
                              <td className={TD}>{l.project || "—"}</td>
                              <td className={TD}>{l.department || "—"}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </details>
            ))}
          </div>
        </Modal>
      )}
      {isLoading && <div className="text-gray-400">{t("common.loading")}</div>}

      {data?.items
        ?.filter(
          (v) =>
            !filter ||
            JSON.stringify(v).toLowerCase().includes(filter.toLowerCase()),
        )
        .map((v: Voucher) => (
          <Card key={v.id} className="mb-3 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-800">
              <div className="text-sm">
                <span className="font-medium">{v.voucher_no}</span>
                <span className="ml-2 text-xs text-blue-600">
                  {v.status === "draft" ? "草稿 · 不计入报表" : "已记账"}
                </span>
                <span className="text-gray-500 ml-3">{v.voucher_date}</span>
                <span className="ml-3">{v.summary}</span>
                {v.source_type && v.source_type !== "manual" && (
                  <span className="ml-2 px-1.5 py-0.5 rounded text-xs bg-gray-100 dark:bg-gray-800 text-gray-500">
                    {t(SOURCE_KEY(v.source_type))}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1 flex-wrap">
                {v.status === "draft" && (
                  <button
                    disabled={readOnly}
                    className={BTN}
                    onClick={async () => {
                      try {
                        await operation(wsId, `/vouchers/${v.id}/post`, {});
                        await refetch();
                      } catch (e) {
                        setError(errorMessage(e, "记账失败"));
                      }
                    }}
                  >
                    复核并记账
                  </button>
                )}
                <button
                  className={BTN}
                  disabled={readOnly}
                  onClick={async () => {
                    try {
                      await operation(wsId, `/vouchers/${v.id}/copy`, {
                        date: today(),
                      });
                      await refetch();
                      setNotice("已复制为独立草稿，来源入账资格不复制");
                    } catch (e) {
                      setError(errorMessage(e, "复制失败"));
                    }
                  }}
                >
                  复制草稿
                </button>
                <button
                  className={BTN}
                  onClick={async () => {
                    try {
                      setHistory(
                        await operation(wsId, `/vouchers/${v.id}/history`),
                      );
                    } catch (e) {
                      setError(errorMessage(e, "读取失败"));
                    }
                  }}
                >
                  修改记录
                </button>
                {!v.reversal_of_id && (
                  <>
                    <button
                      disabled={readOnly}
                      onClick={() => setEditing(v)}
                      className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded text-gray-500"
                      title={t("vou.edit")}
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      disabled={readOnly || v.status === "draft"}
                      onClick={() => reverse(v)}
                      className="p-1.5 hover:bg-amber-50 dark:hover:bg-amber-900/20 rounded text-amber-600"
                      title={t("vou.reverse")}
                    >
                      <Undo2 size={14} />
                    </button>
                  </>
                )}
                <button
                  onClick={() => {
                    if (confirm(t("vou.deleteConfirm"))) remove.mutate(v.id);
                  }}
                  className="p-1.5 hover:bg-red-50 dark:hover:bg-red-900/20 rounded text-red-500"
                  title={t("acc.delete")}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
            <table className="w-full text-sm">
              <thead className="text-gray-500">
                <tr>
                  <th className={TH}>{t("acc.summary")}</th>
                  <th className={TH}>{t("acc.account")}</th>
                  <th className={`${TH} text-right`}>{t("acc.debit")}</th>
                  <th className={`${TH} text-right`}>{t("acc.credit")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {v.lines.map((l) => (
                  <tr key={l.id}>
                    <td className={TD}>
                      {l.summary}
                      {l.auxiliary && (
                        <span className="ml-2 text-xs text-gray-500">
                          [{l.auxiliary}]
                        </span>
                      )}
                    </td>
                    <td className={TD}>
                      <span className="font-mono text-xs text-gray-500 mr-2">
                        {l.account_code}
                      </span>
                      {l.account_name}
                    </td>
                    <td className={`${TD} text-right font-mono`}>
                      {num(l.debit) ? money(l.debit) : ""}
                    </td>
                    <td className={`${TD} text-right font-mono`}>
                      {num(l.credit) ? money(l.credit) : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        ))}

      {data?.total === 0 && (
        <div className="text-center py-16 text-gray-400">
          <p className="font-medium">{t("vou.empty")}</p>
          <p className="text-sm mt-1">{t("vou.emptyHint")}</p>
        </div>
      )}

      {data && data.pages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm text-gray-500 mt-4">
          <button
            className={BTN}
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            {t("disc.prev")}
          </button>
          <span>{tf("disc.page", { page, pages: data.pages })}</span>
          <button
            className={BTN}
            disabled={page >= data.pages}
            onClick={() => setPage((p) => p + 1)}
          >
            {t("disc.next")}
          </button>
        </div>
      )}

      {showNew && (
        <VoucherForm
          accounts={accounts || []}
          onClose={() => setShowNew(false)}
          onSaved={() => {
            setShowNew(false);
            setNotice(t("vou.saved"));
            setError("");
            qc.invalidateQueries({ queryKey: ["vouchers", wsId] });
          }}
          onError={(msg) => setError(msg)}
        />
      )}
      {editing && (
        <VoucherForm
          accounts={accounts || []}
          initial={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            setNotice(t("vou.saved"));
            setError("");
            qc.invalidateQueries({ queryKey: ["vouchers", wsId] });
          }}
          onError={(msg) => setError(msg)}
        />
      )}
    </div>
  );
}

function VoucherForm({
  accounts,
  initial,
  onClose,
  onSaved,
  onError,
}: {
  accounts: Account[];
  initial?: Voucher;
  onClose: () => void;
  onSaved: () => void;
  onError: (msg: string) => void;
}) {
  const { workspace } = useAuth();
  const { t } = useI18n();
  const readOnly = useReadOnly();
  const [date, setDate] = useState(initial?.voucher_date || today());
  const [summary, setSummary] = useState(initial?.summary || "");
  const [lines, setLines] = useState<DraftLine[]>(
    initial
      ? initial.lines.map((l) => ({
          account_code: l.account_code,
          debit: l.debit,
          credit: l.credit,
          summary: l.summary,
          auxiliary: l.auxiliary || "",
          project: (l as any).project || "",
          department: (l as any).department || "",
        }))
      : [{ ...emptyLine() }, { ...emptyLine() }],
  );
  const [saving, setSaving] = useState(false);
  const [saveAsDraft, setSaveAsDraft] = useState(
    !initial || initial.status === "draft",
  );
  const [suggestions, setSuggestions] = useState<any[]>([]);

  const update = (i: number, patch: Partial<DraftLine>) =>
    setLines((ls) => ls.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  let debitCents = 0,
    creditCents = 0,
    validAmounts = true;
  try {
    for (const line of lines) {
      const debit = cents(line.debit || "0"),
        credit = cents(line.credit || "0");
      if (debit < 0 || credit < 0 || (debit > 0 && credit > 0))
        validAmounts = false;
      debitCents += debit;
      creditCents += credit;
    }
  } catch {
    validAmounts = false;
  }
  const totalDebit = Number.isSafeInteger(debitCents)
    ? decimalAmount(debitCents)
    : "—";
  const totalCredit = Number.isSafeInteger(creditCents)
    ? decimalAmount(creditCents)
    : "—";
  const balanced =
    validAmounts &&
    Number.isSafeInteger(debitCents) &&
    Number.isSafeInteger(creditCents) &&
    debitCents === creditCents &&
    debitCents > 0;

  const save = async () => {
    setSaving(true);
    try {
      const body = {
        voucher_date: date,
        summary,
        status: initial?.status || (saveAsDraft ? "draft" : "posted"),
        lines: lines
          .filter((l) => l.account_code)
          .map((l) => ({
            ...l,
            debit: decimalAmount(cents(l.debit || "0")),
            credit: decimalAmount(cents(l.credit || "0")),
          })),
      };
      if (initial)
        await accounting.updateVoucher(workspace!.id, initial.id, body);
      else await accounting.createVoucher(workspace!.id, body);
      onSaved();
    } catch (e) {
      onError(errorMessage(e, "Save failed"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={initial ? t("vou.edit") : t("vou.new")}
      onClose={onClose}
      wide
    >
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div>
          <label className="block text-xs text-gray-500 mb-1">
            {t("acc.date")}
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={INPUT}
          />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">
            {t("acc.summary")}
          </label>
          <input
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className={INPUT}
          />
        </div>
      </div>

      <table className="w-full text-sm mb-2">
        <thead className="text-gray-500">
          <tr>
            <th className={TH}>{t("acc.account")}</th>
            <th className={TH}>{t("acc.summary")}</th>
            <th className={TH}>{t("vou.auxiliary")}</th>
            <th className={`${TH} text-right`}>{t("acc.debit")}</th>
            <th className={`${TH} text-right`}>{t("acc.credit")}</th>
            <th className={TH}></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
          {lines.map((l, i) => (
            <tr key={i}>
              <td className={TD}>
                <select
                  value={l.account_code}
                  onChange={(e) => update(i, { account_code: e.target.value })}
                  className={INPUT}
                >
                  <option value="">—</option>
                  {[...accounts]
                    .sort((a, b) => a.code.localeCompare(b.code))
                    .filter((a) => a.is_active)
                    .map((a) => (
                      <option key={a.id} value={a.code}>
                        {a.code} {a.name}
                      </option>
                    ))}
                </select>
              </td>
              <td className={TD}>
                <input
                  value={l.summary}
                  onChange={(e) => update(i, { summary: e.target.value })}
                  className={INPUT}
                  placeholder={summary}
                />
              </td>
              <td className={TD}>
                <input
                  aria-label="客户供应商辅助标签"
                  placeholder="客户/供应商"
                  value={l.auxiliary}
                  onChange={(e) => update(i, { auxiliary: e.target.value })}
                  className={INPUT}
                />
                <input
                  aria-label="项目"
                  placeholder="项目（可选）"
                  value={l.project}
                  onChange={(e) => update(i, { project: e.target.value })}
                  className={INPUT + " mt-1"}
                />
                <input
                  aria-label="部门"
                  placeholder="部门（可选）"
                  value={l.department}
                  onChange={(e) => update(i, { department: e.target.value })}
                  className={INPUT + " mt-1"}
                />
              </td>
              <td className={TD}>
                <input
                  inputMode="decimal"
                  value={l.debit}
                  onChange={(e) => update(i, { debit: e.target.value })}
                  className={INPUT}
                />
              </td>
              <td className={TD}>
                <input
                  inputMode="decimal"
                  value={l.credit}
                  onChange={(e) => update(i, { credit: e.target.value })}
                  className={INPUT}
                />
              </td>
              <td className={TD}>
                <button
                  onClick={() =>
                    setLines((ls) =>
                      ls.length > 2 ? ls.filter((_, idx) => idx !== i) : ls,
                    )
                  }
                  className="text-xs text-gray-400 hover:text-red-500"
                >
                  {t("acc.removeLine")}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={() => setLines((ls) => [...ls, emptyLine()])}
          className="text-sm text-blue-600"
        >
          {t("acc.addLine")}
        </button>
        <div className="text-sm">
          <span className="mr-4">
            {t("vou.totalDebit")}{" "}
            <strong className="font-mono">{totalDebit}</strong>
          </span>
          <span className="mr-4">
            {t("vou.totalCredit")}{" "}
            <strong className="font-mono">{totalCredit}</strong>
          </span>
          <span className={balanced ? "text-green-600" : "text-red-600"}>
            {balanced ? t("vou.balanced") : t("vou.unbalanced")}
          </span>
        </div>
      </div>
      {!validAmounts && (
        <p role="alert" className="text-sm text-red-600 mt-2">
          {t("vou.amountFormat")}
        </p>
      )}
      <p className="text-xs text-gray-400 mt-2">{t("vou.lines")}</p>
      <div className="flex flex-wrap gap-2 mt-3">
        <button
          className={BTN}
          onClick={async () => {
            try {
              setSuggestions(
                (
                  await operation(workspace!.id, "/classification/preview", {
                    text: summary,
                  })
                ).suggestions,
              );
            } catch (e) {
              onError(errorMessage(e, "无法读取建议"));
            }
          }}
        >
          按摘要查看分类建议
        </button>
        {suggestions.map((r) => (
          <button
            key={r.rule}
            className={BTN}
            onClick={() =>
              setLines((current) =>
                current.map((line, index) =>
                  index < 2
                    ? {
                        ...line,
                        account_code:
                          index === 0 ? r.debit_code : r.credit_code,
                      }
                    : line,
                ),
              )
            }
          >
            {r.rule}：{r.debit_code} / {r.credit_code}（仅填科目）
          </button>
        ))}
      </div>

      {!initial && (
        <label className="block text-sm mt-4">
          <input
            type="checkbox"
            checked={saveAsDraft}
            onChange={(e) => setSaveAsDraft(e.target.checked)}
          />{" "}
          保存为草稿，复核记账后计入报表
        </label>
      )}
      <div className="flex justify-end gap-2 mt-5">
        <button onClick={onClose} className={BTN}>
          {t("acc.cancel2")}
        </button>
        <button
          onClick={save}
          disabled={
            readOnly ||
            !balanced ||
            !summary.trim() ||
            lines.filter((line) => line.account_code).length < 2 ||
            lines.some(
              (line) =>
                !line.account_code &&
                (num(line.debit) !== 0 || num(line.credit) !== 0),
            ) ||
            saving
          }
          className={BTN_PRIMARY}
        >
          {t("acc.save")}
        </button>
      </div>
    </Modal>
  );
}
