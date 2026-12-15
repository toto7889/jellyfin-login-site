export type IpSecurityStatus = {
  ip: string | null
  ipVerified: boolean
  countryCode: string | null
  manuallyBlocked: boolean
  access: {
    failedAttempts: number
    suspicious: boolean
    blockedUntil: string | null
  }
  vpnDetection: {
    status: "not_configured" | "not_checked" | "checked" | "unavailable"
    vpn: boolean | null
    proxy: boolean | null
    tor: boolean | null
    hosting: boolean | null
    relay: boolean | null
    service: string | null
  }
}
