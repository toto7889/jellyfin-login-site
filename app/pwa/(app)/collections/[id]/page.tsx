import { CollectionsView } from "@/components/collections-view"

export default async function PwaCollectionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <CollectionsView collectionId={id} basePath="/pwa" />
}
