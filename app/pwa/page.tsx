import type { Metadata } from "next"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { PwaSetupFlow } from "@/components/pwa-setup-flow"
import { AUTH_COOKIE_NAME, getJellyfinServerSession } from "@/lib/jellyfin-session"
import { PWA_ONBOARDING_COOKIE } from "@/lib/pwa"

export const metadata: Metadata = {
  title: "Installer l’application JFLX",
  description: "Installez JFLX sur votre appareil et connectez votre médiathèque Jellyfin.",
}

export default async function PwaSetupPage() {
  const cookieStore = await cookies()
  const session = await getJellyfinServerSession(cookieStore.get(AUTH_COOKIE_NAME)?.value)
  if (session && cookieStore.get(PWA_ONBOARDING_COOKIE)?.value === "complete") redirect("/pwa/home")

  return <PwaSetupFlow authenticated={Boolean(session)} userName={session?.userName ?? null} />
}
