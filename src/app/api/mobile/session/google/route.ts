import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { handle, HttpError } from "@/lib/errors";
import { rateLimit } from "@/lib/rate-limit";
import { MOBILE_TOKEN_DAYS, readAppCode, signMobileToken } from "@/lib/mobile-token";

const schema = z.object({ code: z.string().min(20).max(2000), verifier: z.string().regex(/^[A-Za-z0-9_-]{43,128}$/) });

/** Troca o código do "Entrar com o Google" pelo token do app. Cada código vale uma vez, por 2 minutos. */
export const POST = handle(async (req: Request) => {
  const { code, verifier } = schema.parse(await req.json());
  const c = await readAppCode(code, verifier);
  if (!c) throw new HttpError(401, "O login com o Google expirou. Tente de novo.");
  if (!(await rateLimit(`app-code:${c.jti}`, 1, 5 * 60_000))) throw new HttpError(401, "Este login já foi usado. Tente de novo.");
  const user = await db.user.findUnique({ where: { id: c.userId }, select: { active: true, sessionVersion: true } });
  if (!user?.active || user.sessionVersion !== c.sv) throw new HttpError(401, "O login com o Google expirou. Tente de novo.");
  const token = await signMobileToken(c.userId, user.sessionVersion);
  return NextResponse.json({ token, expiresInDays: MOBILE_TOKEN_DAYS }, { headers: { "cache-control": "no-store" } });
});
