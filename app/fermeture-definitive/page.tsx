import type { Metadata } from "next"
import { SiteStatusScreen } from "@/components/site-status-screen"
import { DEFAULT_SITE_STATUS } from "@/lib/site-status-types"

export const metadata: Metadata = { title: "Fermeture définitive — JFLX", robots: { index: false, follow: false } }

export default function PermanentlyClosedPage() {
  return <SiteStatusScreen status={{ ...DEFAULT_SITE_STATUS, mode: "permanently_closed" }} />
}
