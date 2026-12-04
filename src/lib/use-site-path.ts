"use client";
import { usePathname } from "next/navigation";

/**
 * Endereço atual como a pessoa vê. A página inicial de visitante é servida por "/" mas
 * gerada como "/visitante" (rewrite no next.config): no HTML pronto o caminho é
 * "/visitante" e no navegador é "/". Tratar os dois como "/" evita que o menu, o botão
 * Voltar e a barra de abas mudem durante a hidratação (erro #418 do React).
 */
export function useSitePath() {
  const path = usePathname();
  return path === "/visitante" ? "/" : path;
}
