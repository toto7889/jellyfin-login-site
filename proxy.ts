import { NextRequest, NextResponse } from "next/server"
import { isCountryBlocked } from "@/lib/blocked-countries"
import { isManuallyBlockedIp } from "@/lib/ip-blocks"
import { getTrustedClientIp, isSameOriginRequest } from "@/lib/jellyfin-session"
import { defaultLanguageForRegion, isLocaleLanguage, isLocaleRegion, regionForCountry, type LocaleRegion } from "@/lib/locale"

function isInfrastructurePath(pathname: string) {
  return pathname.startsWith("/api/") || pathname === "/api" || pathname.startsWith("/_next/") || pathname.includes(".")
}

function cookieRegion(request: NextRequest): LocaleRegion | null {
  const value = request.cookies.get("jflx_region")?.value
  return isLocaleRegion(value) ? value : null
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  const routePath = pathname.replace(/^\/(fr|be|de|en|ru|es|it)(?=\/|$)/, "") || "/"
  const adminRoute = routePath === "/admin" || routePath.startsWith("/admin/") || routePath === "/api/admin" || routePath.startsWith("/api/admin/")
  const staticAsset = pathname.startsWith("/_next/") || /\.[^/]+$/.test(pathname)
  const countryCode = request.headers.get("x-vercel-ip-country")?.trim().toUpperCase()
  const isCanonicalSecurityRoute = routePath === "/bloc/no-ip"
  const apiRoute = routePath === "/api" || routePath.startsWith("/api/")
  const ipManagementRoute = routePath === "/admin/ip" || routePath === "/api/admin/ip-blocks"
  const ipStatusRoute = routePath === "/api/security/ip"

  if (apiRoute && !isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Origine non autorisée." }, { status: 403, headers: { "Cache-Control": "no-store" } })
  }

  if (!staticAsset && !ipManagementRoute && !ipStatusRoute && !isCanonicalSecurityRoute) {
    try {
      if (await isManuallyBlockedIp(getTrustedClientIp(request.headers))) {
        if (apiRoute) {
          return NextResponse.json({ error: "Adresse IP bloquée." }, { status: 403, headers: { "Cache-Control": "no-store" } })
        }
        const blockedUrl = request.nextUrl.clone()
        blockedUrl.pathname = "/bloc/no-ip"
        blockedUrl.search = ""
        return NextResponse.redirect(blockedUrl, 307)
      }
    } catch {
      if (apiRoute) {
        return NextResponse.json({ error: "Vérification d’accès indisponible." }, { status: 503, headers: { "Cache-Control": "no-store" } })
      }
      return new NextResponse("Vérification d’accès indisponible.", { status: 503, headers: { "Cache-Control": "no-store" } })
    }
  }

  if (!adminRoute && !isCanonicalSecurityRoute && !staticAsset && await isCountryBlocked(countryCode)) {
    const languageCookie = request.cookies.get("jflx_language")?.value
    const language = isLocaleLanguage(languageCookie) ? languageCookie : "fr"
    const blockedCopy = language === "nl"
      ? { title: "Toegang niet beschikbaar", text: "Deze mediadienst is niet beschikbaar in uw land/regio." }
      : language === "de"
        ? { title: "Zugriff nicht verfügbar", text: "Dieser Mediendienst ist in Ihrem Land oder Ihrer Region nicht verfügbar." }
        : language === "ru"
          ? { title: "Доступ недоступен", text: "Этот медиасервис недоступен в вашей стране или регионе." }
          : language === "en"
            ? { title: "Access unavailable", text: "This media service is not available in your country or region." }
            : language === "es"
              ? { title: "Acceso no disponible", text: "Este servicio multimedia no está disponible en tu país o región." }
              : language === "it"
                ? { title: "Accesso non disponibile", text: "Questo servizio multimediale non è disponibile nel tuo Paese o nella tua regione." }
                : { title: "Accès indisponible", text: "Ce service multimédia n’est pas disponible dans votre pays ou région." }
    return new NextResponse(`<!doctype html><html lang="${language ?? "fr"}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${blockedCopy.title} · JFLX</title><body style="margin:0;background:#090909;color:#f5f5f5;font-family:system-ui,sans-serif;min-height:100vh;display:grid;place-items:center"><main style="max-width:34rem;padding:2rem;text-align:center"><p style="font-size:.75rem;letter-spacing:.24em;color:#e50914;font-weight:700">JFLX · ACCESS</p><h1 style="font-size:2rem">${blockedCopy.title}</h1><p style="color:#aaa;line-height:1.6">${blockedCopy.text}</p></main></body></html>`, { status: 403, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } })
  }
  const languageChange = pathname.match(/^\/change-(fr|de|nl|en|ru|es|it)$/)?.[1]
  if (languageChange) {
    const currentRegion = cookieRegion(request) ?? "fr"
    const region: LocaleRegion = languageChange === "nl" ? "be" : languageChange === "de" ? "de" : languageChange === "fr" ? currentRegion === "be" ? "be" : "fr" : currentRegion
    const routePrefix = ["en", "ru", "es", "it"].includes(languageChange) ? languageChange : region
    const rawReturnTo = request.nextUrl.searchParams.get("returnTo") ?? "/"
    const safeReturnTo = rawReturnTo.startsWith("/") && !rawReturnTo.startsWith("//") ? rawReturnTo : "/"
    const returnUrl = new URL(safeReturnTo, request.nextUrl.origin)
    const redirectUrl = request.nextUrl.clone()
    redirectUrl.pathname = `/${routePrefix}${returnUrl.pathname === "/" ? "" : returnUrl.pathname}`
    redirectUrl.search = returnUrl.search
    redirectUrl.hash = returnUrl.hash
    const response = NextResponse.redirect(redirectUrl, 307)
    response.cookies.set("jflx_region", region, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", secure: true })
    response.cookies.set("jflx_language", languageChange, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", secure: true })
    return response
  }
  const matchedRegion = pathname.match(/^\/(fr|be|de)(?:\/|$)/)?.[1]
  const matchedLanguage = pathname.match(/^\/(en|ru|es|it)(?:\/|$)/)?.[1]
  const detectedCountry = request.headers.get('x-vercel-ip-country')?.toUpperCase()
  const detectedRegion = regionForCountry(detectedCountry)
  const hasDetectedRegion = detectedCountry === "FR" || detectedCountry === "BE" || detectedCountry === "DE"
  const region: LocaleRegion = isLocaleRegion(matchedRegion)
    ? matchedRegion
    : cookieRegion(request) ?? detectedRegion
  const savedLanguage = request.cookies.get("jflx_language")?.value
  const pathLanguage = matchedLanguage ?? (matchedRegion === "de" ? "de" : matchedRegion === "fr" ? "fr" : null)
  const language = isLocaleLanguage(pathLanguage) ? pathLanguage : isLocaleLanguage(savedLanguage) ? savedLanguage : defaultLanguageForRegion(region)
  const requestHeaders = new Headers(request.headers)
  const localePrefix = matchedRegion ?? matchedLanguage
  const internalPath = localePrefix ? pathname.replace(/^\/(fr|be|de|en|ru|es|it)(?=\/|$)/, "") || "/" : pathname
  requestHeaders.set("x-jflx-pathname", internalPath)
  requestHeaders.set("x-jflx-region", region)
  requestHeaders.set("x-jflx-detected-region", detectedRegion)
  requestHeaders.set("x-jflx-region-detected", hasDetectedRegion ? "true" : "false")
  requestHeaders.set("x-jflx-language", language)

  if (isInfrastructurePath(pathname)) return NextResponse.next({ request: { headers: requestHeaders } })

  if (["/bloc/no-ip", "/ordi", "/mobil"].includes(pathname)) {
    const response = NextResponse.next({ request: { headers: requestHeaders } })
    response.cookies.set("jflx_region", region, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", secure: true })
    response.cookies.set("jflx_language", language, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", secure: true })
    return response
  }

  if (localePrefix) {
    const rewriteUrl = request.nextUrl.clone()
    rewriteUrl.pathname = internalPath
    const response = NextResponse.rewrite(rewriteUrl, { request: { headers: requestHeaders } })
    response.cookies.set("jflx_region", region, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", secure: true })
    response.cookies.set("jflx_language", language, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", secure: true })
    return response
  }

  const redirectUrl = request.nextUrl.clone()
  const routePrefix = ["en", "ru", "es", "it"].includes(language) ? language : region
  redirectUrl.pathname = `/${routePrefix}${pathname === "/" ? "" : pathname}`
  const response = NextResponse.redirect(redirectUrl, 307)
  response.cookies.set("jflx_region", region, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", secure: true })
  response.cookies.set("jflx_language", language, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", secure: true })
  return response
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}
