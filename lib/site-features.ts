import "server-only"
import { eq } from "drizzle-orm"
import { db } from "@/lib/db"
import { jflxSiteFeatures } from "@/lib/db/schema"

export type SiteFeatures = {
  filmWaitQueueEnabled: boolean
  filmWaitQueueCapacity: number
  unavailableEnabled: boolean
  blockedCountryCodes: string[]
  updatedAt: string | null
}

export const DEFAULT_SITE_FEATURES: SiteFeatures = {
  filmWaitQueueEnabled: false,
  filmWaitQueueCapacity: 20,
  unavailableEnabled: false,
  blockedCountryCodes: [],
  updatedAt: null,
}

function toSiteFeatures(row: typeof jflxSiteFeatures.$inferSelect): SiteFeatures {
  return {
    filmWaitQueueEnabled: row.filmWaitQueueEnabled,
    filmWaitQueueCapacity: row.filmWaitQueueCapacity,
    unavailableEnabled: row.unavailableEnabled,
    blockedCountryCodes: row.blockedCountryCodes,
    updatedAt: row.updatedAt.toISOString(),
  }
}

export async function getSiteFeatures(): Promise<SiteFeatures> {
  try {
    const [row] = await db.select().from(jflxSiteFeatures).where(eq(jflxSiteFeatures.id, 1)).limit(1)
    return row ? toSiteFeatures(row) : DEFAULT_SITE_FEATURES
  } catch {
    return DEFAULT_SITE_FEATURES
  }
}

export async function saveSiteFeatures(input: {
  filmWaitQueueEnabled: boolean
  filmWaitQueueCapacity: number
  unavailableEnabled: boolean
  blockedCountryCodes: string[]
  updatedBy: string
}): Promise<SiteFeatures> {
  const [row] = await db
    .insert(jflxSiteFeatures)
    .values({ id: 1, ...input })
    .onConflictDoUpdate({
      target: jflxSiteFeatures.id,
      set: { ...input, updatedAt: new Date() },
    })
    .returning()

  if (!row) throw new Error("Site features were not saved")
  return toSiteFeatures(row)
}
