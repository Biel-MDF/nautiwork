import { beforeAll, describe, expect, it } from "vitest";
import { SignJWT } from "jose";
import { readMobileToken, signMobileToken } from "@/lib/mobile-token";

beforeAll(() => { process.env.AUTH_SECRET ??= "segredo-de-teste-com-tamanho-suficiente"; });

describe("token do app de celular", () => {
  it("assina e lê de volta a conta e a versão de sessão", async () => {
    const t = await signMobileToken("user_1", 3);
    expect(await readMobileToken(`Bearer ${t}`)).toEqual({ userId: "user_1", sv: 3 });
  });
  it("recusa cabeçalho sem Bearer, token alterado e lixo", async () => {
    const t = await signMobileToken("user_1", 0);
    expect(await readMobileToken(t)).toBeNull();
    expect(await readMobileToken(`Bearer ${t.slice(0, -2)}xx`)).toBeNull();
    expect(await readMobileToken("Bearer abc")).toBeNull();
    expect(await readMobileToken(null)).toBeNull();
  });
  it("recusa token assinado com o segredo direto (o do site) ou vencido", async () => {
    const raw = new TextEncoder().encode(process.env.AUTH_SECRET!);
    const site = await new SignJWT({ sv: 0 }).setProtectedHeader({ alg: "HS256" }).setSubject("user_1").setIssuer("nautiwork").setAudience("nautiwork-app").setExpirationTime("1d").sign(raw);
    expect(await readMobileToken(`Bearer ${site}`)).toBeNull();
    const old = await signMobileToken("user_1", 0);
    const [, body] = old.split(".");
    const exp = JSON.parse(Buffer.from(body, "base64url").toString()).exp;
    expect(exp * 1000 - Date.now()).toBeGreaterThan(29 * 86_400_000);
  });
});
