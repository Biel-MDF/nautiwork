import { NextResponse } from "next/server";
import { handle } from "@/lib/errors";
import { requireRole } from "@/lib/rbac";
import { applyResume } from "@/modules/resume-reader/service";

// Grava só os itens que a pessoa marcou na revisão, sem trocar o que já estava preenchido.
export const dynamic = "force-dynamic";

export const POST = handle(async (req: Request) => {
  const { userId } = await requireRole("CANDIDATE");
  return NextResponse.json(await applyResume(userId, await req.json().catch(() => ({}))));
});
