import { NextResponse } from "next/server"
import { invalidateBlockedCountryCache } from "@/lib/blocked-countries"
import { isJellyfinAdministrator } from "@/lib/jellyfin"
import { getCurrentJellyfinServerSession, isSameOriginRequest } from "@/lib/jellyfin-session"
import { getSiteFeatures, saveSiteFeatures } from "@/lib/site-features"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

const noStore = { "Cache-Control": "no-store, max-age=0" }

async function getAdminSession() {
  const session = await getCurrentJellyfinServerSession()
  return session && await isJellyfinAdministrator(session) ? session : null
}

export async function GET() {
  if (!await getAdminSession()) return NextResponse.json({ error: "Réservé aux administrateurs Jellyfin." }, { status: 403, headers: noStore })
  try {
    const { blockedCountryCodes } = await getSiteFeatures()
    return NextResponse.json({ blockedCountryCodes }, { headers: noStore })
  } catch {
    return NextResponse.json({ error: "Impossible de charger les règles géographiques." }, { status: 503, headers: noStore })
  }
}

export async function PUT(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Origine non autorisée." }, { status: 403, headers: noStore })
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: "Réservé aux administrateurs Jellyfin." }, { status: 403, headers: noStore })
  const body = await request.json().catch(() => null) as Record<string, unknown> | null
  const suppliedCodes = body?.blockedCountryCodes
  if (!Array.isArray(suppliedCodes) || suppliedCodes.length > 80 || suppliedCodes.some((code) => typeof code !== "string" || !/^[A-Z]{2}$/.test(code))) {
    return NextResponse.json({ error: "La liste des codes pays est invalide." }, { status: 400, headers: noStore })
  }

  try {
    const current = await getSiteFeatures()
    const blockedCountryCodes = [...new Set(suppliedCodes as string[])].sort()
    const saved = await saveSiteFeatures({
      filmWaitQueueEnabled: current.filmWaitQueueEnabled,
      filmWaitQueueCapacity: current.filmWaitQueueCapacity,
      unavailableEnabled: current.unavailableEnabled,
      blockedCountryCodes,
      updatedBy: session.userId,
    })
    invalidateBlockedCountryCache()
    return NextResponse.json({ blockedCountryCodes: saved.blockedCountryCodes }, { headers: noStore })
  } catch {
    return NextResponse.json({ error: "Impossible d’enregistrer les règles géographiques." }, { status: 503, headers: noStore })
  }
}
