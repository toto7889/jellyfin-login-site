import * as THREE from "three"

type XRSessionHandle = EventTarget & { end: () => Promise<void> }
type XRSystemHandle = {
  isSessionSupported: (mode: "immersive-vr") => Promise<boolean>
  requestSession: (mode: "immersive-vr", options: { optionalFeatures: string[] }) => Promise<XRSessionHandle>
}
type XRNavigator = Navigator & { xr?: XRSystemHandle }
export type SpatialAudioMode = "off" | "normal" | "automatic" | "dynamic" | "autoPan" | "orbit" | "music" | "cinema" | "dialogue" | "fourdx" | "fiveDx" | "immersion"
type SpatialAudioRig = { context: AudioContext; panner: PannerNode; analyser: AnalyserNode; leftAnalyser: AnalyserNode; rightAnalyser: AnalyserNode; bass: BiquadFilterNode; presence: BiquadFilterNode; compressor: DynamicsCompressorNode; output: GainNode; enabled: boolean; mode: SpatialAudioMode; frame: number; lastAnalysisAt: number }

const audioRigs = new WeakMap<HTMLVideoElement, SpatialAudioRig>()

export function requestMobileLandscapeFullscreen(): void {
  if (typeof window === "undefined" || !window.matchMedia("(max-width: 767px)").matches) return
  const request = document.documentElement.requestFullscreen?.()
  if (!request) return
  void request.then(() => {
    const orientation = screen.orientation as ScreenOrientation & { lock?: (value: "landscape") => Promise<void> }
    return orientation.lock?.("landscape")
  }).catch(() => undefined)
}

export function releaseMobileLandscapeFullscreen(): void {
  const orientation = screen.orientation as ScreenOrientation & { unlock?: () => void }
  orientation.unlock?.()
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined)
}

export async function isImmersiveVRSupported() {
  const xr = (navigator as XRNavigator).xr
  if (!xr) return false
  try {
    return await xr.isSessionSupported("immersive-vr")
  } catch {
    return false
  }
}

function getSpatialAudioRig(video: HTMLVideoElement): SpatialAudioRig | null {
  const existing = audioRigs.get(video)
  if (existing) return existing
  if (typeof AudioContext === "undefined") return null

  try {
    const context = new AudioContext()
    const source = context.createMediaElementSource(video)
    const analyser = context.createAnalyser()
    const splitter = context.createChannelSplitter(2)
    const leftAnalyser = context.createAnalyser()
    const rightAnalyser = context.createAnalyser()
    const bass = context.createBiquadFilter()
    const presence = context.createBiquadFilter()
    const panner = context.createPanner()
    const compressor = context.createDynamicsCompressor()
    const output = context.createGain()
    output.gain.value = 0.8
    analyser.fftSize = 1024
    leftAnalyser.fftSize = 512
    rightAnalyser.fftSize = 512
    splitter.channelCount = 2
    splitter.channelCountMode = "explicit"
    compressor.threshold.value = -18
    compressor.knee.value = 12
    compressor.ratio.value = 3
    compressor.attack.value = 0.01
    compressor.release.value = 0.24
    bass.type = "lowshelf"
    bass.frequency.value = 180
    presence.type = "highshelf"
    presence.frequency.value = 3200
    panner.panningModel = "equalpower"
    panner.distanceModel = "inverse"
    panner.refDistance = 1
    panner.rolloffFactor = 0
    panner.positionX.value = 0
    panner.positionY.value = 0
    panner.positionZ.value = 0
    source.connect(analyser)
    source.connect(splitter)
    splitter.connect(leftAnalyser, 0)
    splitter.connect(rightAnalyser, 1)
    analyser.connect(bass)
    bass.connect(presence)
    presence.connect(panner)
    panner.connect(compressor)
    compressor.connect(output)
    output.connect(context.destination)
    const rig = { context, panner, analyser, leftAnalyser, rightAnalyser, bass, presence, compressor, output, enabled: false, mode: "off" as SpatialAudioMode, frame: 0, lastAnalysisAt: 0 }
    audioRigs.set(video, rig)
    return rig
  } catch {
    return null
  }
}

function applySpatialAudioMode(rig: SpatialAudioRig, mode: SpatialAudioMode, bassBoostDb?: number) {
  const enabled = mode !== "off"
  rig.mode = mode
  rig.enabled = enabled
  rig.panner.panningModel = enabled ? "HRTF" : "equalpower"
  const defaultBass = mode === "dialogue" ? -2 : mode === "music" ? 0.5 : mode === "fourdx" ? 0.5 : 0
  rig.bass.gain.setTargetAtTime(Math.max(-4, Math.min(4, bassBoostDb ?? defaultBass)), rig.context.currentTime, 0.12)
  rig.presence.gain.setTargetAtTime(mode === "dialogue" ? 1.25 : mode === "cinema" ? 0.5 : mode === "music" ? 0.75 : 0, rig.context.currentTime, 0.12)
  rig.compressor.threshold.setTargetAtTime(mode === "dialogue" ? -22 : mode === "immersion" ? -20 : -18, rig.context.currentTime, 0.12)
  rig.compressor.ratio.setTargetAtTime(mode === "dialogue" ? 2.5 : mode === "immersion" ? 3.5 : 3, rig.context.currentTime, 0.12)
  rig.compressor.knee.setTargetAtTime(12, rig.context.currentTime, 0.12)
  if (rig.frame) cancelAnimationFrame(rig.frame)
  rig.frame = 0
  rig.lastAnalysisAt = 0
  const now = rig.context.currentTime
  rig.panner.positionX.setTargetAtTime(0, now, 0.08)
  rig.panner.positionY.setTargetAtTime(0, now, 0.08)
  rig.panner.positionZ.setTargetAtTime(enabled ? -1 : 0, now, 0.08)

  if (mode === "orbit") {
    const startedAt = performance.now()
    const orbit = () => {
      if (rig.mode !== mode) return
      const phase = ((performance.now() - startedAt) / 1000) * Math.PI * 0.34
      rig.panner.positionX.setTargetAtTime(Math.sin(phase) * 0.9, rig.context.currentTime, 0.08)
      rig.panner.positionY.setTargetAtTime(Math.sin(phase * 0.5) * 0.18, rig.context.currentTime, 0.08)
      rig.panner.positionZ.setTargetAtTime(Math.cos(phase) * 1.15, rig.context.currentTime, 0.08)
      rig.frame = requestAnimationFrame(orbit)
    }
    rig.frame = requestAnimationFrame(orbit)
  }

  if (mode === "automatic" || mode === "dynamic" || mode === "fourdx" || mode === "fiveDx" || mode === "autoPan") {
    const spectrum = new Uint8Array(rig.analyser.frequencyBinCount)
    const leftSpectrum = new Uint8Array(rig.leftAnalyser.frequencyBinCount)
    const rightSpectrum = new Uint8Array(rig.rightAnalyser.frequencyBinCount)
    const analyze = () => {
      if (rig.mode !== mode) return
      const timestamp = performance.now()
      if (timestamp - rig.lastAnalysisAt < 80) {
        rig.frame = requestAnimationFrame(analyze)
        return
      }
      rig.lastAnalysisAt = timestamp
      if (mode === "autoPan" || mode === "automatic" || mode === "fiveDx" || mode === "fourdx") {
        rig.leftAnalyser.getByteFrequencyData(leftSpectrum)
        rig.rightAnalyser.getByteFrequencyData(rightSpectrum)
        const voiceBandEnergy = (values: Uint8Array) => {
          const binHz = rig.context.sampleRate / (rig.leftAnalyser.fftSize * 2)
          const firstBin = Math.max(1, Math.floor(300 / binHz))
          const lastBin = Math.min(values.length, Math.ceil(3400 / binHz))
          let sum = 0
          for (let index = firstBin; index < lastBin; index += 1) sum += values[index]
          return sum / Math.max(1, lastBin - firstBin)
        }
        const leftVoiceEnergy = voiceBandEnergy(leftSpectrum)
        const rightVoiceEnergy = voiceBandEnergy(rightSpectrum)
        const voiceEnergy = leftVoiceEnergy + rightVoiceEnergy
        const channelFloor = Math.min(leftVoiceEnergy, rightVoiceEnergy)
        const channelCeiling = Math.max(leftVoiceEnergy, rightVoiceEnergy)
        const hasStereoVoice = channelCeiling > 0 && channelFloor / channelCeiling > 0.12
        const balance = voiceEnergy > 36 && hasStereoVoice ? (rightVoiceEnergy - leftVoiceEnergy) / voiceEnergy : 0
        const maxPan = mode === "autoPan" ? 0.65 : mode === "fiveDx" ? 0.4 : mode === "fourdx" ? 0.3 : 0.48
        const threshold = mode === "automatic" ? 0.1 : 0.06
        const pan = Math.abs(balance) > threshold ? Math.max(-maxPan, Math.min(maxPan, balance * 1.1)) : 0
        rig.panner.positionX.setTargetAtTime(pan, rig.context.currentTime, mode === "fiveDx" ? 0.32 : 0.24)
        if (mode === "fiveDx" || mode === "fourdx") {
          const depth = mode === "fiveDx" ? -1.18 : -1.08
          rig.panner.positionZ.setTargetAtTime(depth, rig.context.currentTime, 0.35)
        }
        rig.frame = requestAnimationFrame(analyze)
        return
      }
      rig.analyser.getByteFrequencyData(spectrum)
      const lowEnd = Math.max(1, Math.floor(spectrum.length * 0.12))
      const midEnd = Math.max(lowEnd + 1, Math.floor(spectrum.length * 0.48))
      const average = (start: number, end: number) => {
        let sum = 0
        for (let i = start; i < end; i += 1) sum += spectrum[i]
        return sum / (end - start) / 255
      }
      const bassEnergy = average(0, lowEnd)
      const midEnergy = average(lowEnd, midEnd)
      const highEnergy = average(midEnd, spectrum.length)
      const balance = (highEnergy - bassEnergy) / Math.max(0.15, highEnergy + bassEnergy)
      const now = rig.context.currentTime
      const movement = 0.9
      rig.panner.positionX.setTargetAtTime(Math.max(-movement, Math.min(movement, balance * movement)), now, 0.24)
      rig.panner.positionZ.setTargetAtTime(-1 - midEnergy * 0.35, now, 0.24)
      rig.frame = requestAnimationFrame(analyze)
    }
    rig.frame = requestAnimationFrame(analyze)
  }
}

export async function configureSpatialAudioMode(video: HTMLVideoElement, mode: SpatialAudioMode, bassBoostDb?: number): Promise<boolean> {
  const rig = getSpatialAudioRig(video)
  if (!rig) return false
  try {
    if (mode !== "off") await rig.context.resume()
    applySpatialAudioMode(rig, mode, bassBoostDb)
    return true
  } catch {
    return false
  }
}

export async function configureSpatialAudio(video: HTMLVideoElement, enabled: boolean): Promise<boolean> {
  return configureSpatialAudioMode(video, enabled ? "normal" : "off")
}

function updateAudioListener(context: AudioContext, camera: THREE.Camera) {
  const position = new THREE.Vector3()
  const direction = new THREE.Vector3()
  const up = new THREE.Vector3(0, 1, 0)
  camera.getWorldPosition(position)
  camera.getWorldDirection(direction)
  up.applyQuaternion(camera.getWorldQuaternion(new THREE.Quaternion()))
  const listener = context.listener
  const now = context.currentTime
  listener.positionX.setTargetAtTime(position.x, now, 0.025)
  listener.positionY.setTargetAtTime(position.y, now, 0.025)
  listener.positionZ.setTargetAtTime(position.z, now, 0.025)
  listener.forwardX.setTargetAtTime(direction.x, now, 0.025)
  listener.forwardY.setTargetAtTime(direction.y, now, 0.025)
  listener.forwardZ.setTargetAtTime(direction.z, now, 0.025)
  listener.upX.setTargetAtTime(up.x, now, 0.025)
  listener.upY.setTargetAtTime(up.y, now, 0.025)
  listener.upZ.setTargetAtTime(up.z, now, 0.025)
}

export async function startImmersiveCinema(video: HTMLVideoElement, onEnd: () => void) {
  const xr = (navigator as XRNavigator).xr
  if (!xr) throw new Error("WebXR n’est pas disponible dans ce navigateur.")

  const session = await xr.requestSession("immersive-vr", { optionalFeatures: ["local-floor"] })
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
  renderer.xr.enabled = true
  renderer.xr.setReferenceSpaceType("local-floor")
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.domElement.setAttribute("aria-hidden", "true")
  Object.assign(renderer.domElement.style, { position: "fixed", inset: "0", width: "100vw", height: "100dvh", zIndex: "99999" })
  document.body.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color("#050505")
  const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 100)
  const texture = new THREE.VideoTexture(video)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.minFilter = THREE.LinearFilter
  texture.magFilter = THREE.LinearFilter
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 6.1875),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
  )
  screen.position.set(0, 1.9, -6)
  scene.add(screen)

  const audioRig = getSpatialAudioRig(video)
  const previousAudioMode = audioRig?.mode ?? "off"
  if (audioRig) {
    applySpatialAudioMode(audioRig, "normal")
    await audioRig.context.resume().catch(() => undefined)
  }

  let cleaned = false
  const cleanup = () => {
    if (cleaned) return
    cleaned = true
    renderer.setAnimationLoop(null)
    renderer.dispose()
    screen.geometry.dispose()
    ;(screen.material as THREE.Material).dispose()
    texture.dispose()
    renderer.domElement.remove()
    if (audioRig) applySpatialAudioMode(audioRig, previousAudioMode)
    onEnd()
  }

  session.addEventListener("end", cleanup, { once: true })
  try {
    await renderer.xr.setSession(session as never)
    renderer.setAnimationLoop(() => {
      if (audioRig) updateAudioListener(audioRig.context, renderer.xr.getCamera())
      renderer.render(scene, camera)
    })
  } catch (error) {
    cleanup()
    await session.end().catch(() => undefined)
    throw error
  }

  return {
    spatialAudio: Boolean(audioRig),
    end: () => session.end(),
  }
}
