"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import useSWR, { useSWRConfig } from "swr"
import { ArrowUpRight, CircleAlert, CircleCheck, LoaderCircle, RotateCcw, ShieldCheck, Terminal, Wrench } from "lucide-react"
import { useJellyfin } from "@/components/jellyfin-provider"
import { SITE_STATUS_API_PATH } from "@/components/site-status-boundary"
import { isJellyfinAdministrator } from "@/lib/jellyfin"
import { useLocale } from "@/components/locale-provider"
import type { LocaleLanguage } from "@/lib/locale"
import type { SiteStatus, SiteStatusMode } from "@/lib/site-status-types"

type RecoveryMessages = {
  environment: string
  ready: string
  safeActive: string
  systemMenu: string
  recoveryTarget: string
  safeTitle: string
  menuTitle: string
  safeDescription: string
  menuDescription: string
  currentStatus: string
  statusError: string
  statusLoading: string
  routeLabel: string
  safeNotice: string
  adminChecking: string
  loginRequired: string
  loginLabel: string
  readOnly: string
  recoveryActions: string
  startSafeMode: string
  diagnosticMode: string
  diagnosticDetail: string
  maintenanceMode: string
  maintenanceDetail: string
  applying: string
  restartOnline: string
  audit: string
  adminLink: string
  confirmOnline: string
  confirmSafe: string
  statusModes: Partial<Record<SiteStatusMode, string>>
}

const recoveryMessages: Partial<Record<LocaleLanguage, RecoveryMessages>> = {
  fr: {
    environment: "Environnement de récupération · 1.0", ready: "SYSTÈME PRÊT", safeActive: "MODE SANS ÉCHEC ACTIF",
    systemMenu: "MENU SYSTÈME", recoveryTarget: "CIBLE DE RÉCUPÉRATION", safeTitle: "Site démarré en mode sans échec", menuTitle: "Options de récupération",
    safeDescription: "Cette adresse est la destination de toutes les visites pendant le mode sans échec. Les fonctions de production et les données privées ne sont pas affichées ici.",
    menuDescription: "Choisissez un démarrage limité pour isoler le site pendant un diagnostic ou une intervention. Les changements sont globaux et réservés aux administrateurs Jellyfin.",
    currentStatus: "ÉTAT ACTUEL", statusError: "État indisponible", statusLoading: "Lecture en cours…", routeLabel: "ROUTAGE SANS ÉCHEC",
    safeNotice: "Le mode sans échec est actif. Les pages normales sont redirigées ici; le panneau d’administration reste disponible avec authentification.",
    adminChecking: "Vérification des droits administrateur…", loginRequired: "Connectez-vous avec un compte administrateur Jellyfin pour modifier les modes du site.",
    loginLabel: "Connexion administrateur", readOnly: "Console en lecture seule : les changements de mode sont réservés aux administrateurs Jellyfin.",
    recoveryActions: "ACTIONS DE RÉCUPÉRATION", startSafeMode: "DÉMARRER EN MODE SANS ÉCHEC",
    diagnosticMode: "Démarrer en mode diagnostic", diagnosticDetail: "Met le site à l’écart et affiche uniquement l’écran de récupération. Aucune donnée de diagnostic sensible n’est exposée.",
    maintenanceMode: "Démarrer en maintenance", maintenanceDetail: "Dirige les visites vers l’écran de récupération et annonce une maintenance temporaire.",
    applying: "Application…", restartOnline: "Redémarrer en mode normal", audit: "Authentification requise · modifications auditées", adminLink: "Ouvrir le panneau admin",
    confirmOnline: "Le site sera rétabli en accès normal. Continuer ?", confirmSafe: "Les visites du site seront dirigées vers /dem/sansechech/site. Les pages d’administration resteront protégées. Continuer ?",
    statusModes: { online: "En ligne", safe_development: "Mode diagnostic", safe_maintenance: "Maintenance sans échec", maintenance: "Maintenance", closed: "Fermé" },
  },
  de: {
    environment: "Wiederherstellungsumgebung · 1.0", ready: "SYSTEM BEREIT", safeActive: "ABGESICHERTER MODUS AKTIV",
    systemMenu: "SYSTEMMENÜ", recoveryTarget: "WIEDERHERSTELLUNGSZIEL", safeTitle: "Website im abgesicherten Modus gestartet", menuTitle: "Wiederherstellungsoptionen",
    safeDescription: "Während des abgesicherten Modus werden alle Besuche an diese Adresse weitergeleitet. Produktionsfunktionen und private Daten werden hier nicht angezeigt.",
    menuDescription: "Wählen Sie einen eingeschränkten Start, um die Website für Diagnose oder Wartung zu isolieren. Änderungen gelten global und sind Jellyfin-Administratoren vorbehalten.",
    currentStatus: "AKTUELLER STATUS", statusError: "Status nicht verfügbar", statusLoading: "Wird geladen…", routeLabel: "SICHERE WEITERLEITUNG",
    safeNotice: "Der abgesicherte Modus ist aktiv. Normale Seiten werden hierher umgeleitet; das Admin-Panel bleibt nach Anmeldung verfügbar.",
    adminChecking: "Administratorrechte werden geprüft…", loginRequired: "Melden Sie sich mit einem Jellyfin-Administratorkonto an, um den Website-Modus zu ändern.",
    loginLabel: "Administrator-Anmeldung", readOnly: "Nur-Lese-Konsole: Modusänderungen sind Jellyfin-Administratoren vorbehalten.",
    recoveryActions: "WIEDERHERSTELLUNGSAKTIONEN", startSafeMode: "ABGESICHERTEN MODUS STARTEN",
    diagnosticMode: "Diagnosemodus starten", diagnosticDetail: "Isoliert die Website und zeigt nur den Wiederherstellungsbildschirm. Sensible Diagnosedaten werden nicht offengelegt.",
    maintenanceMode: "Wartungsmodus starten", maintenanceDetail: "Leitet Besuche zum Wiederherstellungsbildschirm und kündigt vorübergehende Wartung an.",
    applying: "Wird angewendet…", restartOnline: "Normalen Modus starten", audit: "Anmeldung erforderlich · Änderungen werden protokolliert", adminLink: "Admin-Panel öffnen",
    confirmOnline: "Die Website wird wieder normal zugänglich. Fortfahren?", confirmSafe: "Besuche werden zu /dem/sansechech/site weitergeleitet. Admin-Seiten bleiben geschützt. Fortfahren?",
    statusModes: { online: "Online", safe_development: "Diagnosemodus", safe_maintenance: "Wartungsmodus", maintenance: "Wartung", closed: "Geschlossen" },
  },
  nl: {
    environment: "Herstelomgeving · 1.0", ready: "SYSTEEM GEREED", safeActive: "VEILIGE MODUS ACTIEF",
    systemMenu: "SYSTEEMMENU", recoveryTarget: "HERSTELDOEL", safeTitle: "Site gestart in veilige modus", menuTitle: "Herstelopties",
    safeDescription: "Tijdens de veilige modus worden alle bezoeken naar dit adres gestuurd. Productiefuncties en privégegevens worden hier niet getoond.",
    menuDescription: "Kies een beperkte start om de site te isoleren voor diagnose of onderhoud. Wijzigingen gelden globaal en zijn voorbehouden aan Jellyfin-beheerders.",
    currentStatus: "HUIDIGE STATUS", statusError: "Status niet beschikbaar", statusLoading: "Laden…", routeLabel: "VEILIGE ROUTE",
    safeNotice: "De veilige modus is actief. Normale pagina’s worden hierheen doorgestuurd; het beheerpaneel blijft beschikbaar na aanmelding.",
    adminChecking: "Beheerdersrechten controleren…", loginRequired: "Meld je aan met een Jellyfin-beheerdersaccount om de sitemodus te wijzigen.",
    loginLabel: "Beheerder aanmelden", readOnly: "Alleen-lezenconsole: alleen Jellyfin-beheerders mogen de modus wijzigen.",
    recoveryActions: "HERSTELACTIES", startSafeMode: "VEILIGE MODUS STARTEN",
    diagnosticMode: "Diagnosemodus starten", diagnosticDetail: "Isoleert de site en toont alleen het herstelscherm. Gevoelige diagnostische gegevens worden niet getoond.",
    maintenanceMode: "Onderhoudsmodus starten", maintenanceDetail: "Stuurt bezoeken naar het herstelscherm en meldt tijdelijk onderhoud.",
    applying: "Toepassen…", restartOnline: "Normale modus starten", audit: "Aanmelding vereist · wijzigingen worden vastgelegd", adminLink: "Beheerpaneel openen",
    confirmOnline: "De site wordt weer normaal toegankelijk. Doorgaan?", confirmSafe: "Bezoeken worden doorgestuurd naar /dem/sansechech/site. Beheerderspagina’s blijven beschermd. Doorgaan?",
    statusModes: { online: "Online", safe_development: "Diagnosemodus", safe_maintenance: "Veilig onderhoud", maintenance: "Onderhoud", closed: "Gesloten" },
  },
  en: {
    environment: "Recovery environment · 1.0", ready: "SYSTEM READY", safeActive: "SAFE MODE ACTIVE",
    systemMenu: "SYSTEM MENU", recoveryTarget: "RECOVERY TARGET", safeTitle: "Site started in safe mode", menuTitle: "Recovery options",
    safeDescription: "All visits are directed to this address while safe mode is active. Production features and private data are not shown here.",
    menuDescription: "Choose a restricted startup to isolate the site for diagnosis or maintenance. Changes are global and limited to Jellyfin administrators.",
    currentStatus: "CURRENT STATUS", statusError: "Status unavailable", statusLoading: "Loading…", routeLabel: "SAFE ROUTE",
    safeNotice: "Safe mode is active. Normal pages redirect here; the admin panel remains available after authentication.",
    adminChecking: "Checking administrator access…", loginRequired: "Sign in with a Jellyfin administrator account to change site modes.",
    loginLabel: "Administrator sign in", readOnly: "Read-only console: site mode changes are limited to Jellyfin administrators.",
    recoveryActions: "RECOVERY ACTIONS", startSafeMode: "START IN SAFE MODE",
    diagnosticMode: "Start diagnostic mode", diagnosticDetail: "Isolates the site and displays only the recovery screen. Sensitive diagnostic data is not exposed.",
    maintenanceMode: "Start maintenance mode", maintenanceDetail: "Directs visits to the recovery screen and announces temporary maintenance.",
    applying: "Applying…", restartOnline: "Restart in normal mode", audit: "Authentication required · changes are audited", adminLink: "Open admin panel",
    confirmOnline: "The site will return to normal access. Continue?", confirmSafe: "Site visits will be directed to /dem/sansechech/site. Admin pages will remain protected. Continue?",
    statusModes: { online: "Online", safe_development: "Diagnostic mode", safe_maintenance: "Safe maintenance", maintenance: "Maintenance", closed: "Closed" },
  },
  ru: {
    environment: "Среда восстановления · 1.0", ready: "СИСТЕМА ГОТОВА", safeActive: "БЕЗОПАСНЫЙ РЕЖИМ АКТИВЕН",
    systemMenu: "СИСТЕМНОЕ МЕНЮ", recoveryTarget: "ЦЕЛЬ ВОССТАНОВЛЕНИЯ", safeTitle: "Сайт запущен в безопасном режиме", menuTitle: "Параметры восстановления",
    safeDescription: "Пока включён безопасный режим, все посетители перенаправляются сюда. Производственные функции и личные данные здесь не отображаются.",
    menuDescription: "Выберите ограниченный запуск для изоляции сайта при диагностике или обслуживании. Изменения применяются глобально и доступны только администраторам Jellyfin.",
    currentStatus: "ТЕКУЩИЙ СТАТУС", statusError: "Статус недоступен", statusLoading: "Загрузка…", routeLabel: "БЕЗОПАСНЫЙ МАРШРУТ",
    safeNotice: "Безопасный режим активен. Обычные страницы перенаправляются сюда; панель администратора доступна после аутентификации.",
    adminChecking: "Проверка прав администратора…", loginRequired: "Войдите с учётной записью администратора Jellyfin, чтобы изменить режим сайта.",
    loginLabel: "Вход администратора", readOnly: "Консоль только для чтения: менять режим сайта могут только администраторы Jellyfin.",
    recoveryActions: "ДЕЙСТВИЯ ВОССТАНОВЛЕНИЯ", startSafeMode: "ЗАПУСТИТЬ БЕЗОПАСНЫЙ РЕЖИМ",
    diagnosticMode: "Запустить диагностику", diagnosticDetail: "Изолирует сайт и показывает только экран восстановления. Конфиденциальные данные диагностики не раскрываются.",
    maintenanceMode: "Запустить обслуживание", maintenanceDetail: "Перенаправляет посетителей на экран восстановления и сообщает о временном обслуживании.",
    applying: "Применение…", restartOnline: "Перезапустить в обычном режиме", audit: "Требуется вход · изменения регистрируются", adminLink: "Открыть панель администратора",
    confirmOnline: "Обычный доступ к сайту будет восстановлен. Продолжить?", confirmSafe: "Посетители будут перенаправлены на /dem/sansechech/site. Страницы администратора останутся защищёнными. Продолжить?",
    statusModes: { online: "В сети", safe_development: "Режим диагностики", safe_maintenance: "Безопасное обслуживание", maintenance: "Обслуживание", closed: "Закрыт" },
  },
}

async function fetchSiteStatus(url: string): Promise<SiteStatus> {
  const response = await fetch(url, { cache: "no-store" })
  if (!response.ok) throw new Error("Impossible de lire le statut du site.")
  return response.json() as Promise<SiteStatus>
}

export function RecoveryConsole({ safePage = false }: { safePage?: boolean }) {
  const { language, region } = useLocale()
  const localePrefix = language === "nl" ? region : language
  const copy = recoveryMessages[language] ?? recoveryMessages.en!
  const { session } = useJellyfin()
  const router = useRouter()
  const { mutate } = useSWRConfig()
  const { data: status, error } = useSWR<SiteStatus>(SITE_STATUS_API_PATH, fetchSiteStatus, { refreshInterval: 10_000, revalidateOnFocus: true })
  const { data: isAdmin, isLoading: checkingAdmin } = useSWR(
    session ? ["recovery-admin", session.userId] : null,
    () => session ? isJellyfinAdministrator(session) : false,
  )
  const [saving, setSaving] = useState<SiteStatusMode | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const safeMode = status?.mode === "safe_development" || status?.mode === "safe_maintenance"
  const modes = [
    { mode: "safe_development" as const, label: copy.diagnosticMode, detail: copy.diagnosticDetail, icon: Terminal },
    { mode: "safe_maintenance" as const, label: copy.maintenanceMode, detail: copy.maintenanceDetail, icon: Wrench },
  ]

  async function switchMode(mode: SiteStatusMode) {
    if (!session || !isAdmin || saving) return
    const explanation = mode === "online" ? copy.confirmOnline : copy.confirmSafe
    if (!window.confirm(explanation)) return
    setSaving(mode)
    setFeedback(null)
    try {
      const response = await fetch(SITE_STATUS_API_PATH, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, title: "", message: "" }),
      })
      const result = await response.json() as SiteStatus | { error?: string }
      if (!response.ok) throw new Error("error" in result ? result.error : "Impossible de modifier le mode du site.")
      const nextStatus = result as SiteStatus
      await mutate(SITE_STATUS_API_PATH, nextStatus, { revalidate: false })
      if (mode === "online") router.replace("/")
      else router.replace("/dem/sansechech/site")
    } catch (reason) {
      setFeedback(reason instanceof Error ? reason.message : "Impossible de modifier le mode du site.")
    } finally {
      setSaving(null)
    }
  }

  return <main className="min-h-dvh bg-[#090c10] px-4 py-6 text-slate-100 sm:px-8 sm:py-10" aria-labelledby="recovery-title">
    <div className="mx-auto flex min-h-[calc(100dvh-3rem)] w-full max-w-4xl flex-col border border-slate-700/70 bg-[#0d1117] font-mono shadow-2xl">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-700/70 px-5 py-4 sm:px-8">
        <div className="flex items-center gap-3"><div className="flex size-10 items-center justify-center border border-sky-300/35 bg-sky-300/10 text-sky-200"><Terminal className="size-5" aria-hidden="true" /></div><div><p className="text-xs font-bold tracking-[0.22em] text-sky-200">JFLX SYSTEM RECOVERY</p><p className="mt-1 text-xs text-slate-500">{copy.environment}</p></div></div>
        <span className="inline-flex items-center gap-2 border border-slate-700 px-3 py-1.5 text-xs text-slate-300"><span className={`size-2 ${safeMode ? "bg-amber-300" : "bg-emerald-300"}`} aria-hidden="true" />{safeMode ? copy.safeActive : copy.ready}</span>
      </header>

      <section className="flex flex-1 flex-col px-5 py-8 sm:px-8 sm:py-10">
        <p className="text-xs tracking-[0.2em] text-sky-200">{safePage ? copy.recoveryTarget : copy.systemMenu}</p>
        <h1 id="recovery-title" className="mt-3 text-balance text-2xl font-semibold tracking-tight sm:text-4xl">{safePage ? copy.safeTitle : copy.menuTitle}</h1>
        <p className="mt-3 max-w-2xl font-sans text-sm leading-6 text-slate-400">{safePage ? copy.safeDescription : copy.menuDescription}</p>

        <div className="mt-7 grid gap-3 border-y border-slate-700/70 py-4 text-sm sm:grid-cols-2">
          <div><p className="text-[11px] tracking-[0.15em] text-slate-500">{copy.currentStatus}</p><p className="mt-1 font-sans text-slate-100">{error ? copy.statusError : status ? copy.statusModes[status.mode] ?? status.mode.replaceAll("_", " ") : copy.statusLoading}</p></div>
          <div><p className="text-[11px] tracking-[0.15em] text-slate-500">{copy.routeLabel}</p><p className="mt-1 font-sans text-sky-200">/dem/sansechech/site</p></div>
        </div>

        {safePage ? <div className="mt-7 flex items-start gap-3 border border-sky-300/20 bg-sky-300/[.04] p-4 text-sm leading-6 text-slate-300"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-sky-200" aria-hidden="true" /><p>{copy.safeNotice}</p></div> : null}

        {checkingAdmin ? <p className="mt-8 flex items-center gap-2 text-sm text-slate-400" role="status"><LoaderCircle className="size-4 animate-spin" /> {copy.adminChecking}</p> : !session ? <div className="mt-8 border border-slate-700 p-4"><p className="text-sm text-slate-300">{copy.loginRequired}</p><Link href={`/${localePrefix}/login?next=%2Frecovery`} className="mt-4 inline-flex min-h-10 items-center gap-2 border border-sky-300/30 px-4 text-sm text-sky-100 hover:bg-sky-300/10">{copy.loginLabel} <ArrowUpRight className="size-4" aria-hidden="true" /></Link></div> : !isAdmin ? <div className="mt-8 flex items-start gap-3 border border-amber-200/20 bg-amber-200/[.04] p-4 text-sm leading-6 text-amber-100" role="alert"><CircleAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" /><p>{copy.readOnly}</p></div> : <div className="mt-8">
          <h2 className="text-xs font-bold tracking-[0.18em] text-slate-400">{safeMode ? copy.recoveryActions : copy.startSafeMode}</h2>
          <div className="mt-3 grid gap-3">
            {modes.map(({ mode, label, detail, icon: Icon }) => <button key={mode} type="button" disabled={Boolean(saving) || status?.mode === mode} onClick={() => void switchMode(mode)} className="group flex min-h-20 items-start gap-4 border border-slate-700 bg-slate-900/50 p-4 text-left transition hover:border-sky-300/50 hover:bg-sky-300/[.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-200 disabled:cursor-not-allowed disabled:opacity-55"><span className="mt-0.5 flex size-9 shrink-0 items-center justify-center border border-slate-700 text-sky-200"><Icon className="size-4" aria-hidden="true" /></span><span className="flex-1"><span className="block text-sm font-semibold text-slate-100">{saving === mode ? copy.applying : label}</span><span className="mt-1 block font-sans text-xs leading-5 text-slate-400">{detail}</span></span>{saving === mode ? <LoaderCircle className="size-4 animate-spin text-sky-200" aria-hidden="true" /> : null}</button>)}
            {safeMode ? <button type="button" disabled={Boolean(saving)} onClick={() => void switchMode("online")} className="mt-1 flex min-h-12 items-center justify-center gap-2 border border-emerald-300/30 px-4 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-300/[.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200 disabled:opacity-55">{saving === "online" ? <LoaderCircle className="size-4 animate-spin" /> : <RotateCcw className="size-4" aria-hidden="true" />} {copy.restartOnline}</button> : null}
          </div>
          {feedback ? <p className="mt-4 text-sm text-rose-200" role="alert">{feedback}</p> : null}
        </div>}

        <footer className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-slate-700/70 pt-6">
          <p className="flex items-center gap-2 text-xs text-slate-500"><CircleCheck className="size-4 text-slate-400" aria-hidden="true" /> {copy.audit}</p>
          <Link href={`/${localePrefix}/admin`} className="text-xs text-slate-400 underline decoration-slate-600 underline-offset-4 hover:text-slate-100">{copy.adminLink}</Link>
        </footer>
      </section>
    </div>
  </main>
}
