import { cookies } from "next/headers"
import { NextResponse } from "next/server"
import { randomUUID } from "node:crypto"
import { authenticate, authenticateWithQuickConnect, JellyfinAuthError, revokeJellyfinSession } from "@/lib/jellyfin"
import {
  AUTH_COOKIE_NAME,
  AUTH_COOKIE_OPTIONS,
  clearFailedAccess,
  createJellyfinServerSession,
  deleteJellyfinServerSession,
  getJellyfinServerSession,
  getTrustedClientIp,
  isClientTemporarilyBlocked,
  isSameOriginRequest,
  recordFailedAccess,
} from "@/lib/jellyfin-session"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const noStore = { "Cache-Control": "no-store, max-age=0" }
type RouteContext = { params: Promise<{ action: string }> }
type AuthBody = { username?: unknown; password?: unknown; secret?: unknown; deviceId?: unknown }

function getDeviceId(value: unknown) {
  return typeof value === "string" && value.length > 0 && value.length <= 128 ? value : randomUUID()
}

function authFailureResponse(blocked: boolean, message: string) {
  return NextResponse.json(
    { error: blocked ? "Trop de tentatives. Réessayez dans 15 minutes." : message },
    { status: blocked ? 429 : 401, headers: noStore },
  )
}

async function parseBody(request: Request): Promise<AuthBody | null> {
  const contentLength = Number(request.headers.get("content-length") ?? 0)
  if (contentLength > 8192) return null
  const body = await request.json().catch(() => null)
  return typeof body === "object" && body !== null ? body as AuthBody : null
}

async function startSession(request: Request, body: AuthBody, quickConnect: boolean) {
  const ip = getTrustedClientIp(request.headers)
  if (await isClientTemporarilyBlocked(ip)) {
    return authFailureResponse(true, "Trop de tentatives. Réessayez dans 15 minutes.")
  }

  let session
  try {
    if (quickConnect) {
      if (typeof body.secret !== "string" || body.secret.length < 1 || body.secret.length > 256) {
        return NextResponse.json({ error: "Code d’activation invalide." }, { status: 400, headers: noStore })
      }
      session = await authenticateWithQuickConnect(body.secret, getDeviceId(body.deviceId))
    } else {
      if (typeof body.username !== "string" || body.username.trim().length < 1 || body.username.length > 128
        || typeof body.password !== "string" || body.password.length < 1 || body.password.length > 1024) {
        return NextResponse.json({ error: "Identifiants invalides." }, { status: 400, headers: noStore })
      }
      session = await authenticate(body.username.trim(), body.password, getDeviceId(body.deviceId))
    }
  } catch (error) {
    if (error instanceof JellyfinAuthError && (error.status === 401 || error.status === 403)) {
      const blocked = await recordFailedAccess(ip)
      return authFailureResponse(blocked, quickConnect ? "Activation refusée." : "Identifiant ou mot de passe incorrect.")
    }
    return NextResponse.json({ error: "Connexion au serveur Jellyfin impossible." }, { status: 503, headers: noStore })
  }

  await clearFailedAccess(ip)
  const cookieToken = await createJellyfinServerSession(session)
  const response = NextResponse.json({ session }, { headers: noStore })
  response.cookies.set(AUTH_COOKIE_NAME, cookieToken, AUTH_COOKIE_OPTIONS)
  return response
}

export async function GET(_request: Request, context: RouteContext) {
  const { action } = await context.params
  if (action !== "session") return NextResponse.json({ error: "Introuvable." }, { status: 404, headers: noStore })

  const cookieStore = await cookies()
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value
  const session = await getJellyfinServerSession(token)
  const response = session
    ? NextResponse.json({ session }, { headers: noStore })
    : NextResponse.json({ error: "Session absente ou expirée." }, { status: 401, headers: noStore })
  if (token && !session) response.cookies.set(AUTH_COOKIE_NAME, "", { ...AUTH_COOKIE_OPTIONS, maxAge: 0 })
  return response
}

export async function POST(request: Request, context: RouteContext) {
  const { action } = await context.params
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Origine non autorisée." }, { status: 403, headers: noStore })
  }

  if (action === "logout") {
    const cookieStore = await cookies()
    const token = cookieStore.get(AUTH_COOKIE_NAME)?.value
    const session = await getJellyfinServerSession(token)
    if (session) revokeJellyfinSession(session)
    await deleteJellyfinServerSession(token)
    const response = new NextResponse(null, { status: 204, headers: noStore })
    response.cookies.set(AUTH_COOKIE_NAME, "", { ...AUTH_COOKIE_OPTIONS, maxAge: 0 })
    return response
  }

  if (action !== "login" && action !== "quick-connect") {
    return NextResponse.json({ error: "Introuvable." }, { status: 404, headers: noStore })
  }
  const body = await parseBody(request)
  if (!body) return NextResponse.json({ error: "Requête invalide." }, { status: 400, headers: noStore })
  return startSession(request, body, action === "quick-connect")
}
