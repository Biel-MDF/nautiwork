import { API_URL } from "./config";

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

let token: string | null = null;
let onUnauthorized: (() => void) | null = null;
export function setApiToken(t: string | null) { token = t; }
/** Para imagens protegidas (foto de perfil): o mesmo token das chamadas à API. */
export const authHeaders = (): Record<string, string> => (token ? { Authorization: `Bearer ${token}` } : {});
export function setUnauthorizedHandler(fn: () => void) { onUnauthorized = fn; }

/** Chamada à API do site. Erros viram ApiError com a mensagem em português que o servidor mandou. */
export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      method: init.method ?? "GET",
      headers: {
        Accept: "application/json",
        ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new ApiError(0, "Sem conexão. Confira a internet e tente de novo.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    // token vencido ou senha trocada em outro lugar: volta para o modo visitante
    if (res.status === 401 && token && !path.startsWith("/api/mobile/session")) onUnauthorized?.();
    throw new ApiError(res.status, (data as { error?: string } | null)?.error ?? "Algo deu errado. Tente de novo.");
  }
  return data as T;
}

/** Endereços relativos do servidor (fotos, logos) viram absolutos. */
export const absolute = (url: string | null) => (url ? (url.startsWith("http") ? url : API_URL + url) : null);
