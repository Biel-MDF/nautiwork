"use client";
import Link from "next/link";
import { useSitePath } from "@/lib/use-site-path";

// Abas públicas. Cada uma tem uma descrição curta (aparece como dica e é lida por leitores de tela).
export const tabs = [
  { href: "/", label: "Início", hint: "Radar de empresas contratando, vagas recentes e como funciona" },
  { href: "/jobs", label: "Vagas", hint: "Busque por cargo, cidade, modalidade, contratação e salário" },
  { href: "/companies", label: "Empresas", hint: "Quem está contratando e as vagas abertas de cada empresa" },
  { href: "/mercado", label: "Mercado", hint: "O que o mercado pede em cada área, com cargos, habilidades e fontes" },
  { href: "/manual", label: "Manual", hint: "Manual Nautiwork: tudo o que a plataforma faz, por perfil, com PDF completo" },
  { href: "/about", label: "Sobre", hint: "O projeto e como a compatibilidade é calculada" },
] as const;

export function NavTabs({ variant }: { variant: "desktop" | "mobile" }) {
  const path = useSitePath();
  const isActive = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));
  return (
    <ul className={variant === "desktop" ? "hidden items-center gap-1 sm:flex" : "flex justify-around sm:hidden"}>
      {tabs.map((t) => {
        const on = isActive(t.href);
        // no tablet o logo já leva ao início: Início só aparece em telas largas e Sobre (também no rodapé) a partir de 768px, para caber tudo
        return (
          <li key={t.href} className={variant !== "desktop" ? undefined : t.href === "/" ? "hidden lg:block" : t.href === "/about" ? "hidden md:block" : undefined}>
            <Link href={t.href} prefetch title={t.hint} aria-current={on ? "page" : undefined} aria-description={t.hint}
              className={`relative inline-flex min-h-[40px] items-center rounded-control px-2 text-sm font-medium lg:px-3 transition-colors
                ${on ? "text-abyss" : "text-abyss/70 hover:bg-casco hover:text-abyss"}
                after:absolute after:inset-x-3 after:-bottom-[7px] after:h-[2px] after:rounded-full ${on ? "after:bg-tide" : "after:bg-transparent"}`}>
              {t.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
