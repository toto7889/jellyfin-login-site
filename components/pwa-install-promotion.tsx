"use client"

import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { ArrowRight, Download, MonitorSmartphone, X } from "lucide-react"
import { Button } from "@/components/ui/button"

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

const DISMISSAL_KEY = "jflx-install-promo-dismissed"

function isAppInstalled() {
  const standaloneNavigator = navigator as Navigator & { standalone?: boolean }
  return window.matchMedia("(display-mode: standalone)").matches || standaloneNavigator.standalone === true
}

export function PwaInstallPromotion() {
  const pathname = usePathname()
  const [visible, setVisible] = useState(false)
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(false)
  const actionRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    let timer: number | undefined
    const checkInstalled = () => {
      const appInstalled = isAppInstalled()
      setInstalled(appInstalled)
      if (appInstalled) setVisible(false)
    }
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as InstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setVisible(false)
      setInstallPrompt(null)
    }

    checkInstalled()
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt)
    window.addEventListener("appinstalled", onInstalled)
    const displayMode = window.matchMedia("(display-mode: standalone)")
    displayMode.addEventListener("change", checkInstalled)

    if (!isAppInstalled() && pathname !== "/pwa" && !pathname.startsWith("/pwa/") && sessionStorage.getItem(DISMISSAL_KEY) !== "yes") {
      timer = window.setTimeout(() => setVisible(true), 2800)
    }

    return () => {
      if (timer) window.clearTimeout(timer)
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt)
      window.removeEventListener("appinstalled", onInstalled)
      displayMode.removeEventListener("change", checkInstalled)
    }
  }, [pathname])

  useEffect(() => {
    if (!visible) return
    actionRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        dismiss()
        return
      }
      if (event.key !== "Tab") return
      const dialog = actionRef.current?.closest<HTMLElement>("[role='dialog']")
      const focusable = dialog?.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], [tabindex]:not([tabindex='-1'])")
      if (!focusable?.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [visible])

  function dismiss() {
    sessionStorage.setItem(DISMISSAL_KEY, "yes")
    setVisible(false)
  }

  async function launchInstallFlow() {
    if (!installPrompt) {
      window.location.assign("/pwa")
      return
    }
    try {
      await installPrompt.prompt()
      const choice = await installPrompt.userChoice
      if (choice.outcome === "accepted") {
        setInstalled(true)
        setVisible(false)
      }
    } finally {
      setInstallPrompt(null)
    }
  }

  if (!visible || installed) return null

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-background/65 p-3 backdrop-blur-sm sm:items-center sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) dismiss() }}>
      <section role="dialog" aria-modal="true" aria-labelledby="install-promo-title" aria-describedby="install-promo-description" className="w-full max-w-md rounded-3xl border border-border bg-card p-5 text-card-foreground shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground"><MonitorSmartphone aria-hidden="true" className="size-5" /></span>
            <div><p className="text-xs font-semibold uppercase tracking-[.16em] text-primary">JFLX · Application web</p><h2 id="install-promo-title" className="mt-1 text-xl font-semibold tracking-tight">Emportez votre cinéma</h2></div>
          </div>
          <button type="button" onClick={dismiss} aria-label="Fermer la fenêtre d’installation" className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><X aria-hidden="true" className="size-4" /></button>
        </div>
        <p id="install-promo-description" className="mt-4 text-sm leading-relaxed text-muted-foreground">Installez JFLX sur cet appareil pour retrouver votre médiathèque dans une expérience dédiée, rapide et accessible depuis votre écran d’accueil.</p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Button ref={actionRef} type="button" onClick={() => void launchInstallFlow()} className="h-11 flex-1 justify-center gap-2 rounded-xl font-semibold"><Download aria-hidden="true" data-icon="inline-start" />{installPrompt ? "Installer JFLX" : "Passer sur l’application"}<ArrowRight aria-hidden="true" data-icon="inline-end" /></Button>
          <Button type="button" variant="ghost" onClick={dismiss} className="h-11 rounded-xl px-5">Plus tard</Button>
        </div>
        {!installPrompt ? <p className="mt-3 text-center text-xs leading-relaxed text-muted-foreground">Le guide vous indiquera comment l’ajouter depuis votre navigateur.</p> : null}
      </section>
    </div>
  )
}
