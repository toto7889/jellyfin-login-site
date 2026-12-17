import "server-only"
import { isIP } from "node:net"
import { asc, eq, gt, lt, or, isNull } from "drizzle-orm"
import { db } from "@/lib/db"
import { jflxIpBlocks } from "@/lib/db/schema"
import { getClientIpFingerprint } from "@/lib/jellyfin-session"

export function normalizeIpAddress(value: unknown): string | null {
  if (typeof value !== "string") return null
  const candidate = value.trim()
  if (!candidate || candidate.length > 45 || isIP(candidate) === 0) return null
  return candidate.toLowerCase()
}

export async function isManuallyBlockedIp(ip: string | null): Promise<boolean> {
  if (!ip) return false
  const fingerprint = getClientIpFingerprint(ip)
  const now = new Date()
  const [record] = await db.select({ expiresAt: jflxIpBlocks.expiresAt })
    .from(jflxIpBlocks)
    .where(eq(jflxIpBlocks.ipHash, fingerprint))
    .limit(1)

  if (!record) return false
  if (record.expiresAt && record.expiresAt.getTime() <= now.getTime()) {
    await db.delete(jflxIpBlocks).where(eq(jflxIpBlocks.ipHash, fingerprint))
    return false
  }
  return true
}

export async function addManualIpBlock(input: {
  ip: string
  reason: string
  createdBy: string
  expiresAt: Date | null
}) {
  const ipHash = getClientIpFingerprint(input.ip)
  const [record] = await db.insert(jflxIpBlocks).values({
    ipHash,
    reason: input.reason,
    createdBy: input.createdBy,
    expiresAt: input.expiresAt,
  }).onConflictDoUpdate({
    target: jflxIpBlocks.ipHash,
    set: { reason: input.reason, createdBy: input.createdBy, expiresAt: input.expiresAt, createdAt: new Date() },
  }).returning({ ipHash: jflxIpBlocks.ipHash, reason: jflxIpBlocks.reason, createdAt: jflxIpBlocks.createdAt, expiresAt: jflxIpBlocks.expiresAt })
  return record
}

export async function removeManualIpBlock(ip: string) {
  await db.delete(jflxIpBlocks).where(eq(jflxIpBlocks.ipHash, getClientIpFingerprint(ip)))
}

export async function removeManualIpBlockByHash(ipHash: string) {
  await db.delete(jflxIpBlocks).where(eq(jflxIpBlocks.ipHash, ipHash))
}

export async function listManualIpBlocks() {
  const now = new Date()
  await db.delete(jflxIpBlocks).where(lt(jflxIpBlocks.expiresAt, now))
  const records = await db.select({
    ipHash: jflxIpBlocks.ipHash,
    reason: jflxIpBlocks.reason,
    createdAt: jflxIpBlocks.createdAt,
    expiresAt: jflxIpBlocks.expiresAt,
  }).from(jflxIpBlocks)
    .where(or(isNull(jflxIpBlocks.expiresAt), gt(jflxIpBlocks.expiresAt, now)))
    .orderBy(asc(jflxIpBlocks.createdAt))
  return records.map((record) => ({
    id: record.ipHash,
    reason: record.reason,
    createdAt: record.createdAt.toISOString(),
    expiresAt: record.expiresAt?.toISOString() ?? null,
  }))
}
