import { DetailView } from "@/components/detail-view"

export default async function PwaItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <DetailView itemId={id} cinemaConfigured={Boolean(process.env.API_CINEMA_API_KEY)} basePath="/pwa" />
}
