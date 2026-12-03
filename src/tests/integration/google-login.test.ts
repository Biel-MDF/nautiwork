import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { googleUser } from "@/modules/google-login";

const stamp = Date.now().toString(36);
afterAll(async () => {
  await db.user.deleteMany({ where: { email: { contains: `google-${stamp}` } } });
  await db.$disconnect();
});

describe("entrar com o Google", () => {
  it("cria conta de candidato confirmada, com aceite dos termos", async () => {
    const email = `Nova.Google-${stamp}@Test.Local`;
    const u = await googleUser(email, "Pessoa do Google");
    const saved = await db.user.findUnique({ where: { id: u.id }, include: { candidate: true } });
    expect(saved?.email).toBe(email.toLowerCase());
    expect(saved?.role).toBe("CANDIDATE");
    expect(saved?.emailVerified).toBeTruthy();
    expect(saved?.termsAcceptedAt).toBeTruthy();
    expect(saved?.candidate).toBeTruthy();
  });

  it("liga à conta que já existe e confirma o e-mail, sem criar outra", async () => {
    const email = `existe-google-${stamp}@test.local`;
    const before = await db.user.create({ data: { name: "Empresa", email, role: "COMPANY", passwordHash: "x", company: { create: { name: "Empresa" } } } });
    const u = await googleUser(email.toUpperCase(), "Outro nome");
    expect(u.id).toBe(before.id);
    const after = await db.user.findUnique({ where: { id: before.id } });
    expect(after?.role).toBe("COMPANY");
    expect(after?.name).toBe("Empresa");
    expect(after?.emailVerified).toBeTruthy();
    expect(await db.user.count({ where: { email } })).toBe(1);
  });

  it("conta desativada continua bloqueada", async () => {
    const email = `off-google-${stamp}@test.local`;
    await db.user.create({ data: { name: "Off", email, role: "CANDIDATE", passwordHash: "x", active: false } });
    expect((await googleUser(email, null)).active).toBe(false);
  });
});
