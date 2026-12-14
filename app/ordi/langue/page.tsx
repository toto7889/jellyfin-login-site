import type { Metadata } from "next"
import { LanguageSelection } from "@/components/language-selection"

export const metadata: Metadata = {
  title: "Langue · JFLX Ordinateur",
  description: "Choisissez la langue de votre interface JFLX sur ordinateur.",
}

export default function DesktopLanguagePage() {
  return <LanguageSelection />
}
