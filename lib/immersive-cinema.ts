import * as THREE from "three"

type XRSessionHandle = EventTarget & { end: () => Promise<void> }
type XRSystemHandle = {
  isSessionSupported: (mode: "immersive-vr") => Promise<boolean>
  requestSession: (mode: "immersive-vr", options: { optionalFeatures: string[] }) => Promise<XRSessionHandle>
}
type XRNavigator = Navigator & { xr?: XRSystemHandle }
export type SpatialAudioMode = "off" | "normal" | "music" | "cinema" | "dialogue" | "immersion"
type SpatialAudioRig = { context: AudioContext; panner: PannerNode; bass: BiquadFilterNode; presence: BiquadFilterNode; output: GainNode; enabled: boolean; mode: SpatialAudioMode }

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
    const bass = context.createBiquadFilter()
    const presence = context.createBiquadFilter()
    const panner = context.createPanner()
    const output = context.createGain()
    output.gain.value = 0.82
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
    source.connect(bass)
    bass.connect(presence)
    presence.connect(panner)
    panner.connect(output)
    output.connect(context.destination)
    const rig = { context, panner, bass, presence, output, enabled: false, mode: "off" as SpatialAudioMode }
    audioRigs.set(video, rig)
    return rig
  } catch {
    return null
  }
}

function applySpatialAudioMode(rig: SpatialAudioRig, mode: SpatialAudioMode, bassBoostDb = 0) {
  const enabled = mode !== "off"
  const bassGainDb = Math.max(-4, Math.min(6, bassBoostDb))
  const now = rig.context.currentTime

  rig.mode = mode
  rig.enabled = enabled
  rig.panner.panningModel = enabled ? "HRTF" : "equalpower"
  rig.bass.gain.setTargetAtTime(bassGainDb, now, 0.08)
  rig.presence.gain.setTargetAtTime(mode === "dialogue" ? 1.25 : mode === "cinema" ? 0.5 : mode === "music" ? 0.75 : 0, now, 0.08)
  rig.output.gain.setTargetAtTime(0.82 * Math.pow(10, -Math.max(0, bassGainDb) / 40), now, 0.08)
  rig.panner.positionX.setTargetAtTime(0, now, 0.08)
  rig.panner.positionY.setTargetAtTime(0, now, 0.08)
  rig.panner.positionZ.setTargetAtTime(enabled ? -1 : 0, now, 0.08)
}

export async function configureSpatialAudioMode(video: HTMLVideoElement, mode: SpatialAudioMode, bassBoostDb = 0): Promise<boolean> {
  const existingRig = audioRigs.get(video)
  if (!existingRig && mode === "off" && bassBoostDb === 0) return true
  const rig = existingRig ?? getSpatialAudioRig(video)
  if (!rig) return false
  try {
    if (mode !== "off" || bassBoostDb !== 0 || rig.context.state !== "running") await rig.context.resume()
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
