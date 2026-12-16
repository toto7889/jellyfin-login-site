import type { Metadata } from "next"
import { CollectionsView } from "@/components/collections-view"

export const metadata: Metadata = { title: "Collections", description: "Explorez vos collections Jellyfin dans l’application JFLX." }

export default function PwaCollectionsPage() {
  return <CollectionsView basePath="/pwa" />
}
