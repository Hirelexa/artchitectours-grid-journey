/**
 * Per-page SEO overrides.
 *
 * SEO Management Phase 1: Admin → SEO stores them in the backend table
 * `seo_pages`, read through `GET /public/seo/pages?site=trips&locale=…`
 * (published rows only): title, description, canonical, robots index / follow,
 * Open Graph title / description / image, social card type, sitemap inclusion.
 * Keywords are editorial only — never printed. `parseSeoPages` reads that
 * payload. Until the backend is deployed the older store below is read
 * (`parseSeoOverrides`).
 *
 * Older store (client feedback 05/12 #16, contract C5):
 * Admin → SEO stores them in the we_travel CMS page `seo`, one section per site
 * path: `section_key = "path:" + path` (e.g. `path:/`, `path:/trips`,
 * `path:/pages/my-page`, `path:/trips/<slug>`). Per language: `title` = meta
 * title (used as-is), `subtitle` = meta description, `image_url` = social
 * image, `body` = keywords; language-independent `media_json` =
 * `{"noindex": true|false}`. An empty field keeps the page's built-in value.
 *
 * The root route loader fetches them server-side (cached per language) and the
 * root `head()` — which TanStack runs before every child route's head, on the
 * server and on hydration — installs them here, so `buildHead()` (lib/seo)
 * applies them to whatever path a route passes. One deployment serves one
 * language and the overrides are the same for every visitor, so a module-level
 * store is safe on the server too.
 *
 * No imports from lib/api: lib/seo depends on this module.
 */

export type SeoOverride = {
  title?: string;
  description?: string;
  /** Social share image (Open Graph / Twitter). */
  image?: string;
  /** Absolute canonical URL; empty = this page's own URL. */
  canonical?: string;
  /** false = noindex (and out of the sitemap). */
  noindex?: boolean;
  /** true = nofollow. */
  nofollow?: boolean;
  ogTitle?: string;
  ogDescription?: string;
  twitterCard?: "summary" | "summary_large_image";
  /** false = left out of the sitemap even when indexable. */
  sitemapInclude?: boolean;
  /** ISO date of the last SEO edit (sitemap lastmod for pages without their own). */
  updatedAt?: string;
};

/** One page of `GET /public/seo/pages` (camelCase, published rows only). */
export type SeoPagePayload = {
  title?: string | null;
  description?: string | null;
  canonical?: string | null;
  robotsIndex?: boolean | null;
  robotsFollow?: boolean | null;
  ogTitle?: string | null;
  ogDescription?: string | null;
  ogImage?: string | null;
  twitterCard?: string | null;
  sitemapInclude?: boolean | null;
  updatedAt?: string | null;
};

/** `GET /public/seo/pages` → the path → override map. */
export function parseSeoPages(
  pages: Record<string, SeoPagePayload> | null | undefined,
  fixImage: (url: string) => string = (url) => url,
): SeoOverrideMap {
  const map: SeoOverrideMap = {};
  for (const [rawPath, p] of Object.entries(pages ?? {})) {
    if (!p || typeof p !== "object") continue;
    const image = clean(p.ogImage);
    const canonical = clean(p.canonical);
    const override: SeoOverride = {
      title: clean(p.title),
      description: clean(p.description),
      image: image ? fixImage(image) : undefined,
      canonical: canonical && /^https?:\/\//i.test(canonical) ? canonical : undefined,
      noindex: p.robotsIndex === false || undefined,
      nofollow: p.robotsFollow === false || undefined,
      ogTitle: clean(p.ogTitle),
      ogDescription: clean(p.ogDescription),
      twitterCard:
        p.twitterCard === "summary" || p.twitterCard === "summary_large_image"
          ? p.twitterCard
          : undefined,
      sitemapInclude: p.sitemapInclude === false ? false : undefined,
      updatedAt: clean(p.updatedAt),
    };
    const entries = Object.entries(override).filter(([, v]) => v !== undefined);
    if (entries.length) map[normaliseSeoPath(rawPath)] = Object.fromEntries(entries) as SeoOverride;
  }
  return map;
}

export type SeoOverrideMap = Record<string, SeoOverride>;

/** The minimal CMS page shape this parser needs (CmsPage from lib/api fits). */
export type SeoCmsPageLike = {
  sections?: Array<{
    sectionKey: string;
    title?: string | null;
    subtitle?: string | null;
    body?: string | null;
    imageUrl?: string | null;
    mediaJson?: string | null;
  }> | null;
};

export const SEO_SECTION_PREFIX = "path:";

/**
 * Site path → lookup key: no query / hash, decoded, lower case, no trailing
 * slash, always a leading slash ("/Trips/?x=1" → "/trips").
 */
export function normaliseSeoPath(path: string | null | undefined): string {
  let p = (path || "/").trim().split(/[?#]/)[0] || "/";
  // Absolute URLs (an admin pasting the full address) → their path.
  const abs = p.match(/^https?:\/\/[^/]+(\/.*)?$/i);
  if (abs) p = abs[1] || "/";
  try {
    p = decodeURIComponent(p);
  } catch {
    /* keep raw */
  }
  p = p.toLowerCase().replace(/\/{2,}/g, "/");
  if (!p.startsWith("/")) p = `/${p}`;
  return p.length > 1 ? p.replace(/\/+$/, "") || "/" : p;
}

function clean(value: string | null | undefined): string | undefined {
  const v = (value ?? "").replace(/\s+/g, " ").trim();
  return v || undefined;
}

function readNoindex(mediaJson: string | null | undefined): boolean {
  if (!mediaJson) return false;
  try {
    const parsed = JSON.parse(mediaJson) as { noindex?: unknown } | null;
    return parsed?.noindex === true || parsed?.noindex === "true";
  } catch {
    return false;
  }
}

/** Build the path → override map from the CMS `seo` page (any language). */
export function parseSeoOverrides(
  page: SeoCmsPageLike | null | undefined,
  fixImage: (url: string) => string = (url) => url,
): SeoOverrideMap {
  const map: SeoOverrideMap = {};
  for (const sec of page?.sections ?? []) {
    if (!sec?.sectionKey?.startsWith(SEO_SECTION_PREFIX)) continue;
    const key = normaliseSeoPath(sec.sectionKey.slice(SEO_SECTION_PREFIX.length));
    const image = clean(sec.imageUrl);
    // `body` held keywords: editorial only since SEO Phase 1 — not read.
    const override: SeoOverride = {
      title: clean(sec.title),
      description: clean(sec.subtitle),
      image: image ? fixImage(image) : undefined,
      noindex: readNoindex(sec.mediaJson) || undefined,
    };
    // Drop empty fields; skip sections that override nothing.
    const entries = Object.entries(override).filter(([, v]) => v !== undefined);
    if (entries.length) map[key] = Object.fromEntries(entries) as SeoOverride;
  }
  return map;
}

let current: SeoOverrideMap = {};

/** Installed by the root route's head() from its loader data. */
export function setSeoOverrides(map: SeoOverrideMap | null | undefined): void {
  current = map && typeof map === "object" ? map : {};
}

export function getSeoOverride(path: string | null | undefined): SeoOverride | undefined {
  return current[normaliseSeoPath(path)];
}
