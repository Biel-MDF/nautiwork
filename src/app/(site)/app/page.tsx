import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { InstallApp } from "@/components/InstallApp";

export const metadata: Metadata = {
  title: "Nautiwork no celular — instale o app",
  description: "Instale o Nautiwork no Android ou no iPhone: ícone na tela inicial, tela cheia, barra de abas e avisos de cada candidatura.",
  alternates: { canonical: "/app" },
};

const features = [
  ["Abre como app", "Ícone na tela inicial, tela de abertura e tela cheia, sem a barra do navegador."],
  ["Tudo ao alcance do polegar", "Início, Vagas, Empresas, Mercado e o seu painel na barra de baixo."],
  ["Avisos da candidatura", "O sino mostra cada mudança de etapa e leva direto à página certa."],
  ["Mesma conta do site", "O que você faz no celular aparece no computador, e o contrário também."],
  ["Leve e sempre atualizado", "Ocupa quase nada. Quando sai versão nova, o app avisa e atualiza com um toque."],
  ["Seus dados ficam no servidor", "Nada pessoal é guardado no aparelho. Sem internet, o app avisa em vez de quebrar."],
] as const;

export default function AppPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:py-12">
      <div className="grid items-center gap-10 md:grid-cols-[1fr_300px]">
        <div>
          <h1 className="font-display text-3xl font-semibold leading-tight sm:text-4xl">O Nautiwork no seu celular</h1>
          <p className="mt-3 max-w-[56ch] text-abyss/80">Instale em segundos, sem loja de aplicativos. Abre em tela cheia, com barra de abas e os avisos de cada candidatura.</p>
          {/* dentro do app não faz sentido oferecer a instalação */}
          <p className="only-in-app card mt-6">Você já está usando o app do Nautiwork neste aparelho.</p>
          <section className="hide-in-app card mt-6" aria-labelledby="instalar">
            <h2 id="instalar" className="mb-3 font-display text-lg font-semibold">Instalar neste aparelho</h2>
            <InstallApp variant="full" />
          </section>
          <p className="hide-in-app mt-4 text-sm text-abyss/70">Está no computador? Aponte a câmera do celular para o <Link href="/qr" className="font-medium text-tide hover:underline">QR code do site</Link> e instale por lá.</p>
        </div>
        {/* moldura de celular com a tela real do app */}
        <div className="mx-auto w-[260px] rounded-[2.6rem] border border-mist bg-casco p-2.5 shadow-[0_30px_80px_-20px_rgb(0_0_0/var(--shade-a))] sm:w-[300px]">
          <Image src="/screens/vagas.png" alt="Tela de vagas do app, com a barra de abas embaixo" width={780} height={1688} priority
            className="h-auto w-full rounded-[2.1rem]" sizes="300px" />
        </div>
      </div>
      <ul className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{features.map(([t, d]) => (
        <li key={t} className="card"><h3 className="font-semibold">{t}</h3><p className="mt-1 text-sm text-abyss/75">{d}</p></li>))}</ul>
    </main>
  );
}
