"use client"

import { useState } from "react"
import { Languages } from "lucide-react"
import { useLocale } from "@/components/locale-provider"
import type { LocaleLanguage } from "@/lib/locale"

export function LanguageSwitcher() {
  const { language, setLanguage, t } = useLocale()
  const [error, setError] = useState(false)

  const onChange = async (event: React.ChangeEvent<HTMLSelectElement>) => {
    setError(false)
    try {
      await setLanguage(event.target.value as LocaleLanguage)
    } catch {
      setError(true)
    }
  }

  return <label className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[.04] px-3 py-2 text-sm text-white/75">
    <Languages className="size-4 shrink-0 text-white/50" aria-hidden="true" />
    <span className="sr-only">{t("language")}</span>
    <select value={language} onChange={onChange} aria-label={t("language")} className="min-w-28 bg-transparent text-sm text-white outline-none">
      <option value="fr" className="bg-[#171717]">{t("french")}</option>
      <option value="de" className="bg-[#171717]">{t("german")}</option>
      <option value="nl" className="bg-[#171717]">{t("dutch")}</option>
      <option value="en" className="bg-[#171717]">{t("english")}</option>
      <option value="ru" className="bg-[#171717]">{t("russian")}</option>
      <option value="es" className="bg-[#171717]">Español</option>
      <option value="it" className="bg-[#171717]">Italiano</option>
    </select>
    {error ? <span role="alert" className="sr-only">Impossible d’enregistrer la langue.</span> : null}
  </label>
}
