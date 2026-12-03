import { withSentryConfig } from "@sentry/nextjs/config";

/** @type {import('next').NextConfig} */
// Cabeçalhos de segurança em todas as respostas. A CSP aqui só trava o que não quebra nada:
// ninguém pode pôr o site dentro de um quadro (golpe de clique na tela de login), formulários
// só enviam para o próprio site e nenhum plugin (object/embed) é carregado.
const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
];

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Página inicial: sem cookie de sessão, "/" mostra a versão pronta de antemão (/visitante),
  // direto da CDN. A regra roda no roteamento da Vercel, sem acordar servidor nem middleware.
  async rewrites() {
    const noSession = [
      { type: "cookie", key: "authjs.session-token" },
      { type: "cookie", key: "__Secure-authjs.session-token" },
      // sessão grande vira cookie em pedaços (.0, .1...)
      { type: "cookie", key: "authjs.session-token.0" },
      { type: "cookie", key: "__Secure-authjs.session-token.0" },
      { type: "query", key: "aviso" },
    ];
    return { beforeFiles: [{ source: "/", missing: noSession, destination: "/visitante" }] };
  },
  async redirects() {
    return [
      { source: "/visitante", destination: "/", permanent: true },
      // assistente desligado (até a IA ser liberada): o endereço leva ao início em vez de uma página vazia
      ...(process.env.NEXT_PUBLIC_ASSISTANT === "1" || process.env.ASSISTANT_MOCK === "1" ? [] : [{ source: "/assistente", destination: "/", permanent: false }]),
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // API do app de celular: só token no cabeçalho (sem cookie), então pode ser lida de qualquer origem
      { source: "/api/mobile/:path*", headers: [
        { key: "Access-Control-Allow-Origin", value: "*" },
        { key: "Access-Control-Allow-Methods", value: "GET, POST, PATCH, DELETE, OPTIONS" },
        { key: "Access-Control-Allow-Headers", value: "Authorization, Content-Type" },
        { key: "Access-Control-Max-Age", value: "86400" },
      ] },
    ];
  },
  // next/image só entrega os arquivos como estão. Com o otimizador desligado, /_next/image responde 404,
  // o que fecha falhas do Next 14 nesse endpoint que só foram corrigidas na linha 15.5.x.
  images: { unoptimized: true },
  // Leitura de currículo por foto: o OCR (tesseract.js) roda em worker do Node e lê o modelo de
  // português e o wasm do node_modules, então fica fora do bundle e os arquivos vão junto da função.
  serverExternalPackages: ["tesseract.js", "tesseract.js-core"],
  outputFileTracingIncludes: {
    "/api/profile/resume/read": ["./node_modules/@tesseract.js-data/por/4.0.0_best_int/**", "./node_modules/tesseract.js-core/**", "./node_modules/tesseract.js/**"],
    "/api/mobile/resume/read": ["./node_modules/@tesseract.js-data/por/4.0.0_best_int/**", "./node_modules/tesseract.js-core/**", "./node_modules/tesseract.js/**"],
  },
  experimental: {
    // Páginas visitadas há menos de 30 s (e as pré-carregadas pelo menu) abrem sem ir ao servidor.
    // Toda ação que muda dados chama router.refresh(), que descarta esse cache.
    staleTimes: { dynamic: 30, static: 180 },
  },
};

// Monitoramento de erros (Sentry). Sem NEXT_PUBLIC_SENTRY_DSN o SDK fica desligado.
// Com SENTRY_AUTH_TOKEN, SENTRY_ORG e SENTRY_PROJECT, o build envia os source maps
// para os erros aparecerem com o código original.
export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  widenClientFileUpload: true,
  telemetry: false,
  // Só queremos os erros: tira do pacote do navegador o código de desempenho e de depuração.
  bundleSizeOptimizations: { excludeDebugStatements: true, excludeTracing: true },
});
