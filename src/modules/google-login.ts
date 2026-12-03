// Entrar com o Google. O Google confirma o e-mail; com ele, achamos a conta do Nautiwork:
// se existe, entra nela (e o e-mail passa a contar como confirmado); se não existe, cria uma
// conta de candidato (empresas se cadastram pelo formulário, por causa do CNPJ).
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { TERMS_VERSION } from "@/lib/legal";
import { invalidatePublic } from "@/lib/cache";

export const googleEnabled = () => !!(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);

export async function googleUser(rawEmail: string, name: string | null) {
  const email = rawEmail.trim().toLowerCase();
  const found = await db.user.findUnique({ where: { email }, select: { id: true, active: true, emailVerified: true } });
  if (found) {
    if (!found.emailVerified) await db.user.update({ where: { id: found.id }, data: { emailVerified: new Date() } });
    return found;
  }
  // senha aleatória que ninguém conhece: a pessoa entra pelo Google ou cria uma senha em "Esqueci a senha"
  const random = crypto.getRandomValues(new Uint8Array(32));
  const passwordHash = await bcrypt.hash(Buffer.from(random).toString("base64"), 12);
  const user = await db.user.create({
    data: {
      email, name: (name?.trim() || email.split("@")[0]).slice(0, 80), passwordHash, role: "CANDIDATE",
      emailVerified: new Date(), termsAcceptedAt: new Date(), termsVersion: TERMS_VERSION, candidate: { create: {} },
    },
    select: { id: true, active: true },
  });
  invalidatePublic();
  return user;
}
