/**
 * Site-wide configuration derived from build-time environment variables.
 *
 * SEO-05 / SEO-06 / SEO-09 / SEO-24: every canonical, Open Graph URL, sitemap
 * entry, robots directive and redirect target is derived from ONE source of
 * truth instead of the Vercel preview host that used to be hard-coded.
 *
 *   VITE_SITE_URL        Absolute origin of this deployment, e.g. https://artchitectourstravel.com
 *                        (defaults to the preview host so previews keep working).
 *   VITE_SEO_INDEXABLE   "true" ONLY on the final production domain. Anything else
 *                        emits <meta name="robots" content="noindex,nofollow">, an
 *                        X-Robots-Tag header and a disallow-all robots.txt.
 *   VITE_TOURS_SITE_URL  Origin of the sibling tours website (legal note, privacy, tours).
 *   VITE_LEGACY_UPLOADS_ORIGIN  Where the old WordPress media library stays reachable after
 *                        artchitectourstravel.com points to this site (e.g. https://old.artchitectourstravel.com).
 *                        Most trip images are hot-linked from /wp-content/uploads/ on the old domain.
 */

const PREVIEW_ORIGIN = "https://artchitectours-grid-journey.vercel.app";

function readEnv(name: string): string | undefined {
  const value = (import.meta.env as Record<string, string | undefined>)[name];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

export const SITE_URL: string = (readEnv("VITE_SITE_URL") ?? PREVIEW_ORIGIN).replace(/\/+$/, "");

/** True only when the build is meant to be crawled and indexed (final domain). */
export const IS_INDEXABLE: boolean = readEnv("VITE_SEO_INDEXABLE") === "true";

export const SITE_NAME = "Artchitectours";

export const TOURS_SITE_URL: string = (
  readEnv("VITE_TOURS_SITE_URL") ?? "https://architectural-canvas-three.vercel.app"
).replace(/\/+$/, "");

/** Origin that still serves the old /wp-content/uploads/ files (unset = no redirect). */
export const LEGACY_UPLOADS_ORIGIN: string | undefined = readEnv(
  "VITE_LEGACY_UPLOADS_ORIGIN",
)?.replace(/\/+$/, "");

/**
 * Language versions (client feedback 25/11 #2.17). Each language of the trips site
 * is its own deployment (VITE_SITE_LANG); the header switcher and the hreflang
 * alternates link to the same path on the sibling deployment.
 *
 *   VITE_SITE_URL_EN / VITE_SITE_URL_ES / VITE_SITE_URL_FR   origin of each language.
 *
 * This deployment's own language falls back to VITE_SITE_URL; the others to the
 * current Vercel previews.
 */
export type SiteLanguageCode = "en" | "es" | "fr";

export const SITE_LANGUAGES: ReadonlyArray<{
  code: SiteLanguageCode;
  /** Short label shown in the switcher. */
  short: string;
  /** Language name in that language (accessible label). */
  name: string;
  /** BCP-47 tag for hreflang / lang attributes. */
  hreflang: string;
  ogLocale: string;
}> = [
  { code: "en", short: "EN", name: "English", hreflang: "en", ogLocale: "en_GB" },
  { code: "es", short: "ES", name: "Español", hreflang: "es", ogLocale: "es_ES" },
  { code: "fr", short: "FR", name: "Français", hreflang: "fr", ogLocale: "fr_FR" },
];

const DEFAULT_LANGUAGE_ORIGINS: Record<SiteLanguageCode, string> = {
  en: PREVIEW_ORIGIN,
  es: "https://att-spanish.vercel.app",
  fr: "https://att-french.vercel.app",
};

const LANGUAGE_ORIGIN_ENV: Record<SiteLanguageCode, string | undefined> = {
  en: readEnv("VITE_SITE_URL_EN"),
  es: readEnv("VITE_SITE_URL_ES"),
  fr: readEnv("VITE_SITE_URL_FR"),
};

/** Origin (no trailing slash) serving `lang`; `currentLang` is this deployment's language. */
export function languageOrigin(lang: SiteLanguageCode, currentLang: SiteLanguageCode): string {
  const explicit = LANGUAGE_ORIGIN_ENV[lang];
  const own = lang === currentLang ? readEnv("VITE_SITE_URL") : undefined;
  return (explicit ?? own ?? DEFAULT_LANGUAGE_ORIGINS[lang]).replace(/\/+$/, "");
}

/** Absolute URL of `pathWithQuery` (site-relative, "/trips?x=1") on the `lang` deployment. */
export function languageUrl(
  lang: SiteLanguageCode,
  currentLang: SiteLanguageCode,
  pathWithQuery: string,
): string {
  const path = pathWithQuery.startsWith("/") ? pathWithQuery : `/${pathWithQuery}`;
  return `${languageOrigin(lang, currentLang)}${path}`;
}

/** Legal note / privacy information (this site's own /legal-note page). */
export const LEGAL_NOTE_URL = "/legal-note";

export const ORGANIZATION = {
  name: "Artchitectours",
  // legalName deliberately omitted: the tours site states "Artchitectours Travel S.L."
  // while the CMS privacy text names "Arquitectura Lúdica S.L." — to be confirmed.
  email: "info@artchitectours.com",
  telephone: "+34 935 196 690",
  address: {
    streetAddress: "C/ Trafalgar 10, 2º Piso 2C",
    postalCode: "08010",
    addressLocality: "Barcelona",
    addressCountry: "ES",
  },
  sameAs: [
    "https://www.facebook.com/artchitectourstravel",
    "https://www.instagram.com/artchitectours/",
    "https://www.youtube.com/user/artchitectoursEsp",
  ],
} as const;

/** Default social-sharing image (real brand photo, 1200×630, served from /public). */
export const DEFAULT_OG_IMAGE_PATH = "/og/artchitectours-trips.jpg";

/** Build an absolute URL on the canonical origin from a site-relative path. */
export function absoluteUrl(path: string): string {
  if (!path) return `${SITE_URL}/`;
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_URL}${normalized}`;
}

/** Absolute URL for crawlers/social cards; data: URIs are dropped. */
export function absoluteAssetUrl(src: string | null | undefined): string | undefined {
  if (!src) return undefined;
  const value = src.trim();
  if (!value || value.startsWith("data:")) return undefined;
  if (value.startsWith("//")) return `https:${value}`;
  // SEO Phase 1: social images always over https (uploads were stored as
  // http://<api host>/uploads/… — the API host serves https too).
  if (/^http:\/\//i.test(value) && !/^http:\/\/(localhost|127\.0\.0\.1)(:|\/)/i.test(value)) {
    return `https://${value.slice("http://".length)}`;
  }
  if (/^https?:\/\//i.test(value)) return value;
  return absoluteUrl(value);
}

/**
 * SEO Phase 1 safeguard: only the configured production origin may be
 * indexed. Any other host serving this build (the *.vercel.app alias, a
 * preview, a staging domain) answers noindex + a disallow-all robots.txt even
 * when VITE_SEO_INDEXABLE is on.
 */
export function isIndexableHost(host: string | null | undefined): boolean {
  if (!IS_INDEXABLE) return false;
  const own = (() => {
    try {
      return new URL(SITE_URL).host.toLowerCase();
    } catch {
      return "";
    }
  })();
  return Boolean(own) && (host || "").trim().toLowerCase() === own;
}
