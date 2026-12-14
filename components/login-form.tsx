"use client"

import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { ArrowRight, Check, Eye, EyeOff, Film, Loader2, LockKeyhole, Play, ShieldCheck, Sparkles, Wifi, WifiOff } from "lucide-react"
import { LoginRequestError, useJellyfin } from "@/components/jellyfin-provider"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useLocale } from "@/components/locale-provider"
import { getDeviceHomePath } from "@/lib/device-route"

export function LoginForm() {
  const { login, serverHealth } = useJellyfin()
  const { t } = useLocale()
  const router = useRouter()
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [navigating, setNavigating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastAccount, setLastAccount] = useState<string | null>(null)
  const [usingLastAccount, setUsingLastAccount] = useState(false)

  useEffect(() => {
    setLastAccount(window.localStorage.getItem("jf_last_account"))
  }, [])

  function useLastAccount() {
    if (!lastAccount) return
    setUsername(lastAccount)
    setUsingLastAccount(true)
    window.setTimeout(() => setUsingLastAccount(false), 900)
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (serverHealth && !serverHealth.online) {
      setError("Le serveur Jellyfin est momentanément indisponible. Réessayez dans quelques instants.")
      return
    }
    setLoading(true)
    try {
      await login(username.trim(), password)
      window.localStorage.setItem("jf_last_account", username.trim())
      setNavigating(true)
      const requestedPath = new URLSearchParams(window.location.search).get("next")
      const nextPath = requestedPath?.startsWith("/") && !requestedPath.startsWith("//") && requestedPath !== "/" ? requestedPath : getDeviceHomePath()
      router.push(nextPath)
    } catch (err) {
      if (err instanceof LoginRequestError && err.status === 429) {
        setNavigating(true)
        router.replace("/bloc/no-ip")
        return
      }
      setError(err instanceof Error ? err.message : t("loginFailure"))
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <main className="login-stage relative min-h-dvh overflow-hidden text-white">
        <div className="login-stage__ambient" aria-hidden="true" />
        <div className="relative mx-auto grid min-h-dvh w-full max-w-[1380px] items-center gap-12 px-5 py-10 sm:px-8 lg:grid-cols-[1fr_440px] lg:gap-20 lg:px-14">
          <section className="login-editorial hidden min-w-0 lg:block" aria-labelledby="login-editorial-title">
            <a href="/" className="login-brand mb-16 inline-flex items-center gap-3" aria-label="JFLX, accueil">
              <span className="login-brand__mark"><Play className="size-5 fill-current" /></span>
              <span className="text-[23px] font-black tracking-[-.07em]">JFLX<span className="ml-2 text-[10px] font-semibold tracking-[.28em] text-white/40">JELLYFIN</span></span>
            </a>
            <div className="login-editorial__content">
              <p className="login-eyebrow"><Sparkles className="size-3.5" /> {t("loginEyebrow")}</p>
              <h1 id="login-editorial-title" className="mt-5 max-w-[650px] text-6xl font-black leading-[.98] tracking-[-.065em] xl:text-7xl">{t("loginHero")}</h1>
              <p className="mt-6 max-w-lg text-lg leading-8 text-white/55">{t("loginDescription")}</p>
              <div className="login-editorial__features mt-10 flex flex-wrap gap-x-8 gap-y-4 border-t border-white/10 pt-6 text-sm text-white/65">
                <span className="inline-flex items-center gap-2"><Film className="size-4 text-primary" /> {t("loginFeatureMovies")}</span>
                <span className="inline-flex items-center gap-2"><Wifi className="size-4 text-primary" /> {t("loginFeatureLibrary")}</span>
                <span className="inline-flex items-center gap-2"><ShieldCheck className="size-4 text-primary" /> {t("loginFeaturePrivate")}</span>
              </div>
            </div>
          </section>

          <section className="login-form-column w-full max-w-[440px] justify-self-center" aria-labelledby="login-heading">
            <a href="/" className="login-brand mb-7 inline-flex items-center gap-2.5 lg:hidden" aria-label="JFLX, accueil">
              <span className="login-brand__mark size-9"><Play className="size-4 fill-current" /></span>
              <span className="text-xl font-black tracking-[-.07em]">JFLX<span className="ml-2 text-[9px] font-semibold tracking-[.25em] text-white/40">JELLYFIN</span></span>
            </a>
            <form onSubmit={onSubmit} className="login-panel">
              <div className="login-panel__header">
                <div className="login-panel__icon"><LockKeyhole className="size-5" /></div>
                <p className="login-eyebrow mt-5">{t("loginPersonal")}</p>
                <h2 id="login-heading" className="mt-2 text-[32px] font-bold tracking-[-.05em]">{t("loginWelcome")}</h2>
                <p className="mt-2 text-sm leading-6 text-white/50">{t("loginIntro")}</p>
              </div>

              <div className="login-server-status mt-6" aria-live="polite">
                <span className={`login-server-status__icon ${serverHealth?.online ? "is-online" : ""}`}>
                  {serverHealth?.online ? <Wifi className="size-4" /> : <WifiOff className="size-4" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold text-white/80">{serverHealth?.online ? t("loginServerReady") : serverHealth ? t("loginServerDown") : t("loginServerChecking")}</span>
                  <span className="mt-0.5 block truncate text-[11px] text-white/40">{serverHealth?.online ? `Jellyfin · ${serverHealth.latencyMs ?? "—"} ms` : t("loginSecureServer")}</span>
                </span>
                <span className={`login-server-status__dot ${serverHealth?.online ? "is-online" : ""}`} />
              </div>

              {lastAccount ? (
                <button type="button" onClick={useLastAccount} className={`login-account ${usingLastAccount ? "is-selected" : ""}`} aria-label={`Continuer avec le compte ${lastAccount}`}>
                  <span className="login-account__avatar">{lastAccount.slice(0, 1).toUpperCase()}</span>
                  <span className="min-w-0 flex-1 text-left"><span className="block text-[11px] text-white/40">Continuer avec</span><span className="block truncate text-sm font-semibold">{lastAccount}</span></span>
                  <Check className="size-4 text-white/40" />
                </button>
              ) : null}

              <div className="mt-7 flex flex-col gap-5">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="username" className="text-xs font-semibold text-white/75">{t("username")}</Label>
                  <Input id="username" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} placeholder={t("usernamePlaceholder")} required autoFocus className="login-field h-[50px]" />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="password" className="text-xs font-semibold text-white/75">{t("password")}</Label>
                  <div className="login-password-field">
                    <Input id="password" type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder={t("passwordPlaceholder")} required className="login-field h-[50px] pr-12" />
                    <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? t("hidePassword") : t("showPassword")} aria-pressed={showPassword} className="login-password-toggle">{showPassword ? <EyeOff className="size-[17px]" /> : <Eye className="size-[17px]" />}</button>
                  </div>
                </div>

                {error ? <p role="alert" className="login-error"><ShieldCheck className="mt-0.5 size-4 shrink-0" />{error}</p> : null}

                <Button type="submit" disabled={loading} className="login-submit mt-1 h-[52px] w-full font-semibold">
                  {loading ? <><Loader2 className="size-4 animate-spin" /> {t("loginLoading")}</> : <>{t("loginAction")} <ArrowRight className="size-4" /></>}
                </Button>
              </div>

              <div className="login-panel__footer">
                <p>{t("loginAccountNotice")}</p>
                <span><LockKeyhole className="size-3" /> {t("loginCredentialsPrivate")}</span>
              </div>
            </form>
            <p className="mt-5 text-center text-[11px] text-white/30">JFLX <span className="mx-1.5">·</span> {t("poweredByJellyfin")}</p>
          </section>
        </div>
      </main>
      {loading || navigating ? <div role="status" aria-live="polite" aria-label={loading ? t("loginLoading") : t("loginOpening")} className="login-transition"><div className="login-transition__card"><span className="login-transition__mark"><Play className="size-7 fill-current" /></span><p className="text-3xl font-black tracking-[-.08em]">JFLX</p><h2 className="text-lg font-semibold">{loading ? t("loginServerChecking") : `${t("loginWelcome")} ${username.trim()}`}</h2><p className="text-sm text-white/55">{loading ? t("loginVerifying") : t("loginPreparing")}</p><div className="login-transition__track"><span /></div><div className="flex items-center gap-2 text-xs text-white/40"><Loader2 className="size-3.5 animate-spin" />{loading ? t("loginLoading") : t("loginOpening")}</div></div></div> : null}
    </>
  )
}

export default LoginForm
