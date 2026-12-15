"use client"

import { createContext, useCallback, useContext, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { defaultLanguageForRegion, isLocaleLanguage, type LocaleLanguage, type LocaleRegion, translate, type MessageKey } from "@/lib/locale"

type LocaleContextValue = {
  region: LocaleRegion
  language: LocaleLanguage
  setLanguage: (language: LocaleLanguage) => Promise<void>
  t: (key: MessageKey) => string
}

const LocaleContext = createContext<LocaleContextValue | null>(null)

function languageMatchesRegion(language: LocaleLanguage, region: LocaleRegion) {
  if (language === "es" || language === "it") return true
  if (region === "be") return language === "fr" || language === "nl"
  if (region === "fr") return language === "fr"
  return language === defaultLanguageForRegion(region)
}

export function LocaleProvider({ initialRegion, initialLanguage, detectedRegion = initialRegion, hasDetectedRegion = false, children }: { initialRegion: LocaleRegion; initialLanguage: LocaleLanguage; detectedRegion?: LocaleRegion; hasDetectedRegion?: boolean; children: React.ReactNode }) {
  const [region, setRegion] = useState(initialRegion)
  const [language, setLanguageState] = useState(initialLanguage)
  const [regionPromptDismissed, setRegionPromptDismissed] = useState(false)
  const router = useRouter()
  const showRegionPrompt = hasDetectedRegion && !regionPromptDismissed && !languageMatchesRegion(language, detectedRegion)

  const setLanguage = useCallback(async (nextLanguage: LocaleLanguage) => {
    if (!isLocaleLanguage(nextLanguage)) return
    const nextRegion: LocaleRegion = nextLanguage === "nl" ? "be" : nextLanguage === "de" ? "de" : nextLanguage === "fr" ? region === "be" ? "be" : "fr" : region
    const response = await fetch("/api/locale", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ region: nextRegion, language: nextLanguage }),
    })
    if (!response.ok) throw new Error("Impossible d’enregistrer la langue.")
    setRegion(nextRegion)
    setLanguageState(nextLanguage)
    document.documentElement.lang = nextLanguage
    const visiblePath = window.location.pathname
    const strippedPath = visiblePath.replace(/^\/(fr|be|de|en|ru|es|it)(?=\/|$)/, "") || "/"
    const returnTo = `${strippedPath}${window.location.search}${window.location.hash}`
    router.replace(`/change-${nextLanguage}?returnTo=${encodeURIComponent(returnTo)}`)
    router.refresh()
  }, [router, region])

  const value = useMemo(() => ({ region, language, setLanguage, t: (key: MessageKey) => translate(language, key) }), [region, language, setLanguage])
  return <LocaleContext.Provider value={value}>
    {children}
    {showRegionPrompt ? <div className="fixed inset-x-4 bottom-20 z-[70] mx-auto max-w-lg rounded-2xl border border-white/15 bg-[#171717] p-5 text-white shadow-2xl" role="dialog" aria-modal="false" aria-labelledby="locale-prompt-title">
      <h2 id="locale-prompt-title" className="text-base font-semibold">{translate(language, "languageMismatchTitle")}</h2>
      <p className="mt-2 text-sm leading-relaxed text-white/70">{translate(language, "languageMismatchDescription")}</p>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={() => setRegionPromptDismissed(true)} className="rounded-lg px-3 py-2 text-sm text-white/70 hover:bg-white/10">{translate(language, "languageMismatchStay")}</button>
        <button type="button" onClick={() => { setRegionPromptDismissed(true); void setLanguage(defaultLanguageForRegion(detectedRegion)) }} className="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-black hover:bg-white/90">{translate(language, "languageMismatchSwitch")}</button>
      </div>
    </div> : null}
  </LocaleContext.Provider>
}

export function useLocale() {
  const context = useContext(LocaleContext)
  if (!context) throw new Error("useLocale doit être utilisé dans LocaleProvider")
  return context
}
