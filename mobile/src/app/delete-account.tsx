import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button, Loading, s } from "@/components/ui";
import { SignInPrompt } from "@/components/SignInPrompt";
import { c, font, r } from "@/theme";

/** Excluir a conta sem sair do app (as lojas exigem). Pede a senha e a palavra EXCLUIR, como no site. */
export default function DeleteAccountScreen() {
  const { ready, me } = useAuth();
  if (!ready) return <Loading />;
  if (!me) return <SignInPrompt icon="person-outline" title="Entre para excluir a conta" text="A exclusão pede a sua senha, por segurança." />;
  return <DeleteAccount />;
}

function DeleteAccount() {
  const { me, signOut } = useAuth();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (me?.role === "ADMIN") return (
    <View style={{ padding: 20 }}><Text style={font.body}>Contas de administrador não podem ser excluídas por aqui. Peça a outra pessoa da equipe, para que o sistema nunca fique sem administrador.</Text></View>
  );
  const what = me?.role === "COMPANY"
    ? "o perfil da empresa, todas as vagas e as candidaturas recebidas. Os candidatos com processo em andamento serão avisados."
    : "seu perfil, foto, candidaturas, vagas salvas, avisos e pedidos de suporte. As empresas deixam de ver suas candidaturas.";

  const submit = async () => {
    setBusy(true); setError("");
    try {
      await api("/api/mobile/account", { method: "DELETE", body: { password, confirm } });
      await signOut();
      router.dismissAll(); router.replace("/");
    } catch (e) {
      setError((e as ApiError).message === "Dados inválidos" ? "Confira a senha e digite EXCLUIR." : (e as Error).message);
    } finally { setBusy(false); }
  };

  const input = { color: c.text, fontSize: 16, borderWidth: 1, borderColor: c.line, borderRadius: r.control, paddingHorizontal: 14, height: 52, backgroundColor: c.surface } as const;
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }} keyboardShouldPersistTaps="handled">
        <View style={[s.card, { borderColor: c.coral + "66", gap: 6 }]}>
          <Text style={[font.h3, { color: c.coral }]}>Isto não dá para desfazer</Text>
          <Text style={font.body}>Apaga na hora {what}</Text>
        </View>
        <TextInput style={input} value={password} onChangeText={setPassword} placeholder="Sua senha" placeholderTextColor={c.faint} secureTextEntry autoComplete="current-password" accessibilityLabel="Sua senha" />
        <TextInput style={input} value={confirm} onChangeText={setConfirm} placeholder="Digite EXCLUIR para confirmar" placeholderTextColor={c.faint} autoCapitalize="characters" autoCorrect={false} accessibilityLabel="Digite EXCLUIR para confirmar" />
        {error ? <Text style={{ color: c.coral }}>{error}</Text> : null}
        <Button title="Excluir conta definitivamente" variant="danger" onPress={submit} loading={busy} disabled={!password || confirm.trim().toUpperCase() !== "EXCLUIR"} style={{ borderColor: c.coral + "88" }} />
        <Button title="Cancelar" variant="ghost" onPress={() => router.back()} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
