import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  auth,
  setToken,
  clearToken,
  workspaces,
  isLicenseError,
  type Workspace,
} from "../lib/api";
import {
  getToken,
  watchSession,
  SESSION_EXPIRED_EVENT,
  SessionExpiredError,
} from "../lib/session";

interface AuthState {
  user: { id: string; email: string; display_name: string } | null;
  workspace: Workspace | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (
    email: string,
    display_name: string,
    password: string,
  ) => Promise<void>;
  logout: () => void;
  setActiveWorkspace: (ws: Workspace) => void;
  refreshWorkspaces: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

// Without a valid license the API refuses most requests. Signing in still works, so treat that case as
// "no workspaces yet" and let the license screen take over.
async function loadWorkspaces(): Promise<Workspace[]> {
  try {
    return await workspaces.list();
  } catch (e) {
    if (isLicenseError(e)) return [];
    throw e;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AuthState["user"]>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [token, setTokenState] = useState<string | null>(
    localStorage.getItem("dl_token"),
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const signedOut = () => {
      setUser(null);
      setWorkspace(null);
      setTokenState(null);
      setLoading(false);
      queryClient.clear();
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, signedOut);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, signedOut);
  }, [queryClient]);

  useEffect(() => {
    if (!token) return;
    return watchSession(token, () => {
      setUser(null);
      setWorkspace(null);
      queryClient.clear();
      setLoading(!!getToken());
      setTokenState(getToken());
    });
  }, [token, queryClient]);

  useEffect(() => {
    let active = true;
    if (token) {
      auth
        .me()
        .then((me) => {
          if (active && getToken() === token) setUser(me);
        })
        .then(() => loadWorkspaces())
        .then((wsList) => {
          if (!active || getToken() !== token) return;
          const saved = localStorage.getItem("dl_workspace");
          const found = saved ? wsList.find((w) => w.id === saved) : null;
          setWorkspace(found || wsList[0] || null);
        })
        .catch(() => {
          if (active && getToken() === token) {
            clearToken();
            setUser(null);
            setWorkspace(null);
            setTokenState(null);
            queryClient.clear();
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else {
      setLoading(false);
    }
    return () => {
      active = false;
    };
  }, [token, queryClient]);

  const login = async (email: string, password: string) => {
    const res = await auth.login(email, password);
    queryClient.clear();
    setToken(res.access_token);
    setTokenState(res.access_token);
    const me = await auth.me();
    if (getToken() !== res.access_token) throw new SessionExpiredError();
    setUser(me);
    const wsList = await loadWorkspaces();
    if (getToken() !== res.access_token) throw new SessionExpiredError();
    setWorkspace(wsList[0] || null);
    if (wsList[0]) localStorage.setItem("dl_workspace", wsList[0].id);
  };

  const register = async (
    email: string,
    display_name: string,
    password: string,
  ) => {
    const res = await auth.register(email, display_name, password);
    queryClient.clear();
    if (res.reset_code)
      sessionStorage.setItem("dl_new_reset_code", res.reset_code);
    setToken(res.access_token);
    setTokenState(res.access_token);
    const me = await auth.me();
    if (getToken() !== res.access_token) throw new SessionExpiredError();
    setUser(me);
    const wsList = await loadWorkspaces();
    if (getToken() !== res.access_token) throw new SessionExpiredError();
    setWorkspace(wsList[0] || null);
    if (wsList[0]) localStorage.setItem("dl_workspace", wsList[0].id);
  };

  const logout = () => {
    clearToken();
    queryClient.clear();
    setUser(null);
    setWorkspace(null);
    setTokenState(null);
  };

  const setActiveWorkspace = (ws: Workspace) => {
    setWorkspace(ws);
    localStorage.setItem("dl_workspace", ws.id);
  };

  // Called after a license is activated, since workspaces are hidden until then.
  const refreshWorkspaces = async () => {
    const expected = getToken();
    const wsList = await loadWorkspaces();
    if (!expected || getToken() !== expected) return;
    const saved = localStorage.getItem("dl_workspace");
    setWorkspace(wsList.find((w) => w.id === saved) || wsList[0] || null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        workspace,
        token,
        loading,
        login,
        register,
        logout,
        setActiveWorkspace,
        refreshWorkspaces,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
