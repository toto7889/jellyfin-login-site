const CACHE_NAME = "jflx-pwa-static-v3"
const OFFLINE_URL = "/offline.html"
const INSTALL_ASSETS = [
  OFFLINE_URL,
  "/manifest.webmanifest",
  "/jflx-pwa-192.png",
  "/jflx-pwa-512.png",
]

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(INSTALL_ASSETS)))
})

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting()
})

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => (key.startsWith("jflx-offline-") || key.startsWith("jflx-pwa-static-")) && key !== CACHE_NAME).map((key) => caches.delete(key)))).then(() => self.clients.claim()))
})

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate" || event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return
  // Never cache navigation responses: authenticated pages contain private media data.
  event.respondWith(fetch(event.request).catch(async () => {
    const cache = await caches.open(CACHE_NAME)
    return (await cache.match(OFFLINE_URL)) || new Response("Contenu indisponible hors ligne", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } })
  }))
})
