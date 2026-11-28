import { NextResponse } from "next/server";
import { handle } from "@/lib/errors";
import { requireRole } from "@/lib/rbac";
import { db } from "@/lib/db";

export { PATCH } from "@/app/api/notifications/route";
export const dynamic = "force-dynamic";

/** Lista completa de avisos para a aba Avisos do app (o sino do site mostra só 8). */
export const GET = handle(async () => {
  const { userId } = await requireRole("CANDIDATE", "COMPANY", "ADMIN");
  const items = await db.notification.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 50,
    select: { id: true, title: true, body: true, link: true, read: true, createdAt: true } });
  return NextResponse.json({ items }, { headers: { "cache-control": "private, no-store" } });
});
