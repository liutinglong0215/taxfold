import { sessionFetch } from './session';
const base =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://localhost:8000/api/v1" : "/api/v1");
export async function operation<T = any>(
  ws: string,
  route: string,
  data?: unknown,
  method?: string,
): Promise<T> {
  const token = localStorage.getItem("dl_token");
  const form = data instanceof FormData;
  const response = await sessionFetch(`${base}/workspaces/${ws}/operations${route}`, {
    method: method || (data === undefined ? "GET" : "POST"),
    headers: {
      ...(form ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: data === undefined ? undefined : form ? data : JSON.stringify(data),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(
      typeof body.error === "string"
        ? body.error
        : typeof body.detail === "string"
          ? body.detail
          : `HTTP ${response.status}`,
    );
  }
  return response.status === 204 ? (undefined as T) : response.json();
}
export async function operationFile(
  ws: string,
  route: string,
): Promise<string> {
  const response = await sessionFetch(`${base}/workspaces/${ws}/operations${route}`, {
    headers: { Authorization: `Bearer ${localStorage.getItem("dl_token")}` },
  });
  if (!response.ok) throw new Error("无法读取文件");
  return URL.createObjectURL(await response.blob());
}
