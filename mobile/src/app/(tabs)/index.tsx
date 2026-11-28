import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, RefreshControl, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { JobCard as Job } from "@/lib/types";
import { JobCard } from "@/components/JobCard";
import { Logo } from "@/components/Logo";
import { Chip, Empty, ErrorView, Loading, s } from "@/components/ui";
import { c, font, r } from "@/theme";

type Page = { items: Job[]; total: number; page: number; pages: number };

const FILTERS = [
  { key: "workMode=REMOTE", label: "Remoto" },
  { key: "contractType=INTERNSHIP", label: "Estágio" },
  { key: "noExp=1", label: "Sem experiência" },
  { key: "seniority=JUNIOR", label: "Júnior" },
  { key: "aprendiz=1", label: "Jovem Aprendiz" },
  { key: "pcd=1", label: "Vagas PcD" },
  { key: "salary=1", label: "Com salário" },
] as const;

export default function Jobs() {
  const insets = useSafeAreaInsets();
  const { me } = useAuth();
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<string[]>([]);
  const [items, setItems] = useState<Job[]>([]);
  const [meta, setMeta] = useState({ total: 0, page: 0, pages: 1 });
  const [state, setState] = useState<"loading" | "ready" | "error" | "more" | "refresh">("loading");
  const [error, setError] = useState("");
  const req = useRef(0);

  const load = useCallback(async (page: number, mode: "loading" | "more" | "refresh") => {
    const id = ++req.current;
    setState(mode);
    const params = [`page=${page}`, query && `q=${encodeURIComponent(query)}`, ...filters].filter(Boolean).join("&");
    try {
      const d = await api<Page>(`/api/mobile/jobs?${params}`);
      if (id !== req.current) return;
      setItems((prev) => (page === 1 ? d.items : [...prev, ...d.items]));
      setMeta({ total: d.total, page: d.page, pages: d.pages });
      setState("ready");
    } catch (e) {
      if (id !== req.current) return;
      setError((e as Error).message); setState(page === 1 ? "error" : "ready");
    }
  }, [query, filters]);

  useEffect(() => { void load(1, "loading"); }, [load, me?.id]);
  // ao voltar da vaga, atualiza marcadores de salva sem recarregar a lista inteira à força
  const first = useRef(true);
  useFocusEffect(useCallback(() => { if (first.current) { first.current = false; return; } void load(1, "refresh"); }, [load]));

  const toggle = (k: string) => setFilters((f) => (f.includes(k) ? f.filter((x) => x !== k) : [...f, k]));
  const firstName = me?.name.split(/\s+/)[0];

  const header = (
    <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 16, gap: 14, paddingBottom: 6 }}>
      <View style={[s.row, { justifyContent: "space-between" }]}><Logo /></View>
      <Text style={font.h1}>{firstName ? `Olá, ${firstName}` : "Ache a vaga que combina com você"}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, borderRadius: r.control, paddingHorizontal: 12, height: 50 }}>
        <Ionicons name="search" size={20} color={c.muted} />
        <TextInput value={q} onChangeText={setQ} placeholder="Cargo, empresa ou habilidade" placeholderTextColor={c.faint}
          returnKeyType="search" onSubmitEditing={() => setQuery(q.trim())} autoCorrect={false}
          style={{ flex: 1, color: c.text, fontSize: 16 }} accessibilityLabel="Buscar vagas" />
        {q ? <Ionicons name="close-circle" size={20} color={c.faint} onPress={() => { setQ(""); setQuery(""); }} accessibilityLabel="Limpar busca" /> : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
        {FILTERS.map((f) => <Chip key={f.key} label={f.label} active={filters.includes(f.key)} onPress={() => toggle(f.key)} />)}
      </ScrollView>
      {state !== "loading" && state !== "error" && <Text style={font.small}>{meta.total === 1 ? "1 vaga encontrada" : `${meta.total} vagas encontradas`}</Text>}
    </View>
  );

  return (
    <FlatList
      data={state === "loading" || state === "error" ? [] : items}
      keyExtractor={(j) => j.id}
      renderItem={({ item }) => <View style={{ paddingHorizontal: 16 }}><JobCard job={item} /></View>}
      ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
      ListHeaderComponent={header}
      ListHeaderComponentStyle={{ marginBottom: 12 }}
      ListEmptyComponent={state === "loading" ? <Loading /> : state === "error" ? <ErrorView message={error} onRetry={() => load(1, "loading")} />
        : <Empty icon="search-outline" title="Nenhuma vaga com esses filtros" text="Tente outra palavra ou tire algum filtro." />}
      ListFooterComponent={state === "more" ? <View style={{ padding: 20 }}><Loading /></View> : <View style={{ height: 24 }} />}
      onEndReachedThreshold={0.4}
      onEndReached={() => { if (state === "ready" && meta.page < meta.pages) void load(meta.page + 1, "more"); }}
      refreshControl={<RefreshControl refreshing={state === "refresh"} onRefresh={() => load(1, "refresh")} tintColor={c.tide} colors={[c.tide]} progressViewOffset={insets.top} />}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      style={{ backgroundColor: c.bg }}
    />
  );
}
