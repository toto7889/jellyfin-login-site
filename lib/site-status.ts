import "server-only"
import { eq } from "drizzle-orm"
import { db } from "@/lib/db"
import { jflxSiteStatus } from "@/lib/db/schema"
import { DEFAULT_SITE_STATUS, isSiteStatusMode, type SiteStatus, type SiteStatusMode } from "@/lib/site-status-types"

function toSiteStatus(row: typeof jflxSiteStatus.$inferSelect): SiteStatus {
  return {
    mode: isSiteStatusMode(row.mode) ? row.mode : "online",
    title: row.title,
    message: row.message,
    updatedAt: row.updatedAt.toISOString(),
  }
}

export async function getSiteStatus(): Promise<SiteStatus> {
  try {
    const [row] = await db.select().from(jflxSiteStatus).where(eq(jflxSiteStatus.id, 1)).limit(1)
    return row ? toSiteStatus(row) : DEFAULT_SITE_STATUS
  } catch {
    return DEFAULT_SITE_STATUS
  }
}

export async function saveSiteStatus(input: {
  mode: SiteStatusMode
  title: string
  message: string
  updatedBy: string
}): Promise<SiteStatus> {
  const [row] = await db
    .insert(jflxSiteStatus)
    .values({ id: 1, ...input })
    .onConflictDoUpdate({
      target: jflxSiteStatus.id,
      set: { ...input, updatedAt: new Date() },
    })
    .returning()

  if (!row) throw new Error("Site status was not saved")
  return toSiteStatus(row)
}
