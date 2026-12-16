import { NextResponse } from "next/server"
import { getCurrentJellyfinServerSession, isSameOriginRequest } from "@/lib/jellyfin-session"
import { PWA_ONBOARDING_COOKIE, PWA_ONBOARDING_MAX_AGE } from "@/lib/pwa"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const noStore = { "Cache-Control": "no-store, max-age=0" }

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Origine non autorisée." }, { status: 403, headers: noStore })
  }

  if (!await getCurrentJellyfinServerSession()) {
    return NextResponse.json({ error: "Connectez-vous à Jellyfin pour terminer la configuration." }, { status: 401, headers: noStore })
  }

  const response = NextResponse.json({ ok: true }, { headers: noStore })
  response.cookies.set(PWA_ONBOARDING_COOKIE, "complete", {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/pwa",
    maxAge: PWA_ONBOARDING_MAX_AGE,
  })
  return response
}
