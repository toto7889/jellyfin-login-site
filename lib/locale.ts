export const LOCALE_REGIONS = ["fr", "be", "de"] as const
export type LocaleRegion = (typeof LOCALE_REGIONS)[number]
export const LOCALE_LANGUAGES = ["fr", "de", "nl", "en", "ru"] as const
export type LocaleLanguage = (typeof LOCALE_LANGUAGES)[number]

export const REGION_LABELS: Record<LocaleRegion, string> = {
  fr: "France",
  be: "Belgique",
  de: "Allemagne",
}

const messages = {
  fr: {
    home: "Accueil", tv: "Hub TV", films: "Hub Films", series: "Hub Séries", guide: "Guide TV", collections: "Collections", music: "Musique", cast: "Caster",
    loginHero: "Votre bibliothèque. Votre moment.", loginDescription: "Films, séries et chaînes : retrouvez tout votre univers multimédia dans un espace privé, prêt à reprendre là où vous l’avez laissé.", loginEyebrow: "Votre espace Jellyfin", loginPersonal: "Votre espace personnel", loginWelcome: "Bon retour.", loginIntro: "Connectez-vous pour retrouver votre bibliothèque.", loginServerReady: "Bibliothèque disponible", loginServerDown: "Serveur momentanément indisponible", loginServerChecking: "Connexion à la bibliothèque…", loginSecureServer: "Connexion sécurisée à votre serveur Jellyfin", username: "Nom d’utilisateur", usernamePlaceholder: "Saisissez votre identifiant", password: "Mot de passe", passwordPlaceholder: "Saisissez votre mot de passe", showPassword: "Afficher le mot de passe", hidePassword: "Masquer le mot de passe", loginLoading: "Connexion en cours…", loginAction: "Accéder à ma bibliothèque", loginAccountNotice: "La création de compte est gérée par votre administrateur Jellyfin.", loginCredentialsPrivate: "Vos identifiants restent privés", loginFeatureMovies: "Films et séries", loginFeatureLibrary: "Votre bibliothèque", loginFeaturePrivate: "Accès privé", poweredByJellyfin: "Propulsé par Jellyfin",
    searchPlaceholder: "Titres, personnes, genres", search: "Rechercher", accountMenu: "Ouvrir le menu du compte", resume: "Reprendre la lecture", favorites: "Mes favoris", settings: "Paramètres du lecteur",
    siteAdmin: "Administration du site", musicHub: "Hub musique", clips: "Clips musicaux", genres: "Explorer les genres", distribution: "Distribution", security: "Sécurité", news: "Nouveautés", about: "À propos de JFLX",
    interface: "Interface", language: "Langue", tvMode: "Mode TV", compact: "Mode compact", accent: "Accent", logout: "Se déconnecter", french: "Français", german: "Deutsch", dutch: "Nederlands", english: "English", russian: "Русский",
    securityTitle: "Vérification de sécurité", securityDescription: "Contrôles serveur de l’adresse réseau et de cette session.", ipAddress: "Adresse IP publique", country: "Pays détecté", risk: "Signaux de sécurité", blocked: "Cette adresse est bloquée", clear: "Aucun blocage actif", deviceSignal: "Adaptation locale de l’appareil", deviceDetail: "Le navigateur adapte les animations à ses capacités. Ces informations ne sont ni envoyées ni conservées.",
    queueTitle: "File d’attente", queueDescription: "Votre accès est réservé dans l’ordre d’arrivée.", queuePosition: "Votre position", queueAhead: "visiteur(s) devant vous", queueAdmitted: "Votre accès est prêt", queueWait: "La page se met à jour automatiquement.", queueDisabled: "La file d’attente n’est pas activée.", queueRetry: "Actualiser la file", unavailableTitle: "Service momentanément indisponible", unavailableDescription: "Cette page n’est pas accessible pour le moment. Réessayez plus tard ou retournez à l’accueil.", backHome: "Retour à l’accueil",
    updateTitle: "Une nouvelle version est disponible", updateDescription: "Rechargez JFLX pour profiter des dernières améliorations.", updateAction: "Recharger maintenant", close: "Fermer",
    securityConfigured: "Vérifié côté serveur", captchaUnavailable: "La vérification CAPTCHA n’est pas configurée. Les limites de tentatives restent actives.", countryUnknown: "Pays non déterminé", languageMismatchTitle: "Langue différente de votre région ?", languageMismatchDescription: "La langue de l’interface ne correspond pas à la région détectée. Voulez-vous passer à la langue recommandée ?", languageMismatchSwitch: "Changer de langue", languageMismatchStay: "Garder cette langue",
  },
  de: {
    home: "Startseite", tv: "TV-Bereich", films: "Filme", series: "Serien", guide: "TV-Programm", collections: "Sammlungen", music: "Musik", cast: "Übertragen",
    loginHero: "Deine Bibliothek. Dein Moment.", loginDescription: "Filme, Serien und Live-TV: Entdecke deine private Medienwelt und setze jederzeit dort fort, wo du aufgehört hast.", loginEyebrow: "Dein Jellyfin-Bereich", loginPersonal: "Dein persönlicher Bereich", loginWelcome: "Willkommen zurück.", loginIntro: "Melde dich an, um deine Bibliothek zu öffnen.", loginServerReady: "Bibliothek verfügbar", loginServerDown: "Server vorübergehend nicht verfügbar", loginServerChecking: "Verbindung zur Bibliothek…", loginSecureServer: "Sichere Verbindung zu deinem Jellyfin-Server", username: "Benutzername", usernamePlaceholder: "Benutzernamen eingeben", password: "Passwort", passwordPlaceholder: "Passwort eingeben", showPassword: "Passwort anzeigen", hidePassword: "Passwort ausblenden", loginLoading: "Anmeldung läuft…", loginAction: "Bibliothek öffnen", loginAccountNotice: "Die Kontoerstellung wird von deinem Jellyfin-Administrator verwaltet.", loginCredentialsPrivate: "Deine Zugangsdaten bleiben privat", loginFeatureMovies: "Filme und Serien", loginFeatureLibrary: "Deine Bibliothek", loginFeaturePrivate: "Privater Zugang", poweredByJellyfin: "Unterstützt von Jellyfin",
    searchPlaceholder: "Titel, Personen, Genres", search: "Suchen", accountMenu: "Kontomenü öffnen", resume: "Weiter ansehen", favorites: "Favoriten", settings: "Player-Einstellungen",
    siteAdmin: "Website-Verwaltung", musicHub: "Musikbereich", clips: "Musikvideos", genres: "Genres entdecken", distribution: "Besetzung", security: "Sicherheit", news: "Neuigkeiten", about: "Über JFLX",
    interface: "Oberfläche", language: "Sprache", tvMode: "TV-Modus", compact: "Kompaktmodus", accent: "Akzentfarbe", logout: "Abmelden", french: "Français", german: "Deutsch", dutch: "Nederlands", english: "English", russian: "Русский",
    securityTitle: "Sicherheitsprüfung", securityDescription: "Serverseitige Prüfungen der Netzwerkadresse und dieser Sitzung.", ipAddress: "Öffentliche IP-Adresse", country: "Erkanntes Land", risk: "Sicherheitssignale", blocked: "Diese Adresse ist gesperrt", clear: "Keine aktive Sperre", deviceSignal: "Lokale Geräteanpassung", deviceDetail: "Der Browser passt Animationen an seine Leistung an. Diese Informationen werden weder gesendet noch gespeichert.",
    queueTitle: "Warteschlange", queueDescription: "Der Zugang wird in der Reihenfolge der Anmeldung freigegeben.", queuePosition: "Ihre Position", queueAhead: "Person(en) vor Ihnen", queueAdmitted: "Ihr Zugang ist bereit", queueWait: "Die Seite wird automatisch aktualisiert.", queueDisabled: "Die Warteschlange ist nicht aktiviert.", queueRetry: "Warteschlange aktualisieren", unavailableTitle: "Dienst vorübergehend nicht verfügbar", unavailableDescription: "Diese Seite ist momentan nicht erreichbar. Versuchen Sie es später erneut oder kehren Sie zur Startseite zurück.", backHome: "Zur Startseite",
    updateTitle: "Eine neue Version ist verfügbar", updateDescription: "Laden Sie JFLX neu, um die neuesten Verbesserungen zu nutzen.", updateAction: "Jetzt neu laden", close: "Schließen",
    securityConfigured: "Serverseitig geprüft", captchaUnavailable: "Die CAPTCHA-Prüfung ist nicht konfiguriert. Die Anfragelimits bleiben aktiv.", countryUnknown: "Land nicht ermittelt", languageMismatchTitle: "Sprache an Ihre Region anpassen?", languageMismatchDescription: "Die Oberflächensprache entspricht nicht der erkannten Region. Möchten Sie zur empfohlenen Sprache wechseln?", languageMismatchSwitch: "Sprache wechseln", languageMismatchStay: "Sprache beibehalten",
  },
  nl: {
    home: "Startpagina", tv: "TV-hub", films: "Films", series: "Series", guide: "TV-gids", collections: "Collecties", music: "Muziek", cast: "Casten",
    loginHero: "Jouw bibliotheek. Jouw moment.", loginDescription: "Films, series en live-tv: ontdek je privémediabibliotheek en kijk verder waar je gebleven was.", loginEyebrow: "Jouw Jellyfin-omgeving", loginPersonal: "Jouw persoonlijke omgeving", loginWelcome: "Welkom terug.", loginIntro: "Log in om je bibliotheek te openen.", loginServerReady: "Bibliotheek beschikbaar", loginServerDown: "Server tijdelijk niet beschikbaar", loginServerChecking: "Verbinding maken met de bibliotheek…", loginSecureServer: "Beveiligde verbinding met je Jellyfin-server", username: "Gebruikersnaam", usernamePlaceholder: "Vul je gebruikersnaam in", password: "Wachtwoord", passwordPlaceholder: "Vul je wachtwoord in", showPassword: "Wachtwoord tonen", hidePassword: "Wachtwoord verbergen", loginLoading: "Bezig met inloggen…", loginAction: "Bibliotheek openen", loginAccountNotice: "Accounts worden beheerd door je Jellyfin-beheerder.", loginCredentialsPrivate: "Je inloggegevens blijven privé", loginFeatureMovies: "Films en series", loginFeatureLibrary: "Jouw bibliotheek", loginFeaturePrivate: "Privétoegang", poweredByJellyfin: "Aangedreven door Jellyfin",
    searchPlaceholder: "Titels, personen, genres", search: "Zoeken", accountMenu: "Accountmenu openen", resume: "Verder kijken", favorites: "Favorieten", settings: "Spelerinstellingen",
    siteAdmin: "Websitebeheer", musicHub: "Muziekhub", clips: "Muziekclips", genres: "Genres verkennen", distribution: "Cast", security: "Beveiliging", news: "Nieuws", about: "Over JFLX",
    interface: "Interface", language: "Taal", tvMode: "TV-modus", compact: "Compacte modus", accent: "Accentkleur", logout: "Afmelden", french: "Français", german: "Deutsch", dutch: "Nederlands", english: "English", russian: "Русский",
    securityTitle: "Beveiligingscontrole", securityDescription: "Servercontroles van het netwerkadres en deze sessie.", ipAddress: "Publiek IP-adres", country: "Gedetecteerd land", risk: "Beveiligingssignalen", blocked: "Dit adres is geblokkeerd", clear: "Geen actieve blokkering", deviceSignal: "Lokale apparaataanpassing", deviceDetail: "De browser past animaties aan de prestaties aan. Deze informatie wordt niet verzonden of opgeslagen.",
    queueTitle: "Wachtrij", queueDescription: "Toegang wordt verleend op volgorde van aankomst.", queuePosition: "Uw positie", queueAhead: "bezoeker(s) voor u", queueAdmitted: "Uw toegang is klaar", queueWait: "De pagina wordt automatisch bijgewerkt.", queueDisabled: "De wachtrij is niet ingeschakeld.", queueRetry: "Wachtrij vernieuwen", unavailableTitle: "Service tijdelijk niet beschikbaar", unavailableDescription: "Deze pagina is momenteel niet beschikbaar. Probeer het later opnieuw of ga terug naar de startpagina.", backHome: "Terug naar startpagina",
    updateTitle: "Er is een nieuwe versie beschikbaar", updateDescription: "Laad JFLX opnieuw voor de nieuwste verbeteringen.", updateAction: "Nu opnieuw laden", close: "Sluiten",
    securityConfigured: "Server-side gecontroleerd", captchaUnavailable: "CAPTCHA-verificatie is niet ingesteld. De limieten voor pogingen blijven actief.", countryUnknown: "Land niet bepaald", languageMismatchTitle: "Taal aanpassen aan uw regio?", languageMismatchDescription: "De interfacetaal komt niet overeen met de gedetecteerde regio. Wilt u overschakelen naar de aanbevolen taal?", languageMismatchSwitch: "Taal wijzigen", languageMismatchStay: "Deze taal behouden",
  },
  en: {
    home: "Home", tv: "TV Hub", films: "Movies", series: "Series", guide: "TV Guide", collections: "Collections", music: "Music", cast: "Cast",
    loginHero: "Your library. Your moment.", loginDescription: "Movies, series, and live TV: enjoy your private media library and pick up right where you left off.", loginEyebrow: "Your Jellyfin space", loginPersonal: "Your personal space", loginWelcome: "Welcome back.", loginIntro: "Sign in to access your library.", loginServerReady: "Library available", loginServerDown: "Server temporarily unavailable", loginServerChecking: "Connecting to your library…", loginSecureServer: "Secure connection to your Jellyfin server", username: "Username", usernamePlaceholder: "Enter your username", password: "Password", passwordPlaceholder: "Enter your password", showPassword: "Show password", hidePassword: "Hide password", loginLoading: "Signing in…", loginAction: "Open my library", loginAccountNotice: "Accounts are managed by your Jellyfin administrator.", loginCredentialsPrivate: "Your credentials stay private", loginFeatureMovies: "Movies and series", loginFeatureLibrary: "Your library", loginFeaturePrivate: "Private access", poweredByJellyfin: "Powered by Jellyfin",
    searchPlaceholder: "Titles, people, genres", search: "Search", accountMenu: "Open account menu", resume: "Continue watching", favorites: "Favorites", settings: "Player settings",
    siteAdmin: "Site administration", musicHub: "Music Hub", clips: "Music videos", genres: "Explore genres", distribution: "Cast", security: "Security", news: "What's new", about: "About JFLX",
    interface: "Interface", language: "Language", tvMode: "TV mode", compact: "Compact mode", accent: "Accent color", logout: "Sign out", french: "Français", german: "Deutsch", dutch: "Nederlands", english: "English", russian: "Русский",
    securityTitle: "Security check", securityDescription: "Server-side checks of the network address and this session.", ipAddress: "Public IP address", country: "Detected country", risk: "Security signals", blocked: "This address is blocked", clear: "No active block", deviceSignal: "Local device adaptation", deviceDetail: "Your browser adjusts animations to its capabilities. This information is not sent or stored.",
    queueTitle: "Waiting room", queueDescription: "Access is granted in arrival order.", queuePosition: "Your position", queueAhead: "visitor(s) ahead", queueAdmitted: "Your access is ready", queueWait: "This page updates automatically.", queueDisabled: "The waiting room is not enabled.", queueRetry: "Refresh queue", unavailableTitle: "Service temporarily unavailable", unavailableDescription: "This page is unavailable right now. Please try again later or return home.", backHome: "Back home",
    updateTitle: "A new version is available", updateDescription: "Reload JFLX to get the latest improvements.", updateAction: "Reload now", close: "Close",
    securityConfigured: "Checked on the server", captchaUnavailable: "CAPTCHA verification is not configured. Attempt limits remain active.", countryUnknown: "Country not determined", languageMismatchTitle: "Match your region’s language?", languageMismatchDescription: "The interface language differs from your detected region. Would you like to switch to the recommended language?", languageMismatchSwitch: "Change language", languageMismatchStay: "Keep this language",
  },
  ru: {
    home: "Главная", tv: "ТВ-раздел", films: "Фильмы", series: "Сериалы", guide: "ТВ-программа", collections: "Коллекции", music: "Музыка", cast: "Трансляция",
    loginHero: "Ваша библиотека. Ваш момент.", loginDescription: "Фильмы, сериалы и прямой эфир: смотрите свою личную медиатеку и продолжайте с того места, где остановились.", loginEyebrow: "Ваше пространство Jellyfin", loginPersonal: "Личный кабинет", loginWelcome: "С возвращением.", loginIntro: "Войдите, чтобы открыть медиатеку.", loginServerReady: "Медиатека доступна", loginServerDown: "Сервер временно недоступен", loginServerChecking: "Подключение к медиатеке…", loginSecureServer: "Защищённое подключение к серверу Jellyfin", username: "Имя пользователя", usernamePlaceholder: "Введите имя пользователя", password: "Пароль", passwordPlaceholder: "Введите пароль", showPassword: "Показать пароль", hidePassword: "Скрыть пароль", loginLoading: "Выполняется вход…", loginAction: "Открыть медиатеку", loginAccountNotice: "Создание учётных записей управляется администратором Jellyfin.", loginCredentialsPrivate: "Ваши данные остаются конфиденциальными", loginFeatureMovies: "Фильмы и сериалы", loginFeatureLibrary: "Ваша медиатека", loginFeaturePrivate: "Приватный доступ", poweredByJellyfin: "Работает на Jellyfin",
    searchPlaceholder: "Названия, люди, жанры", search: "Поиск", accountMenu: "Открыть меню аккаунта", resume: "Продолжить просмотр", favorites: "Избранное", settings: "Настройки плеера",
    siteAdmin: "Администрирование сайта", musicHub: "Музыкальный раздел", clips: "Музыкальные видео", genres: "Обзор жанров", distribution: "Актёры", security: "Безопасность", news: "Новости", about: "О JFLX",
    interface: "Интерфейс", language: "Язык", tvMode: "Режим ТВ", compact: "Компактный режим", accent: "Цвет акцента", logout: "Выйти", french: "Français", german: "Deutsch", dutch: "Nederlands", english: "English", russian: "Русский",
    securityTitle: "Проверка безопасности", securityDescription: "Проверка сетевого адреса и этой сессии на сервере.", ipAddress: "Публичный IP-адрес", country: "Определённая страна", risk: "Сигналы безопасности", blocked: "Этот адрес заблокирован", clear: "Активных блокировок нет", deviceSignal: "Локальная адаптация устройства", deviceDetail: "Браузер адаптирует анимацию к возможностям устройства. Эти данные не отправляются и не сохраняются.",
    queueTitle: "Очередь ожидания", queueDescription: "Доступ предоставляется в порядке очереди.", queuePosition: "Ваша позиция", queueAhead: "посетитель(ей) впереди", queueAdmitted: "Доступ готов", queueWait: "Страница обновляется автоматически.", queueDisabled: "Очередь ожидания не включена.", queueRetry: "Обновить очередь", unavailableTitle: "Сервис временно недоступен", unavailableDescription: "Эта страница сейчас недоступна. Попробуйте позже или вернитесь на главную.", backHome: "На главную",
    updateTitle: "Доступна новая версия", updateDescription: "Перезагрузите JFLX, чтобы получить последние улучшения.", updateAction: "Перезагрузить", close: "Закрыть",
    securityConfigured: "Проверено на сервере", captchaUnavailable: "Проверка CAPTCHA не настроена. Ограничения попыток продолжают действовать.", countryUnknown: "Страна не определена", languageMismatchTitle: "Выбрать язык региона?", languageMismatchDescription: "Язык интерфейса отличается от определённого региона. Переключиться на рекомендуемый язык?", languageMismatchSwitch: "Сменить язык", languageMismatchStay: "Оставить этот язык",
  },
} as const

export type MessageKey = keyof typeof messages.fr

export function translate(language: LocaleLanguage, key: MessageKey): string {
  return messages[language][key]
}

export function isLocaleRegion(value: unknown): value is LocaleRegion {
  return typeof value === "string" && LOCALE_REGIONS.includes(value as LocaleRegion)
}

export function isLocaleLanguage(value: unknown): value is LocaleLanguage {
  return typeof value === "string" && LOCALE_LANGUAGES.includes(value as LocaleLanguage)
}

export function regionForCountry(countryCode: string | null | undefined): LocaleRegion {
  if (countryCode === "BE") return "be"
  if (countryCode === "DE") return "de"
  return "fr"
}

export function defaultLanguageForRegion(region: LocaleRegion): LocaleLanguage {
  return region === "de" ? "de" : "fr"
}

export function getCountryLabel(countryCode: string | null): string | null {
  if (!countryCode) return null
  const labels: Record<string, string> = { BE: "Belgique", DE: "Allemagne", FR: "France" }
  return labels[countryCode] ?? countryCode
}
