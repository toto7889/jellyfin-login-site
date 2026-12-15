"use client"

import { useEffect, useState } from "react"
import { AlertTriangle, X } from "lucide-react"

const SLOW_LOAD_THRESHOLD_MS = 4_000

export function SitePerformanceAlert() {
  const [loadDuration, setLoadDuration] = useState<number | null>(null)

  useEffect(() => {
    const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined
    const elapsed = navigation?.loadEventEnd ? navigation.loadEventEnd - navigation.startTime : performance.now()

    if (elapsed >= SLOW_LOAD_THRESHOLD_MS) {
      setLoadDuration(Math.round(elapsed))
      return
    }

    const timer = window.setTimeout(() => {
      const completedLoad = navigation?.loadEventEnd ? navigation.loadEventEnd - navigation.startTime : performance.now()
      if (completedLoad >= SLOW_LOAD_THRESHOLD_MS) setLoadDuration(Math.round(completedLoad))
    }, SLOW_LOAD_THRESHOLD_MS - elapsed)

    return () => window.clearTimeout(timer)
  }, [])

  if (loadDuration === null) return null

  return (
    <aside
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="fixed inset-x-4 bottom-20 z-50 flex items-start gap-3 rounded-2xl border border-border bg-popover p-4 text-popover-foreground shadow-2xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-full sm:max-w-sm"
    >
      <AlertTriangle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">Chargement lent détecté</p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          Cette page met plus de {Math.round(SLOW_LOAD_THRESHOLD_MS / 1_000)} secondes à s’afficher. Cela peut venir du réseau ou du serveur Jellyfin.
        </p>
        <p className="mt-2 font-mono text-xs text-muted-foreground">Temps observé : {(loadDuration / 1_000).toFixed(1)} s</p>
      </div>
      <button
        type="button"
        onClick={() => setLoadDuration(null)}
        className="rounded-md p-1 text-muted-foreground transition hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label="Fermer l’avertissement de chargement lent"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </aside>
  )
}
