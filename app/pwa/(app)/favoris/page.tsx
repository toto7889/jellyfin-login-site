import type { Metadata } from "next"
import { FavoritesView } from "@/components/favorites-view"

export const metadata: Metadata = { title: "Mes favoris", description: "Votre sélection Jellyfin dans l’application JFLX." }

export default function PwaFavoritesPage() {
  return <FavoritesView basePath="/pwa" />
}
