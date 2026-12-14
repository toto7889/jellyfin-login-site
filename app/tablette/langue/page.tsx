import type { Metadata } from "next"
import { LanguageSelection } from "@/components/language-selection"

export const metadata: Metadata = {
  title: "Langue · JFLX Tablette",
  description: "Choisissez la langue de votre interface JFLX sur tablette.",
}

export default function TabletLanguagePage() {
  return <LanguageSelection />
}
