import * as THREE from "three"

type XRSessionHandle = EventTarget & { end: () => Promise<void> }
type XRSystemHandle = {
  isSessionSupported: (mode: "immersive-vr") => Promise<boolean>
  requestSession: (mode: "immersive-vr", options: { optionalFeatures: string[] }) => Promise<XRSessionHandle>
}
type XRNavigator = Navigator & { xr?: XRSystemHandle }
type SpatialAudioRig = { context: AudioContext; panner: PannerNode }

const audioRigs = new WeakMap<HTMLVideoElement, SpatialAudioRig>()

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
    const panner = context.createPanner()
    panner.panningModel = "HRTF"
    panner.distanceModel = "inverse"
    panner.refDistance = 1
    panner.rolloffFactor = 0
    panner.positionX.value = 0
    panner.positionY.value = 1.8
    panner.positionZ.value = -6
    source.connect(panner)
    panner.connect(context.destination)
    const rig = { context, panner }
    audioRigs.set(video, rig)
    return rig
  } catch {
    return null
  }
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
  if (audioRig) {
    audioRig.panner.panningModel = "HRTF"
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
    if (audioRig) {
      audioRig.panner.panningModel = "equalpower"
      audioRig.panner.positionX.setTargetAtTime(0, audioRig.context.currentTime, 0.05)
      audioRig.panner.positionY.setTargetAtTime(0, audioRig.context.currentTime, 0.05)
      audioRig.panner.positionZ.setTargetAtTime(0, audioRig.context.currentTime, 0.05)
    }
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
