import { NextRequest, NextResponse } from "next/server"
import { defaultLanguageForRegion, isLocaleLanguage, isLocaleRegion, regionForCountry, type LocaleRegion } from "@/lib/locale"

function isInfrastructurePath(pathname: string) {
  return pathname.startsWith("/api/") || pathname === "/api" || pathname.startsWith("/_next/") || pathname.includes(".")
}

function cookieRegion(request: NextRequest): LocaleRegion | null {
  const value = request.cookies.get("jflx_region")?.value
  return isLocaleRegion(value) ? value : null
}

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  const languageChange = pathname.match(/^\/change-(fr|de|nl|en|ru)$/)?.[1]
  if (languageChange) {
    const region: LocaleRegion = languageChange === "nl" ? "be" : languageChange === "de" ? "de" : "fr"
    const routePrefix = languageChange === "nl" ? "be" : languageChange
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
  const matchedLanguage = pathname.match(/^\/(en|ru)(?:\/|$)/)?.[1]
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
  const internalPath = localePrefix ? pathname.replace(/^\/(fr|be|de|en|ru)(?=\/|$)/, "") || "/" : pathname
  requestHeaders.set("x-jflx-pathname", internalPath)
  requestHeaders.set("x-jflx-region", region)
  requestHeaders.set("x-jflx-detected-region", detectedRegion)
  requestHeaders.set("x-jflx-region-detected", hasDetectedRegion ? "true" : "false")
  requestHeaders.set("x-jflx-language", language)

  if (isInfrastructurePath(pathname)) return NextResponse.next({ request: { headers: requestHeaders } })

  if (localePrefix) {
    const rewriteUrl = request.nextUrl.clone()
    rewriteUrl.pathname = internalPath
    const response = NextResponse.rewrite(rewriteUrl, { request: { headers: requestHeaders } })
    response.cookies.set("jflx_region", region, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", secure: true })
    response.cookies.set("jflx_language", language, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", secure: true })
    return response
  }

  const redirectUrl = request.nextUrl.clone()
  const routePrefix = language === "en" || language === "ru" ? language : region
  redirectUrl.pathname = `/${routePrefix}${pathname === "/" ? "" : pathname}`
  const response = NextResponse.redirect(redirectUrl, 307)
  response.cookies.set("jflx_region", region, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", secure: true })
  response.cookies.set("jflx_language", language, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", secure: true })
  return response
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}
