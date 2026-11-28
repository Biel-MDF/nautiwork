import { NextResponse } from "next/server";
import { handle } from "@/lib/errors";
import { requireRole } from "@/lib/rbac";
import { mobileSaved } from "@/modules/mobile.service";

// O app usa só /api/mobile/*: as mesmas regras das rotas do site, num endereço com CORS próprio.
export { POST } from "@/app/api/saved-jobs/route";
export const dynamic = "force-dynamic";

export const GET = handle(async () => {
  const { userId } = await requireRole("CANDIDATE");
  return NextResponse.json(await mobileSaved(userId), { headers: { "cache-control": "private, no-store" } });
});
