import { responseDeadline, RESPONSE_DEADLINE_DAYS } from "@/modules/hiring";

const fmt = (d: Date) => d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" });

/** "Resposta prevista até 17/12", ou o aviso de prazo vencido. Some quando a empresa já respondeu. */
export function ResponseDeadline({ createdAt, status, side = "candidate" }: { createdAt: Date; status: string; side?: "candidate" | "company" }) {
  const d = responseDeadline(createdAt, status);
  if (d.state === "answered") return null;
  const title = `Prazo padrão: a empresa tem ${RESPONSE_DEADLINE_DAYS} dias para dar a primeira resposta`;
  if (d.state === "late")
    return <span className="chip border-coral/40 text-coral" title={title}>{side === "company" ? `Prazo vencido em ${fmt(d.due)}` : `Prazo vencido em ${fmt(d.due)}: a empresa ainda não respondeu`}</span>;
  return <span className="chip border-tide/40 text-tide" title={title}>{side === "company" ? `Responder até ${fmt(d.due)}` : `Resposta prevista até ${fmt(d.due)}`}</span>;
}
