import { db } from "@/lib/db";
import { requirePageRole } from "@/lib/rbac";
import { Shell } from "@/components/Shell";
import { ProfileForm } from "@/components/forms";
import { ContactForm } from "@/components/differentials";
import Link from "next/link";

export const dynamic = "force-dynamic";
export default async function ProfilePage() {
  const user = await requirePageRole("CANDIDATE");
  const p = await db.candidateProfile.findUnique({ where: { userId: user.id }, include: { skills: { include: { skill: true } } } });
  return (
    <Shell role="CANDIDATE" title="Meu perfil">
      <p className="mb-6 text-sm text-abyss/75">Tem o currículo em PDF ou no papel?{" "}
        <Link href="/candidate/resume#resume-import-title" className="font-semibold text-tide hover:underline">Preencha o perfil a partir dele</Link>: você revisa tudo antes de salvar.</p>
      <ProfileForm initial={{ headline: p?.headline ?? "", about: p?.about ?? "", location: p?.location ?? "", interestArea: p?.interestArea ?? "",
        workMode: p?.workMode ?? "", objective: p?.objective ?? "", yearsExperience: p?.yearsExperience ?? 0, skills: p?.skills.map((s) => s.skill.name).join(", ") ?? "" }} />
      <div className="mt-6"><ContactForm initial={{ postalCode: p?.postalCode ?? "", whatsapp: p?.whatsapp ?? "", whatsappOptIn: p?.whatsappOptIn ?? false }} /></div>
    </Shell>
  );
}
