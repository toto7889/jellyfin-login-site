"use client"

import { useState, type FormEvent } from "react"
import useSWR from "swr"
import { LoaderCircle, ShieldBan, Trash2 } from "lucide-react"

type IpBlock = {
  id: string
  reason: string
  createdAt: string
  expiresAt: string | null
}

type IpBlockResponse = { blocks: IpBlock[]; error?: string }

async function fetchBlocks(url: string): Promise<IpBlockResponse> {
  const response = await fetch(url, { cache: "no-store" })
  const result = await response.json() as IpBlockResponse
  if (!response.ok) throw new Error(result.error ?? "Impossible de charger les blocages IP.")
  return result
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
}

export function ManualIpBlockSettings() {
  const { data, error, isLoading, mutate } = useSWR<IpBlockResponse>("/api/admin/ip-blocks", fetchBlocks)
  const [ip, setIp] = useState("")
  const [reason, setReason] = useState("")
  const [duration, setDuration] = useState("24")
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState("")

  async function addBlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setMessage("")
    try {
      const response = await fetch("/api/admin/ip-blocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ip, reason, durationHours: duration ? Number(duration) : null }),
      })
      const result = await response.json() as IpBlockResponse
      if (!response.ok) throw new Error(result.error ?? "Impossible d’ajouter ce blocage.")
      await mutate(result, false)
      setIp("")
      setReason("")
      setMessage("Adresse bloquée. Les appels API et les pages protégées seront refusés.")
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Impossible d’ajouter ce blocage.")
    } finally {
      setSaving(false)
    }
  }

  async function removeBlock(id: string) {
    if (saving) return
    setSaving(true)
    setMessage("")
    try {
      const response = await fetch("/api/admin/ip-blocks", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      })
      const result = await response.json() as IpBlockResponse
      if (!response.ok) throw new Error(result.error ?? "Impossible de retirer ce blocage.")
      await mutate(result, false)
      setMessage("Blocage IP retiré.")
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Impossible de retirer ce blocage.")
    } finally {
      setSaving(false)
    }
  }

  return <section className="glass-panel mt-5 p-5 sm:p-6" aria-labelledby="manual-ip-block-title">
    <div className="flex items-start gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary"><ShieldBan className="size-5" aria-hidden="true" /></span>
      <div>
        <h2 id="manual-ip-block-title" className="font-semibold">Blocage d’adresses IP</h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">Les IP ajoutées ici sont refusées sur les pages et les API, sauf sur cet écran et son API d’administration pour permettre le déblocage. Seule une empreinte HMAC est enregistrée, pas l’adresse en clair.</p>
      </div>
    </div>

    <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={(event) => void addBlock(event)}>
      <div className="flex flex-col gap-2">
        <label htmlFor="blocked-ip" className="text-sm font-medium">Adresse IPv4 ou IPv6</label>
        <input id="blocked-ip" name="ip" type="text" inputMode="text" autoComplete="off" required value={ip} onChange={(event) => setIp(event.target.value)} placeholder="203.0.113.10" className="min-h-11 rounded-xl border border-border bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring" />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="block-duration" className="text-sm font-medium">Durée</label>
        <select id="block-duration" name="duration" value={duration} onChange={(event) => setDuration(event.target.value)} className="min-h-11 rounded-xl border border-border bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <option value="1">1 heure</option>
          <option value="24">24 heures</option>
          <option value="168">7 jours</option>
          <option value="8760">1 an</option>
          <option value="">Sans expiration</option>
        </select>
      </div>
      <div className="flex flex-col gap-2 sm:col-span-2">
        <label htmlFor="block-reason" className="text-sm font-medium">Motif <span className="text-muted-foreground">(facultatif)</span></label>
        <input id="block-reason" name="reason" type="text" maxLength={240} value={reason} onChange={(event) => setReason(event.target.value)} className="min-h-11 rounded-xl border border-border bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring" />
      </div>
      <div className="sm:col-span-2">
        <button type="submit" disabled={saving} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-wait disabled:opacity-60">
          {saving ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <ShieldBan className="size-4" aria-hidden="true" />}
          Bloquer cette IP
        </button>
      </div>
    </form>

    <p className="mt-4 min-h-5 text-sm text-muted-foreground" role="status" aria-live="polite">{message || (error ? error.message : "")}</p>

    <div className="mt-4 border-t border-border pt-4">
      <h3 className="text-sm font-semibold">Blocages actifs</h3>
      {isLoading ? <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" aria-hidden="true" />Chargement…</p> : error ? <p className="mt-3 text-sm text-destructive" role="alert">{error.message}</p> : data?.blocks.length ? <ul className="mt-3 flex flex-col gap-2">
        {data.blocks.map((block) => <li key={block.id} className="flex flex-col gap-3 rounded-xl border border-border bg-muted/40 p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="font-mono text-xs text-muted-foreground">Empreinte {block.id.slice(0, 16)}</p>
            <p className="mt-1 break-words text-sm">{block.reason || "Aucun motif fourni"}</p>
            <p className="mt-1 text-xs text-muted-foreground">Depuis {formatDate(block.createdAt)} · {block.expiresAt ? `expire le ${formatDate(block.expiresAt)}` : "sans expiration"}</p>
          </div>
          <button type="button" disabled={saving} onClick={() => void removeBlock(block.id)} className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-border px-3 text-sm font-medium text-foreground transition hover:bg-muted disabled:cursor-wait disabled:opacity-60" aria-label={`Retirer le blocage ${block.id.slice(0, 16)}`}>
            <Trash2 className="size-4" aria-hidden="true" />Retirer
          </button>
        </li>)}
      </ul> : <p className="mt-3 text-sm text-muted-foreground">Aucune adresse IP n’est bloquée manuellement.</p>}
    </div>
  </section>
}
