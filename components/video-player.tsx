"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { BatteryWarning, Captions, ChevronLeft, Glasses, Headphones, Heart, Home, Languages, Maximize, Pause, Play, Search, Settings2, Tv, Volume2, VolumeX, Wifi, WifiOff } from "lucide-react"
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { useSWRConfig } from "swr"
import { createPortal } from "react-dom"
import Hls from "hls.js"
import { closeLiveTvStream, directStreamUrl, getLiveTvStreamUrl, getPlaybackInfo, getTrickplayManifest, getTrickplayTile, reportPlaybackCapabilities, reportPlaybackStarted, reportPlaybackStopped, reportProgress, streamUrl, subtitleStreamUrl, type JellyfinMediaStream, type JellyfinSession, type JellyfinTrickplayInfo } from "@/lib/jellyfin"
import { useJellyfin } from "@/components/jellyfin-provider"
import { useLocale } from "@/components/locale-provider"
import { configureSpatialAudioMode, isImmersiveVRSupported, releaseMobileLandscapeFullscreen, requestMobileLandscapeFullscreen, startImmersiveCinema, type SpatialAudioMode } from "@/lib/immersive-cinema"

type Props = { session: JellyfinSession; itemId: string; title: string; subtitle?: string; language?: string; backdropUrl?: string | null; startPositionTicks?: number; durationTicks?: number; isLive?: boolean; isSeriesEpisode?: boolean; isMusicVideo?: boolean; previewMode?: boolean; previewDurationSeconds?: number; isOpen?: boolean; returnHref?: string; onClose: () => void }

const TEXT_SUBTITLE_CODECS = new Set(["ass", "ssa", "subrip", "srt", "webvtt", "vtt", "mov_text", "ttml"])

export function VideoPlayer({ session, itemId, title, subtitle, language, backdropUrl, startPositionTicks, durationTicks, isLive = false, isSeriesEpisode = false, isMusicVideo = false, previewMode = false, previewDurationSeconds, isOpen = true, returnHref = `/item/${encodeURIComponent(itemId)}`, onClose }: Props) {
  const { preferences, serverHealth } = useJellyfin()
  const { language: interfaceLanguage, t } = useLocale()
  const { mutate } = useSWRConfig()
  const router = useRouter()
  const [securityNotice, setSecurityNotice] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const subtitleTrackRef = useRef<HTMLTrackElement>(null)
  const subtitlePreferenceChosen = useRef(false)
  const shellRef = useRef<HTMLDivElement>(null)
  const hideTimer = useRef<number | null>(null)
  const bufferingTimer = useRef<number | null>(null)
  const [ready, setReady] = useState(false)
  const [isBuffering, setIsBuffering] = useState(false)
  const [transcodingRequested, setTranscodingRequested] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [headphoneState, setHeadphoneState] = useState<"checking" | "connected" | "disconnected" | "unknown">("checking")
  const knownDuration = durationTicks && durationTicks > 0 ? durationTicks / 10_000_000 : 0
  const [progress, setProgress] = useState(0)
  const [bufferedProgress, setBufferedProgress] = useState(0)
  const [duration, setDuration] = useState(knownDuration)
  const fullDuration = duration > 0 && Number.isFinite(duration) ? duration : knownDuration
  const autoplayRef = useRef(preferences.autoplay)
  autoplayRef.current = preferences.autoplay
  const [controls, setControls] = useState(true)
  const [retrying, setRetrying] = useState(false)
  const [retryNonce, setRetryNonce] = useState(0)
  const [liveReconnectAttempt, setLiveReconnectAttempt] = useState(0)
  const [liveStreamState, setLiveStreamState] = useState<"connecting" | "live" | "reconnecting">("connecting")
  const [previewActive, setPreviewActive] = useState(previewMode)
  const [previewLimitReached, setPreviewLimitReached] = useState(false)
  const playbackIdentity = useRef({ itemId, previewMode })
  const previewActiveRef = useRef(previewMode)
  const previewLimitReachedRef = useRef(false)
  const onCloseRef = useRef(onClose)
  const stopPlaybackRef = useRef<() => Promise<boolean>>(async () => true)
  previewActiveRef.current = previewActive
  onCloseRef.current = onClose
  const [logs, setLogs] = useState<string[]>([])
  const [showLogs, setShowLogs] = useState(false)
  const [showPages, setShowPages] = useState(false)
  const [tvMode, setTvMode] = useState(false)
  const [vrSupported, setVrSupported] = useState(false)
  const [vrChecking, setVrChecking] = useState(true)
  const [vrActive, setVrActive] = useState(false)
  const [vrMessage, setVrMessage] = useState("")
  const [cinemaMode, setCinemaMode] = useState(false)
  const [voiceActive, setVoiceActive] = useState(false)
  const [spatialAudioMode, setSpatialAudioMode] = useState<SpatialAudioMode>("off")
  const [bassBoostDb, setBassBoostDb] = useState(0)
  const [spatialAudioNotice, setSpatialAudioNotice] = useState("")
  const vrEndRef = useRef<(() => Promise<void>) | null>(null)
  const [mediaStreams, setMediaStreams] = useState<JellyfinMediaStream[]>([])
  const [audioIndex, setAudioIndex] = useState<number | undefined>()
  const [subtitleIndex, setSubtitleIndex] = useState<number | null>(null)
  const [playbackMediaSourceId, setPlaybackMediaSourceId] = useState<string | null>(null)
  const [quality, setQuality] = useState("auto")
  const [batteryPercent, setBatteryPercent] = useState<number | null>(null)
  const [batteryCharging, setBatteryCharging] = useState<boolean | null>(null)
  const [showBatteryWarning, setShowBatteryWarning] = useState(false)
  const [showExitConfirmation, setShowExitConfirmation] = useState(false)
  const [exitPending, setExitPending] = useState(false)
  const [stopFailed, setStopFailed] = useState(false)
  const [portraitPrompt, setPortraitPrompt] = useState(false)
  const [exitDestination, setExitDestination] = useState(returnHref)
  const [trickplayInfo, setTrickplayInfo] = useState<JellyfinTrickplayInfo | null>(null)
  const [trickplayTileObjectUrl, setTrickplayTileObjectUrl] = useState<string | null>(null)
  const trickplayBlobCache = useRef(new Map<string, Blob>())
  const [hoverSeekTime, setHoverSeekTime] = useState<number | null>(null)
  const [seekFeedback, setSeekFeedback] = useState<string | null>(null)
  const [portalReady, setPortalReady] = useState(false)
  const [networkDecision, setNetworkDecision] = useState<"checking" | "warning" | "ready" | "continue">("checking")
  const [networkProfile, setNetworkProfile] = useState(() => {
    if (typeof navigator === "undefined") return { online: true, effectiveType: "", downlink: null as number | null, saveData: false }
    const connection = (navigator as Navigator & { connection?: { effectiveType?: string; downlink?: number; saveData?: boolean } }).connection
    return { online: navigator.onLine, effectiveType: connection?.effectiveType ?? "", downlink: connection?.downlink ?? null, saveData: connection?.saveData ?? false }
  })
  const restartPosition = useRef<number | null>(null)
  const restartWasPlaying = useRef(false)
  const liveReconnectCount = useRef(0)
  const batteryGate = useRef({ blocked: false, charging: false, percent: 100 })
  const resumeAfterBattery = useRef(false)
  const batteryRequires25 = useRef(false)
  const seekFeedbackTimer = useRef<number | null>(null)
  const log = (message: string) => setLogs((items) => [...items.slice(-7), `${new Date().toLocaleTimeString()} · ${message}`])

  useEffect(() => setPortalReady(true), [])

  useEffect(() => {
    const updateOrientationHint = () => setPortraitPrompt(isOpen && window.matchMedia("(max-width: 767px) and (orientation: portrait)").matches)
    updateOrientationHint()
    window.addEventListener("resize", updateOrientationHint)
    window.addEventListener("orientationchange", updateOrientationHint)
    return () => {
      window.removeEventListener("resize", updateOrientationHint)
      window.removeEventListener("orientationchange", updateOrientationHint)
    }
  }, [isOpen])

  useEffect(() => {
    const mediaDevices = navigator.mediaDevices
    if (!mediaDevices?.enumerateDevices) return
    let active = true
    const detectHeadphones = async () => {
      try {
        const outputs = (await mediaDevices.enumerateDevices()).filter((device) => device.kind === "audiooutput")
        if (!active) return
        if (!outputs.length || outputs.every((device) => device.deviceId === "default" || !device.label)) {
          setHeadphoneState("unknown")
          return
        }
        setHeadphoneState(outputs.some((device) => /head(phone|set)|ear(bud|phone)|airpods?|casque|écouteur|buds?/i.test(device.label)) ? "connected" : "disconnected")
      } catch {
        if (active) setHeadphoneState("unknown")
      }
    }
    void detectHeadphones()
    mediaDevices.addEventListener?.("devicechange", detectHeadphones)
    const refreshTimer = window.setInterval(() => void detectHeadphones(), 4000)
    return () => {
      active = false
      mediaDevices.removeEventListener?.("devicechange", detectHeadphones)
      window.clearInterval(refreshTimer)
    }
  }, [])

  useEffect(() => {
    let active = true
    void isImmersiveVRSupported().then((supported) => {
      if (!active) return
      setVrSupported(supported)
      setVrChecking(false)
    })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!isOpen) void vrEndRef.current?.()
  }, [isOpen])

  useEffect(() => () => { void vrEndRef.current?.() }, [])

  useEffect(() => {
    if (playbackIdentity.current.itemId === itemId && playbackIdentity.current.previewMode === previewMode) return
    playbackIdentity.current = { itemId, previewMode }
    previewActiveRef.current = previewMode
    previewLimitReachedRef.current = false
    subtitlePreferenceChosen.current = false
    setSubtitleIndex(null)
    setPlaybackMediaSourceId(null)
    setMediaStreams([])
    setPreviewActive(previewMode)
    setPreviewLimitReached(false)
    setProgress(startPositionTicks ? startPositionTicks / 10_000_000 : 0)
    setBufferedProgress(0)
    setDuration(knownDuration)
  }, [itemId, previewMode, startPositionTicks, knownDuration])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    if (!isOpen) {
      video.pause()
      return
    }
    if (ready) void video.play().catch(() => undefined)
  }, [isOpen])

  useEffect(() => {
    type NetworkInformation = EventTarget & { effectiveType?: string; downlink?: number; saveData?: boolean }
    const connection = (navigator as Navigator & { connection?: NetworkInformation }).connection
    const updateNetworkProfile = () => setNetworkProfile({
      online: navigator.onLine,
      effectiveType: connection?.effectiveType ?? "",
      downlink: connection?.downlink ?? null,
      saveData: connection?.saveData ?? false,
    })
    updateNetworkProfile()
    connection?.addEventListener("change", updateNetworkProfile)
    window.addEventListener("online", updateNetworkProfile)
    window.addEventListener("offline", updateNetworkProfile)
    return () => {
      connection?.removeEventListener("change", updateNetworkProfile)
      window.removeEventListener("online", updateNetworkProfile)
      window.removeEventListener("offline", updateNetworkProfile)
    }
  }, [])

  useEffect(() => {
    if (networkDecision !== "checking") return
    if (previewMode) {
      setNetworkDecision("ready")
      return
    }
    if (!serverHealth) return
    const slowConnection = !networkProfile.online
      || ["slow-2g", "2g"].includes(networkProfile.effectiveType)
      || (networkProfile.downlink != null && networkProfile.downlink < 2.5)
      || networkProfile.saveData
    const slowServer = !serverHealth.online || (serverHealth.latencyMs ?? 0) > 700
    setNetworkDecision(slowConnection || slowServer ? "warning" : "ready")
  }, [networkDecision, networkProfile, previewMode, serverHealth])

  function revealControls() { setControls(true); if (hideTimer.current) window.clearTimeout(hideTimer.current); hideTimer.current = window.setTimeout(() => { if (playing) setControls(false) }, 2800) }
  function requestExit(destination = returnHref) { setStopFailed(false); setExitDestination(destination); setShowExitConfirmation(true); revealControls() }
  async function confirmExit() {
    setExitPending(true)
    const stopped = await stopPlaybackRef.current()
    if (!stopped) {
      setStopFailed(true)
      setExitPending(false)
      return
    }
    setStopFailed(false)
    setShowExitConfirmation(false)
    releaseMobileLandscapeFullscreen()
    router.push(exitDestination)
    onClose()
    setExitPending(false)
  }
  function leaveWithoutServerConfirmation() {
    setShowExitConfirmation(false)
    releaseMobileLandscapeFullscreen()
    router.push(exitDestination)
    onClose()
  }
  function requestPlayerFullscreen() {
    if (window.matchMedia("(max-width: 767px)").matches) requestMobileLandscapeFullscreen()
    else void shellRef.current?.requestFullscreen().catch(() => undefined)
  }
  function togglePlayerFullscreen() {
    if (document.fullscreenElement) releaseMobileLandscapeFullscreen()
    else requestPlayerFullscreen()
  }
  function exitCinemaMode() { setTvMode(false); releaseMobileLandscapeFullscreen(); revealControls() }
  function togglePlay() { const video = videoRef.current; if (!video) return; if (video.paused) { if (batteryGate.current.blocked) { setShowBatteryWarning(true); return } void video.play() } else video.pause(); revealControls() }
  function enterImmersiveCinema() {
    const video = videoRef.current
    if (!video || !vrSupported || vrActive) return
    setVrMessage("")
    void startImmersiveCinema(video, () => {
      vrEndRef.current = null
      setVrActive(false)
      revealControls()
    }).then((experience) => {
      vrEndRef.current = experience.end
      setVrActive(true)
      setVrMessage(experience.spatialAudio ? "Cinéma VR actif · audio spatial HRTF recommandé avec un casque." : "Cinéma VR actif · l’audio spatial n’est pas pris en charge par cet appareil.")
    }).catch((reason: unknown) => {
      setVrActive(false)
      setVrMessage(reason instanceof Error ? reason.message : "Impossible de démarrer le cinéma VR.")
      revealControls()
    })
  }
  function leaveImmersiveCinema() { void vrEndRef.current?.() }
  async function changeSpatialAudioMode(mode: SpatialAudioMode) {
    const video = videoRef.current
    if (!video) return
    const nextBass = mode === "off" ? 0 : mode === "dialogue" ? -2 : mode === "fiveDx" ? 0 : bassBoostDb
    const configured = await configureSpatialAudioMode(video, mode, nextBass)
    if (!configured) {
      setSpatialAudioNotice(t("spatialAudioUnavailable"))
      return
    }
    setSpatialAudioMode(mode)
    setBassBoostDb(nextBass)
    const modeLabel = mode === "orbit" ? "Rotation avant / arrière" : mode === "fiveDx" ? "5DX Pro" : mode === "fourdx" ? "4DX" : mode === "normal" ? "Normal" : mode === "automatic" ? "Automatique" : mode === "dynamic" ? "Gauche / droite dynamique" : mode === "autoPan" ? "Panoramique stéréo" : mode === "music" ? "Musique" : mode === "cinema" ? "Cinéma HRTF" : mode === "dialogue" ? "Voix claire" : mode === "immersion" ? "Immersion maîtrisée" : ""
    setSpatialAudioNotice(mode === "off" ? t("spatialAudioInactive") : `${t("spatialAudioActive")} · ${modeLabel}`)
    revealControls()
  }
  async function changeBassBoost(value: number) {
    const nextBass = Math.max(-4, Math.min(4, value))
    const video = videoRef.current
    if (!video || spatialAudioMode === "off") return
    if (await configureSpatialAudioMode(video, spatialAudioMode, nextBass)) setBassBoostDb(nextBass)
  }
  function toggleCinemaMode() {
    if (cinemaMode) {
      setCinemaMode(false)
      if (document.fullscreenElement) void document.exitFullscreen()
      revealControls()
      return
    }
    setCinemaMode(true)
    void shellRef.current?.requestFullscreen().catch(() => setCinemaMode(false))
    setControls(false)
  }
  function toggleSpokenDescription() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel()
      setVoiceActive(false)
      return
    }
    const utterance = new SpeechSynthesisUtterance([title, subtitle].filter(Boolean).join(". "))
    utterance.lang = interfaceLanguage
    const languagePrefix = `${interfaceLanguage}-`.toLowerCase()
    const matchingVoice = window.speechSynthesis.getVoices().find((voice) => voice.lang.toLowerCase().startsWith(languagePrefix))
    if (matchingVoice) utterance.voice = matchingVoice
    utterance.onend = () => setVoiceActive(false)
    utterance.onerror = () => setVoiceActive(false)
    setVoiceActive(true)
    window.speechSynthesis.speak(utterance)
  }
  function seek(value: number) { const video = videoRef.current; if (!video) return; const maximum = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : fullDuration; const next = Math.max(0, Math.min(value, maximum || value)); if (Math.abs(next - video.currentTime) >= 5) { setSeekFeedback(next > video.currentTime ? "+10 s" : "−10 s"); if (seekFeedbackTimer.current) window.clearTimeout(seekFeedbackTimer.current); seekFeedbackTimer.current = window.setTimeout(() => setSeekFeedback(null), 650) } video.currentTime = next; setProgress(next); revealControls() }
  function continueAfterPreview() {
    const video = videoRef.current
    previewActiveRef.current = false
    previewLimitReachedRef.current = false
    setPreviewActive(false)
    setPreviewLimitReached(false)
    if (video) void video.play().catch(() => log("Lecture automatique bloquée par le navigateur"))
  }

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (videoRef.current && !videoRef.current.paused) {
        event.preventDefault()
        event.returnValue = ""
      }
    }
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => window.removeEventListener("beforeunload", onBeforeUnload)
  }, [])

  useEffect(() => {
    const channel = typeof window !== "undefined" && "BroadcastChannel" in window ? new BroadcastChannel("jflx-player-control") : null
    if (!channel) return
    channel.onmessage = (event) => {
      const video = videoRef.current
      if (!video) return
      if (event.data?.type === "play") { if (batteryGate.current.blocked) setShowBatteryWarning(true); else void video.play() }
      if (event.data?.type === "pause") video.pause()
      if (event.data?.type === "stop") { setExitDestination(returnHref); setShowExitConfirmation(true) }
      if (event.data?.type === "seek") video.currentTime = Math.max(0, Math.min(video.duration || 0, video.currentTime + event.data.seconds))
    }
    return () => channel.close()
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const video = videoRef.current
      if (!isOpen || !video || event.defaultPrevented || event.target instanceof HTMLInputElement) return
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " ", "Enter"].includes(event.key)) event.preventDefault()
      if (event.key === "ArrowLeft") seek(video.currentTime - 10)
      if (event.key === "ArrowRight") seek(video.currentTime + 10)
      if (event.key === "ArrowUp") { video.volume = Math.min(1, video.volume + 0.1); setMuted(false) }
      if (event.key === "ArrowDown") { video.volume = Math.max(0, video.volume - 0.1); setMuted(video.volume === 0) }
      if (event.key === " " || event.key === "Enter") togglePlay()
      if (event.key === "Escape") {
        if (tvMode) exitCinemaMode()
        else { setExitDestination("/"); setShowExitConfirmation(true) }
      }
      revealControls()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [isOpen, onClose, tvMode])

  useEffect(() => {
    if (!isOpen || !tvMode) return
    let frame = 0
    let previous = 0
    let previousButtons: boolean[] = []
    const poll = () => {
      const pad = navigator.getGamepads?.().find(Boolean)
      if (pad) {
        const now = performance.now()
        const pressed = pad.buttons.map((button) => button.pressed)
        const justPressed = (index: number) => pressed[index] && !previousButtons[index]
        if (now - previous > 250) {
          if (justPressed(0)) togglePlay()
          else if (justPressed(1)) { setExitDestination("/"); setShowExitConfirmation(true) }
          else if (justPressed(4) || (pad.axes[0] ?? 0) < -0.6) seek((videoRef.current?.currentTime ?? 0) - 10)
          else if (justPressed(5) || (pad.axes[0] ?? 0) > 0.6) seek((videoRef.current?.currentTime ?? 0) + 10)
          if (pressed.some(Boolean) || Math.abs(pad.axes[0] ?? 0) > 0.6) previous = now
        }
        previousButtons = pressed
      }
      frame = requestAnimationFrame(poll)
    }
    frame = requestAnimationFrame(poll)
    return () => cancelAnimationFrame(frame)
  }, [isOpen, tvMode, onClose])

  useEffect(() => {
    const batteryApi = navigator as Navigator & { getBattery?: () => Promise<BatteryStatus> }
    if (!batteryApi.getBattery) return
    let battery: BatteryStatus | null = null
    const update = () => {
      if (!battery) return
      const percent = Math.round(battery.level * 100)
      if (percent <= 10) batteryRequires25.current = true
      if (percent >= 25) batteryRequires25.current = false
      const locked = percent <= 10 || (battery.charging && percent < 25) || (batteryRequires25.current && percent < 25)
      const wasLocked = batteryGate.current.blocked
      setBatteryPercent(percent)
      setBatteryCharging(battery.charging)
      batteryGate.current = { blocked: locked, charging: battery.charging, percent }
      setShowBatteryWarning(locked)
      if (locked && !wasLocked) {
        resumeAfterBattery.current = Boolean(videoRef.current && !videoRef.current.paused)
        videoRef.current?.pause()
      } else if (!locked && wasLocked && resumeAfterBattery.current) {
        resumeAfterBattery.current = false
        void videoRef.current?.play()
      }
    }
    void batteryApi.getBattery().then((result) => {
      battery = result
      update()
      result.addEventListener("levelchange", update)
      result.addEventListener("chargingchange", update)
    }).catch(() => undefined)
    return () => {
      if (battery) {
        battery.removeEventListener("levelchange", update)
        battery.removeEventListener("chargingchange", update)
      }
    }
  }, [])

  useEffect(() => {
    if (previewMode) return
    let cancelled = false
    void getTrickplayManifest(session, itemId).then((manifest) => {
      if (!cancelled) setTrickplayInfo(manifest)
    }).catch(() => setTrickplayInfo(null))
    return () => { cancelled = true }
  }, [session, itemId, previewMode])

  useEffect(() => {
    if (!("mediaSession" in navigator)) return
    const mediaSession = navigator.mediaSession
    if ("MediaMetadata" in window) {
      mediaSession.metadata = new MediaMetadata({ title, artist: subtitle || "Jellyfin", album: "JFLX" })
    }
    const setHandler = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
      try { mediaSession.setActionHandler(action, handler) } catch { /* Browser does not support this action. */ }
    }
    setHandler("play", () => { if (batteryGate.current.blocked) setShowBatteryWarning(true); else void videoRef.current?.play() })
    setHandler("pause", () => videoRef.current?.pause())
    setHandler("seekbackward", (details) => { const video = videoRef.current; if (video) seek(video.currentTime - (details.seekOffset ?? 10)) })
    setHandler("seekforward", (details) => { const video = videoRef.current; if (video) seek(video.currentTime + (details.seekOffset ?? 10)) })
    setHandler("seekto", (details) => { if (details.seekTime != null) seek(details.seekTime) })
    const updatePosition = () => {
      const video = videoRef.current
      if (!video || !Number.isFinite(video.duration) || !Number.isFinite(video.currentTime) || !mediaSession.setPositionState) return
      try { mediaSession.setPositionState({ duration: video.duration, playbackRate: video.playbackRate, position: video.currentTime }) } catch { /* Position state is not available in every browser. */ }
    }
    const video = videoRef.current
    video?.addEventListener("timeupdate", updatePosition)
    video?.addEventListener("durationchange", updatePosition)
    return () => {
      video?.removeEventListener("timeupdate", updatePosition)
      video?.removeEventListener("durationchange", updatePosition)
      for (const action of ["play", "pause", "seekbackward", "seekforward", "seekto"] as MediaSessionAction[]) setHandler(action, null)
      mediaSession.metadata = null
    }
  }, [title, subtitle])

  useEffect(() => {
    const video = videoRef.current
    if (!video || !portalReady || networkDecision === "checking" || networkDecision === "warning") return
    setReady(false); setIsBuffering(true); setTranscodingRequested(false); setError(null); setRetrying(false); setLogs([]); if (isLive) setLiveStreamState(liveReconnectCount.current > 0 ? "reconnecting" : "connecting")
    video.crossOrigin = "anonymous"
    const startSeconds = startPositionTicks ? startPositionTicks / 10_000_000 : 0
    log(isLive ? "Ouverture de la session TV Jellyfin" : "Initialisation du flux direct Jellyfin")
    log("Chargement des pistes audio et sous-titres")
    const begin = () => { const resumeAt = restartPosition.current ?? startSeconds; if (resumeAt > 0 && (Number.isFinite(video.duration) || knownDuration > 0)) video.currentTime = resumeAt; restartPosition.current = null; log("Métadonnées reçues, attente du premier flux décodable"); if (batteryGate.current.blocked) setShowBatteryWarning(true) }
    video.addEventListener("loadedmetadata", begin, { once: true })
    let cancelled = false
    let liveStreamUrl: string | null = null
    let liveReconnectTimer: number | null = null
    let hlsInstance: Hls | null = null
    let playbackInfo: Awaited<ReturnType<typeof getPlaybackInfo>> | null = null
    let playbackMethod: "DirectPlay" | "Transcode" = "DirectPlay"
    let playbackReported = false
    let playbackStopped = false
    let playbackReportQueue: Promise<void> = Promise.resolve()
    const reportStopped = (playedToCompletion = false): Promise<boolean> => {
      if (!playbackReported || playbackStopped) return Promise.resolve(true)
      playbackStopped = true
      const positionTicks = video.currentTime * 10_000_000
      const playSessionId = playbackInfo?.PlaySessionId
      const mediaSourceId = playbackInfo?.MediaSources?.find((source) => source.Id)?.Id
      const stopRequest = playbackReportQueue.then(() => reportPlaybackStopped(session, itemId, positionTicks, playSessionId, mediaSourceId, playedToCompletion))
      playbackReportQueue = stopRequest.then(() => undefined)
      return stopRequest.then((confirmed) => {
        if (!confirmed) playbackStopped = false
        return confirmed
      })
    }
    stopPlaybackRef.current = reportStopped
    const onPageHide = () => reportStopped()
    let compatibilityFallbackStarted = false
    let subtitleNeedsBurnIn = false
    const selectedQuality = quality === "480p" ? { maxStreamingBitrate: 1_800_000, maxWidth: 854, maxHeight: 480 } : quality === "720p" ? { maxStreamingBitrate: 5_000_000, maxWidth: 1280, maxHeight: 720 } : quality === "1080p" ? { maxStreamingBitrate: 10_000_000, maxWidth: 1920, maxHeight: 1080 } : { maxStreamingBitrate: 20_000_000 }
    const playbackSource = () => playbackInfo?.MediaSources?.find((source) => source.Id) ?? playbackInfo?.MediaSources?.[0]
    const startCompatibilityFallback = async () => {
      if (isLive || compatibilityFallbackStarted || cancelled) return
      compatibilityFallbackStarted = true
      playbackMethod = "Transcode"
      setError(null)
      setTranscodingRequested(true)
      log("Le navigateur a besoin d’un flux compatible, Jellyfin prépare le transcodage")
      video.pause()
      video.removeAttribute("src")
      video.load()
      const source = playbackSource()
      const transcodedUrl = streamUrl(session, itemId, { ...selectedQuality, mediaSourceId: source?.Id, playSessionId: playbackInfo?.PlaySessionId, transcodingUrl: source?.TranscodingUrl, audioStreamIndex: audioIndex, subtitleStreamIndex: subtitleNeedsBurnIn ? subtitleIndex : null })
      if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = transcodedUrl
        video.load()
        return
      }
      if (!Hls.isSupported()) {
        setError("Le navigateur ne lit pas ce format et ne prend pas HLS en charge.")
        return
      }
      hlsInstance = new Hls({ enableWorker: true, lowLatencyMode: true, maxBufferLength: 20, backBufferLength: 30 })
      hlsInstance.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) setError("Jellyfin n’a pas pu convertir ce fichier en flux compatible.")
      })
      hlsInstance.loadSource(transcodedUrl)
      hlsInstance.attachMedia(video)
    }
    const scheduleLiveReconnect = () => {
      if (!isLive || cancelled || liveReconnectTimer != null) return
      if (liveReconnectCount.current >= 5) {
        setError("La connexion au direct a échoué après plusieurs tentatives. Relancez le flux lorsque le réseau sera rétabli.")
        setLiveStreamState("reconnecting")
        return
      }
      liveReconnectCount.current += 1
      const attempt = liveReconnectCount.current
      setLiveReconnectAttempt(attempt)
      setLiveStreamState("reconnecting")
      setIsBuffering(true)
      setError(null)
      log(`Connexion au direct interrompue, nouvelle tentative ${attempt}/5`)
      liveReconnectTimer = window.setTimeout(() => {
        liveReconnectTimer = null
        if (cancelled) return
        setRetrying(true)
        setRetryNonce((value) => value + 1)
      }, Math.min(16000, 1000 * 2 ** (attempt - 1)))
    }
    const onReady = () => {
      if (isLive) setLiveStreamState("live")
      log("Jellyfin a fourni un flux décodable, lancement du lecteur")
      setTranscodingRequested(false)
      setReady(true)
      setIsBuffering(false)
      if (batteryGate.current.blocked) setShowBatteryWarning(true)
      else if (previewActiveRef.current || autoplayRef.current || restartWasPlaying.current) {
        void video.play().catch(() => log("Lecture automatique bloquée par le navigateur"))
      }
      restartWasPlaying.current = false
    }
    const onWaiting = () => { if (video.currentTime > 0 || playing) { if (bufferingTimer.current != null) window.clearTimeout(bufferingTimer.current); bufferingTimer.current = window.setTimeout(() => setIsBuffering(true), 900) } }
    const onPlaying = () => { if (bufferingTimer.current != null) window.clearTimeout(bufferingTimer.current); bufferingTimer.current = null; setIsBuffering(false); if (isLive) { liveReconnectCount.current = 0; setLiveReconnectAttempt(0); setLiveStreamState("live") } }
    const onPlay = () => { if (batteryGate.current.blocked) { video.pause(); setShowBatteryWarning(true); return } setIsBuffering(false); setPlaying(true); setSecurityNotice(false); if (playbackStopped) { playbackStopped = false; playbackReported = false } if (!previewActiveRef.current && !playbackReported) { playbackReported = true; const positionTicks = video.currentTime * 10_000_000; playbackReportQueue = playbackReportQueue.then(() => reportPlaybackStarted(session, itemId, positionTicks, playbackInfo?.PlaySessionId, playbackMethod)) } syncResumePosition(false); if (!previewActiveRef.current) { const params = new URLSearchParams({ status: "encours", lang: language || "auto", percentage: duration ? String(Math.round((video.currentTime / duration) * 100)) : "0" }); window.history.replaceState(null, "", `/lecteur/item/${itemId}/play?${params.toString()}`) } revealControls() }
    const onEnded = () => reportStopped(true)
    const syncResumePosition = (paused: boolean) => {
      if (previewActiveRef.current || isLive || !Number.isFinite(video.currentTime) || (paused && video.currentTime <= 0)) return
      const positionTicks = video.currentTime * 10_000_000
      playbackReportQueue = playbackReportQueue.then(() => reportProgress(session, itemId, positionTicks, paused))
      void playbackReportQueue.finally(() => {
        void mutate(["home", session.userId])
        void mutate(["resume", session.userId])
      })
    }
    const onPause = () => { setPlaying(false); setControls(true); syncResumePosition(true); if (!previewActiveRef.current && !batteryGate.current.blocked) setSecurityNotice(true) }
    const onTime = () => {
      setProgress(video.currentTime)
      const activeDuration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : knownDuration
      if (activeDuration > 0) {
        setBufferedProgress(video.buffered.length ? Math.min(activeDuration, video.buffered.end(video.buffered.length - 1)) : 0)
        if (Number.isFinite(video.duration) && video.duration > 0) setDuration(video.duration)
        else setDuration(knownDuration)
      }
      else if (knownDuration > 0) setDuration(knownDuration)
      if (previewActiveRef.current && previewDurationSeconds != null && video.currentTime >= previewDurationSeconds && !previewLimitReachedRef.current) {
        previewLimitReachedRef.current = true
        video.pause()
        setPreviewLimitReached(true)
        return
      }
      if (!previewActiveRef.current && video.duration && !video.paused) {
        const params = new URLSearchParams({ status: "encours", lang: language || "auto", percentage: String(Math.round((video.currentTime / video.duration) * 100)) })
        window.history.replaceState(null, "", `/lecteur/item/${itemId}/play?${params.toString()}`)
      }
    }
    const onError = () => {
      if (isLive) scheduleLiveReconnect()
      else if (!compatibilityFallbackStarted) void startCompatibilityFallback()
      else setError("Le format n’est pas lisible par le navigateur ou le serveur Jellyfin.")
    }
    const socketProtocol = session.serverUrl.startsWith("https:") ? "wss:" : "ws:"
    const socketUrl = new URL(session.serverUrl)
    socketUrl.protocol = socketProtocol
    socketUrl.pathname = `${socketUrl.pathname.replace(/\/+$/, "")}/socket`
    socketUrl.search = ""
    socketUrl.searchParams.set("api_key", session.accessToken)
    socketUrl.searchParams.set("deviceId", session.deviceId)
    const jellyfinSocket = new WebSocket(socketUrl.toString())
    jellyfinSocket.addEventListener("open", () => {
      void reportPlaybackCapabilities(session)
      jellyfinSocket.send(JSON.stringify({ MessageType: "SessionsStart", Data: "10000" }))
    })
    jellyfinSocket.addEventListener("message", (event) => {
      try {
        const message = JSON.parse(String(event.data)) as { MessageType?: string; Data?: { Name?: string; Command?: string; Arguments?: Record<string, string> } }
        if (message.MessageType !== "GeneralCommand" || !message.Data) return
        const command = message.Data.Name ?? message.Data.Command
        const args = message.Data.Arguments ?? {}
        if (command === "Play") void video.play().catch(() => undefined)
        else if (command === "Pause") video.pause()
        else if (command === "PlayPause") {
          if (video.paused) void video.play().catch(() => undefined)
          else video.pause()
        } else if (command === "Stop") {
          video.pause()
          reportStopped()
        } else if (command === "Seek") {
          const ticks = Number(args.SeekPositionTicks ?? args.seekPositionTicks ?? args.PositionTicks)
          if (Number.isFinite(ticks)) video.currentTime = Math.max(0, ticks / 10_000_000)
        }
      } catch {
        // Ignore malformed server messages and keep playback connected.
      }
    })
    video.addEventListener("canplay", onReady); video.addEventListener("playing", onPlaying); video.addEventListener("waiting", onWaiting); video.addEventListener("stalled", onWaiting); video.addEventListener("playing", onPlay); video.addEventListener("pause", onPause); video.addEventListener("ended", onEnded); video.addEventListener("timeupdate", onTime); video.addEventListener("durationchange", onTime); video.addEventListener("error", onError); window.addEventListener("pagehide", onPageHide)
    void (async () => {
      try {
        if (!isLive) {
          setMediaStreams([])
          try {
            playbackInfo = await getPlaybackInfo(session, itemId, selectedQuality.maxStreamingBitrate)
          } catch {
            log("PlaybackInfo indisponible, tentative de lecture directe")
          }
          if (cancelled) return
          const source = playbackSource()
          const availableStreams = source?.MediaStreams ?? []
          setMediaStreams(availableStreams)
          setPlaybackMediaSourceId(source?.Id ?? null)
          const selectedSubtitle = availableStreams.find((track) => track.Type === "Subtitle" && track.Index === subtitleIndex)
          subtitleNeedsBurnIn = Boolean(selectedSubtitle && !TEXT_SUBTITLE_CODECS.has(selectedSubtitle.Codec?.toLowerCase() ?? ""))
          if (!subtitlePreferenceChosen.current) {
            const defaultSubtitle = availableStreams.find((track) => track.Type === "Subtitle" && (track.IsDefault || track.IsForced))
            if (defaultSubtitle) {
              subtitlePreferenceChosen.current = true
              setSubtitleIndex(defaultSubtitle.Index)
            }
          }
          video.preload = "auto"
          if (source?.SupportsTranscoding && (quality !== "auto" || (!source.SupportsDirectPlay && !source.SupportsDirectStream) || subtitleNeedsBurnIn)) {
            log("Jellyfin recommande le transcodage pour ce média")
            void startCompatibilityFallback()
            return
          }
          log(source?.SupportsDirectPlay || source?.SupportsDirectStream ? "Lecture directe autorisée par Jellyfin" : "Tentative de lecture directe")
          video.src = directStreamUrl(session, itemId, { ...selectedQuality, mediaSourceId: source?.Id, playSessionId: playbackInfo?.PlaySessionId, audioStreamIndex: audioIndex, subtitleStreamIndex: subtitleNeedsBurnIn ? subtitleIndex : null })
          video.load()
          return
        }
        const streamUrl = await getLiveTvStreamUrl(session, itemId)
        if (cancelled) {
          if (isLive) await closeLiveTvStream(session, streamUrl).catch(() => undefined)
          return
        }
        liveStreamUrl = streamUrl
        video.preload = "auto"
        if (/\.m3u8(?:$|[?#])/i.test(streamUrl)) {
          log("Playlist HLS détectée pour la télévision en direct")
          if (video.canPlayType("application/vnd.apple.mpegurl")) {
            video.src = streamUrl
            video.load()
          } else if (Hls.isSupported()) {
            hlsInstance = new Hls({ enableWorker: true, lowLatencyMode: true, maxBufferLength: 6, backBufferLength: 4, maxLoadingDelay: 3 })
            hlsInstance.on(Hls.Events.ERROR, (_event, data) => {
              if (data.fatal) {
                setReady(false)
                if (data.type === Hls.ErrorTypes.NETWORK_ERROR || data.type === Hls.ErrorTypes.MEDIA_ERROR) scheduleLiveReconnect()
                else setError("La playlist HLS n’a pas pu être lue. Vérifiez le flux et les codecs côté Jellyfin.")
              }
            })
            hlsInstance.loadSource(streamUrl)
            hlsInstance.attachMedia(video)
          } else {
            setError("Ce navigateur ne prend pas en charge la lecture HLS.")
          }
        } else {
          video.src = streamUrl
          video.load()
        }
      } catch (streamError) {
        if (isLive) scheduleLiveReconnect()
        else setError(streamError instanceof Error ? streamError.message : "Impossible d’ouvrir ce flux Jellyfin.")
      }
    })()
    const interval = window.setInterval(() => { if (!previewActiveRef.current && !playbackStopped && !video.paused && video.currentTime > 0) { const positionTicks = video.currentTime * 10_000_000; playbackReportQueue = playbackReportQueue.then(() => reportProgress(session, itemId, positionTicks)) } }, 10000)
    return () => { if (playbackReported) reportStopped(); else syncResumePosition(video.paused); if (stopPlaybackRef.current === reportStopped) stopPlaybackRef.current = async () => true; cancelled = true; if (liveReconnectTimer != null) window.clearTimeout(liveReconnectTimer); jellyfinSocket.close(); hlsInstance?.destroy(); if (isLive && liveStreamUrl) void closeLiveTvStream(session, liveStreamUrl).catch(() => undefined); window.clearInterval(interval); if (hideTimer.current) window.clearTimeout(hideTimer.current); if (bufferingTimer.current != null) window.clearTimeout(bufferingTimer.current); bufferingTimer.current = null; if (seekFeedbackTimer.current) window.clearTimeout(seekFeedbackTimer.current); window.removeEventListener("pagehide", onPageHide); ["canplay", "playing", "waiting", "stalled", "pause", "timeupdate", "durationchange", "error", "ended"].forEach((event) => video.removeEventListener(event, event === "canplay" ? onReady : event === "playing" ? onPlay : event === "waiting" || event === "stalled" ? onWaiting : event === "pause" ? onPause : event === "timeupdate" || event === "durationchange" ? onTime : event === "ended" ? onEnded : onError)); video.removeEventListener("playing", onPlaying); video.removeAttribute("src"); video.load() }
  }, [session, itemId, startPositionTicks, durationTicks, retryNonce, isLive, audioIndex, subtitleIndex, quality, portalReady, networkDecision])

  const hoverThumbnailIndex = trickplayInfo && hoverSeekTime != null
    ? Math.min(trickplayInfo.ThumbnailCount - 1, Math.floor((hoverSeekTime * 1000) / trickplayInfo.Interval))
    : null
  const trickplayCapacity = trickplayInfo ? trickplayInfo.TileWidth * trickplayInfo.TileHeight : 0
  const trickplayTileIndex = hoverThumbnailIndex != null && trickplayCapacity ? Math.floor(hoverThumbnailIndex / trickplayCapacity) : 0
  const trickplayLocalIndex = hoverThumbnailIndex != null && trickplayCapacity ? hoverThumbnailIndex % trickplayCapacity : 0
  const trickplayScale = trickplayInfo ? 256 / trickplayInfo.Width : 1
  const activeSubtitleTrack = mediaStreams.find((track) => track.Type === "Subtitle" && track.Index === subtitleIndex)
  const activeSubtitleUrl = activeSubtitleTrack && playbackMediaSourceId && TEXT_SUBTITLE_CODECS.has(activeSubtitleTrack.Codec?.toLowerCase() ?? "")
    ? subtitleStreamUrl(session, itemId, playbackMediaSourceId, activeSubtitleTrack.Index)
    : null

  useEffect(() => {
    const textTrack = subtitleTrackRef.current?.track
    if (textTrack) textTrack.mode = activeSubtitleUrl && subtitleIndex != null ? "showing" : "disabled"
  }, [activeSubtitleUrl, subtitleIndex])

  useEffect(() => {
    if (previewMode || !trickplayInfo || hoverThumbnailIndex == null) {
      setTrickplayTileObjectUrl(null)
      return
    }
    const controller = new AbortController()
    let objectUrl: string | null = null
    const cacheKey = `${itemId}:${trickplayInfo.Width}:${trickplayTileIndex}`
    setTrickplayTileObjectUrl(null)
    const showTile = (image: Blob) => {
      if (controller.signal.aborted) return
      objectUrl = URL.createObjectURL(image)
      setTrickplayTileObjectUrl(objectUrl)
    }
    const cachedTile = trickplayBlobCache.current.get(cacheKey)
    if (cachedTile) showTile(cachedTile)
    else void getTrickplayTile(session, itemId, trickplayInfo.Width, trickplayTileIndex, controller.signal)
      .then((image) => {
        if (controller.signal.aborted) return
        if (trickplayBlobCache.current.size >= 8) {
          const oldestKey = trickplayBlobCache.current.keys().next().value
          if (oldestKey) trickplayBlobCache.current.delete(oldestKey)
        }
        trickplayBlobCache.current.set(cacheKey, image)
        showTile(image)
      })
      .catch(() => { if (!controller.signal.aborted) setTrickplayTileObjectUrl(null) })
    return () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [session, itemId, previewMode, trickplayInfo, hoverThumbnailIndex == null ? null : trickplayTileIndex])

  const batteryNotice = batteryPercent != null && batteryPercent < 25 && (batteryCharging || batteryRequires25.current)
    ? "Veuillez attendre que la batterie atteigne 25 % avant de relancer la lecture. Le lecteur reprendra automatiquement si le film était déjà en cours."
    : "La lecture est bloquée à 10 % ou moins. Branchez votre appareil et attendez 25 % pour reprendre."

  if (!portalReady) return null
  return createPortal(
    <div ref={shellRef} onMouseMove={revealControls} onTouchStart={revealControls} className={`${isOpen ? "fixed" : "hidden"} inset-0 z-50 flex flex-col bg-black text-white ${tvMode ? "cursor-none" : ""} animate-in fade-in zoom-in-95 duration-500`} role="dialog" aria-label={`Lecteur : ${title}`}>
    <div className={`player-topbar absolute inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-3 bg-gradient-to-b from-black/85 to-transparent px-3 pb-14 pt-4 transition-opacity duration-300 sm:px-5 sm:pt-5 ${controls ? "opacity-100" : "pointer-events-none opacity-0"}`}><button type="button" onClick={() => requestExit("/")} aria-label="Retour au catalogue" className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-black/25 px-2 py-1.5 text-xs font-medium text-white/85 backdrop-blur transition hover:bg-white/10 hover:text-white sm:gap-2 sm:px-3 sm:py-2 sm:text-sm"><ChevronLeft className="size-5 sm:size-6" /><span className="hidden sm:inline">Retour au catalogue</span></button><div className="player-topbar__title min-w-0 flex-1 text-center"><h2 className="truncate font-semibold">{title}</h2>{isLive ? <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-primary/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-primary"><span className={`size-1.5 rounded-full ${liveStreamState === "live" ? "animate-pulse bg-primary" : "animate-ping bg-amber-300"}`} />{liveStreamState === "live" ? "EN DIRECT" : liveStreamState === "reconnecting" ? `RECONNEXION${liveReconnectAttempt ? ` · ${liveReconnectAttempt}/5` : ""}` : "OUVERTURE DU DIRECT"}</span> : null}{subtitle ? <p className="text-xs text-white/55">{subtitle}</p> : null}{language ? <p className="text-xs text-cyan-200/80">Langue : {language}</p> : null}</div><div className="flex items-center gap-3"><button type="button" onClick={() => { setTvMode((value) => !value); if (!tvMode) requestPlayerFullscreen() }} aria-pressed={tvMode} className="rounded-full border border-white/20 px-3 py-2 text-xs text-white/80 hover:bg-white/10">{tvMode ? "Mode TV activé" : "Mode TV"}</button><button type="button" onClick={vrActive ? leaveImmersiveCinema : enterImmersiveCinema} disabled={!vrSupported && !vrActive} aria-pressed={vrActive} title={vrChecking ? "Vérification de la compatibilité WebXR" : vrSupported ? "Cinéma immersif WebXR avec audio spatial HRTF" : "WebXR immersif n’est pas pris en charge par ce navigateur ou cet appareil"} className="inline-flex items-center gap-2 rounded-full border border-white/20 px-3 py-2 text-xs text-white/80 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-45"><Glasses className="size-4" />{vrActive ? "Quitter VR" : vrChecking ? "Vérification VR…" : vrSupported ? "Cinéma VR" : "VR indisponible"}</button><button type="button" onClick={() => setShowPages((value) => !value)} aria-expanded={showPages} aria-label="Ouvrir la navigation des pages" className="rounded-full border border-white/20 px-3 py-2 text-xs text-white/80 hover:bg-white/10">Pages</button><button type="button" onClick={() => setShowLogs((value) => !value)} className="flex items-center gap-2 text-xs text-white/70 hover:text-white" aria-label="Afficher les logs"><Settings2 className="size-5" /> Logs</button></div></div>
    {(!networkProfile.online || ["slow-2g", "2g"].includes(networkProfile.effectiveType) || (networkProfile.downlink != null && networkProfile.downlink < 2.5) || networkProfile.saveData || (serverHealth != null && (!serverHealth.online || (serverHealth.latencyMs ?? 0) > 700))) ? <span role="status" aria-label="Connexion Internet faible" title="Connexion Internet faible" className="absolute right-4 top-4 z-40 inline-flex items-center gap-1.5 rounded-full border border-orange-400/30 bg-black/75 px-2.5 py-1.5 text-xs font-medium text-orange-300 shadow-lg backdrop-blur"><Wifi className="size-4" /><span className="hidden sm:inline">Connexion faible</span></span> : null}
    {vrMessage && !vrActive ? <p role="status" aria-live="polite" className="absolute right-5 top-20 z-30 max-w-sm rounded-xl border border-white/15 bg-black/85 px-4 py-3 text-sm text-white/80 shadow-xl">{vrMessage}</p> : null}
    {showPages ? <nav aria-label="Navigation principale" className="absolute right-5 top-20 z-40 grid w-56 gap-1 rounded-2xl border border-white/15 bg-[#111]/95 p-2 shadow-2xl backdrop-blur-xl">{[{ href: "/", label: "Accueil", icon: <Home className="size-4" /> }, { href: "/tv", label: "Hub TV", icon: <Tv className="size-4" /> }, { href: "/guide-tv", label: "Guide TV", icon: <Tv className="size-4" /> }, { href: "/search", label: "Recherche", icon: <Search className="size-4" /> }, { href: "/favorites", label: "Favoris", icon: <Heart className="size-4" /> }, { href: "/settings", label: "Paramètres", icon: <Settings2 className="size-4" /> }, { href: "/genres", label: "Genres", icon: <Play className="size-4" /> }, { href: "/cast", label: "Distribution", icon: <Play className="size-4" /> }, { href: "/verification", label: "Vérification", icon: <Settings2 className="size-4" /> }, { href: "/securite", label: "Sécurité", icon: <Settings2 className="size-4" /> }, { href: "/releases", label: "Nouveautés", icon: <Play className="size-4" /> }, { href: "/ip", label: "Mon IP", icon: <Settings2 className="size-4" /> }, { href: "/admin/ip", label: "Administration", icon: <Settings2 className="size-4" /> }].map((page) => <Link key={page.href} href={page.href} onClick={(event) => { event.preventDefault(); requestExit(page.href) }} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/75 transition hover:bg-white/10 hover:text-white">{page.icon}{page.label}</Link>)}</nav> : null}
    <div className="relative flex min-h-0 flex-1 items-center justify-center" onDoubleClick={togglePlayerFullscreen}>
      <video ref={videoRef} playsInline className={`h-full w-full object-contain transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"}`} onClick={togglePlay}>
        {activeSubtitleUrl && activeSubtitleTrack && subtitleIndex != null ? <track ref={subtitleTrackRef} kind="subtitles" src={activeSubtitleUrl} srcLang={activeSubtitleTrack.Language || "und"} label={activeSubtitleTrack.DisplayTitle || activeSubtitleTrack.Language || "Sous-titres"} onLoad={() => { const textTrack = subtitleTrackRef.current?.track; if (textTrack && subtitleIndex != null) textTrack.mode = "showing" }} /> : null}
      </video>
      {portraitPrompt ? <div className="absolute inset-x-4 top-1/2 z-40 mx-auto flex max-w-sm -translate-y-1/2 flex-col items-center gap-3 rounded-2xl border border-white/15 bg-black/80 p-5 text-center shadow-2xl backdrop-blur-xl"><p className="text-sm font-semibold text-white">Pour une meilleure lecture, tournez votre appareil en paysage.</p><button type="button" onClick={requestPlayerFullscreen} className="min-h-11 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">Passer en plein écran paysage</button></div> : null}
      {previewLimitReached ? <div role="status" className="absolute left-1/2 top-1/2 z-30 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-3 rounded-2xl border border-white/15 bg-black/75 p-5 text-center shadow-2xl backdrop-blur-xl"><p className="text-sm text-white/75">L’aperçu est terminé. Le flux est toujours chargé.</p><button type="button" onClick={continueAfterPreview} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-black transition hover:scale-[1.02]"><Play className="size-4 fill-current" />Continuer sans recharger</button></div> : null}
      {showLogs ? <aside className="absolute right-5 top-20 z-40 w-[min(420px,calc(100%-2.5rem))] rounded-2xl border border-white/15 bg-black/80 p-4 font-mono text-[11px] text-white/75 shadow-2xl backdrop-blur-xl"><div className="mb-3 flex items-center justify-between font-sans text-sm text-white"><span>Diagnostic de lecture</span><button type="button" onClick={() => setShowLogs(false)} aria-label="Fermer les logs">Fermer</button></div><div className="max-h-44 overflow-auto">{logs.length ? logs.map((entry, index) => <p key={`${entry}-${index}`} className="border-b border-white/5 py-1">{entry}</p>) : <p>Aucun événement.</p>}</div></aside> : null}
      {securityNotice && !playing ? <div role="status" className="absolute bottom-24 left-1/2 z-30 -translate-x-1/2 rounded-2xl border border-white/15 bg-black/75 px-5 py-3 text-center text-sm text-white/85 shadow-xl backdrop-blur-xl">{isLive ? "Direct en pause · reprenez pour retrouver le flux" : "Lecture en pause · votre position est enregistrée. Reprenez sans recharger le flux."}</div> : null}
      {!ready ? <div className="absolute inset-0 flex items-center justify-center overflow-hidden bg-[#070707]">{backdropUrl ? <img src={backdropUrl} alt="" className="absolute inset-0 h-full w-full scale-105 object-cover opacity-30 blur-xl" /> : null}<div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/70" /><div className="relative mx-5 w-full max-w-md rounded-3xl border border-white/10 bg-black/45 p-8 text-center shadow-2xl backdrop-blur-xl">{error ? <><p className="text-xs font-semibold uppercase tracking-[.24em] text-red-300">Lecture interrompue</p><p className="mt-3 text-sm leading-relaxed text-white/80">{error}</p><button type="button" onClick={() => { liveReconnectCount.current = 0; setLiveReconnectAttempt(0); setLiveStreamState(isLive ? "reconnecting" : "connecting"); setRetrying(true); setRetryNonce((value) => value + 1) }} className="mt-6 min-h-11 rounded-xl bg-[#e50914] px-6 text-sm font-semibold transition hover:bg-[#f6121d] disabled:opacity-60" disabled={retrying}>{retrying ? "Nouvelle tentative…" : "Relancer la lecture"}</button><p className="mt-4 text-xs text-white/45">Le flux sera réouvert depuis votre position actuelle.</p></> : <><div className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-red-400/30 bg-red-500/10"><div className="size-7 animate-spin rounded-full border-[3px] border-white/20 border-t-[#f04452]" /></div><p className="mt-6 text-[10px] font-bold uppercase tracking-[.34em] text-red-300">JFLX · LECTURE</p><h2 className="mt-2 line-clamp-2 text-xl font-semibold text-white">{title}</h2>{subtitle ? <p className="mt-1 text-sm text-white/60">{subtitle}</p> : null}<p className="mt-5 text-xs text-white/55">{transcodingRequested ? "Jellyfin prépare le flux compatible. Le lecteur démarrera dès que les premières données seront prêtes." : isLive ? liveStreamState === "reconnecting" ? `Connexion au direct instable · tentative ${liveReconnectAttempt || 1}/5 · reprise automatique…` : "Ouverture de la chaîne en direct…" : "Préparation de la lecture et réception des premières données vidéo…"}</p><div className="mx-auto mt-4 h-1 w-44 overflow-hidden rounded-full bg-white/10"><div className="h-full w-1/3 animate-pulse rounded-full bg-red-500" /></div></>}</div></div> : null}
      {ready && isBuffering && playing ? <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/20" role="status" aria-live="polite"><div className="flex items-center gap-3 rounded-full border border-white/15 bg-card/90 px-5 py-3 text-sm text-card-foreground shadow-xl backdrop-blur-md"><span className="size-4 animate-spin rounded-full border-2 border-primary/30 border-t-primary" /> Mise en mémoire tampon…</div></div> : null}
      {ready && !playing && !error ? <div className="absolute left-1/2 top-1/2 z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-3"><button type="button" onClick={togglePlay} className="group flex size-20 items-center justify-center rounded-full border border-white/30 bg-primary text-primary-foreground shadow-[0_12px_50px_rgba(0,0,0,.55)] ring-8 ring-black/15 transition duration-200 hover:scale-105 hover:brightness-110 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring sm:size-24" aria-label={isLive ? "Reprendre le direct" : "Reprendre la lecture"}><Play className="ml-1 size-8 fill-current sm:size-9" /></button><span className="rounded-full border border-white/15 bg-black/70 px-4 py-2 text-xs font-semibold tracking-wide text-white shadow-lg backdrop-blur-md">{isLive ? "Direct en pause · reprendre" : "En pause · reprendre"}</span></div> : null}
    </div>
    <div className={`player-controls-panel absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-5 pb-5 pt-16 transition-opacity duration-300 ${controls && ready ? "opacity-100" : "pointer-events-none opacity-0"}`}>
      <div className="relative">
        <input aria-label="Position dans la vidéo" type="range" min="0" max={fullDuration} step="0.1" value={Math.min(progress, fullDuration)} onChange={(e) => seek(Number(e.target.value))} onPointerMove={(event) => { if (!trickplayInfo || !fullDuration) return; const rect = event.currentTarget.getBoundingClientRect(); const fraction = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)); setHoverSeekTime(fraction * fullDuration) }} onPointerLeave={() => setHoverSeekTime(null)} style={{ "--range-progress": `${fullDuration ? Math.min(100, (progress / fullDuration) * 100) : 0}%`, "--range-buffered": `${fullDuration ? Math.min(100, Math.max(progress, bufferedProgress) / fullDuration * 100) : 0}%` } as CSSProperties} className="player-range w-full" />
        {hoverSeekTime != null && hoverThumbnailIndex != null && trickplayInfo ? <div aria-hidden="true" className="pointer-events-none absolute bottom-8 -translate-x-1/2 overflow-hidden rounded-lg border border-white/20 bg-black shadow-xl" style={{ left: `clamp(128px, ${(hoverSeekTime / fullDuration) * 100}%, calc(100% - 128px))`, width: 256 }}><div className="w-full bg-cover bg-no-repeat" style={{ aspectRatio: `${trickplayInfo.Width} / ${trickplayInfo.Height}`, backgroundImage: trickplayTileObjectUrl ? `url("${trickplayTileObjectUrl}")` : "none", backgroundSize: `${trickplayInfo.Width * trickplayInfo.TileWidth * trickplayScale}px ${trickplayInfo.Height * trickplayInfo.TileHeight * trickplayScale}px`, backgroundPosition: `-${(trickplayLocalIndex % trickplayInfo.TileWidth) * trickplayInfo.Width * trickplayScale}px -${Math.floor(trickplayLocalIndex / trickplayInfo.TileWidth) * trickplayInfo.Height * trickplayScale}px` }} />{!trickplayTileObjectUrl ? <p className="px-2 py-1 text-center text-[11px] text-white/70">Chargement de l’aperçu…</p> : null}<p className="px-2 py-1 text-center text-[11px] text-white">{formatTime(hoverSeekTime)}</p></div> : null}
      </div>
      {seekFeedback ? <div aria-live="polite" className="pointer-events-none absolute left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2 animate-in fade-in zoom-in-90 rounded-full bg-black/65 px-5 py-3 text-lg font-semibold text-white">{seekFeedback}</div> : null}
      {!isLive ? <div data-player-track-controls className="mt-3 flex flex-wrap items-center gap-2">
        <label className="flex min-w-36 flex-col items-start gap-1.5 rounded-xl border border-white/10 bg-black/55 px-3 py-2.5 text-xs text-white/70 shadow-lg backdrop-blur transition focus-within:border-primary/50 focus-within:bg-black/75"><span className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.14em] text-white/50"><Languages className="size-4" />Audio</span><select aria-label="Langue audio" value={audioIndex ?? ""} onChange={(event) => { restartPosition.current = videoRef.current?.currentTime ?? progress; restartWasPlaying.current = !videoRef.current?.paused; setAudioIndex(Number(event.target.value)) }} className="max-w-36 bg-transparent text-white outline-none [&>option]:bg-[#171717]"><option value="">Par défaut</option>{mediaStreams.filter((track) => track.Type === "Audio").map((track) => <option key={track.Index} value={track.Index}>{track.DisplayTitle || track.Language || `Piste ${track.Index + 1}`}</option>)}</select></label>
        <label className="flex min-w-36 flex-col items-start gap-1.5 rounded-xl border border-white/10 bg-black/55 px-3 py-2.5 text-xs text-white/70 shadow-lg backdrop-blur transition focus-within:border-primary/50 focus-within:bg-black/75"><span className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.14em] text-white/50"><Captions className="size-4" />Sous-titres</span><select aria-label="Sous-titres" value={subtitleIndex ?? "off"} onChange={(event) => { restartPosition.current = videoRef.current?.currentTime ?? progress; restartWasPlaying.current = !videoRef.current?.paused; subtitlePreferenceChosen.current = true; setSubtitleIndex(event.target.value === "off" ? null : Number(event.target.value)) }} className="max-w-36 bg-transparent text-white outline-none [&>option]:bg-[#171717]"><option value="off">Sous-titres désactivés</option>{mediaStreams.filter((track) => track.Type === "Subtitle").map((track) => <option key={track.Index} value={track.Index}>{track.DisplayTitle || track.Language || `Piste ${track.Index + 1}`}</option>)}</select></label>
        <label className="flex min-w-32 flex-col items-start gap-1.5 rounded-xl border border-white/10 bg-black/55 px-3 py-2.5 text-xs text-white/70 shadow-lg backdrop-blur transition focus-within:border-primary/50 focus-within:bg-black/75"><span className="text-[10px] font-semibold uppercase tracking-[.14em] text-white/50">Qualité vidéo</span><select aria-label="Qualité vidéo" value={quality} onChange={(event) => { restartPosition.current = videoRef.current?.currentTime ?? progress; restartWasPlaying.current = !videoRef.current?.paused; setQuality(event.target.value) }} className="bg-transparent text-white outline-none [&>option]:bg-[#171717]"><option value="auto">Automatique</option><option value="1080p">1080p</option><option value="720p">720p</option><option value="480p">480p</option></select></label>
        {batteryPercent != null ? <span className={`ml-auto flex items-center gap-1 text-xs ${batteryPercent <= 20 ? "text-amber-300" : "text-white/45"}`}><BatteryWarning className="size-4" />{batteryPercent}%</span> : null}
      </div> : null}
      <div data-player-transport className="mt-3 flex flex-wrap items-center gap-4"><span role="status" aria-live="polite" className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs ${headphoneState === "connected" ? "border-primary/40 bg-primary/10 text-primary" : "border-white/10 bg-white/[.04] text-white/55"}`}><Headphones className="size-4" />{headphoneState === "checking" ? "Détection audio…" : headphoneState === "connected" ? "Casque détecté" : headphoneState === "disconnected" ? "Sortie haut-parleur" : "Sortie audio non détectable"}</span><button type="button" onClick={togglePlay} aria-label={playing ? "Pause" : "Lire"} className="hover:text-[#e50914]">{playing ? <Pause className="size-5 fill-current" /> : <Play className="size-5 fill-current" />}</button><button type="button" onClick={() => seek(progress - 10)} aria-label="Reculer de 10 secondes" className="rounded px-1 text-xs font-medium text-white/80 hover:text-white">−10 s</button><button type="button" onClick={() => seek(progress + 10)} aria-label="Avancer de 10 secondes" className="rounded px-1 text-xs font-medium text-white/80 hover:text-white">+10 s</button><button type="button" onClick={() => { const video = videoRef.current; if (video) { video.muted = !video.muted; setMuted(video.muted) } }} aria-label={muted ? "Activer le son" : "Couper le son"}>{muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}</button><span className="text-xs text-white/60">{formatTime(progress)} / {formatTime(fullDuration)}</span><span className="ml-auto" /><label className={`inline-flex items-center gap-2 rounded-lg border border-white/15 bg-black/45 px-2 py-1.5 text-xs ${spatialAudioMode === "off" ? "text-white/75" : "text-cyan-200"}`} title={spatialAudioNotice || (spatialAudioMode === "automatic" ? "HRTF 3D : position gauche/droite estimée sur la bande vocale stéréo (300–3 400 Hz). En mono, la voix reste centrée." : t("spatialAudioInfo"))}><Headphones className="size-4" /><span className="sr-only">Mode audio spatial</span><select aria-label="Mode audio spatial" value={spatialAudioMode} onChange={(event) => void changeSpatialAudioMode(event.target.value as SpatialAudioMode)} className="max-w-48 bg-transparent text-white outline-none [&>option]:bg-[#171717]"><option value="off">Audio 3D désactivé</option><option value="automatic">Audio 3D automatique</option><option value="normal">Audio 3D normal</option><option value="dynamic">Audio 3D dynamique</option><option value="autoPan">Audio 3D auto gauche / droite</option><option value="music">Audio 3D musique</option><option value="cinema">Cinéma · spatial stable</option><option value="dialogue">Voix claire · dialogues</option><option value="immersion">Immersion · volume maîtrisé</option><option value="fourdx">Audio 4DX</option><option value="fiveDx">Audio virtuel 5DX Pro</option><option value="orbit">Rotation avant / arrière</option></select></label>{spatialAudioMode !== "off" ? <label className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-black/45 px-2 py-1.5 text-xs text-white/75" title="Amplification numérique des basses fréquences"><span>Graves</span><input aria-label="Niveau des basses" type="range" min="-4" max="4" step="1" value={bassBoostDb} onChange={(event) => void changeBassBoost(Number(event.target.value))} className="w-20 accent-primary" /><output>{bassBoostDb} dB</output></label> : null}{spatialAudioNotice ? <span role="status" aria-live="polite" className="max-w-56 text-[11px] text-white/60">{spatialAudioNotice}</span> : null}<button type="button" onClick={toggleSpokenDescription} aria-label={voiceActive ? t("voiceStop") : t("voiceRead")} aria-pressed={voiceActive} className="rounded p-1 hover:text-white" title={voiceActive ? t("voiceStop") : t("voiceRead")}>{voiceActive ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}</button><button type="button" onClick={toggleCinemaMode} aria-label={cinemaMode ? t("cinemaModeExit") : t("cinemaMode")} aria-pressed={cinemaMode} className="rounded p-1 hover:text-white" title={cinemaMode ? t("cinemaModeExit") : t("cinemaMode")}><Glasses className="size-5" /></button><button type="button" onClick={togglePlayerFullscreen} aria-label="Plein écran"><Maximize className="size-5" /></button>{spatialAudioNotice ? <span role="status" aria-live="polite" className="basis-full text-right text-xs text-cyan-100/80">{spatialAudioNotice}</span> : null}</div>
    </div>
    {networkDecision === "warning" ? <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md" role="presentation"><section role="alertdialog" aria-modal="true" aria-labelledby="network-warning-title" aria-describedby="network-warning-description" className="w-full max-w-lg rounded-3xl border border-white/10 bg-[#141414] p-6 shadow-2xl sm:p-8"><div className="mb-5 flex size-12 items-center justify-center rounded-2xl border border-amber-300/20 bg-amber-300/10 text-amber-200"><WifiOff className="size-6" /></div><p className="text-xs font-semibold uppercase tracking-[.2em] text-amber-200">Qualité réseau insuffisante</p><h2 id="network-warning-title" className="mt-2 text-xl font-semibold text-white sm:text-2xl">Votre connexion n&apos;est pas assez bonne</h2><p id="network-warning-description" className="mt-3 text-sm leading-relaxed text-white/65">Votre connexion ne semble pas suffisante pour regarder un film ou la TV en streaming avec une bonne qualité. Vous pouvez tout de même continuer, quitter ou réduire la qualité vidéo.</p><div className="mt-5 flex flex-wrap gap-2 text-xs text-white/55"><span className="rounded-full border border-white/10 bg-white/[.04] px-3 py-1.5">Ping serveur : {serverHealth?.online ? `${serverHealth.latencyMs ?? "—"} ms` : "injoignable"}</span>{networkProfile.effectiveType ? <span className="rounded-full border border-white/10 bg-white/[.04] px-3 py-1.5">Réseau : {networkProfile.effectiveType.toUpperCase()}</span> : null}{networkProfile.downlink != null ? <span className="rounded-full border border-white/10 bg-white/[.04] px-3 py-1.5">Débit estimé : {networkProfile.downlink} Mb/s</span> : null}</div><div className="mt-7 grid gap-3"><button type="button" onClick={() => setNetworkDecision("continue")} className="rounded-xl bg-[#e50914] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#f6121d]">Continuer quand même</button><button type="button" onClick={() => requestExit("/")} className="rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10">Quitter</button><button type="button" onClick={() => { setQuality("480p"); setNetworkDecision("continue") }} className="rounded-xl border border-white/15 bg-white/[.04] px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10">Lire avec une qualité inférieure · 480p</button></div></section></div> : null}
    {showBatteryWarning && networkDecision !== "warning" ? <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" role="presentation"><section role="alertdialog" aria-modal="true" aria-labelledby="battery-warning-title" aria-describedby="battery-warning-description" className="w-full max-w-md rounded-3xl border border-amber-200/20 bg-[#151515] p-6 shadow-2xl sm:p-8"><div className="mb-5 flex size-12 items-center justify-center rounded-2xl bg-amber-400/10 text-amber-300"><BatteryWarning className="size-6" /></div><p className="text-xs font-semibold uppercase tracking-[.2em] text-amber-300">MODE DANGER · {batteryPercent}%</p><h2 id="battery-warning-title" className="mt-2 text-xl font-semibold">Lecture suspendue pour préserver la batterie</h2><p id="battery-warning-description" className="mt-2 text-sm leading-relaxed text-white/60">{batteryNotice}</p><div className="mt-6"><button type="button" onClick={() => requestExit("/")} className="w-full rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10">Arrêter la lecture et retourner au catalogue</button></div></section></div> : null}
    {showExitConfirmation ? <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md" role="presentation"><section role="alertdialog" aria-modal="true" aria-labelledby="exit-confirmation-title" aria-describedby="exit-confirmation-description" className="player-exit-dialog w-full max-w-md rounded-3xl border border-white/10 bg-card p-6 text-card-foreground shadow-2xl sm:p-8"><p className="text-xs font-semibold uppercase tracking-[.2em] text-muted-foreground">Confirmer la sortie</p><h2 id="exit-confirmation-title" className="mt-2 text-xl font-semibold">{isSeriesEpisode ? "Quitter cet épisode ?" : isMusicVideo ? "Quitter ce clip ?" : "Arrêter la lecture ?"}</h2><p id="exit-confirmation-description" className="mt-3 text-sm leading-relaxed text-muted-foreground">{isSeriesEpisode ? "L’épisode est en cours. Voulez-vous vraiment quitter le lecteur ? Votre progression sera conservée pour reprendre la série plus tard." : isMusicVideo ? "Voulez-vous quitter ce clip musical ? Votre position de lecture sera enregistrée." : "Souhaitez-vous quitter le lecteur et revenir au catalogue ? Votre progression est enregistrée."}</p>{stopFailed ? <p role="alert" className="mt-4 rounded-xl border border-amber-200/20 bg-amber-200/5 p-3 text-sm leading-relaxed text-amber-100">{t("playbackStopFailed")}</p> : null}<div className="mt-6 grid gap-3 sm:grid-cols-2"><button type="button" autoFocus onClick={() => setShowExitConfirmation(false)} className="rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10">{isSeriesEpisode ? "Continuer l’épisode" : isMusicVideo ? "Continuer le clip" : "Continuer le film"}</button><button type="button" onClick={() => void confirmExit()} disabled={exitPending} className="rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60">{exitPending ? "Arrêt Jellyfin…" : isSeriesEpisode ? "Quitter la série" : isMusicVideo ? "Quitter le clip" : "Arrêter et quitter"}</button>{stopFailed ? <button type="button" onClick={leaveWithoutServerConfirmation} className="rounded-xl border border-amber-200/20 px-4 py-3 text-sm font-semibold text-amber-100 transition hover:bg-amber-200/10">Quitter sans confirmation</button> : null}</div></section></div> : null}
  </div>,
    document.body,
  )
}
type BatteryStatus = EventTarget & { level: number; charging: boolean }

function formatTime(seconds: number) { if (!Number.isFinite(seconds)) return "00:00"; const h = Math.floor(seconds / 3600); const m = Math.floor((seconds % 3600) / 60); const s = Math.floor(seconds % 60); return `${h ? `${h}:` : ""}${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` }
