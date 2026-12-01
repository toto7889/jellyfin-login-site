import Link from "next/link"
import { AlertTriangle, CircleAlert, LockKeyhole, RefreshCw, Wrench, type LucideIcon } from "lucide-react"
import { SITE_STATUS_COPY, type SiteStatus, type SiteStatusMode } from "@/lib/site-status-types"

const statusVisuals: Record<SiteStatusMode, { icon: LucideIcon; label: string; accent: string; iconWrap: string }> = {
  online: { icon: Wrench, label: "En ligne", accent: "text-emerald-300", iconWrap: "border-emerald-300/20 bg-emerald-300/10" },
  not_found: { icon: CircleAlert, label: "Page indisponible", accent: "text-[#f25b64]", iconWrap: "border-[#f25b64]/25 bg-[#f25b64]/10" },
  maintenance: { icon: Wrench, label: "Maintenance", accent: "text-amber-200", iconWrap: "border-amber-200/20 bg-amber-200/10" },
  updating: { icon: RefreshCw, label: "Mise à jour", accent: "text-sky-200", iconWrap: "border-sky-200/20 bg-sky-200/10" },
  closed: { icon: LockKeyhole, label: "Fermeture temporaire", accent: "text-orange-200", iconWrap: "border-orange-200/20 bg-orange-200/10" },
  permanently_closed: { icon: AlertTriangle, label: "Fermeture définitive", accent: "text-rose-200", iconWrap: "border-rose-200/20 bg-rose-200/10" },
}

export function SiteStatusScreen({ status }: { status: SiteStatus }) {
  const visual = statusVisuals[status.mode]
  const Icon = visual.icon
  const fallback = SITE_STATUS_COPY[status.mode]
  const title = status.title.trim() || fallback.title
  const message = status.message.trim() || fallback.message

  return (
    <main className={`site-status-screen relative grid min-h-dvh place-items-center overflow-hidden bg-[#08090d] px-5 py-14 text-white ${status.mode === "closed" ? "site-status-screen--closed" : ""}`} aria-labelledby="site-status-title">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_38%,rgba(229,9,20,0.12),transparent_56%)]" />
      {status.mode === "closed" ? <div className="site-closure-orbit" aria-hidden="true"><span /><span /><span /></div> : null}
      <section className={`site-status-content relative w-full max-w-2xl text-center ${status.mode === "closed" ? "site-status-content--closed" : ""}`}>
        <div className={`site-status-icon mx-auto flex size-16 items-center justify-center rounded-2xl border ${visual.iconWrap}`}>
          <Icon className={`size-7 ${visual.accent}`} aria-hidden="true" />
        </div>
        {status.mode === "not_found" ? <p className="mt-8 font-mono text-7xl font-black tracking-[-0.08em] text-white/15 sm:text-8xl">404</p> : null}
        <p className={`mt-8 text-xs font-semibold uppercase tracking-[0.28em] ${visual.accent}`}>JFLX · {status.mode === "closed" ? "Fermé par l’administrateur" : visual.label}</p>
        <h1 id="site-status-title" className="mt-4 text-balance text-3xl font-bold tracking-tight sm:text-5xl">{title}</h1>
        <p className="mx-auto mt-5 max-w-xl text-pretty text-base leading-7 text-white/60 sm:text-lg">{message}</p>
        <div className="mx-auto mt-10 flex max-w-md items-center justify-center gap-3 rounded-2xl border border-white/[.08] bg-white/[.035] px-4 py-3 text-left text-xs leading-5 text-white/45">
          <span className="size-2 shrink-0 rounded-full bg-white/30" aria-hidden="true" />
          <span>Le statut sera actualisé automatiquement dès que le site sera de nouveau disponible.</span>
        </div>
        <Link href="/admin" className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full border border-white/15 px-5 text-sm font-medium text-white/75 transition hover:border-white/30 hover:bg-white/[.06] hover:text-white">Accès administrateur</Link>
      </section>
    </main>
  )
}
