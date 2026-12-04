import { useState } from "react";
import { Alert, Platform, Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { openSite } from "@/lib/site";
import Constants from "expo-constants";
import { absolute, authHeaders } from "@/lib/api";
import { useRefreshOnFocus } from "@/lib/use-fetch";
import { useAuth } from "@/lib/auth";
import { SignInPrompt } from "@/components/SignInPrompt";
import { LogoMark, Slogan } from "@/components/Logo";
import { Tag, s } from "@/components/ui";
import { c, font } from "@/theme";

const roleLabel = { CANDIDATE: "Candidato", COMPANY: "Empresa", ADMIN: "Administrador" } as const;
const web = openSite;

export default function Account() {
  const { me, signOut, refresh } = useAuth();
  const [pulling, setPulling] = useState(false);
  useRefreshOnFocus(() => { if (me) void refresh(); }); // números atualizados ao voltar para a aba
  const pull = async () => { setPulling(true); await refresh(); setPulling(false); };

  const out = () => {
    if (Platform.OS === "web") { void signOut(); return; }
    Alert.alert("Sair da conta?", "Você continua vendo as vagas, mas sem compatibilidade nem candidaturas.", [
      { text: "Cancelar", style: "cancel" }, { text: "Sair", style: "destructive", onPress: () => void signOut() },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 18, paddingBottom: 40 }} refreshControl={me ? <RefreshControl refreshing={pulling} onRefresh={pull} tintColor={c.tide} colors={[c.tide]} /> : undefined}>
      {me ? (
        <View style={[s.card, { gap: 14 }, me.emperor && { borderColor: c.gold + "88" }]}>
          <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
            {absolute(me.avatar) ? <Image source={{ uri: absolute(me.avatar)!, headers: authHeaders() }} style={{ width: 60, height: 60, borderRadius: 30 }} accessibilityLabel="Sua foto" />
              : <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: c.tide + "26", alignItems: "center", justifyContent: "center" }}>
                  <Text style={{ color: c.tide, fontWeight: "800", fontSize: 22 }}>{me.name.slice(0, 1).toUpperCase()}</Text></View>}
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={font.h2} numberOfLines={1}>{me.name}</Text>
              <Text style={font.small} numberOfLines={1}>{me.email}</Text>
              <View style={[s.row, { gap: 6 }]}>
                <Tag label={roleLabel[me.role]} tone="tide" />
                {me.emperor && <Tag label="Imperador" tone="gold" />}
              </View>
            </View>
          </View>
          {me.candidate && (
            <>
              {me.candidate.headline ? <Text style={font.body}>{me.candidate.headline}</Text> : null}
              <View style={{ flexDirection: "row", gap: 10 }}>
                <Stat n={me.candidate.applications} label="candidaturas" onPress={() => router.navigate("/applications")} />
                <Stat n={me.candidate.saved} label="salvas" onPress={() => router.push("/saved")} />
                <Stat n={me.candidate.skills} label="habilidades" onPress={() => web("/candidate/profile")} />
              </View>
            </>
          )}
        </View>
      ) : (
        <View style={[s.card, { minHeight: 0 }]}>
          <SignInPrompt icon="person-circle-outline" title="Entre na sua conta" text="Veja a compatibilidade com cada vaga, candidate-se em um toque e acompanhe as respostas." />
        </View>
      )}

      {me?.role === "CANDIDATE" && (
        <Group title="Meu perfil">
          <Row icon="scan-outline" label="Preencher perfil com o currículo" hint="PDF ou foto" onPress={() => router.push("/resume-import")} />
          <Row icon="bookmark-outline" label="Vagas salvas" onPress={() => router.push("/saved")} />
          <Row icon="create-outline" label="Editar perfil e habilidades" hint="abre no site" onPress={() => web("/candidate/profile")} />
          <Row icon="document-text-outline" label="Currículo" hint="abre no site" onPress={() => web("/candidate/resume")} />
          <Row icon="ribbon-outline" label="Provas de habilidade" hint="abre no site" onPress={() => web("/candidate/provas")} />
        </Group>
      )}
      {(me?.role === "COMPANY" || me?.role === "ADMIN") && (
        <Group title={me.emperor ? "Painel do Imperador" : "Painel"}>
          <Row icon="grid-outline" label={me.role === "COMPANY" ? "Painel da empresa" : me.emperor ? "Painel do Imperador" : "Painel do administrador"} hint="abre no site"
            onPress={() => web(me.role === "COMPANY" ? "/company/dashboard" : "/admin/dashboard")} />
        </Group>
      )}
      <Group title="Nautiwork">
        <Row icon="book-outline" label="Manual Nautiwork" hint="o que o app faz" onPress={() => router.push("/manual")} />
        <Row icon="school-outline" label="Primeiro emprego" onPress={() => web("/primeiro-emprego")} />
        <Row icon="stats-chart-outline" label="O que o mercado pede" onPress={() => web("/mercado")} />
        <Row icon="help-buoy-outline" label="Suporte" onPress={() => web("/support")} />
        <Row icon="lock-closed-outline" label="Política de Privacidade" onPress={() => web("/privacidade")} />
        <Row icon="reader-outline" label="Termos de Uso" onPress={() => web("/termos")} />
      </Group>
      {me && <Group><Row icon="log-out-outline" label="Sair" danger onPress={out} /><Row icon="trash-outline" label="Excluir conta" danger onPress={() => router.push("/delete-account")} /></Group>}

      <View style={{ alignItems: "center", gap: 6, marginTop: 8 }}>
        <LogoMark size={28} color={c.faint} />
        <Slogan size={13} color={c.muted} />
        <Text style={[font.small, { color: c.faint }]}>Nautiwork {Constants.expoConfig?.version ?? ""}</Text>
      </View>
    </ScrollView>
  );
}

function Stat({ n, label, onPress }: { n: number; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ flex: 1, backgroundColor: c.surface, borderRadius: 12, padding: 12, alignItems: "center" }, pressed && { opacity: 0.8 }]}>
      <Text style={{ color: c.text, fontSize: 20, fontWeight: "800" }}>{n}</Text>
      <Text style={[font.small, { fontSize: 12 }]}>{label}</Text>
    </Pressable>
  );
}

function Group({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      {title ? <Text style={[font.small, { fontWeight: "600", marginLeft: 4 }]}>{title}</Text> : null}
      <View style={[s.card, { padding: 0, overflow: "hidden" }]}>{children}</View>
    </View>
  );
}

function Row({ icon, label, hint, danger, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; hint?: string; danger?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, minHeight: 54,
      borderBottomWidth: 1, borderBottomColor: c.line }, pressed && { backgroundColor: c.surface }]}>
      <Ionicons name={icon} size={21} color={danger ? c.coral : c.tide} />
      <Text style={{ flex: 1, color: danger ? c.coral : c.text, fontSize: 15, fontWeight: "500" }}>{label}</Text>
      {hint ? <Text style={[font.small, { fontSize: 12 }]}>{hint}</Text> : null}
      {!danger && <Ionicons name="chevron-forward" size={18} color={c.faint} />}
    </Pressable>
  );
}
