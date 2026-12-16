import type { Metadata } from "next"
import { PwaSearchView } from "@/components/pwa-search-view"

export const metadata: Metadata = { title: "Recherche", description: "Recherchez dans votre médiathèque Jellyfin avec JFLX." }

export default function PwaSearchPage() {
  return <PwaSearchView />
}
