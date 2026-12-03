import { NextResponse } from "next/server";
import { auth, signIn } from "@/lib/auth";
import { signAppCode } from "@/lib/mobile-token";
import { googleEnabled } from "@/modules/google-login";

// "Entrar com o Google" no app: o app abre esta página no navegador seguro do sistema.
// 1ª passada: manda para o Google. 2ª (fresh=1, já com sessão): gera um código curto preso ao
// desafio do app, apaga a sessão do site nesse navegador (o app tem login próprio) e volta ao app.
export const dynamic = "force-dynamic";

const APP_REDIRECT = /^(nautiwork|exp|exps):\/\/[\w.:\-/@]*$/;
const SESSION_COOKIES = ["authjs.session-token", "__Secure-authjs.session-token"];

export async function GET(req: Request) {
  const url = new URL(req.url);
  const redirect = url.searchParams.get("redirect") ?? "";
  const ch = url.searchParams.get("ch") ?? "";
  if (!APP_REDIRECT.test(redirect) || !/^[A-Za-z0-9_-]{43}$/.test(ch)) return new NextResponse("Endereço inválido.", { status: 400 });
  const back = (q: string) => NextResponse.redirect(`${redirect}${redirect.includes("?") ? "&" : "?"}${q}`);
  if (!googleEnabled()) return back("erro=indisponivel");

  const session = await auth();
  if (url.searchParams.get("fresh") !== "1" || !session?.user?.id) {
    const again = new URLSearchParams({ redirect, ch, fresh: "1" });
    return signIn("google", { redirectTo: `/app-login/google?${again}` });
  }
  const code = await signAppCode(session.user.id, session.user.sv ?? 0, ch);
  const res = back(`code=${encodeURIComponent(code)}`);
  for (const name of SESSION_COOKIES) for (const n of [name, `${name}.0`, `${name}.1`]) res.cookies.set(n, "", { maxAge: 0, path: "/" });
  return res;
}
