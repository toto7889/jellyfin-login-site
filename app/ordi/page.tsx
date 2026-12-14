import type { Metadata } from "next"
import { DeviceHomePage } from "@/components/device-home-page"

export const metadata: Metadata = {
  title: "JFLX · Ordinateur",
  description: "Votre bibliothèque Jellyfin sur ordinateur.",
}

export default function DesktopHomePage() {
  return <DeviceHomePage />
}
