import * as THREE from "three"

type XRSessionHandle = EventTarget & { end: () => Promise<void> }
type XRSystemHandle = {
  isSessionSupported: (mode: "immersive-vr") => Promise<boolean>
  requestSession: (mode: "immersive-vr", options: { optionalFeatures: string[] }) => Promise<XRSessionHandle>
}
type XRNavigator = Navigator & { xr?: XRSystemHandle }
export type SpatialAudioMode = "off" | "normal" | "adaptive" | "music" | "cinema" | "dialogue" | "pro" | "immersion" | "leftOnly"
type SpatialAudioRig = {
  context: AudioContext
  panner: PannerNode
  bass: BiquadFilterNode
  presence: BiquadFilterNode
  spatialMix: GainNode
  directMix: GainNode
  limiter: DynamicsCompressorNode
  output: GainNode
  analyzer: AudioWorkletNode | null
  mode: SpatialAudioMode
  speakerPan: number
}

const audioRigs = new WeakMap<HTMLVideoElement, Promise<SpatialAudioRig | null>>()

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

async function createSpatialAudioRig(video: HTMLVideoElement): Promise<SpatialAudioRig | null> {
  if (typeof AudioContext === "undefined") return null

  const context = new AudioContext()
  let source: MediaElementAudioSourceNode | null = null

  try {
    source = context.createMediaElementSource(video)
    const bass = context.createBiquadFilter()
    const presence = context.createBiquadFilter()
    const panner = context.createPanner()
    const spatialMix = context.createGain()
    const directMix = context.createGain()
    const limiter = context.createDynamicsCompressor()
    const output = context.createGain()
    let analyzer: AudioWorkletNode | null = null

    if (context.audioWorklet) {
      try {
        await context.audioWorklet.addModule("/audio/spatial-analyzer-processor.js")
        analyzer = new AudioWorkletNode(context, "spatial-analyzer", {
          channelCount: 2,
          channelCountMode: "max",
          channelInterpretation: "speakers",
          outputChannelCount: [2],
        })
      } catch {
        analyzer = null
      }
    }

    output.gain.value = 0.82
    bass.type = "lowshelf"
    bass.frequency.value = 120
    presence.type = "highshelf"
    presence.frequency.value = 3200
    panner.panningModel = "HRTF"
    panner.distanceModel = "inverse"
    panner.refDistance = 1
    panner.rolloffFactor = 0
    panner.positionX.value = 0
    panner.positionY.value = 0
    panner.positionZ.value = -1
    spatialMix.gain.value = 0
    directMix.gain.value = 1
    limiter.threshold.value = -1
    limiter.knee.value = 0
    limiter.ratio.value = 20
    limiter.attack.value = 0.003
    limiter.release.value = 0.12

    if (analyzer) {
      source.connect(analyzer)
      analyzer.connect(bass)
    } else {
      source.connect(bass)
    }
    bass.connect(presence)
    presence.connect(panner)
    panner.connect(spatialMix)
    presence.connect(directMix)
    spatialMix.connect(limiter)
    directMix.connect(limiter)
    limiter.connect(output)
    output.connect(context.destination)

    const rig: SpatialAudioRig = {
      context,
      panner,
      bass,
      presence,
      spatialMix,
      directMix,
      limiter,
      output,
      analyzer,
      mode: "off",
      speakerPan: 0,
    }

    if (analyzer) {
      analyzer.port.onmessage = (event: MessageEvent<{ type?: string; pan?: number; stereo?: boolean }>) => {
        if (event.data?.type !== "spatial-analysis" || !Number.isFinite(event.data.pan)) return
        if (rig.mode === "off" || rig.mode === "leftOnly") return
        const maximumPan = rig.mode === "adaptive" || rig.mode === "music" ? 0.9 : rig.mode === "immersion" ? 0.75 : rig.mode === "cinema" || rig.mode === "dialogue" ? 0.35 : 0.6
        const pan = event.data.stereo ? (event.data.pan ?? 0) * maximumPan : 0
        rig.speakerPan = pan
        const now = rig.context.currentTime
        const smoothing = rig.mode === "adaptive" ? 0.045 : rig.mode === "cinema" ? 0.24 : 0.12
        rig.panner.positionX.setTargetAtTime(pan * 1.5, now, smoothing)
      }
    }

    return rig
  } catch {
    if (source) {
      try {
        source.connect(context.destination)
      } catch {
        // The source may already be connected to a partially created graph.
      }
    }
    await context.close().catch(() => undefined)
    return null
  }
}

async function getSpatialAudioRig(video: HTMLVideoElement): Promise<SpatialAudioRig | null> {
  let rigPromise = audioRigs.get(video)
  if (!rigPromise) {
    rigPromise = createSpatialAudioRig(video)
    audioRigs.set(video, rigPromise)
  }
  const rig = await rigPromise
  if (!rig) audioRigs.delete(video)
  return rig
}

function applySpatialAudioMode(rig: SpatialAudioRig, mode: SpatialAudioMode, bassBoostDb = 0) {
  const hasSpatialOutput = mode !== "off"
  const bassGainDb = Math.max(0, Math.min(12, bassBoostDb))
  const now = rig.context.currentTime

  rig.mode = mode
  rig.panner.panningModel = mode === "leftOnly" ? "equalpower" : "HRTF"
  rig.bass.gain.setTargetAtTime(bassGainDb, now, 0.08)
  rig.presence.gain.setTargetAtTime(mode === "dialogue" ? 1.25 : mode === "cinema" ? 0.5 : mode === "music" ? 0.75 : 0, now, 0.08)
  rig.spatialMix.gain.setTargetAtTime(hasSpatialOutput ? 1 : 0, now, 0.08)
  rig.directMix.gain.setTargetAtTime(hasSpatialOutput ? 0 : 1, now, 0.08)
  rig.output.gain.setTargetAtTime(0.82, now, 0.08)

  if (mode === "leftOnly") {
    rig.panner.positionX.setTargetAtTime(-1, now, 0.08)
    rig.panner.positionY.setTargetAtTime(0, now, 0.08)
    rig.panner.positionZ.setTargetAtTime(0, now, 0.08)
  } else {
    rig.panner.positionX.setTargetAtTime(rig.speakerPan * 1.5, now, 0.08)
    rig.panner.positionY.setTargetAtTime(0, now, 0.08)
    rig.panner.positionZ.setTargetAtTime(-1, now, 0.08)
  }

  rig.analyzer?.port.postMessage({ enabled: hasSpatialOutput && mode !== "leftOnly" })
}

export async function configureSpatialAudioMode(video: HTMLVideoElement, mode: SpatialAudioMode, bassBoostDb = 0): Promise<"adaptive" | "static" | "manual" | "unavailable"> {
  const current = audioRigs.get(video)
  if (!current && mode === "off" && bassBoostDb === 0) return "manual"
  const rig = await getSpatialAudioRig(video)
  if (!rig) return "unavailable"

  try {
    if (mode !== "off" || bassBoostDb !== 0 || rig.context.state !== "running") await rig.context.resume()
    applySpatialAudioMode(rig, mode, bassBoostDb)
    if (mode === "off" || mode === "leftOnly") return "manual"
    return rig.analyzer ? "adaptive" : "static"
  } catch {
    return "unavailable"
  }
}

export async function configureSpatialAudio(video: HTMLVideoElement, enabled: boolean): Promise<boolean> {
  return (await configureSpatialAudioMode(video, enabled ? "normal" : "off")) !== "unavailable"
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

  const audioRig = await getSpatialAudioRig(video)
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
