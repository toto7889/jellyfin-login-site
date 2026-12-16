import { LibraryView } from "@/components/library-view"

export default async function PwaLibraryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <LibraryView libraryId={id} basePath="/pwa" />
}
