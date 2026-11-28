import { NextResponse } from "next/server";
import { handle } from "@/lib/errors";
import { mobileJob } from "@/modules/mobile.service";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_req: Request, { params }: Ctx) => {
  const { id } = await params;
  return NextResponse.json(await mobileJob(id), { headers: { "cache-control": "private, no-store" } });
});
