import type { MetadataRoute } from "next";
import { assistantEnabled } from "@/modules/assistant/config";

// App instalável (PWA): no Android e no iPhone, "Adicionar à tela inicial" abre o Nautiwork em
// tela cheia, com ícone próprio. Os atalhos aparecem ao segurar o ícone (Android).
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Nautiwork: vagas e carreira",
    short_name: "Nautiwork",
    description: "Sua carreira em um oceano de possibilidades. Vagas com salário visível, compatibilidade com o seu perfil e o acompanhamento de cada candidatura.",
    lang: "pt-BR",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    prefer_related_applications: false,
    orientation: "portrait",
    background_color: "#030A1A",
    theme_color: "#030A1A",
    categories: ["business", "education", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    // telas mostradas no pedido de instalação do Android (versão "loja")
    screenshots: [
      { src: "/screens/inicio.png", sizes: "780x1688", type: "image/png", form_factor: "narrow", label: "Início com o radar de empresas contratando" },
      { src: "/screens/vagas.png", sizes: "780x1688", type: "image/png", form_factor: "narrow", label: "Vagas com salário visível e filtros" },
      { src: "/screens/mercado.png", sizes: "780x1688", type: "image/png", form_factor: "narrow", label: "O que o mercado pede em cada área" },
      { src: "/screens/desktop.png", sizes: "1440x900", type: "image/png", form_factor: "wide", label: "Nautiwork no computador" },
    ],
    shortcuts: [
      { name: "Buscar vagas", short_name: "Vagas", url: "/jobs", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      ...(assistantEnabled() ? [{ name: "Assistente com IA", short_name: "Assistente", url: "/assistente", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] }] : []),
      { name: "Mercado por área", short_name: "Mercado", url: "/mercado", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Meu painel", short_name: "Painel", url: "/candidate/dashboard", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
