import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as Crypto from "expo-crypto";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { api, setApiToken, setUnauthorizedHandler } from "./api";
import { API_URL } from "./config";
import { clearToken, loadToken, saveToken } from "./storage";
import type { Me } from "./types";

type Auth = {
  ready: boolean;
  me: Me | null;
  signIn: (email: string, password: string) => Promise<void>;
  /** true quando entrou; false quando a pessoa fechou a janela do Google */
  signInWithGoogle: () => Promise<boolean>;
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

  const adoptToken = useCallback(async (token: string) => {
    setApiToken(token);
    try {
      const data = await api<Me>("/api/mobile/me");
      await saveToken(token);
      setMe(data);
    } catch (e) { setApiToken(null); throw e; }
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const { token } = await api<{ token: string }>("/api/mobile/session", { method: "POST", body: { email, password } });
    await adoptToken(token);
  }, [adoptToken]);

  // Google: abre o navegador seguro do sistema (sessão própria, sem misturar com o site) e volta
  // com um código que só vale junto do "verifier" gerado aqui (como no PKCE).
  const signInWithGoogle = useCallback(async () => {
    const verifier = (Crypto.randomUUID() + Crypto.randomUUID()).replace(/-/g, "");
    const digest = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, { encoding: Crypto.CryptoEncoding.BASE64 });
    const ch = digest.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const redirect = Linking.createURL("login-google");
    const url = `${API_URL}/app-login/google?redirect=${encodeURIComponent(redirect)}&ch=${ch}`;
    const r = await WebBrowser.openAuthSessionAsync(url, redirect, { preferEphemeralSession: true });
    if (r.type !== "success") return false;
    const q = Linking.parse(r.url).queryParams ?? {};
    if (q.erro) throw new Error("O login com o Google não está disponível agora. Entre com e-mail e senha.");
    if (typeof q.code !== "string") throw new Error("O login com o Google não terminou. Tente de novo.");
    const { token } = await api<{ token: string }>("/api/mobile/session/google", { method: "POST", body: { code: q.code, verifier } });
    await adoptToken(token);
    return true;
  }, [adoptToken]);

  const value = useMemo(() => ({ ready, me, signIn, signInWithGoogle, signOut, refresh }), [ready, me, signIn, signInWithGoogle, signOut, refresh]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth fora do AuthProvider");
  return v;
}
