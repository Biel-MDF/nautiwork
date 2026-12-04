import { useEffect } from "react";
import { DarkTheme, Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "@/lib/auth";
import { c } from "@/theme";

SplashScreen.preventAutoHideAsync().catch(() => {});

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: c.bg, card: c.surface, border: c.line, text: c.text, primary: c.tide } };

function Gate() {
  const { ready } = useAuth();
  // a tela de abertura some quando já se sabe se a pessoa está logada (sem piscar "Entrar")
  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);
  if (!ready) return null;
  return (
    <Stack screenOptions={{ headerStyle: { backgroundColor: c.surface }, headerTintColor: c.text, headerTitleStyle: { fontWeight: "700" },
      contentStyle: { backgroundColor: c.bg }, headerBackButtonDisplayMode: "minimal" }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="jobs/[id]" options={{ title: "Vaga" }} />
      <Stack.Screen name="saved" options={{ title: "Vagas salvas" }} />
      <Stack.Screen name="login" options={{ presentation: "modal", title: "Entrar" }} />
      <Stack.Screen name="delete-account" options={{ title: "Excluir conta" }} />
      <Stack.Screen name="resume-import" options={{ title: "Ler currículo" }} />
      <Stack.Screen name="manual" options={{ title: "Manual" }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider value={theme}>
        <AuthProvider>
          <StatusBar style="light" />
          <Gate />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
