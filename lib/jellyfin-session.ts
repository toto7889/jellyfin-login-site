import "server-only"

import { createHash, createHmac, randomBytes } from "node:crypto"
import { isIP } from "node:net"
import { cookies } from "next/headers"
import { and, eq, gt, lt, sql } from "drizzle-orm"
import { db } from "@/lib/db"
import { jflxAccessGuards, jflxAuthSessions, jflxIpBlocks } from "@/lib/db/schema"
import { SERVER_URL, type JellyfinSession } from "@/lib/jellyfin"

export const AUTH_COOKIE_NAME = "jflx_session"
export const SESSION_TTL_SECONDS = 60 * 60 * 8
export const AUTH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: "none" as const,
  path: "/",
  maxAge: SESSION_TTL_SECONDS,
}

const ATTEMPT_WINDOW_MS = 10 * 60 * 1000
const SUSPICIOUS_FAILED_ATTEMPTS = 4
const MAX_FAILED_ATTEMPTS = 8
const BLOCK_DURATION_MS = 15 * 60 * 1000

function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex")
}

export function getClientIpFingerprint(ip: string) {
  const key = process.env.DATABASE_URL ?? "jflx-local-ip-hash"
  return createHmac("sha256", key).update(ip).digest("hex")
}

function hashClientIp(ip: string) {
  return getClientIpFingerprint(ip)
}

export function getTrustedClientIp(requestHeaders: Headers): string | null {
  const forwardedIp = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim()
  const realIp = requestHeaders.get("x-real-ip")?.trim()
  const candidate = forwardedIp || realIp
  if (!candidate) return null
  const bracketedIpv6 = candidate.match(/^\[([0-9a-f:]+)\](?::\d+)?$/i)?.[1]
  const ip = bracketedIpv6 ?? candidate
  return isIP(ip) ? ip.toLowerCase() : null
}

export async function isClientTemporarilyBlocked(ip: string | null) {
  if (!ip) return false
  const ipHash = hashClientIp(ip)
  const now = new Date()
  const [[automatic], [manual]] = await Promise.all([
    db.select({ blockedUntil: jflxAccessGuards.blockedUntil })
      .from(jflxAccessGuards)
      .where(eq(jflxAccessGuards.ipHash, ipHash))
      .limit(1),
    db.select({ expiresAt: jflxIpBlocks.expiresAt })
      .from(jflxIpBlocks)
      .where(eq(jflxIpBlocks.ipHash, ipHash))
      .limit(1),
  ])
  if (manual?.expiresAt && manual.expiresAt.getTime() <= now.getTime()) {
    await db.delete(jflxIpBlocks).where(eq(jflxIpBlocks.ipHash, ipHash))
  }
  return Boolean(
    automatic?.blockedUntil && automatic.blockedUntil.getTime() > now.getTime()
    || manual && (!manual.expiresAt || manual.expiresAt.getTime() > now.getTime()),
  )
}

export async function getClientAccessStatus(ip: string | null) {
  if (!ip) return { failedAttempts: 0, suspicious: false, blockedUntil: null as string | null }
  const [record] = await db.select({
    attemptCount: jflxAccessGuards.attemptCount,
    windowStartedAt: jflxAccessGuards.windowStartedAt,
    blockedUntil: jflxAccessGuards.blockedUntil,
  })
    .from(jflxAccessGuards)
    .where(eq(jflxAccessGuards.ipHash, hashClientIp(ip)))
    .limit(1)

  if (!record) return { failedAttempts: 0, suspicious: false, blockedUntil: null }

  const now = Date.now()
  const isBlocked = Boolean(record.blockedUntil && record.blockedUntil.getTime() > now)
  const isInWindow = now - record.windowStartedAt.getTime() < ATTEMPT_WINDOW_MS
  const failedAttempts = isInWindow ? record.attemptCount : 0

  return {
    failedAttempts,
    suspicious: isBlocked || failedAttempts >= SUSPICIOUS_FAILED_ATTEMPTS,
    blockedUntil: isBlocked ? record.blockedUntil?.toISOString() ?? null : null,
  }
}

export async function recordFailedAccess(ip: string | null) {
  if (!ip) return false
  const ipHash = hashClientIp(ip)
  return db.transaction(async (transaction) => {
    await transaction.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${ipHash}, 0))`)
    const [record] = await transaction.select().from(jflxAccessGuards)
      .where(eq(jflxAccessGuards.ipHash, ipHash))
      .limit(1)
    const now = new Date()
    if (record?.blockedUntil && record.blockedUntil.getTime() > now.getTime()) return true

    const windowExpired = !record || now.getTime() - record.windowStartedAt.getTime() >= ATTEMPT_WINDOW_MS
    const attemptCount = windowExpired ? 1 : record.attemptCount + 1
    const blockedUntil = attemptCount >= MAX_FAILED_ATTEMPTS ? new Date(now.getTime() + BLOCK_DURATION_MS) : null
    const values = {
      ipHash,
      attemptCount,
      windowStartedAt: windowExpired ? now : record.windowStartedAt,
      blockedUntil,
      updatedAt: now,
    }

    if (record) {
      await transaction.update(jflxAccessGuards).set(values).where(eq(jflxAccessGuards.ipHash, ipHash))
    } else {
      await transaction.insert(jflxAccessGuards).values(values)
    }
    return Boolean(blockedUntil)
  })
}

export async function clearFailedAccess(ip: string | null) {
  if (!ip) return
  await db.delete(jflxAccessGuards).where(eq(jflxAccessGuards.ipHash, hashClientIp(ip)))
}

export async function createJellyfinServerSession(session: JellyfinSession) {
  const token = randomBytes(32).toString("base64url")
  const now = new Date()
  const expiresAt = new Date(now.getTime() + SESSION_TTL_SECONDS * 1000)
  await db.delete(jflxAuthSessions).where(lt(jflxAuthSessions.expiresAt, now))
  await db.insert(jflxAuthSessions).values({
    id: hashSessionToken(token),
    userId: session.userId,
    userName: session.userName,
    accessToken: session.accessToken,
    deviceId: session.deviceId,
    expiresAt,
  })
  return token
}

export async function getJellyfinServerSession(token: string | undefined): Promise<JellyfinSession | null> {
  if (!token || token.length > 128) return null
  const [record] = await db.select().from(jflxAuthSessions)
    .where(and(eq(jflxAuthSessions.id, hashSessionToken(token)), gt(jflxAuthSessions.expiresAt, new Date())))
    .limit(1)
  if (!record) return null
  return {
    serverUrl: SERVER_URL,
    accessToken: record.accessToken,
    userId: record.userId,
    userName: record.userName,
    deviceId: record.deviceId,
  }
}

export async function getCurrentJellyfinServerSession() {
  const cookieStore = await cookies()
  return getJellyfinServerSession(cookieStore.get(AUTH_COOKIE_NAME)?.value)
}

export async function deleteJellyfinServerSession(token: string | undefined) {
  if (!token || token.length > 128) return
  await db.delete(jflxAuthSessions).where(eq(jflxAuthSessions.id, hashSessionToken(token)))
}

export function isSameOriginRequest(request: Request) {
  const origin = request.headers.get("origin")
  const fetchSite = request.headers.get("sec-fetch-site")?.toLowerCase()

  if (!origin) return !fetchSite || fetchSite === "same-origin"

  try {
    const originUrl = new URL(origin)
    if (originUrl.protocol !== "http:" && originUrl.protocol !== "https:") return false

    const originHost = originUrl.host.toLowerCase()
    const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim().toLowerCase()
    const requestHost = request.headers.get("host")?.trim().toLowerCase()
    const urlHost = new URL(request.url).host.toLowerCase()
    const trustedHosts = new Set([forwardedHost, requestHost, urlHost].filter(Boolean))

    return trustedHosts.has(originHost) || fetchSite === "same-origin"
  } catch {
    return false
  }
}
