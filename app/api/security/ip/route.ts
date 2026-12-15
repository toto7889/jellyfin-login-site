import { NextResponse } from "next/server"
import { getClientAccessStatus, getClientIpFingerprint, getCurrentJellyfinServerSession, getTrustedClientIp } from "@/lib/jellyfin-session"
import { isManuallyBlockedIp } from "@/lib/ip-blocks"
import type { IpSecurityStatus } from "@/lib/ip-security-types"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

const noStore = { "Cache-Control": "no-store, max-age=0" }
const PRIVACY_CACHE_TTL_MS = 15 * 60 * 1000
const privacyCache = new Map<string, { expiresAt: number; result: IpSecurityStatus["vpnDetection"] }>()

function isPublicIp(value: string) {
  if (value.includes(":")) {
    const normalized = value.toLowerCase()
    if (!/^[23]/.test(normalized) || normalized.startsWith("2001:db8:")) return false
    return true
  }

  const parts = value.split(".").map(Number)
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false
  const [a, b, c] = parts
  return !(
    a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && (b === 168 || b === 0 && (c === 0 || c === 2) || b === 88 && c === 99)) ||
    (a === 198 && (b === 18 || b === 19 || b === 51 && c === 100)) ||
    (a === 203 && b === 0 && c === 113)
  )
}

function emptyVpnDetection(status: IpSecurityStatus["vpnDetection"]["status"]): IpSecurityStatus["vpnDetection"] {
  return { status, vpn: null, proxy: null, tor: null, hosting: null, relay: null, service: null }
}

function parseBoolean(value: unknown) {
  return typeof value === "boolean" ? value : null
}

async function getVpnDetection(ip: string | null, token: string | undefined, authenticated: boolean): Promise<IpSecurityStatus["vpnDetection"]> {
  if (!token) return emptyVpnDetection("not_configured")
  if (!ip || !authenticated) return emptyVpnDetection("not_checked")

  const cacheKey = getClientIpFingerprint(ip)
  const cached = privacyCache.get(cacheKey)
  if (cached && cached.expiresAt > Date.now()) return cached.result
  if (cached) privacyCache.delete(cacheKey)

  try {
    const endpoint = new URL(`https://ipinfo.io/${encodeURIComponent(ip)}/privacy`)
    endpoint.searchParams.set("token", token)
    const response = await fetch(endpoint, { cache: "no-store", signal: AbortSignal.timeout(3_000) })
    if (!response.ok) return emptyVpnDetection("unavailable")

    const payload: unknown = await response.json()
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) return emptyVpnDetection("unavailable")
    const data = payload as Record<string, unknown>
    const result: IpSecurityStatus["vpnDetection"] = {
      status: "checked",
      vpn: parseBoolean(data.vpn),
      proxy: parseBoolean(data.proxy),
      tor: parseBoolean(data.tor),
      hosting: parseBoolean(data.hosting),
      relay: parseBoolean(data.relay),
      service: typeof data.service === "string" ? data.service.slice(0, 100) : null,
    }
    if (![result.vpn, result.proxy, result.tor, result.hosting, result.relay].some((signal) => signal !== null)) {
      return emptyVpnDetection("unavailable")
    }

    for (const [key, value] of privacyCache) if (value.expiresAt <= Date.now()) privacyCache.delete(key)
    if (privacyCache.size >= 500) privacyCache.delete(privacyCache.keys().next().value as string)
    privacyCache.set(cacheKey, { expiresAt: Date.now() + PRIVACY_CACHE_TTL_MS, result })
    return result
  } catch {
    return emptyVpnDetection("unavailable")
  }
}

export async function GET(request: Request) {
  const candidate = getTrustedClientIp(request.headers)
  const publicIp = candidate && isPublicIp(candidate) ? candidate : null
  const access = await getClientAccessStatus(candidate)
  const session = process.env.IPINFO_TOKEN ? await getCurrentJellyfinServerSession() : null
  const vpnDetection = await getVpnDetection(publicIp, process.env.IPINFO_TOKEN, Boolean(session))
  const countryHeader = request.headers.get("x-vercel-ip-country")?.trim().toUpperCase() ?? ""
  const countryCode = /^[A-Z]{2}$/.test(countryHeader) ? countryHeader : null
  const manuallyBlocked = await isManuallyBlockedIp(publicIp)
  const result: IpSecurityStatus = { ip: publicIp, ipVerified: Boolean(publicIp), countryCode, manuallyBlocked, access, vpnDetection }
  return NextResponse.json(result, { headers: noStore })
}
