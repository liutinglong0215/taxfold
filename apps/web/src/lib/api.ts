// API client — all requests go through here
// Packaged/production pages are served by the API, whose desktop port can vary.
// Only the Vite development server needs a separate backend origin.
const API_BASE = import.meta.env.VITE_API_URL
  || (import.meta.env.DEV ? 'http://localhost:8000/api/v1' : '/api/v1');

function getToken(): string | null {
  return localStorage.getItem('dl_token');
}

export function setToken(token: string): void {
  localStorage.setItem('dl_token', token);
}

export function clearToken(): void {
  localStorage.removeItem('dl_token');
  localStorage.removeItem('dl_workspace');
}

export class ApiError extends Error {
  code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.code = code;
  }
}

export const isLicenseError = (e: unknown) => e instanceof ApiError && !!e.code?.startsWith('LICENSE_');

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    let code: string | undefined;
    try {
      const body = await res.json();
      msg = body.error || body.detail || body.message || msg;
      code = body.code;
    } catch {}
    throw new ApiError(msg, code);
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

// ── Auth ───────────────────────────────────────────────────────────────────────

export const auth = {
  register: (email: string, display_name: string, password: string) =>
    request<{ access_token: string; refresh_token: string; reset_code?: string }>('/auth/register', {
      method: 'POST', body: JSON.stringify({ email, display_name, password }),
    }),
  login: (email: string, password: string) =>
    request<{ access_token: string; refresh_token: string }>('/auth/login', {
      method: 'POST', body: JSON.stringify({ email, password }),
    }),
  me: () => request<{ id: string; email: string; display_name: string }>('/auth/me'),
  lookupPassword: (email: string) =>
    request<{ account_code: string; has_reset_code: boolean }>('/auth/password/lookup', {
      method: 'POST', body: JSON.stringify({ email }),
    }),
  resetPassword: (email: string, method: string, code: string, new_password: string) =>
    request<{ ok: boolean }>('/auth/password/reset', {
      method: 'POST', body: JSON.stringify({ email, method, code, new_password }),
    }),
  resetCode: () => request<{ code: string }>('/auth/me/reset-code'),
};

// ── Workspaces ────────────────────────────────────────────────────────────────

export type Workspace = { id: string; name: string; slug: string; description?: string; created_at: string };

export const workspaces = {
  list: () => request<Workspace[]>('/workspaces'),
  get: (id: string) => request<Workspace>(`/workspaces/${id}`),
  create: (name: string, description?: string) =>
    request<Workspace>('/workspaces', { method: 'POST', body: JSON.stringify({ name, description }) }),
  demo: (year: number) => request<Workspace>('/workspaces/demo', { method: 'POST', body: JSON.stringify({ year }) }),
};

// ── Datasets ──────────────────────────────────────────────────────────────────

export type Dataset = {
  id: string; workspace_id: string; name: string; description?: string;
  source_type: string; original_filename?: string; row_count: number;
  import_status: string; is_sample: boolean; created_at: string; updated_at: string;
};

export const datasets = {
  list: (wsId: string) => request<Dataset[]>(`/workspaces/${wsId}/datasets`),
  create: (wsId: string, name: string, description?: string) =>
    request<Dataset>(`/workspaces/${wsId}/datasets`, { method: 'POST', body: JSON.stringify({ name, description }) }),
  get: (wsId: string, dsId: string) => request<Dataset>(`/workspaces/${wsId}/datasets/${dsId}`),
  delete: (wsId: string, dsId: string) =>
    request<void>(`/workspaces/${wsId}/datasets/${dsId}`, { method: 'DELETE' }),
  upload: async (wsId: string, dsId: string, file: File, encoding = 'auto') => {
    const token = getToken();
    const form = new FormData();
    form.append('file', file);
    form.append('encoding', encoding);
    const res = await fetch(`${API_BASE}/workspaces/${wsId}/datasets/${dsId}/upload`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    if (!res.ok) { const b = await res.json(); throw new Error(b.error || 'Upload failed'); }
    return res.json();
  },
  importRows: (wsId: string, dsId: string, mapping: Record<string, string>, options: Record<string, unknown> = {}) =>
    request<{ id: string; status: string }>(`/workspaces/${wsId}/datasets/${dsId}/import`, {
      method: 'POST', body: JSON.stringify({ mapping, options }),
    }),
  preview: (wsId: string, dsId: string, page = 1) =>
    request<{ total: number; columns?: string[]; rows: { row_number: number; data: Record<string, unknown> }[] }>(
      `/workspaces/${wsId}/datasets/${dsId}/preview?page=${page}`
    ),
};

// ── Reconciliation ─────────────────────────────────────────────────────────────

export type ReconJob = {
  id: string; name: string; status: string; matched_count: number;
  unmatched_count: number; discrepancy_count: number; total_processed: number;
  dataset_a_id: string; dataset_b_id: string; created_at: string;
};

export const reconciliation = {
  list: (wsId: string) => request<ReconJob[]>(`/workspaces/${wsId}/reconciliation/jobs`),
  create: (wsId: string, payload: Record<string, unknown>) =>
    request<ReconJob>(`/workspaces/${wsId}/reconciliation/jobs`, { method: 'POST', body: JSON.stringify(payload) }),
  get: (wsId: string, jobId: string) => request<ReconJob>(`/workspaces/${wsId}/reconciliation/jobs/${jobId}`),
  run: (wsId: string, jobId: string) =>
    request<ReconJob>(`/workspaces/${wsId}/reconciliation/jobs/${jobId}/run`, { method: 'POST' }),
  duplicate: (wsId: string, jobId: string, body?: Record<string, unknown>) =>
    request<ReconJob>(`/workspaces/${wsId}/reconciliation/jobs/${jobId}/duplicate`, { method: 'POST', body: JSON.stringify(body || {}) }),
  generateVouchers: (wsId: string, jobId: string, body: { debit_account_code: string; credit_account_code: string; from_date?: string; to_date?: string; bank_side?: string }) =>
    request<{ created: number; skipped: number; details?: {result_id:string;reason:string}[] }>(`/workspaces/${wsId}/reconciliation/jobs/${jobId}/vouchers`, {
      method: 'POST', body: JSON.stringify(body),
    }),
  results: (wsId: string, jobId: string, page = 1, category?: string) =>
    request<{ results: unknown[]; summary: Record<string, number>; total: number }>(
      `/workspaces/${wsId}/reconciliation/jobs/${jobId}/results?page=${page}${category ? `&category=${category}` : ''}`
    ),
  export: async (wsId: string, jobId: string, format = 'xlsx', filter?: string, name = 'reconciliation') => {
    const res = await fetch(`${API_BASE}/workspaces/${wsId}/reconciliation/jobs/${jobId}/export?format=${format}${filter ? `&filter=${filter}` : ''}`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${name}-${new Date().toISOString().slice(0, 10)}.${format}`;
    a.click();
    URL.revokeObjectURL(a.href);
  },
};

// ── Discrepancies ─────────────────────────────────────────────────────────────

export const discrepancies = {
  list: (wsId: string, params?: { category?: string; status?: string; job_id?: string; page?: number }) => {
    const q = new URLSearchParams();
    if (params?.category) q.set('category', params.category);
    if (params?.status) q.set('status', params.status);
    if (params?.job_id) q.set('job_id', params.job_id);
    if (params?.page) q.set('page', String(params.page));
    return request<{ items: unknown[]; total: number; pages: number }>(`/workspaces/${wsId}/discrepancies?${q}`);
  },
  review: (wsId: string, discId: string, action: string, notes?: string) =>
    request<unknown>(`/workspaces/${wsId}/discrepancies/${discId}/review`, {
      method: 'POST', body: JSON.stringify({ action, notes }),
    }),
};

// ── Dashboard ─────────────────────────────────────────────────────────────────

export type DashboardPeriod = 'month' | 'quarter' | 'year';

export const dashboard = {
  get: (wsId: string, period: DashboardPeriod = 'month') =>
    request<Record<string, unknown>>(`/workspaces/${wsId}/dashboard?period=${period}`),
};

// ── Accounting ────────────────────────────────────────────────────────────────
export type Account = {
  id: string; code: string; name: string; category: string; category_label: string;
  direction: string; is_active: boolean;
};
export type VoucherLine = {
  id: string; line_no: number; account_id: string; account_code: string; account_name: string;
  summary: string; debit: string; credit: string; auxiliary?: string | null; project?: string | null; department?: string | null;
};
export type Voucher = {
  status?: string;
  id: string; voucher_no: string; voucher_date: string; summary: string; lines: VoucherLine[];
  source_type?: string; reversal_of_id?: string | null;
};
export type TaxRule = {
  id: string; name: string; tax_type: string; taxpayer_type: string; version: number;
  effective_from: string | null; effective_to: string | null; definition: Record<string, any>;
  note: string | null; is_builtin: boolean;
};

const acc = (wsId: string) => `/workspaces/${wsId}/accounting`;
const qs = (params: Record<string, string | number | boolean | undefined>) =>
  Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&');

export const accounting = {
  listAccounts: (wsId: string) => request<Account[]>(`${acc(wsId)}/accounts`),
  createAccount: (wsId: string, body: { code: string; name: string; category: string }) =>
    request<Account>(`${acc(wsId)}/accounts`, { method: 'POST', body: JSON.stringify(body) }),

  listVouchers: (wsId: string, params: { start?: string; end?: string; page?: number; page_size?: number }) =>
    request<{ items: Voucher[]; total: number; pages: number }>(`${acc(wsId)}/vouchers?${qs(params)}`),
  createVoucher: (wsId: string, body: unknown) =>
    request<Voucher>(`${acc(wsId)}/vouchers`, { method: 'POST', body: JSON.stringify(body) }),
  updateVoucher: (wsId: string, id: string, body: unknown) =>
    request<Voucher>(`${acc(wsId)}/vouchers/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  reverseVoucher: (wsId: string, id: string, voucher_date?: string) =>
    request<Voucher>(`${acc(wsId)}/vouchers/${id}/reverse`, { method: 'POST', body: JSON.stringify(voucher_date ? { voucher_date } : {}) }),
  deleteVoucher: (wsId: string, id: string) => request<void>(`${acc(wsId)}/vouchers/${id}`, { method: 'DELETE' }),
  importVouchers: async (wsId: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`${API_BASE}${acc(wsId)}/vouchers/import?status=draft`, {
      method: 'POST', headers: { Authorization: `Bearer ${getToken()}` }, body: form,
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error || body.detail || 'Import failed');
    return body as { created: number; skipped: number; errors: { row: number; error: string }[] };
  },

  ledger: (wsId: string, params: { start?: string; end?: string; account_id?: string; by_auxiliary?: boolean }) =>
    request<any>(`${acc(wsId)}/ledger?${qs(params)}`),
  balanceSheet: (wsId: string, asOf: string) => request<any>(`${acc(wsId)}/balance-sheet?${qs({ as_of: asOf })}`),
  incomeStatement: (wsId: string, start: string, end: string) =>
    request<any>(`${acc(wsId)}/income-statement?${qs({ start, end })}`),
  openingBalances: (wsId: string) => request<any>(`${acc(wsId)}/opening-balances`),
  setOpeningBalances: (wsId: string, items: { account_code: string; balance: string }[]) =>
    request<any>(`${acc(wsId)}/opening-balances`, { method: 'PUT', body: JSON.stringify({ items }) }),
  periods: (wsId: string) => request<any>(`${acc(wsId)}/periods`),
  closePeriod: (wsId: string, period: string, note?: string) =>
    request<any>(`${acc(wsId)}/periods/close`, { method: 'POST', body: JSON.stringify({ period, note }) }),
  reopenPeriod: (wsId: string, period: string) => request<any>(`${acc(wsId)}/periods/${period}/close`, { method: 'DELETE' }),
  closingEntries: (wsId: string, start: string, end: string, transfer_profit: boolean) =>
    request<any>(`${acc(wsId)}/closing-entries`, { method: 'POST', body: JSON.stringify({ start, end, transfer_profit }) }),
  cashFlow: (wsId: string, start: string, end: string, cash_codes?: string) =>
    request<any>(`${acc(wsId)}/cash-flow?${qs({ start, end, cash_codes })}`),
  taxVoucher: (wsId: string, calcId: string) =>
    request<any>(`${acc(wsId)}/tax-calculations/${calcId}/voucher`, { method: 'POST', body: '{}' }),
  listAssets: (wsId: string) => request<any[]>(`${acc(wsId)}/fixed-assets`),
  createAsset: (wsId: string, body: unknown) => request<any>(`${acc(wsId)}/fixed-assets`, { method: 'POST', body: JSON.stringify(body) }),
  updateAsset: (wsId: string, id: string, body: unknown) => request<any>(`${acc(wsId)}/fixed-assets/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteAsset: (wsId: string, id: string) => request<void>(`${acc(wsId)}/fixed-assets/${id}`, { method: 'DELETE' }),
  depreciate: (wsId: string, period: string) =>
    request<any>(`${acc(wsId)}/fixed-assets/depreciate`, { method: 'POST', body: JSON.stringify({ period }) }),
  listInvoices: (wsId: string, params: { start?: string; end?: string; kind?: string }) =>
    request<any>(`${acc(wsId)}/invoices?${qs(params)}`),
  invoiceSummary: (wsId: string, start: string, end: string) =>
    request<any>(`${acc(wsId)}/invoices/summary?${qs({ start, end })}`),
  createInvoice: (wsId: string, body: unknown) => request<any>(`${acc(wsId)}/invoices`, { method: 'POST', body: JSON.stringify(body) }),
  updateInvoice: (wsId: string, id: string, body: unknown) => request<any>(`${acc(wsId)}/invoices/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteInvoice: (wsId: string, id: string) => request<void>(`${acc(wsId)}/invoices/${id}`, { method: 'DELETE' }),

  listTaxRules: (wsId: string) => request<TaxRule[]>(`${acc(wsId)}/tax-rules`),
  createTaxRule: (wsId: string, body: unknown) =>
    request<TaxRule>(`${acc(wsId)}/tax-rules`, { method: 'POST', body: JSON.stringify(body) }),
  updateTaxRule: (wsId: string, id: string, body: unknown) =>
    request<TaxRule>(`${acc(wsId)}/tax-rules/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  listCalculations: (wsId: string) => request<any[]>(`${acc(wsId)}/tax-calculations`),
  calculate: (wsId: string, body: { rule_set_id: string; period_start: string; period_end: string;
    tax_increase?: string; tax_decrease?: string; loss_carryforward?: string; prepaid_tax?: string }) =>
    request<any>(`${acc(wsId)}/tax-calculations`, { method: 'POST', body: JSON.stringify(body) }),
  exportCalculation: async (wsId: string, id: string, templateId?: string) => {
    const res = await fetch(`${API_BASE}${acc(wsId)}/tax-calculations/${id}/export${templateId ? `?template_id=${templateId}` : ''}`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    if (!res.ok) {
      let message = `HTTP ${res.status}`;
      try { message = (await res.json()).error || message; } catch {}
      throw new Error(message);
    }
    return res.blob();
  },
};

export type ExportTemplate = { id: string; name: string; filename: string; placeholders: string[]; created_at: string };

async function downloadXlsx(path: string): Promise<Blob> {
  const res = await fetch(`${API_BASE}${path}`, { headers: { Authorization: `Bearer ${getToken()}` } });
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try { message = (await res.json()).error || message; } catch {}
    throw new Error(message);
  }
  return res.blob();
}

export const exportTemplates = {
  list: (wsId: string) => request<ExportTemplate[]>(`${acc(wsId)}/export-templates`),
  sample: (wsId: string) => downloadXlsx(`${acc(wsId)}/export-templates/sample`),
  download: (wsId: string, id: string) => downloadXlsx(`${acc(wsId)}/export-templates/${id}/file`),
  remove: (wsId: string, id: string) => request<void>(`${acc(wsId)}/export-templates/${id}`, { method: 'DELETE' }),
  upload: async (wsId: string, name: string, file: File) => {
    const form = new FormData();
    form.append('name', name);
    form.append('file', file);
    const res = await fetch(`${API_BASE}${acc(wsId)}/export-templates`, {
      method: 'POST', headers: { Authorization: `Bearer ${getToken()}` }, body: form,
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error || body.detail || 'Upload failed');
    return body as ExportTemplate;
  },
};

// ── Data management ───────────────────────────────────────────────────────────

export const maintenance = {
  storage: (wsId: string) => request<any>(`/workspaces/${wsId}/storage`),
  cleanUploads: (wsId: string) => request<{ removed: number }>(`/workspaces/${wsId}/storage/upload-files`, { method: 'DELETE' }),
  backup: async (wsId: string) => {
    const res = await fetch(`${API_BASE}/workspaces/${wsId}/backup`, { headers: { Authorization: `Bearer ${getToken()}` } });
    if (!res.ok) { let m = `HTTP ${res.status}`; try { m = (await res.json()).error || m; } catch {} throw new Error(m); }
    return res.blob();
  },
  financials: (wsId: string, format: 'xlsx' | 'csv') => downloadXlsx(`${acc(wsId)}/export?format=${format}`),
  restore: async (wsId: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`${API_BASE}/workspaces/${wsId}/backup/restore`, {
      method: 'POST', headers: { Authorization: `Bearer ${getToken()}` }, body: form,
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error || 'Restore failed');
    return body;
  },
};

// ── Update check ──────────────────────────────────────────────────────────────

export type UpdateCheck = {
  ok: boolean; current: string; checked_at: string; page_url: string;
  latest?: string; name?: string; notes?: string; published_at?: string; has_update?: boolean;
  download_url?: string | null; download_name?: string | null; download_size?: number | null;
};

export const update = {
  check: (force?: boolean, beta?: boolean) => {
    const params = new URLSearchParams();
    if (force === true) params.set('force', '1');
    if (beta === true) params.set('beta', '1');
    const qs = params.toString();
    return request<UpdateCheck>('/update/check' + (qs ? '?' + qs : ''));
  },
};

// ── License ───────────────────────────────────────────────────────────────────
export type LicenseStatus = {
  valid: boolean;
  read_only?: boolean;
  trial_days?: number;
  plan?: { price_cny: number; period: string; devices: number };
  trial?: boolean;
  machine_code?: string | null;
  code?: string;
  message?: string;
  licensee?: string;
  issued?: string;
  expires?: string | null;
  days_left?: number | null;
};

export const license = {
  status: () => request<LicenseStatus>('/license'),
  activate: (key: string) => request<LicenseStatus>('/license/activate', { method: 'POST', body: JSON.stringify({ key }) }),
  deactivate: () => request<void>('/license', { method: 'DELETE' }),
};


export type ReportTraceRequest = { report: 'income' | 'balance' | 'cash'; code: string; start?: string; end: string; direction?: string };
export type TraceLine = { voucher_id: string; voucher_no: string; voucher_date: string; line_id: string; summary: string; account_code: string; account_name: string; amount: string; debit?: string; credit?: string };
export type ReportTrace = { report: string; code: string; start: string; end: string; basis: string; opening: string; total: string; items: TraceLine[] };
export type VoucherProvenance = { voucher: Voucher; sources: Record<string, unknown>[]; invoices: { invoice_no: string; invoice_date: string; amount: string; tax: string }[]; source_note: string };
export type ReviewIssue = { code: string; status: string; message: string; path: string; blocking: boolean; count?: number };
export type PeriodReview = { period: string; start: string; end: string; voucher_count: number; is_closed: boolean; can_close: boolean; issues: ReviewIssue[]; checked: string[]; manual_checks: string[]; note: string };
export const workflow = {
  reportTrace: (wsId: string, params: ReportTraceRequest) => request<ReportTrace>(`/workspaces/${wsId}/workflow/report-trace?${qs(params)}`),
  voucherTrace: (wsId: string, id: string) => request<VoucherProvenance>(`/workspaces/${wsId}/workflow/vouchers/${encodeURIComponent(id)}`),
  periodReview: (wsId: string, period: string) => request<PeriodReview>(`/workspaces/${wsId}/workflow/period-review?${qs({ period })}`),
};
