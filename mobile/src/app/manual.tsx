import { ScrollView, Text, View } from "react-native";
import * as WebBrowser from "expo-web-browser";
import { useFetch } from "@/lib/use-fetch";
import { API_URL } from "@/lib/config";
import { Button, ErrorView, Loading, s } from "@/components/ui";
import { c, font, r } from "@/theme";
import { Slogan } from "@/components/Logo";

type Block = { p: string } | { list: string[] } | { steps: string[] } | { table: { head: string[]; rows: string[][] } } | { note: string };
type Manual = { title: string; slogan?: string; edition: string; pdf: string; sections: { id: string; title: string; summary: string; blocks: Block[] }[] };

/** Manual Nautiwork: o mesmo conteúdo da página /manual do site (vem de /api/mobile/manual). */
export default function ManualScreen() {
  const { data, error, loading, refetch } = useFetch<Manual>("/api/mobile/manual");
  if (loading) return <Loading />;
  if (error || !data) return <ErrorView message={error ?? "Não foi possível abrir o manual."} onRetry={refetch} />;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ padding: 20, gap: 22, paddingBottom: 48 }}>
      <View style={{ gap: 8 }}>
        <Text style={font.h1}>{data.title}</Text>
        <Slogan align="left" />
        <Text style={font.small}>{data.edition}. O que a plataforma faz e como usar cada parte.</Text>
        <Button title="Abrir o PDF completo" icon="document-outline" variant="ghost" onPress={() => WebBrowser.openBrowserAsync(`${API_URL}${data.pdf}`)} />
      </View>
      {data.sections.map((sec, i) => (
        <View key={sec.id} style={{ gap: 10 }}>
          <Text style={font.h2} accessibilityRole="header"><Text style={{ color: c.tide }}>{i + 1}. </Text>{sec.title}</Text>
          {sec.blocks.map((b, j) => <BlockView key={j} b={b} />)}
        </View>
      ))}
    </ScrollView>
  );
}

function BlockView({ b }: { b: Block }) {
  if ("p" in b) return <Text style={font.body}>{b.p}</Text>;
  if ("note" in b) return <View style={{ borderLeftWidth: 3, borderLeftColor: c.tide, backgroundColor: c.surface, padding: 12, borderRadius: r.control }}><Text style={font.small}>{b.note}</Text></View>;
  if ("list" in b || "steps" in b) {
    const items = "list" in b ? b.list : b.steps;
    return (
      <View style={{ gap: 8 }}>
        {items.map((t, i) => (
          <View key={t} style={{ flexDirection: "row", gap: 10 }}>
            <Text style={[font.body, { color: c.tide, minWidth: 18, fontWeight: "600" }]}>{"steps" in b ? `${i + 1}.` : "•"}</Text>
            <Text style={[font.body, { flex: 1 }]}>{t}</Text>
          </View>
        ))}
      </View>
    );
  }
  // tabela vira cartões: cada linha com "coluna: valor", que lê melhor numa tela estreita
  return (
    <View style={{ gap: 8 }}>
      {b.table.rows.map((row) => (
        <View key={row.join("|")} style={[s.card, { gap: 4, padding: 12 }]}>
          <Text style={font.h3}>{row[0]}</Text>
          {row.slice(1).map((cell, k) => <Text key={k} style={font.small}>{b.table.head[k + 1]}: {cell}</Text>)}
        </View>
      ))}
    </View>
  );
}
