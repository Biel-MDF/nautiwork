import type { Metadata } from "next";
import { IBM_Plex_Sans, Sora } from "next/font/google";
import "./globals.css";
import { ViewModeGate } from "@/components/NavAccount";
import { Assistant } from "@/components/assistant/Assistant";
import { assistantEnabled } from "@/modules/assistant/config";
import { NavHistory } from "@/components/BackButton";
import { PwaRegister } from "@/components/InstallApp";
import { BottomNav } from "@/components/BottomNav";
import { themeBootScript, themeCss } from "@/lib/themes";
import { inAppBootScript, uiBootScript } from "@/lib/ui-prefs";

const display = Sora({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-display" });
const body = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-body" });

// Tela de abertura do app no iPhone e iPad (o iOS não monta uma sozinho: sem isto, abre em branco)
const startupImage = [
  { url: "/splash/splash-1320x2868.png", media: "(device-width: 440px) and (device-height: 956px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
  { url: "/splash/splash-1206x2622.png", media: "(device-width: 402px) and (device-height: 874px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
  { url: "/splash/splash-1290x2796.png", media: "(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
  { url: "/splash/splash-1179x2556.png", media: "(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
  { url: "/splash/splash-1284x2778.png", media: "(device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
  { url: "/splash/splash-1170x2532.png", media: "(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
  { url: "/splash/splash-1125x2436.png", media: "(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
  { url: "/splash/splash-1242x2688.png", media: "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
  { url: "/splash/splash-828x1792.png", media: "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" },
  { url: "/splash/splash-750x1334.png", media: "(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" },
  { url: "/splash/splash-2048x2732.png", media: "(device-width: 1024px) and (device-height: 1366px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" },
  { url: "/splash/splash-1668x2388.png", media: "(device-width: 834px) and (device-height: 1194px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" },
  { url: "/splash/splash-1640x2360.png", media: "(device-width: 820px) and (device-height: 1180px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" },
  { url: "/splash/splash-1620x2160.png", media: "(device-width: 810px) and (device-height: 1080px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" },
];

const description = "Veja o quanto cada vaga se aproxima das suas habilidades, candidate-se com um perfil só e acompanhe cada etapa da candidatura.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "https://nautiwork.vercel.app"),
  title: { default: "Nautiwork — Sua carreira em um oceano de possibilidades", template: "%s" },
  description,
  applicationName: "Nautiwork",
  // iPhone: "Adicionar à Tela de Início" abre em tela cheia, com o nome curto
  appleWebApp: { capable: true, title: "Nautiwork", statusBarStyle: "black-translucent", startupImage },
  formatDetection: { telephone: false },
  openGraph: { type: "website", locale: "pt_BR", siteName: "Nautiwork", title: "Nautiwork — Sua carreira em um oceano de possibilidades", description },
  twitter: { card: "summary_large_image", title: "Nautiwork — Sua carreira em um oceano de possibilidades", description },
};

export const viewport = { themeColor: "#030A1A", viewportFit: "cover" as const };

const css = themeCss();
const boot = themeBootScript() + uiBootScript() + inAppBootScript();

// Não lê cookies nem sessão: páginas sem dados pessoais ficam estáticas. A conta, a barra do
// modo de visualização e as rotinas de validade das vagas vêm de /api/me, chamado no navegador.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: o script abaixo marca paleta e modo no <html> antes do React assumir.
    <html lang="pt-BR" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: css }} />
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      {/* no celular, espaço no fim para a barra de abas inferior não cobrir o rodapé */}
      <body className="pb-[calc(4rem+env(safe-area-inset-bottom))] sm:pb-0">
        <NavHistory />
        {children}
        {assistantEnabled() && <Assistant raised={false} />}
        <BottomNav />
        <PwaRegister />
        <ViewModeGate />
      </body>
    </html>
  );
}
