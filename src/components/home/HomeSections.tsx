"use client";
// Seções da página inicial com uma barra de ícones à direita: cada ícone mostra uma seção por vez,
// sem precisar rolar a página inteira. No celular, os ícones ficam numa faixa fixa logo abaixo do topo.
// Todas as seções vêm no HTML (buscadores e leitores de tela leem tudo); as outras ficam ocultas.
import { useEffect, useRef, useState } from "react";

export type HomeSection = { id: string; label: string; icon: keyof typeof ICONS; content: React.ReactNode };

const ICONS = {
  vagas: <><rect x="3.5" y="7.5" width="17" height="12" rx="2" /><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 12.5h17" /></>,
  analise: <><path d="M4 19.5h16" /><path d="M6.5 16v-4M11 16V8M15.5 16v-6M20 16V5" /></>,
  diferenciais: <path d="M12 3.5 14.6 9l5.9.6-4.4 4 1.3 5.8L12 16.4l-5.4 3 1.3-5.8-4.4-4 5.9-.6Z" />,
  explorar: <><circle cx="12" cy="12" r="8.5" /><path d="m15.5 8.5-2 5-5 2 2-5Z" /></>,
  comecar: <><circle cx="10" cy="8" r="3.5" /><path d="M3.5 19.5c.8-3.4 3.4-5.5 6.5-5.5s5.7 2.1 6.5 5.5M18 8v6M15 11h6" /></>,
  duvidas: <><circle cx="12" cy="12" r="8.5" /><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.6M12 16.8v.2" /></>,
};

export function HomeSections({ sections }: { sections: HomeSection[] }) {
  const [active, setActive] = useState(sections[0]?.id);
  const top = useRef<HTMLDivElement>(null);

  // abre direto na seção do endereço (#explorar), e acompanha voltar/avançar do navegador
  useEffect(() => {
    const fromHash = () => {
      const id = location.hash.replace("#", "").replace(/^secao-/, "");
      if (sections.some((s) => s.id === id)) setActive(id);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [sections]);

  function show(id: string) {
    setActive(id);
    history.replaceState(null, "", `#secao-${id}`);
    // se a pessoa já desceu, volta ao começo da área das seções (não ao topo da página)
    const el = top.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" });
  }

  return (
    <div ref={top} className="mx-auto grid max-w-6xl scroll-mt-20 gap-6 px-4 pt-6 lg:grid-cols-[minmax(0,1fr)_76px] lg:gap-8 lg:pt-12">
      <nav aria-label="Seções da página inicial"
        className="sticky top-[calc(64px+env(safe-area-inset-top))] z-20 -mx-4 border-b border-mist/60 bg-fossa/90 px-2 py-1.5 backdrop-blur-md lg:order-2 lg:top-24 lg:mx-0 lg:self-start lg:rounded-panel lg:border lg:bg-casco/70 lg:p-1.5">
        <ul role="tablist" aria-orientation="vertical" className="flex justify-between gap-1 lg:flex-col">
          {sections.map((s) => {
            const on = s.id === active;
            return (
              <li key={s.id} role="presentation" className="flex-1 lg:flex-none">
                <button type="button" role="tab" id={`aba-${s.id}`} aria-selected={on} aria-controls={`secao-${s.id}`} title={s.label}
                  onClick={() => show(s.id)}
                  className={`flex w-full flex-col items-center justify-center gap-1 rounded-control px-1 py-2 text-[11px] font-medium leading-tight transition-colors lg:min-h-[64px]
                    ${on ? "bg-foam text-tide shadow-[inset_0_0_0_1px_rgb(var(--c-tide)/0.4)]" : "text-abyss/65 hover:bg-foam/60 hover:text-abyss"}`}>
                  <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth={on ? 2 : 1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[s.icon]}</svg>
                  <span className="max-w-full truncate">{s.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="min-w-0 lg:order-1">
        {sections.map((s) => (
          <section key={s.id} id={`secao-${s.id}`} role="tabpanel" aria-labelledby={`aba-${s.id}`} hidden={s.id !== active}
            className="motion-safe:animate-menu">
            {s.content}
          </section>
        ))}
      </div>
    </div>
  );
}
