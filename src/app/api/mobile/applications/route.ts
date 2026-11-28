import { NextResponse } from "next/server";
import { handle } from "@/lib/errors";
import { requireRole } from "@/lib/rbac";
import { mobileApplications } from "@/modules/mobile.service";

export const dynamic = "force-dynamic";

export const GET = handle(async () => {
  const { userId } = await requireRole("CANDIDATE");
  return NextResponse.json(await mobileApplications(userId), { headers: { "cache-control": "private, no-store" } });
});
