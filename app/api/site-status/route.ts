import { NextResponse } from "next/server"
import { isJellyfinAdministrator, SERVER_URL, type JellyfinSession } from "@/lib/jellyfin"
import { getSiteStatus, saveSiteStatus } from "@/lib/site-status"
import { isSiteStatusMode } from "@/lib/site-status-types"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

const noStore = { "Cache-Control": "no-store, max-age=0" }

function parseSession(value: unknown): JellyfinSession | null {
  if (typeof value !== "object" || value === null) return null
  const candidate = value as Partial<JellyfinSession>
  if (
    candidate.serverUrl !== SERVER_URL
    || typeof candidate.accessToken !== "string"
    || candidate.accessToken.length < 8
    || candidate.accessToken.length > 2048
    || /["\\\r\n]/.test(candidate.accessToken)
    || typeof candidate.userId !== "string"
    || candidate.userId.length < 1
    || candidate.userId.length > 128
    || typeof candidate.userName !== "string"
    || candidate.userName.length > 128
    || typeof candidate.deviceId !== "string"
    || candidate.deviceId.length < 1
    || candidate.deviceId.length > 128
    || /["\\\r\n]/.test(candidate.deviceId)
  ) return null

  return {
    serverUrl: SERVER_URL,
    accessToken: candidate.accessToken,
    userId: candidate.userId,
    userName: candidate.userName,
    deviceId: candidate.deviceId,
  }
}

export async function GET() {
  const status = await getSiteStatus()
  return NextResponse.json(status, { headers: noStore })
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as Record<string, unknown> | null
  if (!body || !isSiteStatusMode(body.mode)) {
    return NextResponse.json({ error: "Paramètres invalides." }, { status: 400, headers: noStore })
  }

  const session = parseSession(body.session)
  if (!session) {
    return NextResponse.json({ error: "Session Jellyfin invalide." }, { status: 400, headers: noStore })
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
