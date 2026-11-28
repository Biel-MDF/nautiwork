import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api";

/** Busca simples com recarregar (puxar para atualizar). `key` nula não busca. */
export function useFetch<T>(key: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!!key);
  const [refreshing, setRefreshing] = useState(false);
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);

  const load = useCallback(async (mode: "first" | "refresh") => {
    if (!key) { setLoading(false); return; }
    mode === "refresh" ? setRefreshing(true) : setLoading(true);
    try { const d = await api<T>(key); if (alive.current) { setData(d); setError(null); } }
    catch (e) { if (alive.current) setError((e as Error).message); }
    finally { if (alive.current) { setLoading(false); setRefreshing(false); } }
  }, [key]);

  useEffect(() => { void load("first"); }, [load]);
  return { data, setData, error, loading, refreshing, reload: () => load("refresh") };
}
