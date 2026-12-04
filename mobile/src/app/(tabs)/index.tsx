import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Platform, RefreshControl, ScrollView, Text, TextInput, View, type ListRenderItem } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { onJobChange } from "@/lib/events";
import type { JobCard as Job } from "@/lib/types";
import { JobCard } from "@/components/JobCard";
import { Logo, Slogan } from "@/components/Logo";
import { Chip, Empty, ErrorView, Loading } from "@/components/ui";
import { c, font, r } from "@/theme";

type Page = { items: Job[]; total: number; page: number; pages: number };
type Result = Page & { key: string };

const FILTERS = [
  { key: "workMode=REMOTE", label: "Remoto" },
  { key: "contractType=INTERNSHIP", label: "Estágio" },
  { key: "noExp=1", label: "Sem experiência" },
  { key: "seniority=JUNIOR", label: "Júnior" },
  { key: "aprendiz=1", label: "Jovem Aprendiz" },
  { key: "pcd=1", label: "Vagas PcD" },
  { key: "salary=1", label: "Com salário" },
] as const;

const SORTS = [["recentes", "Novas"], ["salario", "Salário"], ["compativeis", "Compatíveis"]] as const;

const Separator = () => <View style={{ height: 12 }} />;
const renderItem: ListRenderItem<Job> = ({ item }) => <View style={{ paddingHorizontal: 16 }}><JobCard job={item} /></View>;
const keyOf = (j: Job) => j.id;

export default function Jobs() {
  const insets = useSafeAreaInsets();
  const { me } = useAuth();
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<string[]>([]);
  const [sort, setSort] = useState<"recentes" | "salario" | "compativeis">("recentes");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<{ key: string; message: string } | null>(null);
  const [busy, setBusy] = useState<null | "more" | "refresh">(null);
  const list = useRef<FlatList<Job>>(null);

  // a busca por texto espera a pessoa parar de digitar
  useEffect(() => { const t = setTimeout(() => setQuery(text.trim()), 450); return () => clearTimeout(t); }, [text]);

  const params = useMemo(() => [query && `q=${encodeURIComponent(query)}`, sort !== "recentes" && `sort=${sort}`, ...filters].filter(Boolean).join("&"), [query, filters, sort]);
  const key = `${params}|${me?.id ?? ""}`; // trocar de conta também recarrega (compatibilidade e salvas)
  const keyRef = useRef(key);
  useEffect(() => { keyRef.current = key; }, [key]); // antes da busca abaixo: respostas de buscas antigas são ignoradas

  const fetchPage = useCallback(async (page: number, k: string, p: string) => {
    const d = await api<Page>(`/api/mobile/jobs?page=${page}${p ? `&${p}` : ""}`);
    if (keyRef.current !== k) return;
    setResult((prev) => ({ ...d, key: k, items: page === 1 || !prev ? d.items : [...prev.items, ...d.items.filter((j) => !prev.items.some((x) => x.id === j.id))] }));
    setError(null);
  }, []);

  useEffect(() => {
    fetchPage(1, key, params).catch((e) => { if (keyRef.current === key) setError({ key, message: (e as Error).message }); });
  }, [key, params, fetchPage]);

  // salvou ou se candidatou na tela da vaga: atualiza só aquele cartão
  useEffect(() => onJobChange((ch) => setResult((prev) => prev && ({ ...prev, items: prev.items.map((j) => (j.id === ch.id && ch.saved !== undefined ? { ...j, saved: ch.saved } : j)) }))), []);

  const loading = result?.key !== key && error?.key !== key;
  const failed = error?.key === key && result?.key !== key;

  const refresh = async () => {
    setBusy("refresh");
    try { await fetchPage(1, key, params); } catch (e) { setError({ key, message: (e as Error).message }); }
    setBusy(null);
  };
  const more = async () => {
    if (busy || !result || result.key !== key || result.page >= result.pages) return;
    setBusy("more");
    try { await fetchPage(result.page + 1, key, params); } catch { /* tenta de novo no próximo fim de lista */ }
    setBusy(null);
  };
  const toggle = (k: string) => { setFilters((f) => (f.includes(k) ? f.filter((x) => x !== k) : [...f, k])); list.current?.scrollToOffset({ offset: 0, animated: false }); };
  const firstName = me?.name.split(/\s+/)[0];

  const header = (
    <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 16, gap: 14, paddingBottom: 6 }}>
      <Logo />
      {!firstName && <Slogan align="left" />}
      <Text style={font.h1}>{firstName ? `Olá, ${firstName}` : "Ache a vaga que combina com você"}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, borderRadius: r.control, paddingHorizontal: 12, height: 50 }}>
        <Ionicons name="search" size={20} color={c.muted} />
        <TextInput value={text} onChangeText={setText} placeholder="Cargo, empresa ou habilidade" placeholderTextColor={c.faint}
          returnKeyType="search" onSubmitEditing={() => setQuery(text.trim())} autoCorrect={false} autoCapitalize="none"
          style={{ flex: 1, color: c.text, fontSize: 16, height: 48 }} accessibilityLabel="Buscar vagas" />
        {text ? <Ionicons name="close-circle" size={20} color={c.faint} onPress={() => { setText(""); setQuery(""); }} accessibilityRole="button" accessibilityLabel="Limpar busca" /> : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
        {FILTERS.map((f) => <Chip key={f.key} label={f.label} active={filters.includes(f.key)} onPress={() => toggle(f.key)} />)}
      </ScrollView>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <Text style={font.small}>{loading || failed ? " " : result!.total === 1 ? "1 vaga encontrada" : `${result!.total} vagas encontradas`}</Text>
        <View style={{ flexDirection: "row", gap: 6 }} accessibilityRole="radiogroup" accessibilityLabel="Ordenar vagas">
          {SORTS.filter(([v]) => v !== "compativeis" || me?.role === "CANDIDATE").map(([v, label]) => (
            <Text key={v} onPress={() => { setSort(v); list.current?.scrollToOffset({ offset: 0, animated: false }); }} accessibilityRole="radio" accessibilityState={{ checked: sort === v }}
              style={{ fontSize: 13, fontWeight: "600", color: sort === v ? c.tide : c.muted, paddingVertical: 6, paddingHorizontal: 4 }}>{label}</Text>
          ))}
        </View>
      </View>
    </View>
  );

  return (
    <FlatList
      ref={list}
      data={loading || failed ? [] : result?.items ?? []}
      keyExtractor={keyOf}
      renderItem={renderItem}
      ItemSeparatorComponent={Separator}
      ListHeaderComponent={header}
      ListHeaderComponentStyle={{ marginBottom: 12 }}
      ListEmptyComponent={loading ? <Loading /> : failed ? <ErrorView message={error!.message} onRetry={refresh} />
        : <Empty icon="search-outline" title="Nenhuma vaga com esses filtros" text="Tente outra palavra ou tire algum filtro." />}
      ListFooterComponent={busy === "more" ? <View style={{ padding: 20 }}><Loading compact /></View> : <View style={{ height: 24 }} />}
      onEndReachedThreshold={0.5}
      onEndReached={more}
      refreshControl={<RefreshControl refreshing={busy === "refresh"} onRefresh={refresh} tintColor={c.tide} colors={[c.tide]} progressViewOffset={insets.top} />}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      // listas longas: desenha poucos cartões por vez e descarta os que saíram da tela
      initialNumToRender={5}
      maxToRenderPerBatch={6}
      windowSize={7}
      removeClippedSubviews={Platform.OS === "android"}
      style={{ backgroundColor: c.bg }}
    />
  );
}
