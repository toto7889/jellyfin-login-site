export function getDeviceHomePath(): "/ordi" | "/mobil" {
  if (typeof navigator === "undefined") return "/ordi"

  const userAgent = navigator.userAgent
  const mobileOrTablet = /Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(userAgent)
    || (/Macintosh/i.test(userAgent) && navigator.maxTouchPoints > 1)
    || window.matchMedia("(max-width: 767px)").matches

  return mobileOrTablet ? "/mobil" : "/ordi"
}
