"use client"

import { useState } from "react"
import useSWR from "swr"
import { RefreshCw, X } from "lucide-react"
import { useLocale } from "@/components/locale-provider"

async function fetchDeploymentVersion(url: string) {
  const response = await fetch(url, { cache: "no-store" })
  if (!response.ok) throw new Error("Unable to check for updates")
  return response.json() as Promise<{ version: string | null }>
}

export function DeploymentUpdateNotice({ initialVersion }: { initialVersion: string }) {
  const { t } = useLocale()
  const { data } = useSWR("/api/version", fetchDeploymentVersion, {
    refreshInterval: 60_000,
    revalidateOnFocus: true,
  })
  const [dismissedVersion, setDismissedVersion] = useState<string | null>(null)
  const version = data?.version
  const updateAvailable = Boolean(version && initialVersion !== "development" && version !== initialVersion)

  if (!updateAvailable || !version || dismissedVersion === version) return null

  return (
    <aside
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="fixed inset-x-4 bottom-20 z-50 flex items-start gap-3 rounded-2xl border border-border bg-popover p-4 text-popover-foreground shadow-2xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-full sm:max-w-sm"
    >
      <RefreshCw aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{t("updateTitle")}</p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t("updateDescription")}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-3 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          {t("updateAction")}
        </button>
      </div>
      <button
        type="button"
        onClick={() => setDismissedVersion(version)}
        className="rounded-md p-1 text-muted-foreground transition hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={t("close")}
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </aside>
  )
}
