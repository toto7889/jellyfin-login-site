"use client"

import { useState } from "react"
import { ShieldAlert, X } from "lucide-react"
import { useJellyfin } from "@/components/jellyfin-provider"

export function SecurityConnectionAlert() {
  const { accessRisk, vpnDetection } = useJellyfin()
  const [dismissed, setDismissed] = useState(false)
  const flaggedSignals = [vpnDetection?.vpn && "VPN", vpnDetection?.proxy && "proxy", vpnDetection?.tor && "Tor", vpnDetection?.hosting && "hébergement", vpnDetection?.relay && "relais"]
    .filter(Boolean)
  const hasIpSignal = flaggedSignals.length > 0
  const hasFailedAttempts = Boolean(accessRisk?.suspicious)

  if (dismissed || (!hasIpSignal && !hasFailedAttempts)) return null

  return (
    <aside
      role="alert"
      aria-live="assertive"
      aria-atomic="true"
      className="fixed inset-x-4 bottom-20 z-50 flex items-start gap-3 rounded-2xl border border-destructive/30 bg-popover p-4 text-popover-foreground shadow-2xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-full sm:max-w-sm"
    >
      <ShieldAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-destructive" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">Connexion suspecte détectée</p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          {hasIpSignal ? `IPinfo signale : ${flaggedSignals.join(", ")}.` : "Plusieurs tentatives de connexion ont été refusées depuis cette adresse récemment."}
          {hasIpSignal && hasFailedAttempts ? " Des tentatives de connexion répétées ont aussi été relevées." : ""}
        </p>
        {accessRisk?.blockedUntil ? <p className="mt-2 text-xs text-muted-foreground">Accès temporairement limité jusqu&apos;à {new Date(accessRisk.blockedUntil).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}.</p> : null}
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="rounded-md p-1 text-muted-foreground transition hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label="Fermer l’alerte de sécurité"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </aside>
  )
}
