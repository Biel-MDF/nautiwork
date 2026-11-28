import { router } from "expo-router";
import { Button, Empty } from "@/components/ui";

export default function NotFound() {
  return <Empty icon="compass-outline" title="Página não encontrada" text="Este endereço não existe no app." action={<Button title="Ir para as vagas" onPress={() => router.replace("/")} style={{ marginTop: 10 }} />} />;
}
