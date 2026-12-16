"use client"

import { useState } from "react"
import useSWR from "swr"
import { Loader2, Search } from "lucide-react"
import { useJellyfin } from "@/components/jellyfin-provider"
import { MediaCard } from "@/components/media-card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { searchItems, type BaseItem } from "@/lib/jellyfin"

export function PwaSearchView() {
  const { session } = useJellyfin()
  const [input, setInput] = useState("")
  const [query, setQuery] = useState("")
  const { data, error, isLoading } = useSWR<BaseItem[]>(
    session && query ? ["pwa-search", session.userId, query] : null,
    () => searchItems(session!, query),
    { keepPreviousData: true, dedupingInterval: 10_000, revalidateOnFocus: false },
  )

  if (!session) return null

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setQuery(input.trim())
  }

  return (
    <main className="flex flex-col gap-7 px-4 py-7 sm:px-6 sm:py-10">
      <header><p className="text-xs font-semibold uppercase tracking-[.18em] text-primary">Votre catalogue Jellyfin</p><h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Recherche</h1><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Recherchez parmi les films, séries et épisodes accessibles à votre compte.</p></header>
      <form onSubmit={submitSearch} role="search" className="flex gap-2">
        <label htmlFor="pwa-search" className="sr-only">Titre à rechercher</label>
        <Input id="pwa-search" value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && (event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault() }} placeholder="Titre, série, acteur…" autoComplete="off" className="h-12 min-w-0 rounded-xl" />
        <Button type="submit" aria-label="Rechercher" className="h-12 w-12 shrink-0 rounded-xl"><Search className="size-4" /></Button>
      </form>
      {isLoading ? <div role="status" className="flex min-h-40 items-center justify-center gap-3 text-sm text-muted-foreground"><Loader2 className="size-5 animate-spin" />Recherche en cours</div> : null}
      {error ? <p role="alert" className="rounded-xl border border-border p-4 text-sm text-muted-foreground">La recherche Jellyfin est momentanément indisponible.</p> : null}
      {query && !isLoading && !error && !data?.length ? <p className="rounded-xl border border-dashed border-border px-5 py-10 text-center text-sm text-muted-foreground">Aucun résultat pour « {query} ».</p> : null}
      {data?.length ? <section aria-label={`Résultats de recherche pour ${query}`} className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-5">{data.map((item) => <MediaCard key={item.Id} item={item} session={session} basePath="/pwa" />)}</section> : null}
    </main>
  )
}
