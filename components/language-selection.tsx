"use client"

import { useState } from "react"
import { Check, ChevronLeft, Languages, LoaderCircle } from "lucide-react"
import Link from "next/link"
import { useLocale } from "@/components/locale-provider"
import type { LocaleLanguage } from "@/lib/locale"

const languageOptions: { code: LocaleLanguage; name: string; nativeName: string; region: string }[] = [
  { code: "fr", name: "French", nativeName: "Français", region: "France · Belgique" },
  { code: "nl", name: "Dutch", nativeName: "Nederlands", region: "België · Nederland" },
  { code: "de", name: "German", nativeName: "Deutsch", region: "Deutschland" },
  { code: "en", name: "English", nativeName: "English", region: "International" },
  { code: "ru", name: "Russian", nativeName: "Русский", region: "Международный" },
  { code: "es", name: "Spanish", nativeName: "Español", region: "España · Internacional" },
  { code: "it", name: "Italian", nativeName: "Italiano", region: "Italia · Svizzera" },
]

const pageCopy = {
  fr: { eyebrow: "VOTRE ESPACE JFLX", title: "Choisissez votre langue", description: "Les titres et les informations du catalogue suivront votre préférence lorsque Jellyfin propose la traduction.", back: "Retour", current: "ACTUELLE", saved: "Préférence enregistrée", error: "Impossible d’enregistrer la langue. Réessayez." },
  nl: { eyebrow: "JOUW JFLX-OMGEVING", title: "Kies je taal", description: "Titels en catalogusinformatie volgen je voorkeur wanneer Jellyfin een vertaling beschikbaar heeft.", back: "Terug", current: "HUIDIG", saved: "Voorkeur opgeslagen", error: "Taal opslaan is niet gelukt. Probeer opnieuw." },
  de: { eyebrow: "DEIN JFLX-BEREICH", title: "Wähle deine Sprache", description: "Titel und Kataloginformationen folgen deiner Auswahl, sofern Jellyfin eine Übersetzung anbietet.", back: "Zurück", current: "AKTUELL", saved: "Einstellung gespeichert", error: "Die Sprache konnte nicht gespeichert werden. Bitte erneut versuchen." },
  en: { eyebrow: "YOUR JFLX SPACE", title: "Choose your language", description: "Titles and catalog details follow your preference whenever Jellyfin has a translation available.", back: "Back", current: "CURRENT", saved: "Preference saved", error: "Could not save your language. Please try again." },
  ru: { eyebrow: "ВАШ ПРОФИЛЬ JFLX", title: "Выберите язык", description: "Названия и сведения каталога будут переведены, если Jellyfin располагает переводом.", back: "Назад", current: "ТЕКУЩИЙ", saved: "Настройка сохранена", error: "Не удалось сохранить язык. Попробуйте ещё раз." },
  es: { eyebrow: "TU ESPACIO JFLX", title: "Elige tu idioma", description: "Los títulos y la información del catálogo seguirán tu preferencia cuando Jellyfin tenga una traducción disponible.", back: "Volver", current: "ACTUAL", saved: "Preferencia guardada", error: "No se pudo guardar el idioma. Inténtalo de nuevo." },
  it: { eyebrow: "IL TUO SPAZIO JFLX", title: "Scegli la lingua", description: "I titoli e le informazioni del catalogo seguiranno la tua preferenza quando Jellyfin offre una traduzione.", back: "Indietro", current: "ATTUALE", saved: "Preferenza salvata", error: "Impossibile salvare la lingua. Riprova." },
} as const

export function LanguageSelection() {
  const { language, setLanguage } = useLocale()
  const [pendingLanguage, setPendingLanguage] = useState<LocaleLanguage | null>(null)
  const [error, setError] = useState(false)
  const copy = pageCopy[language as keyof typeof pageCopy] ?? pageCopy.en

  async function chooseLanguage(nextLanguage: LocaleLanguage) {
    if (nextLanguage === language || pendingLanguage) return
    setError(false)
    setPendingLanguage(nextLanguage)
    try {
      await setLanguage(nextLanguage)
    } catch {
      setError(true)
    } finally {
      setPendingLanguage(null)
    }
  }

  return <main className="relative isolate min-h-dvh overflow-hidden bg-background px-5 py-8 text-foreground sm:px-8 sm:py-12">
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-80 bg-gradient-to-b from-primary/10 to-transparent" />
    <div className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-5xl flex-col">
      <Link href="/" className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-card/70 px-4 py-2 text-sm text-muted-foreground transition hover:text-foreground"><ChevronLeft className="size-4" />{copy.back}</Link>
      <section className="mx-auto my-auto w-full max-w-3xl py-12">
        <div className="mb-8 flex size-14 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 text-primary"><Languages className="size-6" /></div>
        <p className="text-xs font-semibold tracking-[0.28em] text-primary">{copy.eyebrow}</p>
        <h1 className="mt-3 text-balance text-3xl font-semibold tracking-tight sm:text-5xl">{copy.title}</h1>
        <p className="mt-4 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground">{copy.description}</p>
        <div className="mt-9 grid gap-3 sm:grid-cols-2">
          {languageOptions.map((option, index) => {
            const selected = language === option.code
            const loading = pendingLanguage === option.code
            return <button key={option.code} type="button" onClick={() => void chooseLanguage(option.code)} disabled={Boolean(pendingLanguage)} aria-pressed={selected} className={`group flex min-h-24 items-center justify-between rounded-2xl border p-5 text-left transition duration-300 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-reduce:animate-none ${selected ? "border-primary/60 bg-primary/10" : "border-border bg-card/55 hover:border-primary/35 hover:bg-card"}`} style={{ animationDelay: `${index * 55}ms` }}>
              <span className="flex flex-col gap-1.5"><span className="text-lg font-semibold tracking-tight">{option.nativeName}</span><span className="text-sm text-muted-foreground">{option.region}</span></span>
              <span className="flex flex-col items-end gap-2">{selected ? <Check className="size-5 text-primary" aria-hidden="true" /> : loading ? <LoaderCircle className="size-5 animate-spin text-primary" aria-hidden="true" /> : <span className="size-5 rounded-full border border-border transition group-hover:border-primary/60" aria-hidden="true" />}{selected ? <span className="text-[10px] font-semibold tracking-[0.16em] text-primary">{copy.current}</span> : null}</span>
            </button>
          })}
        </div>
        <p className="mt-6 min-h-6 text-sm text-muted-foreground" role="status" aria-live="polite">{error ? <span className="text-destructive">{copy.error}</span> : pendingLanguage ? copy.saved : ""}</p>
      </section>
    </div>
  </main>
}
