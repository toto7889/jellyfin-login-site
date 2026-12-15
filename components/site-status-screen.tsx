"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { AlertTriangle, CircleAlert, LockKeyhole, RefreshCw, Terminal, Wrench, type LucideIcon } from "lucide-react"
import { isLocaleLanguage, type LocaleLanguage } from "@/lib/locale"
import { SITE_STATUS_COPY, type SiteStatus, type SiteStatusMode } from "@/lib/site-status-types"

const statusVisuals: Record<SiteStatusMode, { icon: LucideIcon; label: string; accent: string; iconWrap: string }> = {
  online: { icon: Wrench, label: "En ligne", accent: "text-emerald-300", iconWrap: "border-emerald-300/20 bg-emerald-300/10" },
  not_found: { icon: CircleAlert, label: "Page indisponible", accent: "text-[#f25b64]", iconWrap: "border-[#f25b64]/25 bg-[#f25b64]/10" },
  maintenance: { icon: Wrench, label: "Maintenance", accent: "text-amber-200", iconWrap: "border-amber-200/20 bg-amber-200/10" },
  updating: { icon: RefreshCw, label: "Mise à jour", accent: "text-sky-200", iconWrap: "border-sky-200/20 bg-sky-200/10" },
  closed: { icon: LockKeyhole, label: "Fermeture temporaire", accent: "text-orange-200", iconWrap: "border-orange-200/20 bg-orange-200/10" },
  permanently_closed: { icon: AlertTriangle, label: "Fermeture définitive", accent: "text-rose-200", iconWrap: "border-rose-200/20 bg-rose-200/10" },
  safe_development: { icon: Terminal, label: "Récupération · diagnostic", accent: "text-sky-200", iconWrap: "border-sky-200/20 bg-sky-200/10" },
  safe_maintenance: { icon: Wrench, label: "Récupération · maintenance", accent: "text-amber-200", iconWrap: "border-amber-200/20 bg-amber-200/10" },
}

const localizedStatus: Partial<Record<LocaleLanguage, { labels: Record<SiteStatusMode, string>; defaultTitles: Record<SiteStatusMode, string>; defaultMessages: Record<SiteStatusMode, string>; refreshed: string; admin: string }>> = {
  fr: {
    labels: { online: "En ligne", not_found: "Page indisponible", maintenance: "Maintenance", updating: "Mise à jour", closed: "Fermeture temporaire", permanently_closed: "Fermeture définitive", safe_development: "Récupération · diagnostic", safe_maintenance: "Récupération · maintenance" },
    defaultTitles: Object.fromEntries(Object.entries(SITE_STATUS_COPY).map(([mode, copy]) => [mode, copy.title])) as Record<SiteStatusMode, string>,
    defaultMessages: Object.fromEntries(Object.entries(SITE_STATUS_COPY).map(([mode, copy]) => [mode, copy.message])) as Record<SiteStatusMode, string>,
    refreshed: "Le statut sera actualisé automatiquement dès que le site sera de nouveau disponible.", admin: "Accès administrateur",
  },
  en: {
    labels: { online: "Online", not_found: "Page unavailable", maintenance: "Maintenance", updating: "Updating", closed: "Temporarily closed", permanently_closed: "Permanently closed", safe_development: "Recovery · diagnostics", safe_maintenance: "Recovery · maintenance" },
    defaultTitles: { online: "The site is online", not_found: "This page could not be found", maintenance: "Maintenance in progress", updating: "Update in progress", closed: "Site temporarily closed by administrator", permanently_closed: "Site permanently closed", safe_development: "Safe mode — diagnostics", safe_maintenance: "Safe mode — maintenance" },
    defaultMessages: { online: "The site is available as usual.", not_found: "The site is temporarily unavailable. Please try again later.", maintenance: "We are carrying out maintenance to improve your experience. Please check back soon.", updating: "The site is being updated and will be available again shortly.", closed: "The administrator has temporarily closed access to the site.", permanently_closed: "This site is no longer available.", safe_development: "The site is running in limited diagnostic mode. Administrative controls remain protected.", safe_maintenance: "The site is temporarily in maintenance. An administrator can restore normal operation from recovery." },
    refreshed: "This status updates automatically when the site becomes available again.", admin: "Administrator access",
  },
  de: {
    labels: { online: "Online", not_found: "Seite nicht verfügbar", maintenance: "Wartungsarbeiten", updating: "Aktualisierung", closed: "Vorübergehend geschlossen", permanently_closed: "Dauerhaft geschlossen", safe_development: "Wiederherstellung · Diagnose", safe_maintenance: "Wiederherstellung · Wartung" },
    defaultTitles: { online: "Die Website ist online", not_found: "Diese Seite wurde nicht gefunden", maintenance: "Wartungsarbeiten", updating: "Aktualisierung läuft", closed: "Website vorübergehend geschlossen", permanently_closed: "Website dauerhaft geschlossen", safe_development: "Abgesicherter Modus — Diagnose", safe_maintenance: "Abgesicherter Modus — Wartung" },
    defaultMessages: { online: "Die Website ist wie gewohnt erreichbar.", not_found: "Die Website ist vorübergehend nicht verfügbar. Bitte versuchen Sie es später erneut.", maintenance: "Wir führen Wartungsarbeiten durch. Bitte besuchen Sie uns bald wieder.", updating: "Die Website wird aktualisiert und ist bald wieder verfügbar.", closed: "Der Administrator hat den Zugriff vorübergehend geschlossen.", permanently_closed: "Diese Website ist nicht mehr verfügbar.", safe_development: "Die Website läuft in einem eingeschränkten Diagnosemodus. Administrationsfunktionen bleiben geschützt.", safe_maintenance: "Die Website befindet sich vorübergehend in Wartung. Ein Administrator kann den Normalbetrieb wiederherstellen." },
    refreshed: "Der Status wird automatisch aktualisiert, sobald die Website wieder verfügbar ist.", admin: "Administratorzugang",
  },
  nl: {
    labels: { online: "Online", not_found: "Pagina niet beschikbaar", maintenance: "Onderhoud", updating: "Update", closed: "Tijdelijk gesloten", permanently_closed: "Permanent gesloten", safe_development: "Herstel · diagnose", safe_maintenance: "Herstel · onderhoud" },
    defaultTitles: { online: "De website is online", not_found: "Deze pagina is niet gevonden", maintenance: "Onderhoud bezig", updating: "Update bezig", closed: "Website tijdelijk gesloten", permanently_closed: "Website permanent gesloten", safe_development: "Veilige modus — diagnose", safe_maintenance: "Veilige modus — onderhoud" },
    defaultMessages: { online: "De website is normaal beschikbaar.", not_found: "De website is tijdelijk niet beschikbaar. Probeer het later opnieuw.", maintenance: "We voeren onderhoud uit om je ervaring te verbeteren. Kom binnenkort terug.", updating: "De website wordt bijgewerkt en is binnenkort weer beschikbaar.", closed: "De beheerder heeft de toegang tijdelijk gesloten.", permanently_closed: "Deze website is niet meer beschikbaar.", safe_development: "De website draait in een beperkte diagnosestand. Beheerfuncties blijven beschermd.", safe_maintenance: "De website is tijdelijk in onderhoud. Een beheerder kan de normale werking herstellen." },
    refreshed: "De status wordt automatisch bijgewerkt zodra de website weer beschikbaar is.", admin: "Beheerderstoegang",
  },
  ru: {
    labels: { online: "В сети", not_found: "Страница недоступна", maintenance: "Обслуживание", updating: "Обновление", closed: "Временно закрыт", permanently_closed: "Закрыт навсегда", safe_development: "Восстановление · диагностика", safe_maintenance: "Восстановление · обслуживание" },
    defaultTitles: { online: "Сайт работает", not_found: "Страница не найдена", maintenance: "Ведутся работы", updating: "Идёт обновление", closed: "Сайт временно закрыт", permanently_closed: "Сайт закрыт навсегда", safe_development: "Безопасный режим — диагностика", safe_maintenance: "Безопасный режим — обслуживание" },
    defaultMessages: { online: "Сайт доступен в обычном режиме.", not_found: "Сайт временно недоступен. Попробуйте позже.", maintenance: "Мы проводим техническое обслуживание. Загляните позже.", updating: "Сайт обновляется и скоро снова будет доступен.", closed: "Администратор временно закрыл доступ к сайту.", permanently_closed: "Этот сайт больше недоступен.", safe_development: "Сайт работает в ограниченном режиме диагностики. Административные функции защищены.", safe_maintenance: "На сайте временно ведутся работы. Администратор может восстановить обычный режим." },
    refreshed: "Статус обновится автоматически, когда сайт снова станет доступен.", admin: "Вход администратора",
  },
}

export function SiteStatusScreen({ status }: { status: SiteStatus }) {
  const pathname = usePathname() ?? "/"
  const routeLocale = pathname.match(/^\/(fr|be|de|en|nl|ru|es|it)(?:\/|$)/)?.[1]
  const language: LocaleLanguage = routeLocale === "be" ? "fr" : routeLocale && isLocaleLanguage(routeLocale) ? routeLocale : "fr"
  const localePrefix = routeLocale === "be" ? "be" : language
  const copy = localizedStatus[language] ?? localizedStatus.en!
  const visual = statusVisuals[status.mode]
  const Icon = visual.icon
  const title = status.title.trim() || copy.defaultTitles[status.mode]
  const message = status.message.trim() || copy.defaultMessages[status.mode]

  return (
    <main className={`site-status-screen relative grid min-h-dvh place-items-center overflow-hidden bg-[#08090d] px-5 py-14 text-white ${status.mode === "closed" ? "site-status-screen--closed" : ""}`} aria-labelledby="site-status-title">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_38%,rgba(229,9,20,0.12),transparent_56%)]" />
      {status.mode === "closed" ? <div className="site-closure-orbit" aria-hidden="true"><span /><span /><span /></div> : null}
      <section className={`site-status-content relative w-full max-w-2xl text-center ${status.mode === "closed" ? "site-status-content--closed" : ""}`}>
        <div className={`site-status-icon mx-auto flex size-16 items-center justify-center rounded-2xl border ${visual.iconWrap}`}>
          <Icon className={`size-7 ${visual.accent}`} aria-hidden="true" />
        </div>
        {status.mode === "not_found" ? <p className="mt-8 font-mono text-7xl font-black tracking-[-0.08em] text-white/15 sm:text-8xl">404</p> : null}
        <p className={`mt-8 text-xs font-semibold uppercase tracking-[0.28em] ${visual.accent}`}>JFLX · {status.mode === "closed" ? copy.labels.closed : copy.labels[status.mode]}</p>
        <h1 id="site-status-title" className="mt-4 text-balance text-3xl font-bold tracking-tight sm:text-5xl">{title}</h1>
        <p className="mx-auto mt-5 max-w-xl text-pretty text-base leading-7 text-white/60 sm:text-lg">{message}</p>
        <div className="mx-auto mt-10 flex max-w-md items-center justify-center gap-3 rounded-2xl border border-white/[.08] bg-white/[.035] px-4 py-3 text-left text-xs leading-5 text-white/45">
          <span className="size-2 shrink-0 rounded-full bg-white/30" aria-hidden="true" />
          <span>{copy.refreshed}</span>
        </div>
        <Link href={`/${localePrefix}/admin`} className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full border border-white/15 px-5 text-sm font-medium text-white/75 transition hover:border-white/30 hover:bg-white/[.06] hover:text-white">{copy.admin}</Link>
      </section>
    </main>
  )
}
