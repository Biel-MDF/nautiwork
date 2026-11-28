import { NextResponse } from "next/server";
import { handle } from "@/lib/errors";
import { requireRole } from "@/lib/rbac";
import { mobileMe } from "@/modules/mobile.service";

export const dynamic = "force-dynamic";

export const GET = handle(async () => {
  const { userId } = await requireRole("CANDIDATE", "COMPANY", "ADMIN");
  return NextResponse.json(await mobileMe(userId), { headers: { "cache-control": "private, no-store" } });
});
