import { useCallback, useEffect } from "react";
import { FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import { router, useFocusEffect, useNavigation } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { SITE_URL } from "@/lib/config";
import { timeAgo } from "@/lib/format";
import { useFetch } from "@/lib/use-fetch";
import type { Notice } from "@/lib/types";
import { SignInPrompt } from "@/components/SignInPrompt";
import { Empty, ErrorView, Loading, s } from "@/components/ui";
import { c, font } from "@/theme";


/** Abre o destino do aviso: vagas e candidaturas no próprio app; o resto, no site. */
function open(link: string | null) {
  if (!link) return;
  const job = link.match(/^\/jobs\/([^/?#]+)/);
  if (job) return router.push({ pathname: "/jobs/[id]", params: { id: job[1] } });
  if (link.startsWith("/candidate/applications")) return router.navigate("/applications");
  void WebBrowser.openBrowserAsync(SITE_URL + link);
}

export default function Notifications() {
  const { me, refresh } = useAuth();
  const nav = useNavigation();
  const { data, setData, error, loading, refreshing, reload } = useFetch<{ items: Notice[] }>(me ? "/api/mobile/notifications" : null);
  useFocusEffect(useCallback(() => { if (me) void reload(); }, [me?.id])); // eslint-disable-line react-hooks/exhaustive-deps

  const unread = data?.items.some((n) => !n.read);
  const readAll = useCallback(async () => {
    if (!data) return;
    setData({ items: data.items.map((n) => ({ ...n, read: true })) });
    await api("/api/mobile/notifications", { method: "PATCH", body: { all: true } }).catch(() => {});
    void refresh();
  }, [data, setData, refresh]);

  useEffect(() => {
    nav.setOptions({ headerRight: unread ? () => (
      <Pressable onPress={readAll} hitSlop={10} style={{ marginRight: 16 }}><Text style={{ color: c.tide, fontWeight: "600" }}>Marcar como lidos</Text></Pressable>
    ) : undefined });
  }, [nav, unread, readAll]);

  if (!me) return <SignInPrompt icon="notifications-outline" title="Seus avisos ficam aqui" text="Mudanças de etapa, mensagens das empresas e lembretes das vagas salvas." />;
  if (loading) return <Loading />;
  if (error) return <ErrorView message={error} onRetry={reload} />;

  const tapItem = async (n: Notice) => {
    if (!n.read) {
      setData({ items: data!.items.map((x) => (x.id === n.id ? { ...x, read: true } : x)) });
      api("/api/mobile/notifications", { method: "PATCH", body: { ids: [n.id] } }).then(() => refresh()).catch(() => {});
    }
    open(n.link);
  };

  return (
    <FlatList
      data={data?.items ?? []}
      keyExtractor={(n) => n.id}
      contentContainerStyle={{ flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} tintColor={c.tide} colors={[c.tide]} />}
      ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: c.line, marginLeft: 36 }} />}
      ListEmptyComponent={<Empty icon="notifications-off-outline" title="Nada por aqui" text="Quando uma candidatura mudar de etapa, você vê aqui." />}
      renderItem={({ item }) => (
        <Pressable onPress={() => tapItem(item)} style={({ pressed }) => [{ flexDirection: "row", gap: 12, paddingVertical: 14, paddingHorizontal: 16, backgroundColor: item.read ? c.bg : c.surface }, pressed && { opacity: 0.8 }]}
          accessibilityLabel={`${item.read ? "" : "Novo: "}${item.title}`}>
          <View style={{ width: 8, height: 8, borderRadius: 4, marginTop: 7, backgroundColor: item.read ? "transparent" : c.tide }} />
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={[font.h3, { fontSize: 15, fontWeight: item.read ? "500" : "700" }]}>{item.title}</Text>
            <Text style={font.small}>{item.body}</Text>
            <Text style={[font.small, { fontSize: 12, color: c.faint }]}>{timeAgo(item.createdAt)}</Text>
          </View>
        </Pressable>
      )}
    />
  );
}
