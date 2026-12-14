import "server-only"
import { getSiteFeatures } from "@/lib/site-features"

let cachedCountryCodes = new Set<string>()
let cacheExpiresAt = 0

export function invalidateBlockedCountryCache() {
  cacheExpiresAt = 0
}

export async function isCountryBlocked(countryCode: string | null | undefined) {
  if (!countryCode || !/^[A-Z]{2}$/.test(countryCode)) return false
  if (cacheExpiresAt <= Date.now()) {
    const features = await getSiteFeatures()
    cachedCountryCodes = new Set(features.blockedCountryCodes)
    cacheExpiresAt = Date.now() + 15_000
  }
  return cachedCountryCodes.has(countryCode)
}
