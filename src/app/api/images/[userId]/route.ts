import { NextResponse } from "next/server";
import { realUser } from "@/lib/rbac";
import { db } from "@/lib/db";
import { handle, HttpError } from "@/lib/errors";
import { canViewImage } from "@/modules/images";

export const GET = handle(async (_req: Request, { params }: { params: Promise<{ userId: string }> }) => {
  // site (cookie) ou app (token no cabeçalho)
  const user = await realUser();
  const viewer = user ? { id: user.id, role: user.role } : null;
  // Sem permissão responde 404, para não revelar se a pessoa tem foto.
  if (!(await canViewImage((await params).userId, viewer))) throw new HttpError(404, "Imagem não encontrada.");
  const img = await db.userImage.findUnique({ where: { userId: (await params).userId } });
  if (!img) throw new HttpError(404, "Imagem não encontrada.");
  return new NextResponse(new Uint8Array(img.data), {
    headers: {
      "Content-Type": img.mimeType,
      "Content-Length": String(img.size),
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
});
