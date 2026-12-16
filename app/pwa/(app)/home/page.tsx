import type { Metadata } from "next"
import { PwaHomeView } from "@/components/pwa-home-view"

export const metadata: Metadata = { title: "Accueil mobile", description: "Votre espace Jellyfin dédié à l’application JFLX." }

export default function PwaHomePage() {
  return <PwaHomeView />
}
