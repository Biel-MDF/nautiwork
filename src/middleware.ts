import NextAuth from "next-auth";
import authConfig from "@/lib/auth.config";
import { NextResponse } from "next/server";
import { VIEW_COOKIE, parseViewMode } from "@/lib/view-mode";

const { auth } = NextAuth(authConfig);
const areas = { "/candidate": "CANDIDATE", "/company": "COMPANY", "/admin": "ADMIN" } as const;
const previewArea = { CANDIDATE: "candidate", COMPANY: "company" } as const;

// Primeira barreira. A autorização real é refeita no servidor (rbac.ts) em cada página/API.
export default auth((req) => {
  const path = req.nextUrl.pathname;
  const role = req.auth?.user.role;
  const mode = role === "ADMIN" ? parseViewMode(req.cookies.get(VIEW_COOKIE)?.value) : null;

  // APIs: a autorização é feita em cada rota (rbac.ts). No modo de visualização o admin age com a
  // própria conta no papel escolhido, então as ações valem e ficam no perfil dele.
  // API do app (CORS aberto): só vale o token do cabeçalho. O cookie do site é retirado da
  // requisição, então nada em /api/mobile age ou lê dados com a sessão do navegador.
  if (path.startsWith("/api/mobile/")) {
    // pré-checagem de CORS respondida aqui, igual para todas as rotas do app (inclusive as
    // geradas de antemão, como /api/mobile/manual, que não respondem OPTIONS sozinhas)
    if (req.method === "OPTIONS") return new NextResponse(null, { status: 204, headers: {
      "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Max-Age": "86400" } });
    if (req.method !== "GET" && req.method !== "OPTIONS" && path !== "/api/mobile/session" && path !== "/api/mobile/session/google" && !req.headers.get("authorization"))
      return NextResponse.json({ error: "Entre no app para continuar." }, { status: 401 });
    const headers = new Headers(req.headers);
    headers.delete("cookie");
    return NextResponse.next({ request: { headers } });
  }
  if (path.startsWith("/api/")) return;

  const area = (Object.keys(areas) as (keyof typeof areas)[]).find((p) => path.startsWith(p));
  if (!area) return;
  if (!req.auth) return NextResponse.redirect(new URL("/login", req.url));
  const needed = areas[area];
  if (role === needed) return;
  // admin vendo como candidato/empresa entra na área correspondente
  if (needed !== "ADMIN" && mode === previewArea[needed]) return;
  return NextResponse.redirect(new URL("/", req.url));
});

export const config = { matcher: ["/candidate/:path*", "/company/:path*", "/admin/:path*", "/api/:path*"] };
