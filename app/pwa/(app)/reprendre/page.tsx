import type { Metadata } from "next"
import { ResumeView } from "@/components/resume-view"

export const metadata: Metadata = { title: "Reprendre la lecture", description: "Continuez vos films et épisodes dans l’application JFLX." }

export default function PwaResumePage() {
  return <ResumeView basePath="/pwa" />
}
