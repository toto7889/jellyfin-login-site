import { Suspense } from "react"
import { AuthGuard } from "@/components/auth-guard"
import { AppHeader } from "@/components/app-header"
import { SearchView } from "@/components/search-view"

const searchTypes = {
  tout: "all",
  film: "Movie",
  serie: "Series",
  episode: "Episode",
} as const

export default async function SearchCategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params
  const initialType = searchTypes[category as keyof typeof searchTypes] ?? "all"

  return (
    <AuthGuard>
      <Suspense fallback={null}><AppHeader /></Suspense>
      <main>
        <Suspense fallback={null}><SearchView initialType={initialType} /></Suspense>
      </main>
    </AuthGuard>
  )
}
