import { SLOGAN } from "@/lib/brand";

/** Slogan da marca, como na arte oficial: itálico, com "possibilidades" em destaque. */
export function Slogan({ className = "" }: { className?: string }) {
  const [start, last] = [SLOGAN.slice(0, SLOGAN.lastIndexOf(" ") + 1), SLOGAN.slice(SLOGAN.lastIndexOf(" ") + 1)];
  return <p className={`slogan ${className}`}>{start}<strong>{last}</strong></p>;
}
