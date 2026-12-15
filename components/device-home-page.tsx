import { AuthGuard } from "@/components/auth-guard"
import { AppHeader } from "@/components/app-header"
import { HomeView } from "@/components/home-view"

export function DeviceHomePage() {
  return (
    <AuthGuard>
      <AppHeader />
      <main>
        <HomeView />
      </main>
    </AuthGuard>
  )
}
