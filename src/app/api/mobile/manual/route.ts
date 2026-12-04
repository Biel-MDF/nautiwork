import { NextResponse } from "next/server";
import { SLOGAN } from "@/lib/brand";
import { MANUAL_EDITION, MANUAL_PDF, MANUAL_TITLE, usageSections } from "@/content/manual";

// Manual Nautiwork para o app (a mesma parte de uso da página /manual). Público e em cache.
export const dynamic = "force-static";

export function GET() {
  return NextResponse.json({ title: MANUAL_TITLE, slogan: SLOGAN, edition: MANUAL_EDITION, pdf: MANUAL_PDF, sections: usageSections() });
}
