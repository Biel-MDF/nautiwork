import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import authConfig from "./auth.config";
import { db } from "./db";
import { loginSchema } from "./validators";
import { rateLimit } from "./rate-limit";
import { cookies } from "next/headers";
import { VIEW_COOKIE } from "./view-mode";
import { googleEnabled, googleUser } from "@/modules/google-login";

// Todo login e logout começa sem modo de visualização: o admin sempre volta à visão de admin.
async function clearViewMode() {
  try { (await cookies()).delete(VIEW_COOKIE); } catch { /* fora de uma requisição: nada a limpar */ }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  events: { signIn: clearViewMode, signOut: clearViewMode },
  callbacks: {
    ...authConfig.callbacks,
    // Google: só e-mail confirmado pelo Google; liga à conta com o mesmo e-mail ou cria uma de candidato.
    async signIn({ account, profile }) {
      if (account?.provider !== "google") return true;
      if (!profile?.email || profile.email_verified !== true) return "/login?erro=google-email";
      const u = await googleUser(profile.email, profile.name ?? null);
      return u.active ? true : "/login?erro=desativada";
    },
    async jwt(params) {
      // no Google, o "user" que chega é o perfil do Google: troca pela conta do Nautiwork
      if (params.account?.provider === "google" && params.profile?.email) {
        const u = await db.user.findUnique({ where: { email: params.profile.email.trim().toLowerCase() } });
        if (u) params.user = { id: u.id, name: u.name, email: u.email, role: u.role, sessionVersion: u.sessionVersion } as typeof params.user;
      }
      return authConfig.callbacks.jwt(params);
    },
  },
  providers: [
    Credentials({
      async authorize(raw) {
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) return null;
        if (!(await rateLimit(`login:${parsed.data.email}`, 8))) return null;
        const user = await db.user.findUnique({ where: { email: parsed.data.email } });
        if (!user || !user.active) return null;
        const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
        return ok ? { id: user.id, name: user.name, email: user.email, role: user.role, sessionVersion: user.sessionVersion } : null;
      },
    }),
    // Ligado só quando AUTH_GOOGLE_ID e AUTH_GOOGLE_SECRET estão configurados (variáveis da Vercel).
    ...(googleEnabled() ? [Google({ authorization: { params: { prompt: "select_account" } } })] : []),
  ],
});
