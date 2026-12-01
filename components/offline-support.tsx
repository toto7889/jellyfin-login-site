"use client"

import { useCallback, useEffect, useState } from "react"
import { AlertTriangle, LoaderCircle, RotateCw, Wifi, WifiOff } from "lucide-react"

type ConnectionState = "offline" | "slow" | null

export function OfflineSupport() {
  const [state, setState] = useState<ConnectionState>(null)
  const [checking, setChecking] = useState(false)

  const updateConnection = useCallback(() => {
    if (!navigator.onLine) {
      setState("offline")
      return
    }

    const connection = (navigator as Navigator & {
      connection?: { effectiveType?: string; downlink?: number; addEventListener?: (type: string, listener: () => void) => void; removeEventListener?: (type: string, listener: () => void) => void }
    }).connection
    const isSlow = connection?.effectiveType === "slow-2g" || connection?.effectiveType === "2g" || (connection?.downlink !== undefined && connection.downlink < 0.5)
    if (isSlow) setState("slow")
  }, [])

  useEffect(() => {
    updateConnection()
    const connection = (navigator as Navigator & { connection?: { addEventListener?: (type: string, listener: () => void) => void; removeEventListener?: (type: string, listener: () => void) => void } }).connection
    window.addEventListener("online", updateConnection)
    window.addEventListener("offline", updateConnection)
    connection?.addEventListener?.("change", updateConnection)
    if ("serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined)
    return () => {
      window.removeEventListener("online", updateConnection)
      window.removeEventListener("offline", updateConnection)
      connection?.removeEventListener?.("change", updateConnection)
    }
  }, [updateConnection])

  const retry = useCallback(async () => {
    setChecking(true)
    try {
      const response = await fetch(`/api/site-status?retry=${Date.now()}`, { cache: "no-store", signal: AbortSignal.timeout(6000) })
      if (!response.ok) throw new Error("Network request failed")
      const connection = (navigator as Navigator & { connection?: { effectiveType?: string; downlink?: number } }).connection
      const stillSlow = connection?.effectiveType === "slow-2g" || connection?.effectiveType === "2g" || (connection?.downlink !== undefined && connection.downlink < 0.5)
      setState(stillSlow ? "slow" : null)
    } catch {
      setState(navigator.onLine ? "slow" : "offline")
    } finally {
      setChecking(false)
    }
  }, [updateConnection])

  if (!state) return null

  const offline = state === "offline"
  const TitleIcon = offline ? WifiOff : AlertTriangle

  return (
    <section role="alert" aria-live="assertive" className="connection-alert" data-state={state}>
      <span className="connection-alert__icon" aria-hidden="true"><TitleIcon className="size-5" /></span>
      <div className="connection-alert__content">
        <p className="connection-alert__eyebrow">{offline ? "Connexion interrompue" : "Connexion ralentie pendant la navigation"}</p>
        <h2>{offline ? "Vous êtes hors ligne" : "Réseau instable détecté"}</h2>
        <p>{offline ? "Vérifiez votre connexion Internet pour retrouver votre médiathèque." : "Même si le site est déjà chargé, votre connexion vient de ralentir. Certains contenus Jellyfin peuvent mettre plus de temps à apparaître. Réessayez pour vérifier le réseau."}</p>
        <button type="button" className="connection-alert__retry" onClick={retry} disabled={checking}>
          {checking ? <LoaderCircle className="size-4 animate-spin" /> : offline ? <RotateCw className="size-4" /> : <Wifi className="size-4" />}
          {checking ? "Vérification…" : "Réessayer"}
        </button>
      </div>
      <span className="connection-alert__pulse" aria-hidden="true" />
    </section>
  )
}
