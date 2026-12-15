import { NextResponse } from "next/server"
import { isJellyfinAdministrator } from "@/lib/jellyfin"
import { getCurrentJellyfinServerSession, isSameOriginRequest } from "@/lib/jellyfin-session"
import { getSiteStatus, saveSiteStatus } from "@/lib/site-status"
import { isSiteStatusMode } from "@/lib/site-status-types"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

const noStore = { "Cache-Control": "no-store, max-age=0" }

export async function GET() {
  const status = await getSiteStatus()
  return NextResponse.json(status, { headers: noStore })
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Origine non autorisée." }, { status: 403, headers: noStore })
  }
  const body = await request.json().catch(() => null) as Record<string, unknown> | null
  if (!body || !isSiteStatusMode(body.mode)) {
    return NextResponse.json({ error: "Paramètres invalides." }, { status: 400, headers: noStore })
  }

  const session = await getCurrentJellyfinServerSession()
  if (!session) {
    return NextResponse.json({ error: "Session absente ou expirée." }, { status: 401, headers: noStore })
  }

  if (!await isJellyfinAdministrator(session)) {
    return NextResponse.json({ error: "Réservé aux administrateurs Jellyfin." }, { status: 403, headers: noStore })
  }

  const title = typeof body.title === "string" ? body.title.trim() : ""
  const message = typeof body.message === "string" ? body.message.trim() : ""
  if (title.length > 120 || message.length > 800) {
    return NextResponse.json({ error: "Le titre ou le message est trop long." }, { status: 400, headers: noStore })
  }

  try {
    const status = await saveSiteStatus({ mode: body.mode, title, message, updatedBy: session.userId })
    return NextResponse.json(status, { headers: noStore })
  } catch {
    return NextResponse.json({ error: "Impossible d’enregistrer le statut du site." }, { status: 503, headers: noStore })
  }
}
