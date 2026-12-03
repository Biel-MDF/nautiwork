import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { AppearancePanel, ThemeEditor } from "@/components/ThemePicker";
import { EmperorOnly } from "@/components/EmperorOnly";

export const metadata: Metadata = {
  title: "Aparência — Nautiwork",
  description: "Escolha o modo claro, escuro ou o do sistema e as opções de interface.",
  robots: { index: false },
};

export default function Aparencia() {
  return (
    <>
      <PageHeader title="Aparência" description="Escolha o modo claro, escuro ou o do sistema e as opções de interface. A escolha fica salva neste aparelho." />
      <main className="mx-auto max-w-6xl space-y-14 px-4 py-10">
        <section aria-labelledby="prontos" className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <div>
            <h2 id="prontos" className="text-2xl font-semibold">Modo e interface</h2>
            <p className="mt-2 text-sm leading-relaxed text-abyss/70">No modo Sistema, o site acompanha o claro ou escuro do seu aparelho.</p>
          </div>
          <div className="card"><AppearancePanel editorLink={false} /></div>
        </section>
        <EmperorOnly>
        <section id="meu-tema" aria-labelledby="meu" className="scroll-mt-24 space-y-5">
          <div className="max-w-[64ch]">
            <h2 id="meu" className="text-2xl font-semibold">Criar meu tema</h2>
            <p className="mt-2 text-sm leading-relaxed text-abyss/70">Cada linha da tabela é uma parte do site; cada coluna, uma das paletas. Escolha uma cor por linha. O site muda na hora, e a prévia mostra o resultado no modo atual.</p>
          </div>
          <ThemeEditor />
        </section>
        </EmperorOnly>
      </main>
    </>
  );
}
