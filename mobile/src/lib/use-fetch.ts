import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { api } from "./api";

/**
 * Busca com três jeitos de recarregar:
 * - ao montar (mostra o carregando);
 * - reload(): puxar para atualizar (mostra o indicador da lista);
 * - refetch(): em silêncio, ao voltar para a tela.
 * `key` nula não busca (ex.: visitante numa tela que pede login).
 */
export function useFetch<T>(key: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const current = useRef(key);
  useEffect(() => { current.current = key; }, [key]);

  const run = useCallback((k: string) => api<T>(k).then(
    (d) => { if (current.current === k) { setData(d); setError(null); setLoadedKey(k); } },
    (e: Error) => { if (current.current === k) { setError(e.message); setLoadedKey(k); } },
  ), []);

  useEffect(() => { if (key) void run(key); }, [key, run]);

  const reload = useCallback(async () => {
    if (!key) return;
    setRefreshing(true);
    await run(key);
    setRefreshing(false);
  }, [key, run]);
  const refetch = useCallback(() => { if (key) void run(key); }, [key, run]);

  // carregando = ainda não terminou a primeira busca desta chave
  return { data, setData, error, loading: !!key && loadedKey !== key, refreshing, reload, refetch };
}

/** Roda `fn` quando a tela volta a ficar visível (não na primeira vez: a busca inicial já cuida). */
export function useRefreshOnFocus(fn: () => void) {
  const first = useRef(true);
  const ref = useRef(fn);
  useEffect(() => { ref.current = fn; });
  useFocusEffect(useCallback(() => {
    if (first.current) { first.current = false; return; }
    ref.current();
  }, []));
}
