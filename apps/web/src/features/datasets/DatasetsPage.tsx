import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../app/AuthContext";
import { datasets, type Dataset } from "../../lib/api";
import { useI18n, tStatus, fmtDate } from "../../i18n";
import { Upload, Plus, Trash2, Eye, Database } from "lucide-react";
import { operation } from "../../lib/operations";
import { Modal, BTN, INPUT } from "../accounting/shared";

function StatusBadge({ status }: { status: string }) {
  const cls: Record<string, string> = {
    completed:
      "bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400",
    failed: "bg-red-50 text-red-700",
    processing: "bg-blue-50 text-blue-700",
    pending: "bg-gray-100 text-gray-600",
  };
  return (
    <span
      className={`px-2 py-0.5 rounded-full text-xs font-medium ${cls[status] || cls.pending}`}
    >
      {tStatus(status)}
    </span>
  );
}

function CreateDatasetModal({
  wsId,
  onClose,
}: {
  wsId: string;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [error, setError] = useState("");
  const mut = useMutation({
    mutationFn: () => datasets.create(wsId, name, desc || undefined),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["datasets", wsId] });
      onClose();
    },
    onError: (e: Error) => setError(e.message),
  });

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 w-full max-w-md p-6 shadow-xl">
        <h2 className="text-base font-semibold mb-4">{t("ds.newTitle")}</h2>
        {error && (
          <div className="mb-3 p-3 bg-red-50 dark:bg-red-900/20 text-red-700 text-sm rounded-lg">
            {error}
          </div>
        )}
        <div className="space-y-3">
          <input
            placeholder={t("ds.namePlaceholder")}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            placeholder={t("ds.descPlaceholder")}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
          >
            {t("common.cancel")}
          </button>
          <button
            onClick={() => mut.mutate()}
            disabled={!name || mut.isPending}
            className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg"
          >
            {mut.isPending ? t("common.creating") : t("common.create")}
          </button>
        </div>
      </div>
    </div>
  );
}

function UploadModal({
  wsId,
  dataset,
  onClose,
}: {
  wsId: string;
  dataset: Dataset;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const { t, tf } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [encoding, setEncoding] = useState("auto");
  const [uploadResult, setUploadResult] = useState<any>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [options, setOptions] = useState<Record<string, any>>({
    source_key: "",
    unique_field: "",
    inflow_column: "",
    outflow_column: "",
    flip_amount: false,
  });
  const [review, setReview] = useState<any>(null);
  const [templateName, setTemplateName] = useState("");
  const templates = useQuery({
    queryKey: ["import-templates", wsId],
    queryFn: () => operation<any[]>(wsId, "/records/import-template"),
  });
  const [step, setStep] = useState<"upload" | "map" | "done">("upload");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [importedRows, setImportedRows] = useState(0);

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    setError("");
    try {
      const res = await datasets.upload(wsId, dataset.id, file, encoding);
      setUploadResult(res);
      // Init mapping with identity
      const m: Record<string, string> = {};
      res.columns.forEach((col: string) => {
        m[col] = col;
      });
      setMapping(m);
      setStep("map");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    setLoading(true);
    setError("");
    try {
      if (!review) {
        setReview(
          await operation(wsId, `/import-preview/${dataset.id}`, {
            mapping,
            options,
          }),
        );
        return;
      }
      await datasets.importRows(wsId, dataset.id, mapping, options);
      let completed = false;
      for (let attempt = 0; attempt < 240; attempt++) {
        const state = await datasets.get(wsId, dataset.id);
        if (state.import_status === "completed") {
          completed = true;
          setImportedRows(state.row_count);
          break;
        }
        if (state.import_status === "failed")
          throw new Error(
            "导入失败，成功批次不会重复追加，请检查文件及错误信息",
          );
        await new Promise((resolve) => setTimeout(resolve, 250));
      }
      if (!completed)
        throw new Error(
          "导入仍在处理中，请稍后查看数据集状态；重复提交会复用原任务",
        );
      qc.invalidateQueries({ queryKey: ["datasets", wsId] });
      setStep("done");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const CANONICAL = [
    "reference_id",
    "transaction_date",
    "amount",
    "currency",
    "description",
    "status",
    "customer_reference",
    "invoice_id",
  ];

  return (
    <Modal
      title={`${t("ds.importTitle")} — ${dataset.name}`}
      onClose={onClose}
      wide
    >
      {error && (
        <div className="mb-3 p-3 bg-red-50 dark:bg-red-900/20 text-red-700 text-sm rounded-lg">
          {error}
        </div>
      )}

      {step === "upload" && (
        <div className="space-y-4">
          <div className="border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-lg p-8 text-center">
            <Upload size={24} className="mx-auto mb-2 text-gray-400" />
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
              {t("ds.selectFile")}
            </p>
            <input
              type="file"
              accept=".csv,.xlsx,.xls,.json"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="text-sm"
            />
          </div>
          {file && (
            <p className="text-sm text-gray-600">
              {t("ds.selected")} <strong>{file.name}</strong> (
              {(file.size / 1024).toFixed(1)} KB)
            </p>
          )}
          <div>
            <label className="block text-xs text-gray-500 mb-1">
              {t("ds.encoding")}
            </label>
            <select
              value={encoding}
              onChange={(e) => setEncoding(e.target.value)}
              className="px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
            >
              <option value="auto">{t("ds.encodingAuto")}</option>
              <option value="utf-8-sig">UTF-8</option>
              <option value="gb18030">GBK / GB18030</option>
              <option value="utf-16">UTF-16</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              {t("common.cancel")}
            </button>
            <button
              onClick={handleUpload}
              disabled={!file || loading}
              className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg"
            >
              {loading ? t("ds.uploading") : t("ds.uploadPreview")}
            </button>
          </div>
        </div>
      )}

      {step === "map" && uploadResult && (
        <div className="space-y-4">
          <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 text-sm">
            <strong>{uploadResult.total_rows}</strong>
            {t("ds.rowsSuffix")}
            {uploadResult.encoding && (
              <span className="ml-2 text-gray-400">
                {tf("ds.encodingDetected", { enc: uploadResult.encoding })}
              </span>
            )}
            {uploadResult.parse_errors?.length > 0 && (
              <span className="text-amber-600">
                {" "}
                {t("ds.warnings")} {uploadResult.parse_errors.join(", ")}
              </span>
            )}
          </div>
          <h3 className="text-sm font-medium">{t("ds.mapTitle")}</h3>
          <div className="space-y-2">
            <label className="block text-xs">
              使用已保存来源模板
              <select
                className={INPUT}
                defaultValue=""
                onChange={(e) => {
                  const r = templates.data?.find(
                    (r) => r.id === e.target.value,
                  );
                  if (r) {
                    setMapping(r.data.mapping);
                    setOptions(r.data.options || {});
                    setReview(null);
                  }
                }}
              >
                <option value="">请选择</option>
                {templates.data?.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.key}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs">
              来源账户标识（如：工商银行尾号1234）
              <input
                className={INPUT}
                value={options.source_key}
                onChange={(e) => {
                  setOptions((v) => ({ ...v, source_key: e.target.value }));
                  setReview(null);
                }}
              />
            </label>
            <label className="block text-xs">
              稳定且唯一的交易字段（结算批次号不可选）
              <select
                className={INPUT}
                value={options.unique_field}
                onChange={(e) => {
                  setOptions((v) => ({ ...v, unique_field: e.target.value }));
                  setReview(null);
                }}
              >
                <option value="">没有唯一交易号，仅提示疑似</option>
                {[...new Set(Object.values(mapping))]
                  .filter(Boolean)
                  .map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
              </select>
            </label>
            {(["inflow_column", "outflow_column"] as const).map((key, i) => (
              <label className="block text-xs" key={key}>
                {i ? "支出列" : "收入列"}（可选）
                <select
                  className={INPUT}
                  value={options[key]}
                  onChange={(e) => {
                    setOptions((v) => ({ ...v, [key]: e.target.value }));
                    setReview(null);
                  }}
                >
                  <option value="">不使用</option>
                  {uploadResult.columns.map((c: string) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            <label className="text-sm block">
              <input
                type="checkbox"
                checked={options.flip_amount}
                onChange={(e) => {
                  setOptions((v) => ({ ...v, flip_amount: e.target.checked }));
                  setReview(null);
                }}
              />{" "}
              反转金额正负方向
            </label>

            {uploadResult.columns.map((col: string) => (
              <div key={col} className="flex items-center gap-2">
                <span className="flex-1 text-sm font-mono bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">
                  {col}
                </span>
                <span className="text-gray-400">→</span>
                <select
                  value={mapping[col] || ""}
                  onChange={(e) => {
                    setMapping((m) => ({ ...m, [col]: e.target.value }));
                    setReview(null);
                  }}
                  className="flex-1 px-2 py-1 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
                >
                  <option value="">{t("ds.skip")}</option>
                  {CANONICAL.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                  <option value={col}>
                    {col}
                    {t("ds.keep")}
                  </option>
                </select>
              </div>
            ))}
          </div>
          {review && (
            <div
              role="status"
              className="p-3 rounded bg-blue-50 text-sm space-y-1"
            >
              <p>
                期间：{review.start || "无"} 至 {review.end || "无"}；新增{" "}
                {review.new} 行；可靠重复 {review.reliable_duplicates.length}{" "}
                行；疑似重复 {review.possible_duplicates.length} 行
              </p>
              <p>
                收入 {review.income} / 支出 {review.outflow}；错误{" "}
                {review.errors.length} 行
              </p>
              {review.errors.map((e: any) => (
                <p key={e.row}>
                  第{e.row}行：{e.error}
                </p>
              ))}
              <p>可靠重复仅依据你指定的唯一交易号，疑似重复不会自动删除。</p>
              <button
                className={BTN}
                onClick={() => {
                  const cell = (v: unknown) => {
                    const text = String(v ?? "");
                    return (
                      '"' +
                      (/^[-=+@]/.test(text) ? "'" + text : text).replace(
                        /"/g,
                        '""',
                      ) +
                      '"'
                    );
                  };
                  const csv =
                    "行号,错误\n" +
                    review.errors
                      .map((e: any) => [e.row, e.error].map(cell).join(","))
                      .join("\n");
                  const url = URL.createObjectURL(
                    new Blob(["\ufeff" + csv], {
                      type: "text/csv;charset=utf-8",
                    }),
                  );
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = "import-errors.csv";
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                下载错误行清单
              </button>
            </div>
          )}
          <div className="flex gap-2 items-center">
            <input
              className={INPUT + " min-w-0"}
              placeholder="模板名称"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
            />
            <button
              className={BTN + " shrink-0 whitespace-nowrap"}
              disabled={!templateName}
              onClick={async () => {
                try {
                  await operation(
                    wsId,
                    `/records/import-template/${encodeURIComponent(templateName)}`,
                    { mapping, options },
                    "PUT",
                  );
                  await templates.refetch();
                } catch (e: any) {
                  setError(e.message);
                }
              }}
            >
              保存模板
            </button>
          </div>
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setStep("upload")}
              className="px-4 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              {t("common.back")}
            </button>
            <button
              onClick={handleImport}
              disabled={loading}
              className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg"
            >
              {loading
                ? t("ds.importing")
                : review
                  ? "确认导入"
                  : "预检金额与重复"}
            </button>
          </div>
        </div>
      )}

      {step === "done" && (
        <div className="text-center py-8">
          <div className="text-green-500 text-4xl mb-3">✓</div>
          <p className="font-medium">{t("ds.importDone")}</p>
          <p className="text-sm mt-2">
            本数据集有效行数：{importedRows}
            。可靠重复未再次追加，错误行请按清单修正后新建批次导入。
          </p>
          <p className="text-sm text-gray-500 mt-1">{t("ds.importDoneHint")}</p>
          <button
            onClick={onClose}
            className="mt-4 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            {t("common.close")}
          </button>
        </div>
      )}
    </Modal>
  );
}

export function DatasetsPage() {
  const { workspace } = useAuth();
  const { t } = useI18n();
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [uploading, setUploading] = useState<Dataset | null>(null);
  const [previewing, setPreviewing] = useState<Dataset | null>(null);

  const { data: dsList, isLoading } = useQuery({
    queryKey: ["datasets", workspace?.id],
    queryFn: () => datasets.list(workspace!.id),
    enabled: !!workspace,
    refetchInterval: 5000, // Poll for import status
  });

  const deleteMut = useMutation({
    mutationFn: (dsId: string) => datasets.delete(workspace!.id, dsId),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["datasets", workspace?.id] }),
  });

  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold">{t("ds.title")}</h1>
          <p className="text-sm text-gray-500 mt-1">{t("ds.subtitle")}</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium"
        >
          <Plus size={16} />
          {t("ds.new")}
        </button>
      </div>

      {isLoading && <div className="text-gray-400">{t("common.loading")}</div>}

      {!isLoading && dsList?.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <Database size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">{t("ds.empty")}</p>
          <p className="text-sm mt-1">{t("ds.emptyHint")}</p>
        </div>
      )}

      {dsList && dsList.length > 0 && (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-100 dark:border-gray-800">
              <tr className="text-left text-gray-500">
                <th className="px-4 py-3 font-medium">{t("common.name")}</th>
                <th className="px-4 py-3 font-medium">{t("ds.file")}</th>
                <th className="px-4 py-3 font-medium">{t("ds.rows")}</th>
                <th className="px-4 py-3 font-medium">{t("common.status")}</th>
                <th className="px-4 py-3 font-medium">{t("common.created")}</th>
                <th className="px-4 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {dsList.map((ds) => (
                <tr
                  key={ds.id}
                  className="hover:bg-gray-50 dark:hover:bg-gray-800/50"
                >
                  <td className="px-4 py-3 font-medium">{ds.name}</td>
                  <td className="px-4 py-3 text-gray-500 font-mono text-xs">
                    {ds.original_filename || "—"}
                  </td>
                  <td className="px-4 py-3">{ds.row_count}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={ds.import_status} />
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {fmtDate(ds.created_at)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setPreviewing(ds)}
                        className="p-1.5 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded text-blue-600"
                        title={t("ds.preview")}
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        onClick={() => setUploading(ds)}
                        className="p-1.5 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded text-blue-600"
                        title={t("ds.uploadFile")}
                      >
                        <Upload size={14} />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(t("common.deleteDataset")))
                            deleteMut.mutate(ds.id);
                        }}
                        className="p-1.5 hover:bg-red-50 dark:hover:bg-red-900/20 rounded text-red-500"
                        title={t("common.delete")}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showCreate && (
        <CreateDatasetModal
          wsId={workspace!.id}
          onClose={() => setShowCreate(false)}
        />
      )}
      {uploading && (
        <UploadModal
          wsId={workspace!.id}
          dataset={uploading}
          onClose={() => setUploading(null)}
        />
      )}
      {previewing && (
        <PreviewModal
          dataset={previewing}
          onClose={() => setPreviewing(null)}
        />
      )}
    </div>
  );
}

function PreviewModal({
  dataset,
  onClose,
}: {
  dataset: Dataset;
  onClose: () => void;
}) {
  const { workspace } = useAuth();
  const { t, tf } = useI18n();
  const [page, setPage] = useState(1);
  const pageSize = 50;
  const { data, isLoading } = useQuery({
    queryKey: ["dataset-preview", dataset.id, page],
    queryFn: () => datasets.preview(workspace!.id, dataset.id, page),
  });
  const rows = data?.rows ?? [];
  const columns = data?.columns?.length
    ? data.columns
    : [...new Set(rows.flatMap((r) => Object.keys(r.data)))];
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / pageSize));

  return (
    <Modal
      title={`${t("ds.previewTitle")} — ${dataset.original_filename || dataset.name}`}
      onClose={onClose}
      wide
    >
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="text-gray-500 border-b border-gray-100 dark:border-gray-800">
            <tr>
              <th className="px-2 py-2 text-left font-medium">#</th>
              {columns.map((c) => (
                <th
                  key={c}
                  className="px-3 py-2 text-left font-medium whitespace-nowrap"
                >
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {rows.map((r, i) => (
              <tr key={i}>
                <td className="px-2 py-1.5 text-gray-400">{r.row_number}</td>
                {columns.map((c) => (
                  <td key={c} className="px-3 py-1.5 whitespace-nowrap">
                    {String(r.data[c] ?? "")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {isLoading && (
          <p className="p-4 text-gray-400">{t("common.loading")}</p>
        )}
        {!isLoading && rows.length === 0 && (
          <p className="p-4 text-gray-400">{t("ds.noRows")}</p>
        )}
      </div>
      <div className="flex items-center justify-between mt-4 text-sm text-gray-500">
        <span>{tf("ds.previewTotal", { total: data?.total ?? 0 })}</span>
        <div className="flex gap-2">
          <button
            className={BTN}
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            {t("disc.prev")}
          </button>
          <span className="px-2 py-1">{tf("disc.page", { page, pages })}</span>
          <button
            className={BTN}
            disabled={page >= pages}
            onClick={() => setPage((p) => p + 1)}
          >
            {t("disc.next")}
          </button>
        </div>
      </div>
    </Modal>
  );
}
