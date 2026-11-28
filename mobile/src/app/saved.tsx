import { FlatList, RefreshControl, View } from "react-native";
import { router } from "expo-router";
import { useFetch } from "@/lib/use-fetch";
import type { JobCard as Job } from "@/lib/types";
import { JobCard } from "@/components/JobCard";
import { Button, Empty, ErrorView, Loading } from "@/components/ui";
import { c } from "@/theme";

export default function Saved() {
  const { data, error, loading, refreshing, reload } = useFetch<{ items: Job[] }>("/api/mobile/saved");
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
