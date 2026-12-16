import { PwaShell } from "@/components/pwa-shell"

export default function PwaAppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <PwaShell>{children}</PwaShell>
}
