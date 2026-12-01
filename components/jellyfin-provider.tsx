"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"
import { checkServerHealth, getDeviceId, type JellyfinSession, type ServerHealth } from "@/lib/jellyfin"
const PREFS_KEY = "jf_preferences"

const FALLBACK_IP = "IP non disponible"

type Preferences = { compact: boolean; accent: "red" | "blue"; favorites: string[]; autoplay: boolean; reduceMotion: boolean; tvMode: boolean }
type JellyfinContextValue = {
  session: JellyfinSession | null
  ready: boolean
  serverHealth: ServerHealth | null
  preferences: Preferences
  login: (username: string, password: string) => Promise<void>
  loginWithQuickConnect: (secret: string) => Promise<void>
  logout: () => Promise<void>
  toggleFavorite: (itemId: string) => void
  updatePreferences: (changes: Partial<Preferences>) => void
  currentIp: string
  publicIpVerified: boolean
}

const defaults: Preferences = { compact: false, accent: "red", favorites: [], autoplay: true, reduceMotion: false, tvMode: false }
const JellyfinContext = createContext<JellyfinContextValue | null>(null)

export function JellyfinProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<JellyfinSession | null>(null)
  const [serverHealth, setServerHealth] = useState<ServerHealth | null>(null)
  const [preferences, setPreferences] = useState<Preferences>(defaults)
  const [currentIp, setCurrentIp] = useState(FALLBACK_IP)
  const [publicIpVerified, setPublicIpVerified] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    try {
      const rawPrefs = window.localStorage.getItem(PREFS_KEY)
      window.localStorage.removeItem("jf_session")
      window.localStorage.removeItem("jf_blocked_ips")
      if (rawPrefs) setPreferences({ ...defaults, ...JSON.parse(rawPrefs) })
    } catch {}
    fetch("/api/security/ip", { cache: "no-store" }).then((response) => response.json()).then((data: { ip?: string | null }) => { if (!cancelled && data.ip) { setCurrentIp(data.ip); setPublicIpVerified(true) } }).catch(() => undefined)
    fetch("/api/auth/session", { cache: "no-store", credentials: "same-origin" })
      .then((response) => response.ok ? response.json() as Promise<{ session?: JellyfinSession }> : null)
      .then((data) => { if (!cancelled && data?.session) setSession(data.session) })
      .catch(() => undefined)
      .finally(() => { if (!cancelled) setReady(true) })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    document.documentElement.dataset.density = preferences.compact ? "compact" : "comfortable"
    document.documentElement.dataset.accent = preferences.accent
    document.documentElement.dataset.reduceMotion = preferences.reduceMotion ? "true" : "false"
    document.documentElement.dataset.tvMode = preferences.tvMode ? "true" : "false"
  }, [preferences.compact, preferences.accent, preferences.reduceMotion, preferences.tvMode])

  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
    const lowPower = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
    const lowCoreCount = navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4
    const limitedNetwork = connection?.saveData || connection?.effectiveType === "2g" || connection?.effectiveType === "slow-2g"
    const reducedBySystem = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    document.documentElement.dataset.performance = lowPower && lowPower <= 2 || lowCoreCount || limitedNetwork || reducedBySystem ? "low" : "full"
  }, [])

  useEffect(() => {
    if (!ready) return
    let cancelled = false
    let timer: number | undefined

    const check = async () => {
      const health = await checkServerHealth(session?.serverUrl)
      if (!cancelled) setServerHealth(health)
    }

    void check()
    timer = window.setInterval(() => void check(), 30_000)
    const onOnline = () => void check()
    window.addEventListener("online", onOnline)
    return () => {
      cancelled = true
      if (timer) window.clearInterval(timer)
      window.removeEventListener("online", onOnline)
    }
  }, [ready, session?.serverUrl])

  const login = useCallback(async (username: string, password: string) => {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ username, password, deviceId: getDeviceId() }),
    })
    const result = await response.json() as { session?: JellyfinSession; error?: string }
    if (!response.ok || !result.session) throw new Error(result.error ?? "Connexion impossible.")
    setSession(result.session)
  }, [])

  const loginWithQuickConnect = useCallback(async (secret: string) => {
    const response = await fetch("/api/auth/quick-connect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ secret, deviceId: getDeviceId() }),
    })
    const result = await response.json() as { session?: JellyfinSession; error?: string }
    if (!response.ok || !result.session) throw new Error(result.error ?? "Activation impossible.")
    setSession(result.session)
  }, [])

  const logout = useCallback(async () => {
    setSession(null)
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" })
    } catch {}
  }, [])

  const updatePreferences = useCallback((changes: Partial<Preferences>) => {
    setPreferences((current) => {
      const next = { ...current, ...changes }
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(next))
      return next
    })
  }, [])

  const toggleFavorite = useCallback((itemId: string) => {
    setPreferences((current) => {
      const favorites = current.favorites.includes(itemId)
        ? current.favorites.filter((id) => id !== itemId)
        : [...current.favorites, itemId]
      const next = { ...current, favorites }
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(next))
      return next
    })
  }, [])

  const value = useMemo(() => ({ session, ready, serverHealth, preferences, login, loginWithQuickConnect, logout, toggleFavorite, updatePreferences, currentIp, publicIpVerified }), [session, ready, serverHealth, preferences, login, loginWithQuickConnect, logout, toggleFavorite, updatePreferences, currentIp, publicIpVerified])
  return <JellyfinContext.Provider value={value}>{children}</JellyfinContext.Provider>
}

export function useJellyfin(): JellyfinContextValue {
  const ctx = useContext(JellyfinContext)
  if (!ctx) throw new Error("useJellyfin doit être utilisé dans un JellyfinProvider")
  return ctx
}
