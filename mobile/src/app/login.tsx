import { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View, type TextInputInstance } from "react-native";
import { router, Redirect } from "expo-router";
import { openSite } from "@/lib/site";
import { useAuth } from "@/lib/auth";
import { LogoMark, Slogan } from "@/components/Logo";
import { Button } from "@/components/ui";
import { c, font, r } from "@/theme";

export default function Login() {
  const { signIn, signInWithGoogle, me } = useAuth();
  // quem já entrou e abre esta tela (link antigo, voltar) vai para as vagas
  const [signedInAtOpen] = useState(!!me);
  const [gBusy, setGBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pass = useRef<TextInputInstance>(null);

  const submit = async () => {
    if (!email.trim() || !password) { setError("Preencha o e-mail e a senha."); return; }
    setBusy(true); setError("");
    try { await signIn(email.trim(), password); if (router.canGoBack()) router.back(); else router.replace("/"); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  };

  const google = async () => {
    setGBusy(true); setError("");
    try { if (await signInWithGoogle()) { if (router.canGoBack()) router.back(); else router.replace("/"); } }
    catch (e) { setError((e as Error).message); }
    finally { setGBusy(false); }
  };

  if (signedInAtOpen) return <Redirect href="/" />;

  const input = { color: c.text, fontSize: 16, borderWidth: 1, borderColor: c.line, borderRadius: r.control, paddingHorizontal: 14, height: 52, backgroundColor: c.surface } as const;
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: 24, gap: 14, flexGrow: 1, justifyContent: "center" }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: "center", gap: 12, marginBottom: 12 }}>
          <LogoMark size={56} />
          <Text style={[font.h1, { textAlign: "center" }]}>Entre no Nautiwork</Text>
          <Slogan />
          <Text style={[font.small, { textAlign: "center" }]}>A mesma conta do site: candidatos, empresas e equipe.</Text>
        </View>
        <Button title="Continuar com o Google" icon="logo-google" variant="ghost" onPress={google} loading={gBusy} disabled={busy} />
        <Text style={[font.small, { textAlign: "center" }]}>Sem conta ainda? O Google cria uma conta de candidato, com os termos de uso do site.</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <View style={{ flex: 1, height: 1, backgroundColor: c.line }} /><Text style={font.small}>ou com e-mail e senha</Text><View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
        </View>
        <TextInput style={input} value={email} onChangeText={setEmail} placeholder="E-mail" placeholderTextColor={c.faint} autoCapitalize="none" autoComplete="email"
          keyboardType="email-address" textContentType="username" returnKeyType="next" onSubmitEditing={() => pass.current?.focus()} accessibilityLabel="E-mail" />
        <View>
          <TextInput ref={pass} style={[input, { paddingRight: 90 }]} value={password} onChangeText={setPassword} placeholder="Senha" placeholderTextColor={c.faint}
            secureTextEntry={!show} autoComplete="current-password" textContentType="password" returnKeyType="go" onSubmitEditing={submit} accessibilityLabel="Senha" />
          <Pressable onPress={() => setShow((v) => !v)} style={{ position: "absolute", right: 14, top: 0, bottom: 0, justifyContent: "center" }} hitSlop={8}>
            <Text style={{ color: c.muted, fontWeight: "600" }}>{show ? "Ocultar" : "Mostrar"}</Text>
          </Pressable>
        </View>
        {error ? <Text accessibilityLiveRegion="polite" style={{ color: c.coral }}>{error}</Text> : null}
        <Button title="Entrar" onPress={submit} loading={busy} style={{ marginTop: 4 }} />
        <Pressable onPress={() => openSite("/forgot-password")} style={{ alignSelf: "center", padding: 8 }}>
          <Text style={{ color: c.tide, fontWeight: "600" }}>Esqueci minha senha</Text>
        </Pressable>
        <View style={{ height: 1, backgroundColor: c.line, marginVertical: 6 }} />
        <Button title="Criar conta grátis" variant="ghost" onPress={() => openSite("/register")} />
        <Text style={[font.small, { textAlign: "center" }]}>A conta é criada no site, com os termos de uso e a confirmação de e-mail. Depois, é só entrar aqui.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
