"use client"

import Link from "next/link"
import useSWR from "swr"
import { Clock3, Heart, Layers3, Library, Loader2, Search, Wifi, WifiOff } from "lucide-react"
import { useJellyfin } from "@/components/jellyfin-provider"
import { MediaRow } from "@/components/media-row"
import type { BaseItem } from "@/lib/jellyfin"

type PwaHomeData = { libraries: BaseItem[]; resumeItems: BaseItem[] }

async function fetchPwaHome(url: string): Promise<PwaHomeData> {
  const response = await fetch(url, { credentials: "same-origin", cache: "no-store" })
  const result = await response.json() as PwaHomeData & { error?: string }
  if (!response.ok) throw new Error(result.error ?? "Impossible de charger votre médiathèque.")
  return result
}

const shortcuts = [
  { href: "/pwa/reprendre", label: "Reprendre", description: "Continuez là où vous en étiez.", icon: Clock3 },
  { href: "/pwa/favoris", label: "Mes favoris", description: "Retrouvez votre sélection personnelle.", icon: Heart },
  { href: "/pwa/collections", label: "Collections", description: "Explorez vos sagas et sélections.", icon: Layers3 },
  { href: "/pwa/recherche", label: "Rechercher", description: "Trouvez un film ou une série.", icon: Search },
]

export function PwaHomeView() {
  const { session, serverHealth } = useJellyfin()
  const { data, error, isLoading, mutate } = useSWR<PwaHomeData>(
    session ? ["/api/pwa/home", session.userId] : null,
    ([url]) => fetchPwaHome(url),
    { revalidateOnFocus: true, dedupingInterval: 10_000 },
  )

  if (!session) return null

  return (
    <main className="flex flex-col gap-9 px-4 py-7 sm:px-6 sm:py-10">
      <section className="flex flex-col gap-5 border-b border-border pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[.2em] text-primary">Votre espace personnel</p>
          <h1 className="text-balance text-3xl font-bold tracking-[-.04em] sm:text-5xl">Bonjour, {session.userName}</h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">Votre médiathèque Jellyfin, pensée pour retrouver vos contenus en quelques gestes.</p>
        </div>
        <p role="status" className="inline-flex items-center gap-2 self-start rounded-full border border-border px-3 py-2 text-xs text-muted-foreground sm:self-auto">
          {serverHealth?.online ? <Wifi className="size-3.5 text-primary" /> : <WifiOff className="size-3.5" />}
          {serverHealth?.online ? "Serveur Jellyfin connecté" : serverHealth ? "Serveur momentanément indisponible" : "Connexion au serveur…"}
        </p>
      </section>

      <section aria-labelledby="pwa-shortcuts-title">
        <div className="mb-4 flex items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[.18em] text-muted-foreground">Navigation rapide</p><h2 id="pwa-shortcuts-title" className="mt-1 text-xl font-semibold">Votre médiathèque</h2></div></div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {shortcuts.map(({ href, label, description, icon: Icon }) => (
            <Link key={href} href={href} className="group flex min-h-28 items-start gap-4 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/60 hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-primary"><Icon className="size-5" /></span>
              <span className="min-w-0"><span className="block font-semibold group-hover:text-primary">{label}</span><span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{description}</span></span>
            </Link>
          ))}
        </div>
      </section>

      {data?.libraries.length ? (
        <section aria-labelledby="pwa-libraries-title" className="flex flex-col gap-4">
          <div className="flex items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[.18em] text-muted-foreground">Votre catalogue</p><h2 id="pwa-libraries-title" className="mt-1 text-xl font-semibold">Bibliothèques</h2></div><Link href="/pwa/bibliotheque" className="text-sm font-semibold text-primary underline-offset-4 hover:underline">Tout voir</Link></div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.libraries.slice(0, 3).map((library) => (
              <Link key={library.Id} href={`/pwa/bibliotheque/${encodeURIComponent(library.Id)}`} className="flex min-h-20 items-center gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/60 hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-primary"><Library className="size-5" aria-hidden="true" /></span>
                <span className="min-w-0 truncate font-semibold">{library.Name}</span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section aria-labelledby="pwa-resume-title" className="flex flex-col gap-4">
        <div><p className="text-xs font-semibold uppercase tracking-[.18em] text-muted-foreground">À suivre</p><h2 id="pwa-resume-title" className="mt-1 text-xl font-semibold">Reprendre la lecture</h2></div>
        {isLoading ? <div role="status" className="flex min-h-32 items-center justify-center gap-3 text-sm text-muted-foreground"><Loader2 className="size-5 animate-spin" />Chargement de vos lectures</div> : error ? <div role="alert" className="rounded-2xl border border-border p-5 text-sm text-muted-foreground"><p>Vos lectures ne sont pas disponibles pour le moment.</p><button type="button" onClick={() => void mutate()} className="mt-3 font-semibold text-primary underline-offset-4 hover:underline">Réessayer</button></div> : data?.resumeItems.length ? <MediaRow title={`${data.resumeItems.length} titre${data.resumeItems.length === 1 ? "" : "s"} en cours`} items={data.resumeItems} session={session} variant="wide" basePath="/pwa" /> : <p className="rounded-2xl border border-dashed border-border px-5 py-8 text-sm text-muted-foreground">Vos lectures en cours apparaîtront ici.</p>}
      </section>
    </main>
  )
}
