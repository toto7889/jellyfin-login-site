"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Clock3, Heart, Home, Library, LogOut, Play, Search, Smartphone } from "lucide-react"
import { useJellyfin } from "@/components/jellyfin-provider"

const navigation = [
  { href: "/pwa/home", label: "Accueil", icon: Home },
  { href: "/pwa/bibliotheque", label: "Bibliothèque", icon: Library },
  { href: "/pwa/recherche", label: "Recherche", icon: Search },
  { href: "/pwa/reprendre", label: "Reprendre", icon: Clock3 },
  { href: "/pwa/favoris", label: "Favoris", icon: Heart },
]

function PwaNavigation({ pathname, mobile = false }: { pathname: string; mobile?: boolean }) {
  return (
    <nav aria-label={mobile ? "Navigation de l’application" : "Navigation principale"} className={mobile ? "grid grid-cols-5" : "hidden items-center gap-1 md:flex"}>
      {navigation.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`)
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined} className={mobile ? `flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium transition-colors ${active ? "text-primary" : "text-muted-foreground hover:text-foreground"}` : `flex min-h-10 items-center gap-2 rounded-lg px-3 text-xs font-medium transition-colors ${active ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground"}`}>
            <Icon className="size-4" aria-hidden="true" />
            <span>{label}</span>
          </Link>
        )
      })}
    </nav>
  )
}

export function PwaShell({ children }: { children: React.ReactNode }) {
  const { session, logout } = useJellyfin()
  const pathname = usePathname()
  const router = useRouter()
  const [loggingOut, setLoggingOut] = useState(false)
  const [displayMode, setDisplayMode] = useState<"standalone" | "browser" | "unknown">("unknown")

  useEffect(() => {
    const standaloneQuery = window.matchMedia("(display-mode: standalone)")
    const updateDisplayMode = () => {
      const navigatorWithStandalone = navigator as Navigator & { standalone?: boolean }
      setDisplayMode(standaloneQuery.matches || navigatorWithStandalone.standalone === true ? "standalone" : "browser")
    }

    updateDisplayMode()
    standaloneQuery.addEventListener("change", updateDisplayMode)
    return () => standaloneQuery.removeEventListener("change", updateDisplayMode)
  }, [])

  async function signOut() {
    setLoggingOut(true)
    try {
      await logout()
    } finally {
      router.replace("/login")
    }
  }

  return (
    <div className="min-h-dvh bg-background text-foreground" data-pwa-mode={displayMode}>
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
          <Link href="/pwa/home" className="flex shrink-0 items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="JFLX PWA, accueil">
            <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground"><Play className="size-4 fill-current" /></span>
            <span className="text-lg font-black tracking-[-.07em]">JFLX<span className="ml-1.5 hidden text-[9px] font-semibold tracking-[.2em] text-muted-foreground sm:inline">JELLYFIN</span></span>
          </Link>
          <PwaNavigation pathname={pathname} />
          <div className="ml-auto flex min-w-0 items-center gap-2">
            <span className="hidden max-w-32 truncate text-xs text-muted-foreground sm:block" title={session?.userName}>{session?.userName ?? "Espace Jellyfin"}</span>
            <span role="status" aria-live="polite" className="hidden rounded-full border border-border px-2 py-1 text-[10px] font-medium text-muted-foreground sm:inline-flex">{displayMode === "standalone" ? "Application" : displayMode === "browser" ? "Navigateur" : "Détection…"}</span>
            <button type="button" onClick={() => void signOut()} disabled={loggingOut} aria-label={loggingOut ? "Déconnexion en cours" : `Se déconnecter de ${session?.userName ?? "JFLX"}`} className="grid size-10 shrink-0 place-items-center rounded-xl text-muted-foreground transition hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60">
              {loggingOut ? <Smartphone className="size-4 animate-pulse" /> : <LogOut className="size-4" />}
            </button>
          </div>
        </div>
      </header>
      <div className="mx-auto w-full max-w-7xl pb-24 md:pb-10">{children}</div>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <PwaNavigation pathname={pathname} mobile />
      </div>
    </div>
  )
}
