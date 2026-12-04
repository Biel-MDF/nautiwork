"use client";
// Barra de abas inferior do celular, como num app nativo: as cinco áreas principais ao alcance
// do polegar. Some no computador (sm:) e enquanto o teclado está aberto, para não cobrir campos.
import Link from "next/link";
import { useSitePath } from "@/lib/use-site-path";
import { useEffect, useState } from "react";
import { useMe } from "@/lib/me";

const panel = { CANDIDATE: "/candidate/dashboard", COMPANY: "/company/dashboard", ADMIN: "/admin/dashboard" } as const;

const I = {
  home: <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />,
  jobs: <><rect x="3.5" y="7.5" width="17" height="12" rx="2" /><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 12.5h17" /></>,
  companies: <><path d="M4 20V6.5a1 1 0 0 1 .7-1l7-2.3a1 1 0 0 1 1.3 1V20M13 9.5h6a1 1 0 0 1 1 1V20M2.5 20h19" /><path d="M7.5 9h2M7.5 12.5h2M7.5 16h2M16 13h1M16 16.5h1" /></>,
  market: <path d="M4 19.5h16M6.5 16V11M11 16V7M15.5 16v-6M20 16V5" />,
  panel: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="4.5" rx="1.5" /><rect x="13.5" y="11" width="7" height="9.5" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /></>,
  login: <><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" /><path d="M10 8l4 4-4 4M14 12H4" /></>,
};

function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const check = () => setOpen(vv.height < window.innerHeight * 0.72);
    vv.addEventListener("resize", check);
    return () => vv.removeEventListener("resize", check);
  }, []);
  return open;
}

export function BottomNav() {
  const path = useSitePath();
  const me = useMe();
  const keyboard = useKeyboardOpen();
  const user = me?.user;
  const unread = me?.unread ?? 0;

  const items = [
    { href: "/", label: "Início", icon: I.home, on: path === "/" || path === "/visitante" },
    { href: "/jobs", label: "Vagas", icon: I.jobs, on: path.startsWith("/jobs") },
    { href: "/companies", label: "Empresas", icon: I.companies, on: path.startsWith("/companies") },
    { href: "/mercado", label: "Mercado", icon: I.market, on: path.startsWith("/mercado") },
    user
      ? { href: panel[user.role], label: user.emperor ? "Imperador" : "Painel", icon: I.panel, on: /^\/(candidate|company|admin)(\/|$)/.test(path), badge: unread }
      : { href: "/login", label: "Entrar", icon: I.login, on: path.startsWith("/login") || path.startsWith("/register") },
  ];

  if (keyboard) return null;
  return (
    <nav aria-label="Atalhos do app"
      className="bottom-nav fixed inset-x-0 bottom-0 z-40 border-t border-mist/70 bg-fossa/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg sm:hidden">
      <ul className="mx-auto grid h-16 max-w-md grid-cols-5">
        {items.map((it) => (
          <li key={it.label}>
            <Link href={it.href} prefetch aria-current={it.on ? "page" : undefined}
              className={`relative flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors active:scale-95 motion-safe:transition-transform
                ${it.on ? "text-tide" : "text-abyss/65"}`}>
              <span className={`relative flex h-7 w-12 items-center justify-center rounded-full transition-colors ${it.on ? "bg-tide/15" : ""}`}>
                <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth={it.on ? 2 : 1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{it.icon}</svg>
                {"badge" in it && it.badge ? (
                  <span className="absolute -top-0.5 right-1.5 min-w-[16px] rounded-full bg-coral px-1 text-center text-[10px] font-semibold leading-4 text-fossa">
                    {it.badge > 9 ? "9+" : it.badge}<span className="sr-only"> avisos novos</span>
                  </span>
                ) : null}
              </span>
              {it.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
