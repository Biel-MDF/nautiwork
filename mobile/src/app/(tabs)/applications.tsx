import { FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/lib/auth";
import { deadlineText, statusTone, timeAgo } from "@/lib/format";
import { useFetch, useRefreshOnFocus } from "@/lib/use-fetch";
import type { Application } from "@/lib/types";
import { SignInPrompt } from "@/components/SignInPrompt";
import { Button, CompanyMark, Empty, ErrorView, Loading, Tag, s } from "@/components/ui";
import { c, font } from "@/theme";

// Etapas na ordem em que a candidatura anda (as finais ficam fora da barra)
const STEPS = ["SUBMITTED", "IN_REVIEW", "IN_PROCESS", "INTERVIEW", "APPROVED"];

export default function Applications() {
  const { me } = useAuth();
  const candidate = me?.role === "CANDIDATE";
  const { data, error, loading, refreshing, reload, refetch } = useFetch<{ items: Application[] }>(candidate ? "/api/mobile/applications" : null);
  useRefreshOnFocus(refetch); // volta para a aba: atualiza as etapas em silêncio

  if (!me) return <SignInPrompt icon="paper-plane-outline" title="Acompanhe suas candidaturas" text="Entre para ver em que etapa cada candidatura está e receber avisos quando a empresa responder." />;
  if (!candidate) return <Empty icon="business-outline" title="Área de candidatos" text="Contas de empresa acompanham os candidatos pelo painel do site." />;
  if (loading) return <Loading />;
  if (error) return <ErrorView message={error} onRetry={reload} />;

  return (
    <FlatList
      data={data?.items ?? []}
      keyExtractor={(a) => a.id}
      contentContainerStyle={{ padding: 16, gap: 12, flexGrow: 1 }}
      ListHeaderComponent={data?.items.length ? <Text style={font.small}>A empresa tem até 14 dias, a contar do envio, para dar a primeira resposta.</Text> : undefined}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} tintColor={c.tide} colors={[c.tide]} />}
      ListEmptyComponent={<Empty icon="paper-plane-outline" title="Nenhuma candidatura ainda" text="Quando você se candidatar a uma vaga, ela aparece aqui com cada etapa."
        action={<Button title="Ver vagas" variant="ghost" onPress={() => router.navigate("/")} style={{ marginTop: 10 }} />} />}
      renderItem={({ item }) => {
        const tone = statusTone(item.status) as "tide";
        const step = STEPS.indexOf(item.status);
        return (
            <Pressable onPress={() => router.push({ pathname: "/jobs/[id]", params: { id: item.job.id } })} style={({ pressed }) => [s.card, { gap: 12 }, pressed && { opacity: 0.85 }]} accessibilityLabel={`${item.job.title}, ${item.label}`}>
              <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
                <CompanyMark company={item.job.company} size={40} />
                <View style={{ flex: 1 }}>
                  <Text style={font.h3} numberOfLines={2}>{item.job.title}</Text>
                  <Text style={font.small}>{item.job.company.name} · {item.job.location}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={c.faint} />
              </View>
              <View style={[s.row, { justifyContent: "space-between" }]}>
                <Tag label={item.label} tone={c[tone] ? tone : "muted"} />
                <Text style={font.small}>atualizada {timeAgo(item.updatedAt)}</Text>
              </View>
              {(() => { const d = deadlineText(item.deadline); return d ? <Text style={[font.small, { color: d.late ? c.coral : c.tide }]}>{d.text}</Text> : null; })()}
              {step >= 0 && (
                <View style={{ flexDirection: "row", gap: 4 }} accessibilityLabel={`Etapa ${step + 1} de ${STEPS.length}`}>
                  {STEPS.map((k, i) => <View key={k} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= step ? c[tone] : c.line }} />)}
                </View>
              )}
            </Pressable>
        );
      }}
    />
  );
}
