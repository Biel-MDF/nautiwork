import { NextResponse } from "next/server";
import { handle } from "@/lib/errors";
import { requireRole } from "@/lib/rbac";
import { readResume } from "@/modules/resume-reader/service";

// Lê o currículo (PDF ou foto) e devolve só o que falta no perfil. Nada é gravado aqui,
// nem o arquivo: ele é lido em memória e descartado.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export const POST = handle(async (req: Request) => {
  const { userId } = await requireRole("CANDIDATE");
  const form = await req.formData().catch(() => null);
  return NextResponse.json(await readResume(userId, form?.get("file")), { headers: { "cache-control": "private, no-store" } });
});
