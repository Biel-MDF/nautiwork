import { router } from "expo-router";
import type { Ionicons } from "@expo/vector-icons";
import { Button, Empty } from "./ui";

export function SignInPrompt({ icon, title, text }: { icon: keyof typeof Ionicons.glyphMap; title: string; text: string }) {
  return <Empty icon={icon} title={title} text={text} action={<Button title="Entrar" onPress={() => router.push("/login")} style={{ marginTop: 10, minWidth: 180 }} />} />;
}
