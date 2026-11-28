import { useEffect } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { router } from "expo-router";
import { useFetch, useRefreshOnFocus } from "@/lib/use-fetch";
import { useAuth } from "@/lib/auth";
import { onJobChange } from "@/lib/events";
import { SignInPrompt } from "@/components/SignInPrompt";
import type { JobCard as Job } from "@/lib/types";
import { JobCard } from "@/components/JobCard";
import { Button, Empty, ErrorView, Loading } from "@/components/ui";
import { c } from "@/theme";

export default function Saved() {
  const { me } = useAuth();
  const { data, setData, error, loading, refreshing, reload, refetch } = useFetch<{ items: Job[] }>(me?.role === "CANDIDATE" ? "/api/mobile/saved" : null);
  useRefreshOnFocus(refetch);
  // tirou dos salvos na tela da vaga: some da lista na hora
  useEffect(() => onJobChange((ch) => { if (ch.saved === false) setData((d) => d && { items: d.items.filter((j) => j.id !== ch.id) }); }), [setData]);
  if (!me) return <SignInPrompt icon="bookmark-outline" title="Guarde vagas para decidir depois" text="Entre para salvar vagas e encontrá-las aqui." />;
  if (loading) return <Loading />;
  if (error) return <ErrorView message={error} onRetry={reload} />;
  return (
    <FlatList
      data={data?.items ?? []}
      keyExtractor={(j) => j.id}
      contentContainerStyle={{ padding: 16, flexGrow: 1 }}
      ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
      renderItem={({ item }) => <JobCard job={item} />}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} tintColor={c.tide} colors={[c.tide]} />}
      ListEmptyComponent={<Empty icon="bookmark-outline" title="Nenhuma vaga salva" text="Toque no marcador de uma vaga para guardar e decidir depois."
        action={<Button title="Ver vagas" variant="ghost" onPress={() => router.navigate("/")} style={{ marginTop: 10 }} />} />}
    />
  );
}
