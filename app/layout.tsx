import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { cookies, headers } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { AUTH_COOKIE_NAME, getJellyfinServerSession, getTrustedClientIp, isClientTemporarilyBlocked, recordFailedAccess } from '@/lib/jellyfin-session'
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
  const isPublicRoute = pathname === '/login' || pathname === '/a-propos' || pathname === '/help' || pathname === '/releases' || pathname === '/hors-ligne' || pathname.startsWith('/errors/') || statusPreviewPaths.includes(pathname)
  const protectedPrefixes = ['/admin', '/cast', '/collections', '/favorites', '/films', '/genres', '/guide-tv', '/ip', '/item', '/library', '/music', '/music-videos', '/people', '/resume', '/search', '/securite', '/series', '/settings', '/tv', '/verification']
  const isProtectedRoute = pathname === '/' || protectedPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))

  if (isProtectedRoute && (siteStatus.mode === 'online' || isAdminPath)) {
    const cookieStore = await cookies()
    const token = cookieStore.get(AUTH_COOKIE_NAME)?.value
    const session = await getJellyfinServerSession(token)
    if (!session) {
      const clientIp = getTrustedClientIp(requestHeaders)
      if (await isClientTemporarilyBlocked(clientIp) || await recordFailedAccess(clientIp)) redirect('/errors/429')
      redirect(`/login?next=${encodeURIComponent(pathname)}`)
    }
  }

  if (siteStatus.mode === 'not_found' && !isAdminPath && !isPublicRoute) notFound()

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
