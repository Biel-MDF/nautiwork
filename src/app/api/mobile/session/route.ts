import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { handle, HttpError } from "@/lib/errors";
import { loginSchema } from "@/lib/validators";
import { rateLimit } from "@/lib/rate-limit";
import { MOBILE_TOKEN_DAYS, signMobileToken } from "@/lib/mobile-token";

const WRONG = "E-mail ou senha incorretos.";
let dummy: string | undefined; // hash de mentira, para comparar mesmo quando a conta não existe

function clientIp(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

/** Login do app de celular: devolve o token que o app guarda no armazenamento seguro do aparelho. */
export const POST = handle(async (req: Request) => {
  const { email, password } = loginSchema.parse(await req.json());
  if (!(await rateLimit(`login:${email}`, 8)) || !(await rateLimit(`login-app-ip:${clientIp(req)}`, 30)))
    throw new HttpError(429, "Muitas tentativas. Espere um minuto e tente de novo.");
  const user = await db.user.findUnique({ where: { email }, select: { id: true, passwordHash: true, active: true, sessionVersion: true } });
  // compara mesmo sem conta, para o tempo de resposta não revelar quais e-mails existem
  const ok = await bcrypt.compare(password, user?.passwordHash ?? (dummy ??= await bcrypt.hash("nautiwork", 10)));
  if (!user || !user.active || !ok) throw new HttpError(401, WRONG);
  const token = await signMobileToken(user.id, user.sessionVersion);
  return NextResponse.json({ token, expiresInDays: MOBILE_TOKEN_DAYS }, { headers: { "cache-control": "no-store" } });
});
