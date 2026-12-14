import type { Metadata } from "next"
import { RecoveryConsole } from "@/components/recovery-console"

export const metadata: Metadata = {
  title: "Recovery",
  description: "Console de récupération et de démarrage sans échec de JFLX.",
}

export default function RecoveryPage() {
  return <RecoveryConsole />
}
