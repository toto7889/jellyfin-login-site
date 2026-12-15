import type { Metadata } from "next"
import { LanguageSelection } from "@/components/language-selection"

export const metadata: Metadata = {
  title: "Langue · JFLX Mobile",
  description: "Choisissez la langue de votre interface JFLX sur mobile.",
}

export default function MobileLanguagePage() {
  return <LanguageSelection />
}
