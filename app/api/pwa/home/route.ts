import { NextResponse } from "next/server"
import { getCurrentJellyfinServerSession } from "@/lib/jellyfin-session"
import { getResumeItems, getViews } from "@/lib/jellyfin"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const headers = { "Cache-Control": "private, no-store, max-age=0" }

export async function GET() {
  const session = await getCurrentJellyfinServerSession()
  if (!session) {
    return NextResponse.json({ error: "Session Jellyfin absente ou expirée." }, { status: 401, headers })
  }

  try {
    const [libraries, resumeItems] = await Promise.all([
      getViews(session),
      getResumeItems(session),
    ])

    return NextResponse.json({
      user: { id: session.userId, name: session.userName },
      libraries,
      resumeItems,
    }, { headers })
  } catch {
    return NextResponse.json({ error: "Les données de la médiathèque sont momentanément indisponibles." }, { status: 503, headers })
  }
}
