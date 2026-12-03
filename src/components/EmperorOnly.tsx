"use client";
import { useMe } from "@/lib/me";

/** Mostra o conteúdo só quando quem navega é o Imperador (paletas, editor de tema). */
export function EmperorOnly({ children }: { children: React.ReactNode }) {
  return useMe()?.user?.emperor ? <>{children}</> : null;
}
