import { redirect } from "next/navigation"
import { AuthGuard } from "@/components/auth-guard"
import { AppHeader } from "@/components/app-header"
import { IpAdminView } from "@/components/ip-admin-view"
import { getCurrentJellyfinServerSession } from "@/lib/jellyfin-session"
import { isJellyfinAdministrator } from "@/lib/jellyfin"

export default async function AdminIpPage() {
  const session = await getCurrentJellyfinServerSession()
  if (!session || !await isJellyfinAdministrator(session)) redirect("/admin")
  return <AuthGuard><AppHeader /><IpAdminView /></AuthGuard>
}
