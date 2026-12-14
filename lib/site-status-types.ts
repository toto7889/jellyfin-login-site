export const SITE_STATUS_MODES = [
  "online",
  "not_found",
  "maintenance",
  "updating",
  "closed",
  "permanently_closed",
  "safe_development",
  "safe_maintenance",
] as const

export type SiteStatusMode = (typeof SITE_STATUS_MODES)[number]

export type SiteStatus = {
  mode: SiteStatusMode
  title: string
  message: string
  updatedAt: string | null
}

export const DEFAULT_SITE_STATUS: SiteStatus = {
  mode: "online",
  title: "",
  message: "",
  updatedAt: null,
}

export const SITE_STATUS_COPY: Record<SiteStatusMode, { title: string; message: string }> = {
  online: {
    title: "Le site est en ligne",
    message: "Le site est accessible normalement.",
  },
  not_found: {
    title: "Cette page est introuvable",
    message: "Le site est momentanément indisponible. Réessayez un peu plus tard.",
  },
  maintenance: {
    title: "Maintenance en cours",
    message: "Nous effectuons une maintenance pour améliorer votre expérience. Merci de revenir bientôt.",
  },
  updating: {
    title: "Mise à jour en cours",
    message: "Le site reçoit une mise à jour. Il sera de nouveau disponible dès que l’opération sera terminée.",
  },
  closed: {
    title: "Site fermé par l’administrateur",
    message: "L’administrateur a temporairement fermé l’accès au site. Merci de réessayer plus tard.",
  },
  permanently_closed: {
    title: "Site définitivement fermé",
    message: "Ce site n’est désormais plus disponible.",
  },
  safe_development: {
    title: "Mode sans échec — diagnostic",
    message: "Le site est en mode de diagnostic limité. Les contrôles d’administration restent protégés.",
  },
  safe_maintenance: {
    title: "Mode sans échec — maintenance",
    message: "Le site est temporairement en maintenance. L’équipe peut rétablir le fonctionnement normal depuis la console de récupération.",
  },
}

export function isSiteStatusMode(value: unknown): value is SiteStatusMode {
  return typeof value === "string" && SITE_STATUS_MODES.includes(value as SiteStatusMode)
}
