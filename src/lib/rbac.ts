import { cache } from "react";
import { cookies, headers } from "next/headers";
import { readMobileToken } from "./mobile-token";
import { redirect } from "next/navigation";
import { VIEW_COOKIE, parseViewMode, viewModeRole } from "./view-mode";
import { auth } from "./auth";
import { db } from "./db";
import { HttpError } from "./errors";

type Role = "CANDIDATE" | "COMPANY" | "ADMIN";

/**
 * Confere no banco se a sessão ainda vale: conta ativa e mesma versão de sessão.
 * A versão sobe quando a senha é trocada ou redefinida, o que derruba sessões antigas.
 */
const userSelect = { id: true, name: true, email: true, role: true, active: true, emperor: true, sessionVersion: true, emailVerified: true,
  emailNotifications: true, image: { select: { updatedAt: true } } } as const;

/** Quem está de fato logado, sem considerar o modo de visualização. Uma consulta por requisição. */
export const realUser = cache(async () => {
  // app de celular: token no cabeçalho Authorization (o site usa o cookie de sessão)
  const bearer = (await headers()).get("authorization");
  const who = bearer ? await readMobileToken(bearer) : await auth().then((s) => (s?.user ? { userId: s.user.id, sv: s.user.sv ?? 0 } : null));
  if (!who) return null;
  const user = await db.user.findUnique({ where: { id: who.userId }, select: userSelect });
  if (!user?.active || user.sessionVersion !== who.sv) return null;
  return user;
});

/**
 * Modo de visualização ativo. Só vale para admin: o cookie de qualquer outra pessoa é ignorado,
 * então ninguém ganha acesso por ele (o admin só pode "descer" para uma visão com menos poder).
 */
export const viewMode = cache(async () => {
  // sem o cookie (o caso de quase todo mundo), nenhuma consulta ao banco
  const mode = parseViewMode((await cookies()).get(VIEW_COOKIE)?.value);
  if (mode && (await headers()).get("authorization")) return null; // o app não tem modo de visualização
  if (!mode) return null;
  const real = await realUser();
  return real?.role === "ADMIN" ? mode : null;
});

/**
 * Usuário que as telas devem considerar. Em modo de visualização, o admin aparece como
 * visitante (null) ou com a própria conta no papel de candidato ou de empresa.
 */
export const currentUser = cache(async () => {
  const real = await realUser();
  const mode = await viewMode();
  if (!mode) return real;
  if (mode === "visitor") return null;
  // a própria conta do admin, no papel da visão: o perfil de candidato ou de empresa é dele
  return real ? { ...real, role: viewModeRole[mode] } : null;
});

/** Para Route Handlers: lança 401/403. */
export async function requireRole(...roles: Role[]) {
  const user = await currentUser();
  if (!user) throw new HttpError(401, "Faça login para continuar.");
  if (!roles.includes(user.role)) throw new HttpError(403, "Você não tem permissão para esta ação.");
  return { userId: user.id, role: user.role };
}

/** Para páginas (server components): redireciona em vez de lançar. */
export async function requirePageRole(role: Role) {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.role !== role) redirect("/");
  return user;
}

/** Para páginas abertas a qualquer pessoa logada (ex.: suporte). */
export async function requirePageUser() {
  const user = await currentUser();
  if (!user) redirect("/login");
  return user;
}
