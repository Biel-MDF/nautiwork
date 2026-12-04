import { Text, View } from "react-native";
import { Image } from "expo-image";
import Svg, { Circle, Path } from "react-native-svg";
import { c } from "@/theme";
import { SLOGAN } from "@/lib/brand";

/** Mesmo símbolo do site: círculo com ondas. */
export function LogoMark({ size = 30, color = c.tide }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Circle cx={24} cy={24} r={21} stroke={color} strokeWidth={3} />
      <Path d="M6 30c6-9 12-9 18-3s12 6 18-3" stroke={color} strokeWidth={3} strokeLinecap="round" />
      <Path d="M12 38c5-6 10-6 14-2s8 3 12-1" stroke={color} strokeWidth={3} strokeLinecap="round" opacity={0.7} />
      <Path d="M13 22c3-8 12-12 19-7" stroke={color} strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
}

export function Logo() {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }} accessible accessibilityRole="header" accessibilityLabel="Nautiwork">
      <LogoMark />
      <Text style={{ color: c.text, fontWeight: "700", fontSize: 15, letterSpacing: 2.2 }}>NAUTIWORK</Text>
    </View>
  );
}

/** Slogan da marca, como na arte oficial: itálico, com "possibilidades" em destaque. */
export function Slogan({ size = 15, color = c.tide, align = "center" }: { size?: number; color?: string; align?: "center" | "left" }) {
  const cut = SLOGAN.lastIndexOf(" ") + 1;
  return (
    <Text accessibilityRole="text" style={{ fontSize: size, lineHeight: size * 1.35, fontStyle: "italic", color, textAlign: align }}>
      {SLOGAN.slice(0, cut)}<Text style={{ fontWeight: "700" }}>{SLOGAN.slice(cut)}</Text>
    </Text>
  );
}

/** Arte oficial da marca (logo, nome e slogan sobre ondas), no topo da aba Vagas. Mesma faixa do site. */
export function BrandBanner() {
  return (
    <View style={{ borderRadius: 16, overflow: "hidden", borderWidth: 1, borderColor: c.line, backgroundColor: "#ffffff" }}>
      <Image source={require("../../assets/brand-banner.jpg")} style={{ width: "100%", aspectRatio: 1080 / 569 }} contentFit="cover"
        accessible accessibilityLabel={`Nautiwork. ${SLOGAN}`} />
    </View>
  );
}
