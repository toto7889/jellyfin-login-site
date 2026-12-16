import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/pwa",
    name: "JFLX — Votre cinéma Jellyfin",
    short_name: "JFLX",
    description: "Votre médiathèque Jellyfin, dans une application mobile privée et installable.",
    start_url: "/pwa/home",
    scope: "/",
    display: "standalone",
    background_color: "#0b111b",
    theme_color: "#0b111b",
    lang: "fr",
    categories: ["entertainment", "video"],
    icons: [
      { src: "/jflx-pwa-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/jflx-pwa-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/jflx-pwa-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Reprendre la lecture", short_name: "Reprendre", url: "/pwa/reprendre" },
      { name: "Mes favoris", short_name: "Favoris", url: "/pwa/favoris" },
    ],
  }
}
