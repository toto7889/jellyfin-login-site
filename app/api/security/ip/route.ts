import { NextResponse } from "next/server"
import { getTrustedClientIp } from "@/lib/jellyfin-session"

export const dynamic = "force-dynamic"

function isPublicIp(value: string) {
  if (value.includes(":")) return !value.startsWith("fc") && !value.startsWith("fd") && value !== "::1"
  const parts = value.split(".").map(Number)
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false
  const [a, b] = parts
  return !(a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168))
}

export function GET(request: Request) {
  const candidate = getTrustedClientIp(request.headers) ?? ""
  const publicIp = isPublicIp(candidate.toLowerCase()) ? candidate : null
  return NextResponse.json({ ip: publicIp, source: candidate ? "proxy" : "unavailable" }, { headers: { "Cache-Control": "no-store" } })
}
