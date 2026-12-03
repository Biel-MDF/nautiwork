/** "hoje", "ontem", "há 3 dias"… (igual ao site) */
export function timeAgo(iso: string, now = new Date()) {
  const days = Math.floor((now.getTime() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "hoje";
  if (days === 1) return "ontem";
  if (days < 7) return `há ${days} dias`;
  if (days < 30) { const w = Math.floor(days / 7); return `há ${w} ${w === 1 ? "semana" : "semanas"}`; }
  const m = Math.floor(days / 30);
  return m < 12 ? `há ${m} ${m === 1 ? "mês" : "meses"}` : "há mais de um ano";
}

/** Cor da etapa da candidatura. */
export function statusTone(status: string) {
  switch (status) {
    case "APPROVED": case "INTERVIEW": return "reef";
    case "REJECTED": return "coral";
    case "WITHDRAWN": case "SUBMITTED": return "muted";
    default: return "tide";
  }
}

/** "Resposta prevista até 17/12" (prazo padrão de 14 dias); null quando a empresa já respondeu. */
export function deadlineText(d: { due: string; state: string } | undefined) {
  if (!d || d.state === "answered") return null;
  const day = new Date(d.due).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" });
  return d.state === "late" ? { text: `Prazo vencido em ${day}: a empresa ainda não respondeu`, late: true } : { text: `Resposta prevista até ${day}`, late: false };
}
