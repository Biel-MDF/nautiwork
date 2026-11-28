import { NextResponse } from "next/server";
import { handle } from "@/lib/errors";
import { mobileJobs } from "@/modules/mobile.service";

export const dynamic = "force-dynamic";

/** Lista de vagas do app (mesmos filtros da página /jobs). Com login, traz compatibilidade e salvas. */
export const GET = handle(async (req: Request) => {
  const params = Object.fromEntries(new URL(req.url).searchParams);
  return NextResponse.json(await mobileJobs(params), { headers: { "cache-control": "private, no-store" } });
});
