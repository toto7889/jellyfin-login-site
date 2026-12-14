"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { LoginForm } from "@/components/login-form"
import { useJellyfin } from "@/components/jellyfin-provider"
import { getDeviceHomePath } from "@/lib/device-route"

export default function LoginPage() {
  const { session, ready } = useJellyfin()
  const router = useRouter()

  useEffect(() => {
    if (!ready || !session) return
    const requestedPath = new URLSearchParams(window.location.search).get("next")
    const nextPath = requestedPath?.startsWith("/") && !requestedPath.startsWith("//") && requestedPath !== "/" ? requestedPath : getDeviceHomePath()
    router.replace(nextPath)
  }, [ready, session, router])

  if (session) return null
  if (!ready) {
    return <main className="flex min-h-dvh items-center justify-center" role="status" aria-label="Chargement de la connexion"><Loader2 className="size-6 animate-spin text-muted-foreground" /></main>
  }

  return <LoginForm />
}

