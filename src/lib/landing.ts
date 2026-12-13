/**
 * SEO Management Phase 2 — city and country landing pages of the Trips site
 * (Admin → SEO → City / Country Landing Pages; backend app/seo_landing.py).
 *
 *   /destinations/<country>/<city>   city page (a city of Admin → Destinations)
 *   /destinations/<country>          country page (when it is not a region hub)
 *
 * Each language has its own slugs, H1, introduction and breadcrumb label; the
 * <head> metadata is the page's Admin → SEO row (lib/seoOverrides.ts), the
 * hero image's alt text comes from Admin → SEO → Media. Only published pages ×
 * published languages are served by the API.
 */
import type { Crumb, JsonLd } from "./seo";

export type LandingPage = {
  id: string;
  pageType: "city" | "country";
  path: string;
  locale: string;
  country: string;
  countrySlug: string;
  citySlug: string | null;
  city: { slug: string | null; name: string } | null;
  h1: string;
  intro: string;
  breadcrumbLabel: string;
  heroImage: string | null;
  heroAlt: string | null;
  schemaTypes: string[];
  /** Published language → path of the same page in that language. */
  alternates: Record<string, string>;
  /** Trips of the city / country (destination link), in the API's order. */
  tripSlugs: string[];
  updatedAt: string | null;
};

type Raw = Record<string, unknown>;

const str = (v: unknown): string => (typeof v === "string" ? v : "");

/** API payload (snake_case) → LandingPage; null when unusable. */
export function parseLandingPage(
  raw: unknown,
  fixImage?: (url: string) => string,
): LandingPage | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Raw;
  const path = str(r.path);
  const h1 = str(r.h1).trim();
  if (!path.startsWith("/destinations/") || !h1) return null;
  const city = r.city && typeof r.city === "object" ? (r.city as Raw) : null;
  const hero = str(r.hero_image).trim();
  const alternates: Record<string, string> = {};
  if (r.alternates && typeof r.alternates === "object") {
    for (const [lang, p] of Object.entries(r.alternates as Raw)) {
      if (typeof p === "string" && p.startsWith("/")) alternates[lang.toLowerCase()] = p;
    }
  }
  return {
    id: str(r.id),
    pageType: r.page_type === "country" ? "country" : "city",
    path,
    locale: str(r.locale) || "en",
    country: str(r.country),
    countrySlug: str(r.country_slug),
    citySlug: str(r.city_slug) || null,
    city: city ? { slug: str(city.slug) || null, name: str(city.name) } : null,
    h1,
    intro: str(r.intro),
    breadcrumbLabel: str(r.breadcrumb_label) || h1,
    heroImage: hero ? (fixImage ? fixImage(hero) : hero) : null,
    heroAlt: str(r.hero_alt).trim() || null,
    schemaTypes: Array.isArray(r.schema_types) ? r.schema_types.map(String) : [],
    alternates,
    tripSlugs: Array.isArray(r.trip_slugs) ? r.trip_slugs.map(String) : [],
    updatedAt: str(r.updated_at) || null,
  };
}

/** Plain text of the introduction (meta description fallback). */
export function landingPlainIntro(page: Pick<LandingPage, "intro">): string {
  return page.intro
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Breadcrumb trail: Destinations › <country page, when published> › <city>.
 * `countryPath` is the country landing page of the same language, if any.
 */
export function landingCrumbs(
  page: LandingPage,
  destinationsLabel: string,
  country?: { path: string; name: string } | null,
): Crumb[] {
  const crumbs: Crumb[] = [{ name: destinationsLabel, path: "/destinations" }];
  if (page.pageType === "city" && country) crumbs.push({ name: country.name, path: country.path });
  crumbs.push({ name: page.breadcrumbLabel, path: page.path });
  return crumbs;
}

/**
 * The structured data chosen in Admin (schema types) that the page can back
 * with its visible content: TouristDestination for a city. WebPage is added by
 * buildHead, BreadcrumbList and ItemList by the route.
 */
export function landingJsonLd(page: LandingPage, url: string, image?: string): JsonLd[] {
  const nodes: JsonLd[] = [];
  if (page.pageType === "city" && page.schemaTypes.includes("TouristDestination")) {
    nodes.push({
      "@type": "TouristDestination",
      "@id": `${url}#destination`,
      name: page.city?.name || page.breadcrumbLabel,
      url,
      ...(image ? { image } : {}),
      containedInPlace: { "@type": "Country", name: page.country },
    });
  }
  return nodes;
}

/** Name comparison ignoring case and accents ("Málaga" = "malaga"). */
function sameName(a: string | null | undefined, b: string | null | undefined): boolean {
  const norm = (v: string | null | undefined) =>
    String(v ?? "")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .trim();
  return Boolean(norm(a)) && norm(a) === norm(b);
}

/**
 * The trips shown on a landing page: the API's list (trips linked to the city
 * or country in Admin → Destinations) intersected with the trips this site
 * shows, in the API's order. Older API without the list: matched by name.
 */
export function landingTrips<T extends { slug: string; city?: string; country: string }>(
  page: Pick<LandingPage, "pageType" | "tripSlugs" | "city" | "country">,
  trips: readonly T[],
): T[] {
  const bySlug = new Map<string, T>();
  for (const trip of trips) if (trip.slug && !bySlug.has(trip.slug)) bySlug.set(trip.slug, trip);
  if (page.tripSlugs.length) {
    return page.tripSlugs.map((s) => bySlug.get(s)).filter((t): t is T => Boolean(t));
  }
  return [...bySlug.values()].filter((trip) =>
    page.pageType === "city"
      ? sameName(trip.city, page.city?.name)
      : sameName(trip.country, page.country),
  );
}
