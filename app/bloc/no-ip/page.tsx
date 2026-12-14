import type { Metadata } from "next"
import { IpBlockPage } from "@/components/ip-block-page"

export const metadata: Metadata = {
  title: "Adresse IP bloquée · JFLX",
  description: "Consultez le délai de blocage temporaire de votre adresse IP et les options d’assistance.",
  robots: { index: false, follow: false },
}

export default function BlockedIpRoute() {
  return <IpBlockPage />
}
