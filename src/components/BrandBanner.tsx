import { SLOGAN } from "@/lib/brand";

/**
 * Arte oficial da marca (logo, nome e slogan sobre ondas), no topo da página inicial.
 * Recortada em faixa (1480 × 780 da original) e servida em WebP em dois tamanhos.
 * Fica num cartão com borda e sombra para funcionar no tema claro e no escuro.
 */
export function BrandBanner({ className = "" }: { className?: string }) {
  return (
    <figure className={`brand-banner ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- o otimizador de imagens está desligado; os dois tamanhos já vêm prontos */}
      <img
        src="/brand/nautiwork-banner-1440.webp"
        srcSet="/brand/nautiwork-banner-720.webp 720w, /brand/nautiwork-banner-1440.webp 1440w"
        sizes="(min-width: 640px) 600px, calc(100vw - 32px)"
        width={1440} height={759}
        alt={`Nautiwork. ${SLOGAN}`}
        fetchPriority="high"
        decoding="async"
        className="block h-auto w-full"
      />
    </figure>
  );
}
