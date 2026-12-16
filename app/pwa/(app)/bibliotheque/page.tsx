import type { Metadata } from "next"
import { PwaLibraryIndexView } from "@/components/pwa-library-index-view"

export const metadata: Metadata = { title: "Bibliothèque", description: "Parcourez vos bibliothèques Jellyfin dans l’application JFLX." }

export default function PwaLibraryPage() {
  return <PwaLibraryIndexView />
}
