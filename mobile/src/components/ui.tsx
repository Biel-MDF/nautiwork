import { ActivityIndicator, Pressable, StyleSheet, Text, View, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { absolute } from "@/lib/api";
import type { Company } from "@/lib/types";
import { c, font, r } from "@/theme";

type BtnProps = Omit<PressableProps, "style"> & { title: string; variant?: "primary" | "ghost" | "danger"; loading?: boolean; icon?: keyof typeof Ionicons.glyphMap; style?: StyleProp<ViewStyle> };

export function Button({ title, variant = "primary", loading, icon, style, disabled, ...rest }: BtnProps) {
  const primary = variant === "primary";
  const fg = primary ? c.onAccent : variant === "danger" ? c.coral : c.text;
  return (
    <Pressable accessibilityRole="button" disabled={disabled || loading} {...rest}
      style={({ pressed }) => [s.btn, primary ? s.btnPrimary : s.btnGhost, (disabled || loading) && { opacity: 0.55 }, pressed && { transform: [{ scale: 0.98 }], opacity: 0.9 }, style]}>
      {loading ? <ActivityIndicator color={fg} /> : (
        <View style={s.row}>
          {icon && <Ionicons name={icon} size={18} color={fg} />}
          <Text style={[s.btnText, { color: fg }]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!active }} onPress={onPress}
      style={({ pressed }) => [s.chip, active && s.chipOn, pressed && { opacity: 0.8 }]}>
      <Text style={[s.chipText, active && { color: c.onAccent }]}>{label}</Text>
    </Pressable>
  );
}

export function Tag({ label, tone = "line" }: { label: string; tone?: "line" | "tide" | "reef" | "coral" | "gold" | "muted" }) {
  const color = tone === "line" || tone === "muted" ? c.muted : c[tone];
  return <View style={[s.tag, { borderColor: tone === "line" ? c.line : color + "66", backgroundColor: tone === "line" ? "transparent" : color + "1A" }]}><Text style={[s.tagText, { color }]}>{label}</Text></View>;
}

export function CompanyMark({ company, size = 44 }: { company: Company; size?: number }) {
  const uri = absolute(company.logo);
  if (uri) return <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size * 0.28, backgroundColor: c.card }} contentFit="cover" accessibilityIgnoresInvertColors />;
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.28, backgroundColor: "#7EE3B2", alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color: "#052414", fontWeight: "800", fontSize: size * 0.36 }}>{company.initials}</Text>
    </View>
  );
}

/** Nota de compatibilidade (0–100) num círculo de cor. */
export function MatchBadge({ score, size = "sm" }: { score: number; size?: "sm" | "lg" }) {
  const tone = score >= 60 ? c.reef : score >= 30 ? c.tide : c.muted; // mesmas faixas do anel do site
  const big = size === "lg";
  return (
    <View accessibilityLabel={`${score}% de compatibilidade`} style={{ alignItems: "center", justifyContent: "center", borderRadius: 999, borderWidth: big ? 4 : 2, borderColor: tone,
      width: big ? 84 : 46, height: big ? 84 : 46, backgroundColor: tone + "14" }}>
      <Text style={{ color: tone, fontWeight: "800", fontSize: big ? 24 : 13 }}>{score}%</Text>
    </View>
  );
}

export function Empty({ icon, title, text, action }: { icon: keyof typeof Ionicons.glyphMap; title: string; text?: string; action?: React.ReactNode }) {
  return (
    <View style={s.empty}>
      <View style={s.emptyIcon}><Ionicons name={icon} size={30} color={c.tide} /></View>
      <Text style={[font.h3, { textAlign: "center" }]}>{title}</Text>
      {text ? <Text style={[font.small, { textAlign: "center", maxWidth: 300 }]}>{text}</Text> : null}
      {action}
    </View>
  );
}

export function Loading({ compact }: { compact?: boolean }) {
  return <View style={[s.center, compact && { minHeight: 0 }]} accessibilityLabel="Carregando"><ActivityIndicator color={c.tide} size={compact ? "small" : "large"} /></View>;
}

export function ErrorView({ message, onRetry }: { message: string; onRetry: () => void }) {
  return <Empty icon="cloud-offline-outline" title="Não deu para carregar" text={message} action={<Button title="Tentar de novo" variant="ghost" onPress={onRetry} style={{ marginTop: 8 }} />} />;
}

export const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  btn: { minHeight: 50, borderRadius: r.control, alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  btnPrimary: { backgroundColor: c.tide },
  btnGhost: { borderWidth: 1, borderColor: c.line, backgroundColor: c.surface },
  btnText: { fontSize: 16, fontWeight: "700" },
  chip: { paddingHorizontal: 14, height: 36, borderRadius: r.pill, borderWidth: 1, borderColor: c.line, justifyContent: "center", backgroundColor: c.surface },
  chipOn: { backgroundColor: c.tide, borderColor: c.tide },
  chipText: { color: c.text, fontSize: 14, fontWeight: "500" },
  tag: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  tagText: { fontSize: 12, fontWeight: "600" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10, padding: 32, minHeight: 360 },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: c.tide + "1A", alignItems: "center", justifyContent: "center", marginBottom: 6 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", minHeight: 300 },
  card: { backgroundColor: c.card, borderRadius: r.card, borderWidth: 1, borderColor: c.line, padding: 16 },
});
