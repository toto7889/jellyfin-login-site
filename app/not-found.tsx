import Link from "next/link"
import { ArrowLeft, ArrowUpRight, Clapperboard } from "lucide-react"
import { SiteStatusScreen } from "@/components/site-status-screen"
import { getSiteStatus } from "@/lib/site-status"

export default async function NotFound() {
  const status = await getSiteStatus()
  if (status.mode === "not_found") return <SiteStatusScreen status={status} />

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-background px-6 py-12 text-foreground">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" aria-hidden="true" />
      <section className="relative flex w-full max-w-4xl flex-col items-center text-center">
        <Link href="/" className="mb-8 inline-flex items-center gap-2.5 rounded-full border border-border bg-card/70 px-4 py-2 text-sm font-semibold tracking-[0.12em] text-foreground transition hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="JFLX — retour à l’accueil">
          <Clapperboard className="size-4 text-primary" aria-hidden="true" />
          JFLX
        </Link>

        <p className="font-mono text-[clamp(6rem,22vw,13rem)] font-bold leading-[0.8] tracking-[-0.12em] text-foreground/[0.08]" aria-hidden="true">404</p>

        <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
          Page introuvable
        </div>

        <h1 className="mt-4 max-w-2xl text-balance text-3xl font-semibold tracking-tight sm:text-5xl">
          Cette page n’est pas au programme.
        </h1>
        <p className="mt-3 max-w-lg text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
          Le lien a peut-être changé ou cette page n’existe plus. Retournez à l’accueil pour reprendre votre découverte.
        </p>

        <div className="mt-6 flex flex-col items-center gap-4 sm:flex-row">
          <Link href="/" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Retour à l’accueil
          </Link>
          <Link href="/search" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border px-5 font-medium text-foreground transition hover:border-primary/40 hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Explorer la médiathèque
            <ArrowUpRight className="size-4 text-muted-foreground" aria-hidden="true" />
          </Link>
        </div>

      </section>
    </main>
  )
}
