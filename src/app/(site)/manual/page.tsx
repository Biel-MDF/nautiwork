import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { ManualSections } from "@/components/ManualBody";
import { MANUAL_EDITION, MANUAL_PDF, MANUAL_TITLE, usageSections } from "@/content/manual";

export const metadata: Metadata = {
  title: `${MANUAL_TITLE} — Nautiwork`,
  description: "Tudo o que o Nautiwork faz, por perfil: visitante, candidato, empresa e administração. Baixe a versão completa em PDF, com a especificação técnica.",
  alternates: { canonical: "/manual" },
};

export default function ManualPage() {
  const sections = usageSections();
  return (
    <>
      <PageHeader title={MANUAL_TITLE} description="O que a plataforma faz e como usar cada parte, para candidatos, empresas e administração.">
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <a href={MANUAL_PDF} download className="btn-primary">Baixar PDF completo</a>
          <span className="text-sm text-abyss/65">{MANUAL_EDITION}. O PDF inclui a especificação técnica.</span>
        </div>
      </PageHeader>
      <main className="mx-auto grid max-w-6xl gap-10 px-4 py-8 md:py-12 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav aria-label="Seções do manual" className="lg:sticky lg:top-24 lg:self-start">
          <p className="mb-2 text-sm font-semibold">Neste manual</p>
          <ol className="grid gap-1 text-sm sm:grid-cols-2 lg:grid-cols-1">
            {sections.map((s, i) => (
              <li key={s.id}><a href={`#${s.id}`} className="block rounded-control px-2 py-1.5 text-abyss/80 hover:bg-foam hover:text-abyss">{i + 1}. {s.title}</a></li>
            ))}
          </ol>
          <p className="mt-4 px-2 text-sm text-abyss/65">Para abrir no celular: <Link href="/qr" className="text-tide hover:underline">QR code do site</Link>.</p>
        </nav>
        <div className="min-w-0 space-y-8">
          <ManualSections sections={sections} />
        </div>
      </main>
    </>
  );
}
