"use client"

import Link from "next/link"
import useSWR from "swr"
import { useEffect, useState } from "react"
import { ArrowLeft, Clock3, Headphones, LockKeyhole, ShieldAlert } from "lucide-react"
import { useLocale } from "@/components/locale-provider"
import type { IpSecurityStatus } from "@/lib/ip-security-types"

async function fetchIpStatus(url: string): Promise<IpSecurityStatus> {
  const response = await fetch(url, { cache: "no-store" })
  if (!response.ok) throw new Error("Unable to verify the current IP block.")
  return response.json() as Promise<IpSecurityStatus>
}

function formatRemaining(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  const remainder = seconds % 60
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`
}

export function IpBlockPage() {
  const { t } = useLocale()
  const { data, error } = useSWR<IpSecurityStatus>("/api/security/ip", fetchIpStatus, {
    refreshInterval: 15_000,
    revalidateOnFocus: true,
  })
  const [now, setNow] = useState(0)

  useEffect(() => {
    setNow(Date.now())
    const timer = window.setInterval(() => setNow(Date.now()), 1_000)
    return () => window.clearInterval(timer)
  }, [])

  const expiresAt = data?.access.blockedUntil ? Date.parse(data.access.blockedUntil) : null
  const secondsRemaining = expiresAt && now ? Math.max(0, Math.ceil((expiresAt - now) / 1_000)) : null
  const statusMessage = data?.manuallyBlocked
    ? t("ipBlockManual")
    : secondsRemaining != null && secondsRemaining > 0
      ? t("ipBlockWait")
      : secondsRemaining === 0
        ? t("ipBlockExpired")
        : error
          ? t("ipBlockStatusError")
          : data
            ? t("ipBlockStatusError")
            : t("ipBlockLoading")

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-background px-4 py-12 text-foreground">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,hsl(var(--destructive)/.13),transparent_58%)]" />
      <section aria-labelledby="ip-block-title" className="relative w-full max-w-xl rounded-3xl border border-border bg-card/90 p-6 shadow-2xl backdrop-blur-xl sm:p-10">
        <div className="flex size-14 items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive">
          <LockKeyhole className="size-6" aria-hidden="true" />
        </div>
        <p className="mt-7 text-xs font-semibold uppercase tracking-[.24em] text-destructive">{t("ipBlockEyebrow")}</p>
        <h1 id="ip-block-title" className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-4xl">{t("ipBlockTitle")}</h1>
        <p className="mt-4 text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">{t("ipBlockDescription")}</p>

        <div className="mt-7 flex items-center gap-3 rounded-2xl border border-border bg-muted/50 p-4">
          <ShieldAlert className="size-5 shrink-0 text-destructive" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">{t("ipBlockIpLabel")}</p>
            <p className="mt-1 break-all font-mono text-sm">{data ? data.ip ?? t("ipBlockNoIp") : error ? t("ipBlockNoIp") : t("ipBlockLoading")}</p>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-border bg-muted/40 p-5" aria-live="polite">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Clock3 className="size-4" aria-hidden="true" />
            <span>{statusMessage}</span>
          </div>
          {secondsRemaining != null && secondsRemaining > 0 ? <p className="mt-3 font-mono text-4xl font-semibold tabular-nums tracking-tight" aria-label={statusMessage}>{formatRemaining(secondsRemaining)}</p> : null}
        </div>

        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/login" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90">
            <ArrowLeft className="size-4" aria-hidden="true" />{t("ipBlockBack")}
          </Link>
          <Link href="/help" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm font-medium text-foreground transition hover:bg-muted">
            <Headphones className="size-4" aria-hidden="true" />{t("ipBlockContact")}
          </Link>
        </div>
      </section>
    </main>
  )
}
