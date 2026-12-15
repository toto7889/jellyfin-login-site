import type { Metadata } from "next"
import { LanguageSelection } from "@/components/language-selection"

export const metadata: Metadata = {
  title: "Choisir la langue · JFLX",
  description: "Choisissez la langue de votre interface JFLX.",
}

export default function ChangeLanguagePage() {
  return <LanguageSelection />
}
