import type { Metadata } from "next"
import { RecoveryConsole } from "@/components/recovery-console"

export const metadata: Metadata = {
  title: "Mode sans échec",
  description: "État de récupération et accès administrateur au site JFLX.",
}

export default function SafeModeSitePage() {
  return <RecoveryConsole safePage />
}
