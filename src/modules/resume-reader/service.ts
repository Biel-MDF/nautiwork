// Fluxo do "Ler meu currículo": (1) lê o arquivo e devolve só o que falta no perfil;
// (2) a pessoa marca o que quer e confirma; (3) só então gravamos, sem sobrescrever nada
// que já estava preenchido. Usado pelo site e pelo app.
import { z } from "zod";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/errors";
import { rateLimit } from "@/lib/rate-limit";
import { educationSchema, experienceSchema } from "@/lib/validators";
import { connectSkills } from "../skills";
import { normText } from "../market/areas";
import { extractResumeText } from "./extract";
import { parseResumeText, type ResumeDraft } from "./parse";

type Current = {
  headline: string | null; about: string | null; objective: string | null; location: string | null; linkedinUrl: string | null;
  yearsExperience: number; skills: string[]; experiences: { company: string; role: string }[]; educations: { institution: string; course: string }[];
};

const empty = (v: string | null | undefined) => !v || !v.trim();
const key = (...parts: string[]) => parts.map((p) => normText(p).replace(/[^a-z0-9]+/g, "")).join("|");

/** Do que foi lido, fica só o que o perfil ainda não tem. */
export function missingOnly(draft: ResumeDraft, cur: Current): ResumeDraft {
  const haveSkills = new Set(cur.skills.map((s) => normText(s)));
  const haveExp = new Set(cur.experiences.map((e) => key(e.company, e.role)));
  const haveEdu = new Set(cur.educations.map((e) => key(e.institution, e.course)));
  return {
    headline: empty(cur.headline) ? draft.headline : null,
    about: empty(cur.about) ? draft.about : null,
    objective: empty(cur.objective) ? draft.objective : null,
    location: empty(cur.location) ? draft.location : null,
    linkedinUrl: empty(cur.linkedinUrl) ? draft.linkedinUrl : null,
    yearsExperience: cur.yearsExperience === 0 && draft.yearsExperience ? draft.yearsExperience : null,
    skills: draft.skills.filter((s) => !haveSkills.has(normText(s))).slice(0, Math.max(0, 30 - cur.skills.length)),
    experiences: draft.experiences.filter((e) => !haveExp.has(key(e.company, e.role))),
    educations: draft.educations.filter((e) => !haveEdu.has(key(e.institution, e.course))),
  };
}

export const countDraft = (d: ResumeDraft) =>
  ["headline", "about", "objective", "location", "linkedinUrl", "yearsExperience"].filter((k) => d[k as keyof ResumeDraft] !== null).length
  + d.skills.length + d.experiences.length + d.educations.length;

async function currentOf(userId: string): Promise<Current & { id: string }> {
  const p = await db.candidateProfile.findUnique({ where: { userId }, include: {
    skills: { include: { skill: { select: { name: true } } } },
    experiences: { select: { company: true, role: true } }, educations: { select: { institution: true, course: true } } } });
  if (!p) throw new HttpError(400, "Perfil de candidato não encontrado.");
  return { id: p.id, headline: p.headline, about: p.about, objective: p.objective, location: p.location, linkedinUrl: p.linkedinUrl,
    yearsExperience: p.yearsExperience, skills: p.skills.map((s) => s.skill.name), experiences: p.experiences, educations: p.educations };
}

/** Lê o arquivo e devolve o que falta no perfil. Não grava nada. */
export async function readResume(userId: string, file: unknown) {
  if (!(file instanceof File)) throw new HttpError(400, "Envie o arquivo do currículo.");
  if (!(await rateLimit(`resume-read:${userId}`, 10, 10 * 60_000))) throw new HttpError(429, "Muitas leituras seguidas. Espere alguns minutos.");
  const text = await extractResumeText(file);
  const known = (await db.skill.findMany({ select: { name: true }, take: 2000 })).map((s) => s.name);
  const found = parseResumeText(text, known);
  const missing = missingOnly(found, await currentOf(userId));
  return { found: countDraft(found), missing: countDraft(missing), draft: missing };
}

const nullableText = (max: number) => z.string().trim().min(1).max(max).nullish();
const applySchema = z.object({
  headline: nullableText(120),
  about: nullableText(2000),
  objective: nullableText(500),
  location: nullableText(100),
  linkedinUrl: z.string().trim().regex(/^https:\/\/www\.linkedin\.com\/in\/[A-Za-z0-9_-]{3,100}$/, "Endereço do LinkedIn inválido").nullish(),
  yearsExperience: z.coerce.number().int().min(1).max(60).nullish(),
  skills: z.array(z.string().trim().min(1).max(40)).max(30).default([]),
  // a descrição lida pode vir vazia (null); o formulário normal espera "ausente"
  experiences: z.array(z.preprocess((v) => (v && typeof v === "object" && (v as { description?: unknown }).description === null
    ? { ...v, description: undefined } : v), experienceSchema)).max(10).default([]),
  educations: z.array(educationSchema).max(10).default([]),
});

/** Grava só o que a pessoa marcou. Campos já preenchidos no perfil nunca são trocados. */
export async function applyResume(userId: string, raw: unknown) {
  const sel = applySchema.parse(raw);
  const cur = await currentOf(userId);
  const data: Record<string, string | number> = {};
  for (const k of ["headline", "about", "objective", "location", "linkedinUrl"] as const) {
    const v = sel[k];
    if (v && empty(cur[k])) data[k] = v;
  }
  if (sel.yearsExperience && cur.yearsExperience === 0) data.yearsExperience = sel.yearsExperience;
  const haveSkills = new Set(cur.skills.map((s) => normText(s)));
  const newSkills = [...new Map(sel.skills.filter((s) => !haveSkills.has(normText(s))).map((s) => [normText(s), s])).values()]
    .slice(0, Math.max(0, 30 - cur.skills.length));
  if (cur.experiences.length + sel.experiences.length > 30) throw new HttpError(422, "Limite de 30 experiências atingido.");
  if (cur.educations.length + sel.educations.length > 20) throw new HttpError(422, "Limite de 20 formações atingido.");

  await db.$transaction(async (tx) => {
    if (Object.keys(data).length) await tx.candidateProfile.update({ where: { id: cur.id }, data });
    if (newSkills.length) {
      // reaproveita a grafia já usada na plataforma ("react" vira "React")
      const existing = await tx.skill.findMany({ where: { name: { in: newSkills, mode: "insensitive" } }, select: { name: true } });
      const names = newSkills.map((s) => existing.find((e) => normText(e.name) === normText(s))?.name ?? s);
      for (const link of await connectSkills(tx, names))
        await tx.candidateSkill.upsert({ where: { candidateId_skillId: { candidateId: cur.id, skillId: link.skill.connect.id } },
          create: { candidateId: cur.id, skillId: link.skill.connect.id }, update: {} });
    }
    if (sel.experiences.length) await tx.experience.createMany({ data: sel.experiences.map((e) => ({ ...e, endDate: e.endDate ?? null, candidateId: cur.id })) });
    if (sel.educations.length) await tx.education.createMany({ data: sel.educations.map((e) => ({ ...e, endYear: e.endYear ?? null, candidateId: cur.id })) });
  });
  return { saved: Object.keys(data).length + newSkills.length + sel.experiences.length + sel.educations.length };
}
