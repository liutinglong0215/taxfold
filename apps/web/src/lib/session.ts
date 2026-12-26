// The server validates credentials. The local expiry clock only keeps the UI
// in sync; a 401 from the server always invalidates the matching session.
export const SESSION_EXPIRED_EVENT = "taxfold:session-expired";
export const SESSION_NOTICE_KEY = "taxfold_session_notice";
export const SESSION_EXPIRED_MESSAGE = "登录已过期，请重新登录。";

export class SessionExpiredError extends Error {
  code = "SESSION_EXPIRED";
  constructor() {
    super(SESSION_EXPIRED_MESSAGE);
    this.name = "SessionExpiredError";
  }
}

export function getToken(): string | null {
  return localStorage.getItem("dl_token");
}
export function setToken(token: string): void {
  sessionStorage.removeItem(SESSION_NOTICE_KEY);
  localStorage.setItem("dl_token", token);
}
export function clearToken(): void {
  localStorage.removeItem("dl_token");
  localStorage.removeItem("dl_workspace");
}

export function tokenExpiresAt(token: string): number | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const text = part.replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(
      atob(text.padEnd(Math.ceil(text.length / 4) * 4, "=")),
    );
    return typeof payload.exp === "number" &&
      Number.isFinite(payload.exp) &&
      payload.exp > 0
      ? payload.exp * 1000
      : null;
  } catch {
    return null;
  }
}

export function expireSession(expectedToken: string | null): void {
  // Late failures from an earlier account must not sign out a new login.
  if (!expectedToken || getToken() !== expectedToken) return;
  clearToken();
  sessionStorage.setItem(SESSION_NOTICE_KEY, "expired");
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
}

export async function sessionFetch(
  input: RequestInfo | URL,
  options: RequestInit = {},
  authenticated = true,
): Promise<Response> {
  const token = getToken();
  if (authenticated) {
    const deadline = token ? tokenExpiresAt(token) : null;
    if (!token || deadline === null || deadline <= Date.now()) {
      expireSession(token);
      throw new SessionExpiredError();
    }
  }
  const response = await fetch(input, options);
  if (authenticated && response.status === 401) {
    expireSession(token);
    throw new SessionExpiredError();
  }
  // Do not deliver previous-account data to an outstanding request after login.
  if (authenticated && getToken() !== token) throw new SessionExpiredError();
  return response;
}

export function watchSession(
  token: string,
  onChanged: () => void = () => {},
): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const check = () => {
    clearTimeout(timer);
    if (getToken() !== token) {
      onChanged();
      return;
    }
    const deadline = tokenExpiresAt(token);
    if (deadline === null || deadline <= Date.now()) {
      expireSession(token);
      return;
    }
    timer = setTimeout(check, Math.min(deadline - Date.now(), 2_147_000_000));
  };
  const visible = () => {
    if (document.visibilityState === "visible") check();
  };
  const storage = (event: StorageEvent) => {
    if (event.key === "dl_token" || event.key === null) check();
  };
  window.addEventListener("focus", check);
  window.addEventListener("storage", storage);
  document.addEventListener("visibilitychange", visible);
  check();
  return () => {
    clearTimeout(timer);
    window.removeEventListener("focus", check);
    window.removeEventListener("storage", storage);
    document.removeEventListener("visibilitychange", visible);
  };
}
