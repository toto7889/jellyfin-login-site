import { NextResponse } from "next/server"
import { addManualIpBlock, listManualIpBlocks, normalizeIpAddress, removeManualIpBlock, removeManualIpBlockByHash } from "@/lib/ip-blocks"
import { isJellyfinAdministrator } from "@/lib/jellyfin"
import { getCurrentJellyfinServerSession, isSameOriginRequest } from "@/lib/jellyfin-session"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

const noStore = { "Cache-Control": "no-store, max-age=0" }

async function getAdminSession() {
  const session = await getCurrentJellyfinServerSession()
  return session && await isJellyfinAdministrator(session) ? session : null
}

export async function GET() {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: "Réservé aux administrateurs Jellyfin." }, { status: 403, headers: noStore })
  try {
    return NextResponse.json({ blocks: await listManualIpBlocks() }, { headers: noStore })
  } catch {
    return NextResponse.json({ error: "Impossible de charger la liste des blocages." }, { status: 503, headers: noStore })
  }
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Origine non autorisée." }, { status: 403, headers: noStore })
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: "Réservé aux administrateurs Jellyfin." }, { status: 403, headers: noStore })
  const body = await request.json().catch(() => null) as Record<string, unknown> | null
  const ip = normalizeIpAddress(body?.ip)
  const reason = typeof body?.reason === "string" ? body.reason.trim() : ""
  const durationHours = body?.durationHours
  if (!ip || reason.length > 240 || (durationHours !== null && (!Number.isInteger(durationHours) || Number(durationHours) < 1 || Number(durationHours) > 8760))) {
    return NextResponse.json({ error: "Adresse IP, motif ou durée invalide." }, { status: 400, headers: noStore })
  }
  const expiresAt = durationHours === null ? null : new Date(Date.now() + Number(durationHours) * 60 * 60 * 1000)
  try {
    await addManualIpBlock({ ip, reason, createdBy: session.userId, expiresAt })
    return NextResponse.json({ blocks: await listManualIpBlocks() }, { headers: noStore })
  } catch {
    return NextResponse.json({ error: "Impossible d’enregistrer le blocage." }, { status: 503, headers: noStore })
  }
}

export async function DELETE(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Origine non autorisée." }, { status: 403, headers: noStore })
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: "Réservé aux administrateurs Jellyfin." }, { status: 403, headers: noStore })
  const body = await request.json().catch(() => null) as Record<string, unknown> | null
  const id = typeof body?.id === "string" ? body.id : ""
  const ip = normalizeIpAddress(body?.ip)
  if (id && !/^[a-f0-9]{64}$/.test(id)) return NextResponse.json({ error: "Identifiant de blocage invalide." }, { status: 400, headers: noStore })
  if (!id && !ip) return NextResponse.json({ error: "Adresse IP ou identifiant invalide." }, { status: 400, headers: noStore })
  try {
    if (id) await removeManualIpBlockByHash(id)
    else if (ip) await removeManualIpBlock(ip)
    return NextResponse.json({ blocks: await listManualIpBlocks() }, { headers: noStore })
  } catch {
    return NextResponse.json({ error: "Impossible de retirer le blocage." }, { status: 503, headers: noStore })
  }
}
