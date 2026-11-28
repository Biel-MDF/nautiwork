import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, setApiToken, setUnauthorizedHandler } from "./api";
import { clearToken, loadToken, saveToken } from "./storage";
import type { Me } from "./types";

type Auth = {
  ready: boolean;
  me: Me | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
};

const Ctx = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState<Me | null>(null);

  const signOut = useCallback(async () => {
    setApiToken(null); setMe(null); await clearToken();
  }, []);

  const refresh = useCallback(async () => {
    try { setMe(await api<Me>("/api/mobile/me")); } catch { /* sem rede: mantém o que tinha */ }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => { void signOut(); });
    (async () => {
      const t = await loadToken();
      if (t) { setApiToken(t); try { setMe(await api<Me>("/api/mobile/me")); } catch { /* 401 já limpa */ } }
      setReady(true);
    })();
  }, [signOut]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { token } = await api<{ token: string }>("/api/mobile/session", { method: "POST", body: { email, password } });
    setApiToken(token);
    try {
      const data = await api<Me>("/api/mobile/me");
      await saveToken(token);
      setMe(data);
    } catch (e) { setApiToken(null); throw e; }
  }, []);

  const value = useMemo(() => ({ ready, me, signIn, signOut, refresh }), [ready, me, signIn, signOut, refresh]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth fora do AuthProvider");
  return v;
}
