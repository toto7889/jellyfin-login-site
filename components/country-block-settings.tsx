"use client"

import { useState } from "react"
import useSWR from "swr"
import { Check, Globe2, LoaderCircle } from "lucide-react"

type CountryRule = { code: string; name: string }

const countries: CountryRule[] = [
  { code: "BE", name: "Belgique" },
  { code: "FR", name: "France" },
  { code: "DE", name: "Allemagne" },
  { code: "NL", name: "Pays-Bas" },
  { code: "GB", name: "Royaume-Uni" },
  { code: "US", name: "États-Unis" },
  { code: "CA", name: "Canada" },
  { code: "ES", name: "Espagne" },
  { code: "IT", name: "Italie" },
  { code: "CH", name: "Suisse" },
  { code: "LU", name: "Luxembourg" },
  { code: "RU", name: "Russie" },
]

async function fetchRules() {
  const response = await fetch("/api/admin/country-blocks", { cache: "no-store" })
  const payload = await response.json()
  if (!response.ok) throw new Error(payload.error ?? "Impossible de charger les règles.")
  return payload as { blockedCountryCodes: string[] }
}

export function CountryBlockSettings() {
  const { data, error, isLoading, mutate } = useSWR("/api/admin/country-blocks", fetchRules)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState("")

  async function toggleCountry(code: string) {
    if (!data || saving) return
    setSaving(true)
    setMessage("")
    const blockedCountryCodes = data.blockedCountryCodes.includes(code)
      ? data.blockedCountryCodes.filter((item) => item !== code)
      : [...data.blockedCountryCodes, code]
    try {
      const response = await fetch("/api/admin/country-blocks", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ blockedCountryCodes }),
      })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error ?? "Impossible d’enregistrer cette règle.")
      await mutate({ blockedCountryCodes: payload.blockedCountryCodes }, false)
      setMessage("Règle enregistrée. Les accès concernés seront refusés au prochain chargement.")
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Impossible d’enregistrer cette règle.")
    } finally {
      setSaving(false)
    }
  }

  const blocked = new Set(data?.blockedCountryCodes ?? [])
  return <section className="glass-panel mt-5 p-5 sm:p-6" aria-labelledby="country-block-title">
    <div className="flex items-start gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary"><Globe2 className="size-5" /></span><div><h2 id="country-block-title" className="font-semibold">Blocage par pays</h2><p className="mt-1 max-w-2xl text-sm leading-relaxed text-white/50">Refusez les pages et les API publiques selon le pays transmis par le proxy Vercel. Les routes d’administration restent accessibles aux administrateurs authentifiés.</p></div></div>
    {isLoading ? <p className="mt-5 flex items-center gap-2 text-sm text-white/60"><LoaderCircle className="size-4 animate-spin" />Chargement des règles…</p> : error ? <p className="mt-5 text-sm text-red-200" role="alert">{error.message}</p> : <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
      {countries.map((country) => {
        const selected = blocked.has(country.code)
        return <button key={country.code} type="button" onClick={() => void toggleCountry(country.code)} disabled={saving} aria-pressed={selected} className={`flex min-h-12 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-sm transition disabled:cursor-wait disabled:opacity-60 ${selected ? "border-primary/50 bg-primary/10 text-foreground" : "border-white/10 bg-white/[.03] text-white/65 hover:border-white/25 hover:text-white"}`}><span>{country.name}</span><span className="flex items-center gap-2"><span className="font-mono text-[10px] text-white/40">{country.code}</span>{selected ? <Check className="size-4 text-primary" aria-label="Bloqué" /> : null}</span></button>
      })}
    </div>}
    <p className="mt-4 min-h-5 text-xs text-white/45" role="status" aria-live="polite">{message || (blocked.size ? `${blocked.size} pays bloqué(s).` : "Aucun pays bloqué.")}</p>
  </section>
}
