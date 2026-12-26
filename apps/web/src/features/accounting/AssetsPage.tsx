import { useReadOnly } from "../../app/useReadOnly";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Landmark } from "lucide-react";
import { useAuth } from "../../app/AuthContext";
import { useI18n } from "../../i18n";
import { accounting } from "../../lib/api";
import {
  Modal,
  Card,
  INPUT,
  BTN,
  BTN_PRIMARY,
  TH,
  TD,
  errorMessage,
  today,
} from "./shared";
import { operation } from "../../lib/operations";

export function AssetsPage() {
  const { workspace } = useAuth();
  const { t, tf } = useI18n();
  const readOnly = useReadOnly();
  const qc = useQueryClient();
  const wsId = workspace!.id;
  const [search] = useSearchParams();
  const [showNew, setShowNew] = useState(false);
  const [period, setPeriod] = useState(
    (search.get("start") || today()).slice(0, 7),
  );
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [disposal, setDisposal] = useState<any>(null);

  const { data: assets, refetch } = useQuery({
    queryKey: ["assets", wsId],
    queryFn: () => accounting.listAssets(wsId),
  });
  const refresh = () => {
    refetch();
    qc.invalidateQueries({ queryKey: ["vouchers", wsId] });
  };

  const depreciate = async () => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const r = await accounting.depreciate(wsId, period);
      setNotice(
        `${tf("ast.depDone", { n: r.created.length })}，${tf("ast.depSkipped", { n: r.skipped.length })}`,
      );
      refresh();
    } catch (e) {
      setError(errorMessage(e, "Depreciation failed"));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm(t("ast.deleteConfirm"))) return;
    try {
      await accounting.deleteAsset(wsId, id);
      refresh();
    } catch (e) {
      setError(errorMessage(e, "Delete failed"));
    }
  };

  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold">{t("ast.title")}</h1>
          <p className="text-sm text-gray-500 mt-1">{t("ast.subtitle")}</p>
        </div>
        <button
          disabled={readOnly}
          onClick={() => setShowNew(true)}
          className={`${BTN_PRIMARY} flex items-center gap-2`}
        >
          <Plus size={16} />
          {t("ast.new")}
        </button>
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

      <Card className="p-4 mb-4 flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-xs text-gray-500 mb-1">
            {t("ast.period")}
          </label>
          <input
            type="month"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className={INPUT}
          />
        </div>
        <button
          onClick={depreciate}
          disabled={readOnly || busy || !assets?.length}
          className={`${BTN_PRIMARY} flex items-center gap-2`}
        >
          <Landmark size={16} />
          {t("ast.depreciate")}
        </button>
      </Card>

      <Card className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="text-gray-500 border-b border-gray-100 dark:border-gray-800">
            <tr>
              <th className={TH}>{t("ast.name")}</th>
              <th className={TH}>{t("ast.category")}</th>
              <th className={`${TH} text-right`}>{t("ast.cost")}</th>
              <th className={TH}>{t("ast.purchaseDate")}</th>
              <th className={TH}>{t("ast.life")}</th>
              <th className={`${TH} text-right`}>{t("ast.monthly")}</th>
              <th className={`${TH} text-right`}>{t("ast.accumulated")}</th>
              <th className={`${TH} text-right`}>{t("ast.netValue")}</th>
              <th className={TH}></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {assets?.map((a: any) => (
              <tr key={a.id} className={!a.is_active ? "opacity-50" : ""}>
                <td className={TD}>
                  {a.name}
                  {a.is_active ? (
                    <span className="ml-2 text-xs text-green-700">
                      {t("ast.active")}
                    </span>
                  ) : (
                    <span className="ml-2 text-xs">已停用 / 处置</span>
                  )}
                </td>
                <td className={`${TD} text-gray-500`}>{a.category || ""}</td>
                <td className={`${TD} text-right font-mono`}>
                  {a.original_cost}
                </td>
                <td className={`${TD} whitespace-nowrap`}>{a.purchase_date}</td>
                <td className={TD}>{a.useful_life_months}</td>
                <td className={`${TD} text-right font-mono`}>
                  {a.monthly_depreciation}
                </td>
                <td className={`${TD} text-right font-mono`}>
                  {a.accumulated}
                </td>
                <td className={`${TD} text-right font-mono font-medium`}>
                  {a.is_active ? (
                    a.net_value
                  ) : (
                    <span title={`历史净值 ${a.net_value}`}>—</span>
                  )}
                </td>
                <td className={TD}>
                  {a.is_active && (
                    <button
                      className={BTN}
                      disabled={readOnly}
                      onClick={() => setDisposal(a)}
                    >
                      处置
                    </button>
                  )}
                  <button
                    disabled={readOnly}
                    onClick={() => remove(a.id)}
                    className="p-1.5 hover:bg-red-50 dark:hover:bg-red-900/20 rounded text-red-500"
                    title={t("common.delete")}
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {assets && assets.length === 0 && (
          <p className="p-8 text-center text-gray-400 text-sm">
            {t("ast.empty")}
          </p>
        )}
      </Card>

      {showNew && (
        <AssetForm
          wsId={wsId}
          onClose={() => setShowNew(false)}
          onSaved={() => {
            setShowNew(false);
            refresh();
          }}
          onError={setError}
        />
      )}
      {disposal && (
        <DisposalForm
          wsId={wsId}
          asset={disposal}
          onClose={() => setDisposal(null)}
          onSaved={() => {
            setDisposal(null);
            refresh();
          }}
        />
      )}
    </div>
  );
}

function DisposalForm({
  wsId,
  asset,
  onClose,
  onSaved,
}: {
  wsId: string;
  asset: any;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    date: today(),
    proceeds: "0.00",
    cost: "0.00",
    bank_code: "1002",
  });
  const [preview, setPreview] = useState<any>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const change = (key: string, value: string) => {
    setForm((v) => ({ ...v, [key]: value }));
    setPreview(null);
  };
  async function run(commit: boolean) {
    setBusy(true);
    setError("");
    try {
      const result = await operation(
        wsId,
        `/assets/${asset.id}/${commit ? "dispose" : "disposal-preview"}`,
        form,
      );
      if (commit) onSaved();
      else setPreview(result);
    } catch (e) {
      setError(errorMessage(e, "处置失败"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title={"资产处置 · " + asset.name} onClose={onClose} wide>
      <div className="space-y-3">
        {error && (
          <p role="alert" className="text-red-600 text-sm">
            {error}
          </p>
        )}
        {[
          ["date", "处置日期"],
          ["proceeds", "处置收入"],
          ["cost", "处置费用"],
          ["bank_code", "资金科目代码"],
        ].map(([key, label]) => (
          <label className="block text-sm" key={key}>
            {label}
            <input
              className={INPUT}
              type={key === "date" ? "date" : "text"}
              value={form[key as keyof typeof form]}
              onChange={(e) => change(key, e.target.value)}
            />
          </label>
        ))}
        {preview && (
          <div className="text-sm">
            <p>
              账面净值 {preview.book_value}；处置损失 {preview.loss}
              （负数为收益）
            </p>
            <table className="w-full">
              <thead>
                <tr>
                  <th>科目</th>
                  <th>借方</th>
                  <th>贷方</th>
                </tr>
              </thead>
              <tbody>
                {preview.lines.map((l: any, i: number) => (
                  <tr key={i}>
                    <td>{l.account_code}</td>
                    <td>{l.debit}</td>
                    <td>{l.credit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex gap-2">
          <button className={BTN} disabled={busy} onClick={() => run(false)}>
            预览处置分录
          </button>
          <button
            className={BTN_PRIMARY}
            disabled={busy || !preview}
            onClick={() => {
              if (confirm("确认按预览生成处置凭证并停止后续折旧？")) run(true);
            }}
          >
            确认处置
          </button>
        </div>
      </div>
    </Modal>
  );
}

function AssetForm({
  wsId,
  onClose,
  onSaved,
  onError,
}: {
  wsId: string;
  onClose: () => void;
  onSaved: () => void;
  onError: (m: string) => void;
}) {
  const { t } = useI18n();
  const readOnly = useReadOnly();
  const [f, setF] = useState({
    name: "",
    category: "",
    original_cost: "",
    purchase_date: today(),
    useful_life_months: "36",
    salvage_rate: "0.05",
    depreciation_start: "",
    note: "",
  });
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) =>
    setF((x) => ({ ...x, [k]: e.target.value }));
  const save = async () => {
    setSaving(true);
    try {
      await accounting.createAsset(wsId, {
        name: f.name,
        category: f.category,
        original_cost: f.original_cost,
        purchase_date: f.purchase_date,
        useful_life_months: Number(f.useful_life_months) || 0,
        salvage_rate: f.salvage_rate,
        depreciation_start: f.depreciation_start || undefined,
        note: f.note || undefined,
      });
      onSaved();
    } catch (e) {
      onError(errorMessage(e, "Save failed"));
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal title={t("ast.new")} onClose={onClose}>
      <div className="space-y-3">
        <div>
          <label className="block text-xs text-gray-500 mb-1">
            {t("ast.name")}
          </label>
          <input value={f.name} onChange={set("name")} className={INPUT} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs text-gray-500 mb-1">
              {t("ast.category")}
            </label>
            <input
              value={f.category}
              onChange={set("category")}
              className={INPUT}
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">
              {t("ast.cost")}
            </label>
            <input
              inputMode="decimal"
              value={f.original_cost}
              onChange={set("original_cost")}
              className={INPUT}
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">
              {t("ast.purchaseDate")}
            </label>
            <input
              type="date"
              value={f.purchase_date}
              onChange={set("purchase_date")}
              className={INPUT}
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">
              {t("ast.life")}
            </label>
            <input
              type="number"
              value={f.useful_life_months}
              onChange={set("useful_life_months")}
              className={INPUT}
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">
              {t("ast.salvage")}
            </label>
            <input
              inputMode="decimal"
              value={f.salvage_rate}
              onChange={set("salvage_rate")}
              className={INPUT}
            />
            <p className="text-xs text-gray-400 mt-1">{t("ast.salvageHint")}</p>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">
              {t("ast.start")}
            </label>
            <input
              type="date"
              value={f.depreciation_start}
              onChange={set("depreciation_start")}
              className={INPUT}
            />
            <p className="text-xs text-gray-400 mt-1">{t("ast.startHint")}</p>
          </div>
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">
            {t("acc.summary")}
          </label>
          <input value={f.note} onChange={set("note")} className={INPUT} />
        </div>
      </div>
      <div className="flex justify-end gap-2 mt-5">
        <button onClick={onClose} className={BTN}>
          {t("common.cancel")}
        </button>
        <button
          onClick={save}
          disabled={
            readOnly ||
            saving ||
            !f.name.trim() ||
            !(Number(f.original_cost) > 0) ||
            !Number.isInteger(Number(f.useful_life_months)) ||
            Number(f.useful_life_months) <= 0
          }
          className={BTN_PRIMARY}
        >
          {t("common.save")}
        </button>
      </div>
    </Modal>
  );
}
