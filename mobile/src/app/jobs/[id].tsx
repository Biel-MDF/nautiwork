import { useState } from "react";
import { Alert, Platform, Pressable, RefreshControl, ScrollView, Share, Text, TextInput, View } from "react-native";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { openSite } from "@/lib/site";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { SITE_URL } from "@/lib/config";
import { deadlineText, statusTone, timeAgo } from "@/lib/format";
import { useFetch } from "@/lib/use-fetch";
import { emitJobChange } from "@/lib/events";
import type { JobDetail } from "@/lib/types";
import { Button, CompanyMark, ErrorView, Loading, MatchBadge, Tag, s } from "@/components/ui";
import { c, font, r } from "@/theme";

const tap = () => { if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); };
const say = (title: string, text: string) => (Platform.OS === "web" ? globalThis.alert?.(`${title}\n\n${text}`) : Alert.alert(title, text));

export default function Job() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { me, refresh } = useAuth();
  // a conta entra na chave: depois de entrar pelo botão da vaga, a compatibilidade aparece na volta
  const { data: job, setData, error, loading, refreshing, reload, refetch } = useFetch<JobDetail>(`/api/mobile/jobs/${id}${me ? `?u=${me.id}` : ""}`);
  const [busy, setBusy] = useState<"save" | "apply" | null>(null);
  const [note, setNote] = useState("");
  const [showNote, setShowNote] = useState(false);

  if (loading) return <Loading />;
  if (error || !job) return <ErrorView message={error ?? "Vaga não encontrada."} onRetry={reload} />;

  const candidate = me?.role === "CANDIDATE";
  const share = () => Share.share({ message: `${job.title} — ${job.company.name}\n${SITE_URL}${job.url}`, url: `${SITE_URL}${job.url}` }).catch(() => {});

  const save = async () => {
    if (!me) return router.push("/login");
    setBusy("save");
    try { const { saved } = await api<{ saved: boolean }>("/api/mobile/saved", { method: "POST", body: { jobId: job.id } }); setData({ ...job, saved }); emitJobChange({ id: job.id, saved }); tap(); }
    catch (e) { say("Não deu para salvar", (e as Error).message); }
    finally { setBusy(null); }
  };

  const apply = async () => {
    if (!me) return router.push("/login");
    setBusy("apply");
    try {
      await api("/api/mobile/apply", { method: "POST", body: { jobId: job.id, coverNote: note.trim() || undefined } });
      tap(); setShowNote(false); setNote(""); refetch(); void refresh(); emitJobChange({ id: job.id, applied: true });
      say("Candidatura enviada", "Você acompanha cada etapa na aba Candidaturas e recebe um aviso quando a empresa responder.");
    } catch (e) {
      const err = e as ApiError;
      if (err.status === 422) {
        say("Complete o seu perfil", err.message);
        void openSite("/candidate/profile");
      } else say("Não deu para enviar", err.message);
    } finally { setBusy(null); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ title: job.company.name, headerRight: () => (
        <Pressable onPress={share} hitSlop={12} accessibilityLabel="Compartilhar vaga"><Ionicons name={Platform.OS === "ios" ? "share-outline" : "share-social-outline"} size={22} color={c.text} /></Pressable>
      ) }} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 140 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} tintColor={c.tide} colors={[c.tide]} />}>
        <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
          <CompanyMark company={job.company} size={56} />
          <View style={{ flex: 1 }}>
            <Text style={[font.h2, { fontSize: 22 }]}>{job.title}</Text>
            <View style={[s.row, { marginTop: 2 }]}>
              <Text style={font.small}>{job.company.name}</Text>
              {job.company.verified && <Ionicons name="checkmark-circle" size={14} color={c.tide} accessibilityLabel="CNPJ verificado" />}
            </View>
          </View>
        </View>

        <View style={[s.row, { flexWrap: "wrap", gap: 6 }]}>
          <Tag label={job.location} /><Tag label={job.workMode} /><Tag label={job.contract} /><Tag label={job.seniority} />
          {job.apprentice && <Tag label="Jovem Aprendiz" tone="gold" />}
          {job.pcd && <Tag label="Exclusiva PcD" tone="reef" />}
        </View>
        <View style={[s.row, { justifyContent: "space-between" }]}>
          <Text style={{ color: c.text, fontWeight: "800", fontSize: 18 }}>{job.salary ?? "Salário a combinar"}</Text>
          <Text style={font.small}>publicada {timeAgo(job.publishedAt)}</Text>
        </View>

        {job.application && (
          <View style={[s.card, { flexDirection: "row", alignItems: "center", gap: 12, borderColor: c[statusTone(job.application.status) as "tide"] + "66" }]}>
            <Ionicons name="paper-plane" size={22} color={c[statusTone(job.application.status) as "tide"]} />
            <View style={{ flex: 1 }}>
              <Text style={font.h3}>Você se candidatou</Text>
              <Text style={font.small}>Etapa atual: {job.application.label} · {timeAgo(job.application.updatedAt)}</Text>
              {(() => { const d = deadlineText(job.application.deadline); return d ? <Text style={[font.small, { color: d.late ? c.coral : c.tide }]}>{d.text}</Text> : null; })()}
            </View>
          </View>
        )}

        {job.match ? (
          <View style={[s.card, { gap: 14 }]}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
              <MatchBadge score={job.match.score} size="lg" />
              <View style={{ flex: 1 }}>
                <Text style={font.h3}>Compatibilidade com o seu perfil</Text>
                <Text style={font.small}>Calculada pelas regras abertas do Nautiwork, sem IA.</Text>
              </View>
            </View>
            {job.match.criteria.map((k) => (
              <View key={k.label} style={{ gap: 6 }}>
                <View style={[s.row, { justifyContent: "space-between" }]}>
                  <Text style={{ color: c.text, fontWeight: "600" }}>{k.label}</Text>
                  <Text style={font.small}>{Math.round(k.ratio * 100)}%</Text>
                </View>
                <View style={{ height: 6, borderRadius: 3, backgroundColor: c.line, overflow: "hidden" }}>
                  <View style={{ width: `${Math.round(k.ratio * 100)}%`, height: 6, backgroundColor: k.ratio >= 0.6 ? c.reef : c.tide }} />
                </View>
                <Text style={font.small}>{k.detail}</Text>
              </View>
            ))}
            {job.match.missing.length > 0 && (
              <View style={{ gap: 6 }}>
                <Text style={{ color: c.text, fontWeight: "600" }}>Para chegar mais perto</Text>
                <View style={[s.row, { flexWrap: "wrap", gap: 6 }]}>{job.match.missing.map((m) => <Tag key={m} label={m} tone="coral" />)}</View>
              </View>
            )}
          </View>
        ) : !me ? (
          <Pressable onPress={() => router.push("/login")} style={[s.card, s.row, { gap: 12 }]}>
            <Ionicons name="analytics-outline" size={24} color={c.tide} />
            <Text style={[font.body, { flex: 1 }]}>Entre para ver o quanto esta vaga combina com você.</Text>
            <Ionicons name="chevron-forward" size={18} color={c.muted} />
          </Pressable>
        ) : null}

        {job.skills.length > 0 && <Section title="Habilidades pedidas"><View style={[s.row, { flexWrap: "wrap", gap: 6 }]}>{job.skills.map((k) => <Tag key={k} label={k} tone="tide" />)}</View></Section>}
        <Section title="Sobre a vaga"><Text style={font.body}>{job.description}</Text></Section>
        {job.responsibilities && <Section title="Responsabilidades"><Text style={font.body}>{job.responsibilities}</Text></Section>}
        {job.requirements && <Section title="Requisitos"><Text style={font.body}>{job.requirements}{job.minYears > 0 ? `\n\nExperiência mínima: ${job.minYears} ${job.minYears === 1 ? "ano" : "anos"}.` : ""}</Text></Section>}
        {job.benefits && <Section title="Benefícios"><Text style={font.body}>{job.benefits}</Text></Section>}
        {job.companyAbout && <Section title={`Sobre a ${job.company.name}`}><Text style={font.body}>{job.companyAbout}</Text></Section>}

        <View style={[s.card, s.row, { gap: 10, backgroundColor: c.surface }]}>
          <Ionicons name="shield-checkmark-outline" size={20} color={c.reef} />
          <Text style={[font.small, { flex: 1 }]}>Nenhuma empresa séria cobra para contratar. Se pedirem dinheiro, denuncie a vaga pelo site.</Text>
        </View>

        {showNote && (
          <Section title="Mensagem para a empresa (opcional)">
            <TextInput value={note} onChangeText={setNote} multiline maxLength={1000} placeholder="Conte em poucas linhas por que você quer esta vaga."
              placeholderTextColor={c.faint} style={{ minHeight: 110, color: c.text, fontSize: 15, borderWidth: 1, borderColor: c.line, borderRadius: r.control, padding: 12, backgroundColor: c.surface, textAlignVertical: "top" }} />
          </Section>
        )}
      </ScrollView>

      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingTop: 12, paddingBottom: insets.bottom + 12,
        backgroundColor: c.surface, borderTopWidth: 1, borderTopColor: c.line, flexDirection: "row", gap: 10 }}>
        <Button title="" icon={job.saved ? "bookmark" : "bookmark-outline"} variant="ghost" onPress={save} loading={busy === "save"}
          accessibilityLabel={job.saved ? "Remover dos salvos" : "Salvar vaga"} style={{ width: 54, paddingHorizontal: 0 }} disabled={!!me && !candidate} />
        {job.application ? (
          <Button title={`Candidatura: ${job.application.label}`} variant="ghost" style={{ flex: 1 }} onPress={() => router.navigate("/applications")} />
        ) : me && !candidate ? (
          <Button title="Só candidatos se candidatam" variant="ghost" style={{ flex: 1 }} disabled />
        ) : showNote ? (
          <Button title="Enviar candidatura" icon="paper-plane" style={{ flex: 1 }} onPress={apply} loading={busy === "apply"} />
        ) : (
          <Button title="Candidatar-se" style={{ flex: 1 }} onPress={() => (me ? setShowNote(true) : router.push("/login"))} />
        )}
      </View>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <View style={{ gap: 8 }}><Text style={font.h3}>{title}</Text>{children}</View>;
}
