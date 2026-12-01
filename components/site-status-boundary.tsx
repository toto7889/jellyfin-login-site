"use client"

import useSWR from "swr"
import { usePathname } from "next/navigation"
import { SiteStatusScreen } from "@/components/site-status-screen"
import type { SiteStatus } from "@/lib/site-status-types"

export const SITE_STATUS_API_PATH = "/api/site-status"

async function fetchSiteStatus(url: string): Promise<SiteStatus> {
  const response = await fetch(url, { cache: "no-store" })
  if (!response.ok) throw new Error("Impossible de lire le statut du site.")
  return response.json() as Promise<SiteStatus>
}

const statusPreviewPaths = new Set([
  "/404",
  "/maintenance",
  "/mise-a-jour",
  "/site-ferme",
  "/fermeture-definitive",
])

export function SiteStatusBoundary({ initialStatus, children }: { initialStatus: SiteStatus; children: React.ReactNode }) {
  const pathname = usePathname()
  const { data } = useSWR<SiteStatus>(SITE_STATUS_API_PATH, fetchSiteStatus, {
    fallbackData: initialStatus,
    refreshInterval: 15_000,
    revalidateOnFocus: true,
  })
  const isAdmin = pathname === "/admin" || pathname?.startsWith("/admin/")
  const isStatusPreview = pathname ? statusPreviewPaths.has(pathname) : false
  const isLoginOrError = pathname === "/login" || pathname?.startsWith("/errors/")

  if (!isAdmin && !isStatusPreview && !isLoginOrError && data && data.mode !== "online") {
    return <SiteStatusScreen status={data} />
  }

  return children
}
