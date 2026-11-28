// Mesmas cores do tema "Oceano" do site.
export const c = {
  bg: "#030A1A",
  surface: "#071631",
  card: "#0A1C3B",
  line: "#1B3358",
  text: "#E6F0FF",
  muted: "#93A8C8",
  faint: "#5E7598",
  tide: "#5CB8FF",
  mint: "#5EEAD4",
  reef: "#4ADE9B",
  coral: "#FF8A7A",
  gold: "#FFCF70",
  onAccent: "#03142B",
} as const;

export const r = { control: 12, card: 18, pill: 999 } as const;

export const font = {
  h1: { fontSize: 28, fontWeight: "700" as const, letterSpacing: -0.5, color: c.text },
  h2: { fontSize: 20, fontWeight: "700" as const, color: c.text },
  h3: { fontSize: 16, fontWeight: "600" as const, color: c.text },
  body: { fontSize: 15, lineHeight: 22, color: c.text },
  small: { fontSize: 13, lineHeight: 18, color: c.muted },
};
