import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { SiteStatusBoundary } from '@/components/site-status-boundary'
import { JellyfinProvider } from '@/components/jellyfin-provider'
import { OfflineSupport } from '@/components/offline-support'
import { getSiteStatus } from '@/lib/site-status'
import './globals.css'

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] })
const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: { default: 'JFLX — Films, séries et TV', template: '%s · JFLX' },
  description: 'Explorez votre médiathèque Jellyfin : films, séries, favoris et télévision en direct.',
  icons: { icon: '/favicon.svg' },
  generator: 'v0.app',
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#101019',
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const [requestHeaders, siteStatus] = await Promise.all([headers(), getSiteStatus()])
  const pathname = requestHeaders.get('x-jflx-pathname') ?? '/'
  const statusPreviewPaths = ['/404', '/maintenance', '/mise-a-jour', '/site-ferme', '/fermeture-definitive']
  const isAdminPath = pathname === '/admin' || pathname.startsWith('/admin/')

  if (siteStatus.mode === 'not_found' && !isAdminPath && !statusPreviewPaths.includes(pathname)) notFound()

  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} bg-background`}
    >
      <body className="font-sans antialiased">
        <SiteStatusBoundary initialStatus={siteStatus}>
          <JellyfinProvider>{children}</JellyfinProvider>
        </SiteStatusBoundary>
        <OfflineSupport />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
