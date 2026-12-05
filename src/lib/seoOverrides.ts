/**
 * Per-page SEO overrides from the CMS (client feedback 05/12 #16, contract C5).
 *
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
  image?: string;
  keywords?: string;
  noindex?: boolean;
};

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
    const override: SeoOverride = {
      title: clean(sec.title),
      description: clean(sec.subtitle),
      image: image ? fixImage(image) : undefined,
      keywords: clean(sec.body),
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
