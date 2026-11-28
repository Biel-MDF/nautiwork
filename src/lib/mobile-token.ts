// Login do app de celular (loja). O app não guarda cookies como o navegador: recebe um token
// assinado e o envia em "Authorization: Bearer". O token leva a versão de sessão da conta, então
// trocar ou redefinir a senha derruba o app também, como no site.
import { SignJWT, jwtVerify } from "jose";

const ISSUER = "nautiwork";
const AUDIENCE = "nautiwork-app";
export const MOBILE_TOKEN_DAYS = 30;

async function key() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET ausente");
  // chave própria do app, derivada do segredo: um token do app nunca vale como sessão do site
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`nautiwork-app:${secret}`));
  return new Uint8Array(digest);
}

export async function signMobileToken(userId: string, sessionVersion: number) {
  return new SignJWT({ sv: sessionVersion }).setProtectedHeader({ alg: "HS256" }).setSubject(userId)
    .setIssuer(ISSUER).setAudience(AUDIENCE).setIssuedAt().setExpirationTime(`${MOBILE_TOKEN_DAYS}d`).sign(await key());
}

/** Lê "Bearer <token>". Devolve null para qualquer coisa inválida ou vencida. */
export async function readMobileToken(header: string | null): Promise<{ userId: string; sv: number } | null> {
  const m = header?.match(/^Bearer\s+(\S+)$/i);
  if (!m) return null;
  try {
    const { payload } = await jwtVerify(m[1], await key(), { issuer: ISSUER, audience: AUDIENCE, algorithms: ["HS256"] });
    return typeof payload.sub === "string" ? { userId: payload.sub, sv: Number(payload.sv ?? 0) } : null;
  } catch { return null; }
}
