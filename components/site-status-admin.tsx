"use client"

import { useEffect, useState, type FormEvent } from "react"
import Link from "next/link"
import useSWR, { useSWRConfig } from "swr"
import { AlertTriangle, Check, CircleAlert, CircleCheck, Clock3, LockKeyhole, RefreshCw, ShieldCheck, Terminal, Wrench } from "lucide-react"
import { useJellyfin } from "@/components/jellyfin-provider"
import { SITE_STATUS_API_PATH } from "@/components/site-status-boundary"
import { isJellyfinAdministrator } from "@/lib/jellyfin"
import { SITE_STATUS_COPY, type SiteStatus, type SiteStatusMode } from "@/lib/site-status-types"

const statusOptions: Array<{ mode: SiteStatusMode; label: string; detail: string; href: string; icon: typeof Wrench }> = [
  { mode: "online", label: "En ligne", detail: "Rétablir l’accès normal au site.", href: "/", icon: CircleCheck },
  { mode: "not_found", label: "Page 404", detail: "Afficher une page introuvable sur tout le site.", href: "/404", icon: CircleAlert },
  { mode: "maintenance", label: "Maintenance", detail: "Informer les visiteurs d’une intervention en cours.", href: "/maintenance", icon: Wrench },
  { mode: "updating", label: "Mise à jour", detail: "Afficher une page pendant le déploiement d’une mise à jour.", href: "/mise-a-jour", icon: RefreshCw },
  { mode: "closed", label: "Fermeture temporaire", detail: "Annoncer une fermeture provisoire du site.", href: "/site-ferme", icon: Clock3 },
  { mode: "permanently_closed", label: "Fermeture définitive", detail: "Annoncer que le site ne rouvrira pas.", href: "/fermeture-definitive", icon: LockKeyhole },
  { mode: "safe_development", label: "Mode sans échec · diagnostic", detail: "Isoler le site sur l’écran de récupération et garder les fonctions d’administration protégées.", href: "/dem/sansechech/site", icon: Terminal },
  { mode: "safe_maintenance", label: "Mode sans échec · maintenance", detail: "Diriger les visites vers l’écran de maintenance et de récupération.", href: "/dem/sansechech/site", icon: Wrench },
]

async function fetchSiteStatus(url: string): Promise<SiteStatus> {
  const response = await fetch(url, { cache: "no-store" })
  if (!response.ok) throw new Error("Impossible de charger le statut du site.")
  return response.json() as Promise<SiteStatus>
}

export function SiteStatusAdminPanel() {
  const { session } = useJellyfin()
  const { mutate } = useSWRConfig()
  const { data: isAdmin, isLoading: checkingAccess } = useSWR(
    session ? ["jellyfin-site-admin", session.userId] : null,
    () => session ? isJellyfinAdministrator(session) : false,
  )
  const { data: currentStatus, error: statusError, isLoading: loadingStatus } = useSWR<SiteStatus>(SITE_STATUS_API_PATH, fetchSiteStatus, {
    refreshInterval: 15_000,
    revalidateOnFocus: true,
  })
  const [mode, setMode] = useState<SiteStatusMode>("online")
  const [title, setTitle] = useState("")
  const [message, setMessage] = useState("")
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; message: string } | null>(null)

  useEffect(() => {
    if (!currentStatus || dirty) return
    setMode(currentStatus.mode)
    setTitle(currentStatus.title)
    setMessage(currentStatus.message)
  }, [currentStatus, dirty])

  if (checkingAccess) {
    return <section className="rounded-3xl border border-white/10 bg-white/[.035] p-5 text-sm text-white/55 sm:p-7" aria-live="polite">Vérification des droits d’administration Jellyfin…</section>
  }

  if (!isAdmin) {
    return <section className="rounded-3xl border border-amber-200/15 bg-amber-200/[.04] p-5 sm:p-7"><div className="flex items-start gap-3"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-amber-200" /><div><h2 className="font-semibold text-white">Contrôle du site réservé</h2><p className="mt-1 text-sm leading-6 text-white/55">Ce panneau est visible uniquement aux administrateurs Jellyfin.</p></div></div></section>
  }

  const changeDraft = (change: () => void) => {
    change()
    setDirty(true)
    setFeedback(null)
  }

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!session || saving) return
    if (mode === "permanently_closed" && !window.confirm("Confirmer la fermeture définitive du site ? Les visiteurs ne verront plus son contenu.")) return
    setSaving(true)
    setFeedback(null)
    try {
      const response = await fetch(SITE_STATUS_API_PATH, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, title, message }),
      })
      const result = await response.json() as SiteStatus | { error?: string }
      if (!response.ok) throw new Error("error" in result ? result.error : "Enregistrement impossible.")
      const savedStatus = result as SiteStatus
      setMode(savedStatus.mode)
      setTitle(savedStatus.title)
      setMessage(savedStatus.message)
      setDirty(false)
      await mutate(SITE_STATUS_API_PATH, savedStatus, { revalidate: false })
      setFeedback({ kind: "success", message: mode === "online" ? "Le site est de nouveau accessible." : "Le nouveau statut est publié sur le site." })
    } catch (error) {
      setFeedback({ kind: "error", message: error instanceof Error ? error.message : "Enregistrement impossible." })
    } finally {
      setSaving(false)
    }
  }

  const activeLabel = mode === "online" ? "En ligne" : statusOptions.find((option) => option.mode === mode)?.label ?? "Statut personnalisé"

  return (
    <section className="overflow-hidden rounded-3xl border border-[#e50914]/20 bg-gradient-to-br from-[#1a1113] via-[#111114] to-[#0d0d10] p-5 sm:p-7" aria-labelledby="site-status-admin-title">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-[#e50914]/20 bg-[#e50914]/10"><ShieldCheck className="size-5 text-[#ff6670]" aria-hidden="true" /></div>
          <div><p className="text-xs font-semibold uppercase tracking-[.24em] text-[#ff6670]">Pilotage global</p><h2 id="site-status-admin-title" className="mt-1 text-xl font-bold sm:text-2xl">Disponibilité du site</h2><p className="mt-1 max-w-xl text-sm leading-6 text-white/50">Choisissez la page visible par les visiteurs. Le changement est partagé sur tous les appareils.</p></div>
        </div>
        <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs ${mode === "online" ? "border-emerald-300/20 bg-emerald-300/10 text-emerald-200" : "border-amber-200/20 bg-amber-200/10 text-amber-100"}`}><span className={`size-1.5 rounded-full ${mode === "online" ? "bg-emerald-300" : "bg-amber-200"}`} />{activeLabel}</span>
      </div>

      {loadingStatus ? <p className="mt-6 text-sm text-white/50" aria-live="polite">Chargement du statut actuel…</p> : statusError ? <p className="mt-6 rounded-xl border border-red-300/20 bg-red-300/[.06] p-3 text-sm text-red-100" role="alert">Le statut enregistré n’a pas pu être chargé.</p> : null}

      <form onSubmit={save} className="mt-7">
        <fieldset disabled={saving || loadingStatus}>
          <legend className="mb-3 text-sm font-medium text-white/75">Page à afficher</legend>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {statusOptions.map((option) => {
              const Icon = option.icon
              const selected = mode === option.mode
              return <label key={option.mode} className={`cursor-pointer rounded-2xl border p-4 text-left transition focus-within:outline-none focus-within:ring-2 focus-within:ring-[#e50914] ${selected ? "border-[#e50914]/55 bg-[#e50914]/[.09]" : "border-white/[.09] bg-white/[.025] hover:border-white/20 hover:bg-white/[.05]"}`}>
                <input type="radio" name="site-status-mode" value={option.mode} checked={selected} onChange={() => changeDraft(() => setMode(option.mode))} className="sr-only" />
                <span className="flex items-center justify-between gap-3"><span className="flex size-9 items-center justify-center rounded-xl bg-white/[.06]"><Icon className="size-4 text-white/75" aria-hidden="true" /></span>{selected ? <Check className="size-4 text-[#ff6670]" aria-hidden="true" /> : null}</span>
                <span className="mt-4 block font-semibold">{option.label}</span><span className="mt-1 block text-xs leading-5 text-white/45">{option.detail}</span>
              </label>
            })}
          </div>

          <nav aria-label="Aperçus des pages de statut" className="mt-3 flex flex-wrap gap-2">
            {statusOptions.map((option) => <Link key={option.href} href={option.href} target="_blank" rel="noreferrer" className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/55 transition hover:border-white/25 hover:text-white">Aperçu : {option.label}</Link>)}
          </nav>

          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            <label className="flex flex-col gap-2 text-sm font-medium text-white/75" htmlFor="site-status-title">Titre affiché <span className="text-xs font-normal text-white/40">Laisser vide pour le titre par défaut.</span>
              <input id="site-status-title" value={title} maxLength={120} onChange={(event) => changeDraft(() => setTitle(event.target.value))} className="min-h-11 rounded-xl border border-white/10 bg-black/20 px-3 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-[#e50914]/60 focus:ring-2 focus:ring-[#e50914]/15" placeholder={SITE_STATUS_COPY[mode].title} />
            </label>
            <label className="flex flex-col gap-2 text-sm font-medium text-white/75" htmlFor="site-status-message">Message visiteurs <span className="text-xs font-normal text-white/40">Laisser vide pour le message par défaut.</span>
              <textarea id="site-status-message" value={message} maxLength={800} rows={3} onChange={(event) => changeDraft(() => setMessage(event.target.value))} className="min-h-11 resize-y rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm leading-5 text-white outline-none transition placeholder:text-white/30 focus:border-[#e50914]/60 focus:ring-2 focus:ring-[#e50914]/15" placeholder={SITE_STATUS_COPY[mode].message} />
            </label>
          </div>
        </fieldset>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button type="submit" disabled={saving || loadingStatus} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#e50914] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#c80711] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-55">{saving ? <RefreshCw className="size-4 animate-spin" aria-hidden="true" /> : mode === "online" ? <CircleCheck className="size-4" aria-hidden="true" /> : <AlertTriangle className="size-4" aria-hidden="true" />}{saving ? "Publication…" : mode === "online" ? "Rétablir le site" : "Publier ce statut"}</button>
          {feedback ? <p className={`inline-flex items-center gap-2 text-sm ${feedback.kind === "success" ? "text-emerald-200" : "text-red-200"}`} role={feedback.kind === "error" ? "alert" : "status"}>{feedback.kind === "success" ? <Check className="size-4" aria-hidden="true" /> : <AlertTriangle className="size-4" aria-hidden="true" />}{feedback.message}</p> : null}
        </div>
        <p className="mt-4 text-xs leading-5 text-white/35">L’accès à /admin reste disponible même quand le site est en maintenance, pour pouvoir rétablir l’accès.</p>
        {currentStatus?.updatedAt ? <p className="mt-1 text-xs text-white/35">Dernière modification : {new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(currentStatus.updatedAt))}</p> : null}
      </form>
    </section>
  )
}
