"use client"

import Link from "next/link"
import useSWR from "swr"
import { Library, Loader2 } from "lucide-react"
import { useJellyfin } from "@/components/jellyfin-provider"
import { getViews, type BaseItem, primaryImage } from "@/lib/jellyfin"

export function PwaLibraryIndexView() {
  const { session } = useJellyfin()
  const { data, error, isLoading } = useSWR<BaseItem[]>(
    session ? ["pwa-libraries", session.userId] : null,
    () => getViews(session!),
    { revalidateOnFocus: false, dedupingInterval: 15_000 },
  )

  if (!session) return null
  const libraries = (data ?? []).filter((view) => ["movies", "tvshows", "boxsets"].includes(view.CollectionType ?? ""))

  return (
    <main className="flex flex-col gap-6 px-4 py-7 sm:px-6 sm:py-10">
      <header><p className="text-xs font-semibold uppercase tracking-[.18em] text-primary">Catalogue personnel</p><h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Bibliothèque</h1><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Les bibliothèques auxquelles votre compte Jellyfin a accès.</p></header>
      {isLoading ? <div role="status" className="flex min-h-40 items-center justify-center gap-3 text-sm text-muted-foreground"><Loader2 className="size-5 animate-spin" />Chargement de vos bibliothèques</div> : null}
      {error ? <p role="alert" className="rounded-xl border border-border p-4 text-sm text-muted-foreground">Impossible de récupérer vos bibliothèques Jellyfin.</p> : null}
      {!isLoading && !error && libraries.length === 0 ? <p className="rounded-2xl border border-dashed border-border px-5 py-10 text-center text-sm text-muted-foreground">Aucune bibliothèque n’est disponible pour ce compte.</p> : null}
      {libraries.length ? <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{libraries.map((library) => {
        const image = primaryImage(session.serverUrl, library, 720)
        return <li key={library.Id}><Link href={`/pwa/bibliotheque/${encodeURIComponent(library.Id)}`} className="group relative flex min-h-44 items-end overflow-hidden rounded-2xl border border-border bg-card p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="" crossOrigin="anonymous" loading="lazy" className="absolute inset-0 size-full object-cover opacity-50 transition duration-500 group-hover:scale-105 group-hover:opacity-65" />
          ) : null}
          <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-background via-background/45 to-transparent" />
          <span className="relative flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-background/80 text-primary"><Library className="size-5" /></span><span className="font-semibold">{library.Name}</span></span>
        </Link></li>
      })}</ul> : null}
    </main>
  )
}
