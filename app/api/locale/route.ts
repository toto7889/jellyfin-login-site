import { NextResponse } from "next/server"
import { isSameOriginRequest } from "@/lib/jellyfin-session"
import { isLocaleLanguage, isLocaleRegion } from "@/lib/locale"

export const dynamic = "force-dynamic"

const noStore = { "Cache-Control": "no-store, max-age=0" }

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Origine non autorisée." }, { status: 403, headers: noStore })
  const body = await request.json().catch(() => null) as Record<string, unknown> | null
  if (!isLocaleRegion(body?.region) || !isLocaleLanguage(body?.language)) {
    return NextResponse.json({ error: "Région ou langue invalide." }, { status: 400, headers: noStore })
  }
  if (body.language === "nl" && body.region !== "be") return NextResponse.json({ error: "Choisissez la région belge pour le néerlandais." }, { status: 400, headers: noStore })

  const response = NextResponse.json({ ok: true }, { headers: noStore })
  const cookieOptions = { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" as const, secure: true, httpOnly: true }
  response.cookies.set("jflx_region", body.region, cookieOptions)
  response.cookies.set("jflx_language", body.language, cookieOptions)
  return response
}
