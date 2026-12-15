import type { Metadata } from "next"
import { DeviceHomePage } from "@/components/device-home-page"

export const metadata: Metadata = {
  title: "JFLX · Mobile",
  description: "Votre bibliothèque Jellyfin sur mobile.",
}

export default function MobileHomePage() {
  return <DeviceHomePage />
}
