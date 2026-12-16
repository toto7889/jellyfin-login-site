"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState, useSyncExternalStore } from "react"
import { ArrowLeft, ArrowRight, Check, Download, LockKeyhole, Play, ShieldCheck, Smartphone } from "lucide-react"
import { Button } from "@/components/ui/button"

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

type PwaSetupFlowProps = {
  authenticated: boolean
  userName: string | null
}

function subscribeToDeviceChanges() {
  return () => undefined
}

function getIsIosDevice() {
  return typeof navigator !== "undefined" && /iPad|iPhone|iPod/.test(navigator.userAgent)
}

function getServerIsIosDevice() {
  return false
}

export function PwaSetupFlow({ authenticated, userName }: PwaSetupFlowProps) {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [isInstalled, setIsInstalled] = useState(false)
  const [isStandalone, setIsStandalone] = useState(false)
  const isIos = useSyncExternalStore(subscribeToDeviceChanges, getIsIosDevice, getServerIsIosDevice)
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const displayMode = window.matchMedia("(display-mode: standalone)")
    const updateInstalled = () => {
      const navigatorWithStandalone = navigator as Navigator & { standalone?: boolean }
      const runningStandalone = displayMode.matches || navigatorWithStandalone.standalone === true
      setIsStandalone(runningStandalone)
      setIsInstalled(runningStandalone)
    }
    const onBeforeInstall = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as InstallPromptEvent)
    }
    const onInstalled = () => {
      setIsInstalled(true)
      setInstallPrompt(null)
    }

    updateInstalled()
    displayMode.addEventListener("change", updateInstalled)
    window.addEventListener("beforeinstallprompt", onBeforeInstall)
    window.addEventListener("appinstalled", onInstalled)
    return () => {
      displayMode.removeEventListener("change", updateInstalled)
      window.removeEventListener("beforeinstallprompt", onBeforeInstall)
      window.removeEventListener("appinstalled", onInstalled)
    }
  }, [])

  useEffect(() => {
    if (isStandalone && authenticated) router.replace("/pwa/home")
  }, [authenticated, isStandalone, router])

  async function installApp() {
    if (!installPrompt) return
    setError(null)
    try {
      await installPrompt.prompt()
      const choice = await installPrompt.userChoice
      if (choice.outcome === "accepted") setIsInstalled(true)
    } catch {
      setError("L’installation n’a pas pu démarrer. Utilisez le menu de votre navigateur pour ajouter JFLX à l’écran d’accueil.")
    } finally {
      setInstallPrompt(null)
    }
  }

  async function finishSetup() {
    setError(null)
    setIsSaving(true)
    try {
      const response = await fetch("/api/pwa/setup", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
      })
      const result = await response.json() as { error?: string }
      if (!response.ok) throw new Error(result.error ?? "La configuration n’a pas pu être enregistrée.")
      router.replace("/pwa/home")
      router.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "La configuration n’a pas pu être enregistrée.")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <main className="min-h-dvh bg-background text-foreground">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/pwa" aria-label="JFLX, guide d’installation" className="flex items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <span className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground"><Play className="size-4 fill-current" /></span>
          <span className="text-lg font-black tracking-[-.07em]">JFLX <span className="ml-1 text-[9px] font-semibold tracking-[.25em] text-muted-foreground">JELLYFIN</span></span>
        </Link>
        <span className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex"><LockKeyhole className="size-3.5" />Connexion privée et sécurisée</span>
      </header>

      <div className="mx-auto grid min-h-[calc(100dvh-80px)] w-full max-w-6xl items-center gap-10 px-5 pb-10 pt-3 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(340px,440px)] lg:gap-16">
        <section className="max-w-2xl" aria-labelledby="pwa-title">
          <p className="mb-5 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[.2em] text-primary"><Smartphone className="size-4" />Votre application cinéma</p>
          <h1 id="pwa-title" className="max-w-xl text-balance text-4xl font-bold leading-[1.04] tracking-[-.05em] sm:text-6xl">Votre cinéma, <span className="text-primary">à portée de main.</span></h1>
          <p className="mt-5 max-w-xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">Installez JFLX sur votre écran d’accueil, puis connectez votre compte Jellyfin pour retrouver votre médiathèque dans une expérience mobile dédiée.</p>
          <ol aria-label="Étapes de configuration" className="mt-9 hidden flex-col gap-4 border-l border-border pl-5 sm:flex sm:pl-6">
            <li className={`relative flex gap-4 ${step === 0 ? "text-foreground" : "text-muted-foreground"}`}>
              <span aria-hidden="true" className={`absolute -left-[1.67rem] top-0.5 grid size-7 place-items-center rounded-full border ${step === 0 ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"}`}>{step > 0 ? <Check className="size-3.5" /> : "1"}</span>
              <span><strong className="block text-sm font-semibold">Installez JFLX</strong><span className="mt-1 block text-sm text-muted-foreground">Un raccourci rapide, dans une fenêtre sans barre de navigateur.</span></span>
            </li>
            <li className={`relative flex gap-4 ${step === 1 ? "text-foreground" : "text-muted-foreground"}`}>
              <span aria-hidden="true" className={`absolute -left-[1.67rem] top-0.5 grid size-7 place-items-center rounded-full border ${step === 1 ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"}`}>2</span>
              <span><strong className="block text-sm font-semibold">Connectez Jellyfin</strong><span className="mt-1 block text-sm text-muted-foreground">Votre compte et votre session restent protégés par JFLX.</span></span>
            </li>
          </ol>
        </section>

        <section aria-labelledby="setup-card-title" className="w-full rounded-3xl border border-border bg-card p-6 shadow-2xl sm:p-8">
          <div className="flex items-center justify-between gap-4">
            <div><p className="text-xs font-semibold uppercase tracking-[.18em] text-primary">Configuration guidée</p><h2 id="setup-card-title" className="mt-2 text-2xl font-semibold tracking-tight">{step === 0 ? "Installer l’application" : "Connexion sécurisée"}</h2></div>
            <span className="shrink-0 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground">Étape {step + 1} sur 2</span>
          </div>
          <div className="mt-6 h-1 overflow-hidden rounded-full bg-muted" aria-hidden="true"><div className={`h-full rounded-full bg-primary transition-all duration-300 ${step === 0 ? "w-1/2" : "w-full"}`} /></div>

          {step === 0 ? (
            <div className="mt-7 flex flex-col gap-5">
              {isInstalled ? (
                <div className="flex items-start gap-3 rounded-2xl border border-border bg-background p-4" role="status"><Check className="mt-0.5 size-5 shrink-0 text-primary" /><div><p className="text-sm font-semibold">JFLX est installé</p><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{isStandalone ? "Vous utilisez actuellement l’application installée." : "Ouvrez l’icône JFLX de votre écran d’accueil pour lancer l’application dédiée."}</p></div></div>
              ) : installPrompt ? (
                <Button type="button" onClick={() => void installApp()} className="h-12 w-full justify-center gap-2 rounded-xl font-semibold"><Download className="size-4" />Installer JFLX</Button>
              ) : (
                <div className="rounded-2xl border border-border bg-background p-4">
                  <p className="text-sm font-semibold">Ajoutez JFLX à votre écran d’accueil</p>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{isIos ? "Dans Safari, touchez Partager puis « Sur l’écran d’accueil »." : "Dans le menu de votre navigateur, choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil »."}</p>
                </div>
              )}
              <p className="text-xs leading-relaxed text-muted-foreground">L’installation est facultative : vous pouvez continuer et utiliser JFLX directement dans le navigateur.</p>
              <Button type="button" variant="outline" onClick={() => setStep(1)} className="h-12 w-full justify-center gap-2 rounded-xl">Continuer <ArrowRight className="size-4" /></Button>
            </div>
          ) : (
            <div className="mt-7 flex flex-col gap-5">
              {authenticated ? (
                <div className="flex items-start gap-3 rounded-2xl border border-border bg-background p-4" role="status"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" /><div><p className="text-sm font-semibold">Compte Jellyfin connecté</p><p className="mt-1 text-sm text-muted-foreground">Session sécurisée pour {userName ?? "votre compte"}.</p></div></div>
              ) : (
                <div className="rounded-2xl border border-border bg-background p-4"><p className="text-sm font-semibold">Votre compte Jellyfin</p><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Connectez-vous avec les identifiants de votre médiathèque. JFLX ne crée pas de mot de passe et ne stocke pas vos identifiants Jellyfin.</p></div>
              )}
              {error ? <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-foreground">{error}</p> : null}
              <div className="flex flex-col-reverse gap-2 sm:flex-row">
                <Button type="button" variant="ghost" onClick={() => { setError(null); setStep(0) }} className="h-12 justify-center gap-2 rounded-xl"><ArrowLeft className="size-4" />Retour</Button>
                {authenticated ? (
                  <Button type="button" onClick={() => void finishSetup()} disabled={isSaving} className="h-12 flex-1 justify-center gap-2 rounded-xl font-semibold">{isSaving ? "Enregistrement…" : "Ouvrir ma médiathèque"}<ArrowRight className="size-4" /></Button>
                ) : (
                  <Link href="/login?next=%2Fpwa" className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><LockKeyhole className="size-4" />Se connecter à Jellyfin<ArrowRight className="size-4" /></Link>
                )}
              </div>
            </div>
          )}
          <p className="mt-7 flex items-center justify-center gap-2 border-t border-border pt-5 text-center text-xs text-muted-foreground"><LockKeyhole className="size-3.5" />Vos identifiants restent entre vous et Jellyfin.</p>
        </section>
      </div>
    </main>
  )
}
