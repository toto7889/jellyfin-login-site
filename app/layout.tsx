import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { cookies, headers } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { AUTH_COOKIE_NAME, getJellyfinServerSession, getTrustedClientIp, isClientTemporarilyBlocked } from '@/lib/jellyfin-session'
import { isManuallyBlockedIp } from '@/lib/ip-blocks'
import { SiteStatusBoundary } from '@/components/site-status-boundary'
import { JellyfinProvider } from '@/components/jellyfin-provider'
import { LocaleProvider } from '@/components/locale-provider'
import { DeploymentUpdateNotice } from '@/components/deployment-update-notice'
import { PwaInstallPromotion } from '@/components/pwa-install-promotion'
import { isLocaleLanguage, isLocaleRegion, type LocaleRegion } from '@/lib/locale'
import { getSiteFeatures } from '@/lib/site-features'
import { OfflineSupport } from '@/components/offline-support'
import { SitePerformanceAlert } from '@/components/site-performance-alert'
import { SecurityConnectionAlert } from '@/components/security-connection-alert'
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
  applicationName: 'JFLX',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'JFLX' },
  icons: {
    icon: [
      { url: '/jflx-pwa-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/jflx-pwa-512.png', sizes: '512x512', type: 'image/png' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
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
  const regionHeader = requestHeaders.get('x-jflx-region')
  const region: LocaleRegion = isLocaleRegion(regionHeader) ? regionHeader : 'fr'
  const detectedRegionHeader = requestHeaders.get('x-jflx-detected-region')
  const detectedRegion: LocaleRegion = isLocaleRegion(detectedRegionHeader) ? detectedRegionHeader : region
  const hasDetectedRegion = requestHeaders.get('x-jflx-region-detected') === 'true'
  const languageHeader = requestHeaders.get('x-jflx-language')
  const language = isLocaleLanguage(languageHeader) ? languageHeader : region === 'de' ? 'de' : 'fr'
  const siteFeatures = await getSiteFeatures()
  const statusPreviewPaths = ['/404', '/maintenance', '/mise-a-jour', '/site-ferme', '/fermeture-definitive', '/unavailable', '/film-attente']
  const isAdminPath = pathname === '/admin' || pathname.startsWith('/admin/')
  const languageSelectionPaths = ['/change-langue', '/mobile/langue/page', '/ordi/lange/page', '/ordi/langue/page', '/tablette/langue/page', '/tabllete/langue/page']
  const recoveryPaths = ['/recovery', '/dem/sansechech/site']
  const isSafeMode = siteStatus.mode === 'safe_development' || siteStatus.mode === 'safe_maintenance'
  const isPublicRoute = languageSelectionPaths.includes(pathname) || recoveryPaths.includes(pathname) || pathname === '/jelly/acces' || pathname === '/statut/site' || pathname === '/login' || pathname === '/pwa' || pathname === '/bloc/no-ip' || pathname === '/a-propos' || pathname === '/help' || pathname === '/releases' || pathname === '/hors-ligne' || pathname === '/film-attente' || pathname === '/unavailable' || pathname.startsWith('/errors/') || statusPreviewPaths.includes(pathname)

  if (isSafeMode && pathname !== '/dem/sansechech/site' && pathname !== '/recovery' && pathname !== '/bloc/no-ip' && !isAdminPath) redirect('/dem/sansechech/site')
  const protectedPrefixes = ['/admin', '/cast', '/collections', '/favorites', '/films', '/genres', '/guide-tv', '/ip', '/item', '/library', '/music', '/music-videos', '/people', '/resume', '/search', '/securite', '/series', '/settings', '/tv', '/verification', '/verif-ip-sec']
  const isProtectedRoute = pathname === '/' || pathname === '/ordi' || pathname === '/mobil' || pathname.startsWith('/pwa/') || protectedPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))

  if (isProtectedRoute) {
    const clientIp = getTrustedClientIp(requestHeaders)
    const accessBlocked = await isClientTemporarilyBlocked(clientIp)
    const canManageOwnIpBlock = pathname === '/admin/ip' && await isManuallyBlockedIp(clientIp)
    if (accessBlocked && !canManageOwnIpBlock) redirect('/bloc/no-ip')
  }

  if (isProtectedRoute && (siteStatus.mode === 'online' || isAdminPath)) {
    const cookieStore = await cookies()
    const token = cookieStore.get(AUTH_COOKIE_NAME)?.value
    const session = await getJellyfinServerSession(token)
    if (!session) redirect(`/login?next=${encodeURIComponent(pathname)}`)
  }

  if (siteStatus.mode === 'not_found' && !isAdminPath && !isPublicRoute) notFound()

  return (
    <html
      lang={language}
      className={`${geistSans.variable} ${geistMono.variable} bg-background`}
    >
      <body className="font-sans antialiased">
        <LocaleProvider initialRegion={region} initialLanguage={language} detectedRegion={detectedRegion} hasDetectedRegion={hasDetectedRegion}>
          <SiteStatusBoundary initialStatus={siteStatus}>
            <JellyfinProvider>
              {children}
              <SecurityConnectionAlert />
              <DeploymentUpdateNotice initialVersion={process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.VERCEL_DEPLOYMENT_ID ?? 'development'} />
              <PwaInstallPromotion />
            </JellyfinProvider>
          </SiteStatusBoundary>
        </LocaleProvider>
        <OfflineSupport />
        <SitePerformanceAlert />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
