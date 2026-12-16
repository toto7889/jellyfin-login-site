"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import useSWR from "swr"
import { CheckCircle2, RefreshCw, X } from "lucide-react"
import { useLocale } from "@/components/locale-provider"

type ServiceWorkerRegistrationWithUpdate = ServiceWorkerRegistration & { waiting: ServiceWorker | null }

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
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null)
  const [applyingUpdate, setApplyingUpdate] = useState(false)
  const applyingUpdateRef = useRef(false)
  const [dismissedVersion, setDismissedVersion] = useState<string | null>(null)
  const version = data?.version
  const deploymentUpdateAvailable = Boolean(version && initialVersion !== "development" && version !== initialVersion)
  const updateAvailable = deploymentUpdateAvailable || Boolean(waitingWorker)
  const updateKey = waitingWorker ? "service-worker-update" : version

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return

    let registration: ServiceWorkerRegistrationWithUpdate | null = null
    const revealWaitingWorker = () => {
      if (registration?.waiting) setWaitingWorker(registration.waiting)
    }
    const onControllerChange = () => {
      if (applyingUpdateRef.current) window.location.reload()
    }
    const onUpdateFound = () => {
      const installingWorker = registration?.installing
      if (!installingWorker) return
      installingWorker.addEventListener("statechange", () => {
        if (installingWorker.state === "installed" && navigator.serviceWorker.controller) revealWaitingWorker()
      })
    }

    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange)
    void navigator.serviceWorker.getRegistration("/").then((currentRegistration) => {
      if (!currentRegistration) return
      registration = currentRegistration as ServiceWorkerRegistrationWithUpdate
      revealWaitingWorker()
      registration.addEventListener("updatefound", onUpdateFound)
      void registration.update().catch(() => undefined)
    }).catch(() => undefined)

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void registration?.update().catch(() => undefined)
    }, 5 * 60_000)
    const onFocus = () => {
      if (document.visibilityState === "visible") void registration?.update().catch(() => undefined)
    }
    window.addEventListener("focus", onFocus)

    return () => {
      window.clearInterval(interval)
      window.removeEventListener("focus", onFocus)
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange)
      registration?.removeEventListener("updatefound", onUpdateFound)
    }
  }, [])

  const applyUpdate = useCallback(() => {
    if (waitingWorker) {
      applyingUpdateRef.current = true
      setApplyingUpdate(true)
      waitingWorker.postMessage({ type: "SKIP_WAITING" })
      return
    }
    window.location.reload()
  }, [waitingWorker])

  if (!updateAvailable || dismissedVersion === updateKey) return null

  return (
    <aside
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="fixed inset-x-3 bottom-20 z-50 flex items-start gap-3 rounded-2xl border border-border bg-popover p-4 text-popover-foreground shadow-2xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-full sm:max-w-md"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary" aria-hidden="true"><CheckCircle2 className="size-5" /></span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{waitingWorker ? "Une nouvelle version de JFLX est prête" : t("updateTitle")}</p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{waitingWorker ? "Les améliorations sont téléchargées. Actualisez pour profiter de la dernière version, sans perdre votre session." : t("updateDescription")}</p>
        <button
          type="button"
          onClick={applyUpdate}
          disabled={applyingUpdate}
          className="mt-3 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-60"
        >
          {applyingUpdate ? <RefreshCw aria-hidden="true" className="size-4 animate-spin" /> : <RefreshCw aria-hidden="true" className="size-4" />}
          {applyingUpdate ? "Mise à jour…" : waitingWorker ? "Mettre à jour maintenant" : t("updateAction")}
        </button>
      </div>
      <button
        type="button"
        onClick={() => setDismissedVersion(updateKey ?? null)}
        className="rounded-md p-1 text-muted-foreground transition hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={t("close")}
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </aside>
  )
}
