import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { api, ApiError, authHeaders } from "@/lib/api";
import { API_URL } from "@/lib/config";
import { Button, Chip, Empty, Loading, s } from "@/components/ui";
import { SignInPrompt } from "@/components/SignInPrompt";
import { useAuth } from "@/lib/auth";
import { c, font, r } from "@/theme";

type Exp = { company: string; role: string; description: string | null; startDate: string; endDate: string | null };
type Edu = { institution: string; course: string; startYear: number; endYear: number | null };
type Draft = {
  headline: string | null; about: string | null; objective: string | null; location: string | null; linkedinUrl: string | null;
  yearsExperience: number | null; skills: string[]; experiences: Exp[]; educations: Edu[];
};
type Read = { found: number; missing: number; draft: Draft };

const FIELDS = [
  ["headline", "Título profissional"], ["location", "Cidade"], ["objective", "Objetivo"], ["about", "Sobre você"], ["linkedinUrl", "LinkedIn"],
] as const;
const monthYear = (iso: string | null) => (iso ? `${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "atual");

/**
 * Preencher o perfil com o currículo: PDF, foto da galeria ou da câmera. O servidor lê por regras
 * (sem IA), devolve só o que falta e nada é salvo até a pessoa marcar e confirmar.
 */
export default function ResumeImportScreen() {
  const { ready, me } = useAuth();
  if (!ready) return <Loading />;
  if (!me) return <SignInPrompt icon="document-text-outline" title="Preencha o perfil com o currículo" text="Entre na sua conta de candidato para ler um PDF ou uma foto do currículo." />;
  if (me.role !== "CANDIDATE") return <Empty icon="document-text-outline" title="Só para candidatos" text="A leitura de currículo preenche o perfil de candidato. Contas de empresa e da equipe não têm currículo." />;
  return <ResumeImport />;
}

function ResumeImport() {
  const [busy, setBusy] = useState<"read" | "save" | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [read, setRead] = useState<Read | null>(null);
  const [pick, setPick] = useState<Set<string>>(new Set());

  async function upload(file: { uri: string; name: string; type: string }) {
    setBusy("read"); setError(""); setDone(""); setRead(null);
    try {
      const body = new FormData();
      body.append("file", file as unknown as Blob);
      let res: Response;
      try {
        res = await fetch(`${API_URL}/api/mobile/resume/read`, { method: "POST", headers: { Accept: "application/json", ...authHeaders() }, body });
      } catch { throw new ApiError(0, "Sem conexão. Confira a internet e tente de novo."); }
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new ApiError(res.status, data?.error ?? "Não foi possível ler o currículo.");
      const r = data as Read;
      const all = new Set<string>();
      for (const [k] of FIELDS) if (r.draft[k]) all.add(k);
      if (r.draft.yearsExperience) all.add("years");
      r.draft.skills.forEach((x) => all.add(`skill:${x}`));
      r.draft.experiences.forEach((_, i) => all.add(`exp:${i}`));
      r.draft.educations.forEach((_, i) => all.add(`edu:${i}`));
      setPick(all); setRead(r);
    } catch (e) {
      setError((e as Error).message);
    } finally { setBusy(null); }
  }

  /** Foto: reduz para ~2000 px e JPEG antes de enviar (mais rápido e dentro do limite de 4 MB). */
  async function photo(source: "camera" | "library") {
    const perm = source === "camera" ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { setError(source === "camera" ? "Permita o uso da câmera para fotografar o currículo." : "Permita o acesso às fotos para escolher o currículo."); return; }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 1 };
    const res = source === "camera" ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (res.canceled || !res.assets[0]) return;
    const a = res.assets[0];
    const ctx = ImageManipulator.manipulate(a.uri);
    if (Math.max(a.width, a.height) > 2000) ctx.resize(a.width >= a.height ? { width: 2000 } : { height: 2000 });
    const img = await (await ctx.renderAsync()).saveAsync({ compress: 0.85, format: SaveFormat.JPEG });
    await upload({ uri: img.uri, name: "curriculo.jpg", type: "image/jpeg" });
  }

  async function pdf() {
    const res = await DocumentPicker.getDocumentAsync({ type: "application/pdf", copyToCacheDirectory: true });
    if (res.canceled || !res.assets[0]) return;
    const a = res.assets[0];
    await upload({ uri: a.uri, name: a.name || "curriculo.pdf", type: "application/pdf" });
  }

  const toggle = (k: string) => setPick((p) => { const n = new Set(p); if (n.has(k)) n.delete(k); else n.add(k); return n; });

  async function save() {
    if (!read) return;
    const d = read.draft;
    const body: Record<string, unknown> = {
      skills: d.skills.filter((x) => pick.has(`skill:${x}`)),
      experiences: d.experiences.filter((_, i) => pick.has(`exp:${i}`)),
      educations: d.educations.filter((_, i) => pick.has(`edu:${i}`)),
    };
    for (const [k] of FIELDS) if (pick.has(k) && d[k]) body[k] = d[k];
    if (pick.has("years") && d.yearsExperience) body.yearsExperience = d.yearsExperience;
    setBusy("save"); setError("");
    try {
      const r = await api<{ saved: number }>("/api/mobile/resume/apply", { method: "POST", body });
      setRead(null);
      setDone(r.saved === 1 ? "1 item salvo no seu perfil." : `${r.saved} itens salvos no seu perfil.`);
    } catch (e) {
      setError((e as Error).message);
    } finally { setBusy(null); }
  }

  const d = read?.draft;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 40 }}>
      <View style={{ gap: 6 }}>
        <Text style={font.h2}>Preencher com o seu currículo</Text>
        <Text style={font.small}>Envie o PDF ou uma foto do currículo. Mostramos só o que falta no seu perfil e você escolhe o que entra. O arquivo é lido e descartado na hora, e nada é salvo sem você confirmar.</Text>
      </View>
      <View style={{ gap: 10 }}>
        <Button title="Tirar foto do currículo" icon="camera-outline" onPress={() => photo("camera")} disabled={!!busy} loading={busy === "read"} />
        <Button title="Escolher foto da galeria" icon="image-outline" variant="ghost" onPress={() => photo("library")} disabled={!!busy} />
        <Button title="Enviar PDF" icon="document-outline" variant="ghost" onPress={pdf} disabled={!!busy} />
      </View>
      {busy === "read" ? <Text style={font.small} accessibilityLiveRegion="polite">Lendo o currículo. Foto pode levar alguns segundos...</Text> : null}
      {error ? <Text style={{ color: c.coral }} accessibilityLiveRegion="polite">{error}</Text> : null}
      {done ? (
        <View style={[s.card, { gap: 10 }]}>
          <Text style={[font.body, { color: c.reef }]}>{done}</Text>
          <Button title="Ver e corrigir no site" variant="ghost" onPress={() => router.back()} />
        </View>
      ) : null}

      {read && d && (read.missing === 0 ? (
        <Text style={font.body}>{read.found === 0
          ? "Não encontramos informações reconhecíveis nesse arquivo. Confira se o texto está nítido e com títulos como Experiência, Formação e Habilidades."
          : "Seu perfil já tem tudo o que encontramos nesse currículo."}</Text>
      ) : (
        <View style={{ gap: 14 }}>
          <Text style={font.body}>Encontramos {read.missing} {read.missing === 1 ? "item que falta" : "itens que faltam"}. Desmarque o que não quiser salvar. Depois dá para corrigir tudo em Currículo, no site.</Text>

          {(FIELDS.some(([k]) => d[k]) || d.yearsExperience) ? (
            <Section title="Perfil">
              {FIELDS.filter(([k]) => d[k]).map(([k, label]) => (
                <Check key={k} on={pick.has(k)} onPress={() => toggle(k)} title={label} text={d[k]!} />
              ))}
              {d.yearsExperience ? <Check on={pick.has("years")} onPress={() => toggle("years")} title="Anos de experiência" text={String(d.yearsExperience)} /> : null}
            </Section>
          ) : null}

          {d.skills.length > 0 && (
            <Section title="Habilidades">
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {d.skills.map((x) => <Chip key={x} label={x} active={pick.has(`skill:${x}`)} onPress={() => toggle(`skill:${x}`)} />)}
              </View>
            </Section>
          )}

          {d.experiences.length > 0 && (
            <Section title="Experiência profissional">
              {d.experiences.map((e, i) => (
                <Check key={i} on={pick.has(`exp:${i}`)} onPress={() => toggle(`exp:${i}`)} title={`${e.role} · ${e.company}`}
                  text={`${monthYear(e.startDate)} a ${monthYear(e.endDate)}${e.description ? `\n${e.description}` : ""}`} />
              ))}
            </Section>
          )}

          {d.educations.length > 0 && (
            <Section title="Formação e cursos">
              {d.educations.map((e, i) => (
                <Check key={i} on={pick.has(`edu:${i}`)} onPress={() => toggle(`edu:${i}`)} title={e.course}
                  text={`${e.institution} · ${e.startYear} a ${e.endYear ?? "em andamento"}`} />
              ))}
            </Section>
          )}

          <Button title={busy === "save" ? "Salvando..." : pick.size === 1 ? "Salvar 1 item marcado" : `Salvar ${pick.size} itens marcados`}
            onPress={save} loading={busy === "save"} disabled={pick.size === 0} />
          <Button title="Descartar leitura" variant="ghost" onPress={() => setRead(null)} />
        </View>
      ))}
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <View style={{ gap: 8 }}><Text style={font.h3}>{title}</Text>{children}</View>;
}

function Check({ on, onPress, title, text }: { on: boolean; onPress: () => void; title: string; text: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${title}: ${text}`}
      style={({ pressed }) => [{ flexDirection: "row", gap: 12, padding: 14, borderRadius: r.card, borderWidth: 1,
        borderColor: on ? c.tide + "88" : c.line, backgroundColor: c.surface, opacity: pressed ? 0.8 : 1 }]}>
      <Ionicons name={on ? "checkbox" : "square-outline"} size={22} color={on ? c.tide : c.faint} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={font.h3}>{title}</Text>
        <Text style={[font.small, !on && { textDecorationLine: "line-through" }]}>{text}</Text>
      </View>
    </Pressable>
  );
}
