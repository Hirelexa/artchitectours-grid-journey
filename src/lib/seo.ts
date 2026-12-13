/**
 * Central builder for <head> metadata used by every route's `head()` option.
 *
 *  - SEO-05  robots noindex for non-indexable deployments and private pages
 *  - SEO-22  JSON-LD (TravelAgency, WebSite, BreadcrumbList, TouristTrip, ItemList)
 *  - SEO-24  page-specific Open Graph / Twitter cards with absolute image URLs
 *  - canonical URLs on the configured production origin (not the preview host)
 */
import {
  absoluteAssetUrl,
  absoluteUrl,
  DEFAULT_OG_IMAGE_PATH,
  IS_INDEXABLE,
  languageUrl,
  ORGANIZATION,
  SITE_LANGUAGES,
  SITE_NAME,
  SITE_URL,
} from "./site";
import { getSiteLang, t } from "./i18n";
import { getSeoOverride } from "./seoOverrides";

export { SITE_URL } from "./site";

export type JsonLd = Record<string, unknown>;

export interface SeoInput {
  /** Page title without the brand suffix (appended unless `rawTitle`). */
  title: string;
  rawTitle?: boolean;
  description?: string;
  /** Site-relative canonical path, optionally with a meaningful query (e.g. ?service=). */
  path: string;
  image?: string | null;
  imageAlt?: string;
  type?: "website" | "article";
  /** Force noindex (login, booking, 404, thin utility pages). */
  noindex?: boolean;
  jsonLd?: JsonLd | JsonLd[];
  /**
   * Path whose Admin → SEO override applies (client 05/12 #16). Defaults to
   * `path`; `false` = never apply one. Pages with a forced `noindex` (login,
   * booking, 404, previews) never take overrides.
   */
  overridePath?: string | false;
}

type Tag = Record<string, string>;

/** Collapse whitespace and cut at a word boundary — never mid-word, no dangling "al.". */
export function clampText(text: string | undefined | null, max = 158): string | undefined {
  if (!text) return undefined;
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return undefined;
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > max / 2 ? lastSpace : cut.length).replace(/[\s,;:.–—-]+$/, "")}…`;
}

export function canonicalUrl(path: string): string {
  const [pathname, query] = path.split("?");
  const clean = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
  return `${SITE_URL}${clean === "/" ? "/" : clean}${query ? `?${query}` : ""}`;
}

/** Serialise JSON-LD safely for inline <script> (prevents </script> break-outs). */
export function serializeJsonLd(data: JsonLd | JsonLd[]): string {
  return JSON.stringify(data).replace(/</g, "\\u003c").replace(/-->/g, "--\\u003e");
}

export function buildHead(input: SeoInput) {
  // Admin → SEO (seo_pages, SEO Management Phase 1): a non-empty field
  // replaces the built-in value; the title is used exactly as typed.
  const override =
    input.noindex || input.overridePath === false
      ? undefined
      : getSeoOverride(input.overridePath ?? input.path);
  const canonical = override?.canonical ?? canonicalUrl(input.path);
  const title = override?.title ?? (input.rawTitle ? input.title : `${input.title} | ${SITE_NAME}`);
  const description = override?.description
    ? clampText(override.description, 320)
    : clampText(input.description);
  const ogTitle = override?.ogTitle ?? title;
  const ogDescription = override?.ogDescription
    ? clampText(override.ogDescription, 320)
    : description;
  const image =
    absoluteAssetUrl(override?.image ?? input.image ?? undefined) ??
    absoluteUrl(DEFAULT_OG_IMAGE_PATH);
  const forcedNoindex = Boolean(input.noindex) || Boolean(override?.noindex);
  const noindex = forcedNoindex || !IS_INDEXABLE;
  const nofollow = !IS_INDEXABLE || Boolean(override?.nofollow);

  // No <meta name="keywords">: ignored by search engines (keywords are
  // editorial only in Admin → SEO).
  const meta: Tag[] = [
    { title },
    ...(description ? [{ name: "description", content: description }] : []),
    { name: "robots", content: robotsContent(noindex, nofollow) },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:type", content: input.type ?? "website" },
    { property: "og:title", content: ogTitle },
    ...(ogDescription ? [{ property: "og:description", content: ogDescription }] : []),
    { property: "og:url", content: canonical },
    { property: "og:image", content: image },
    ...(input.imageAlt ? [{ property: "og:image:alt", content: input.imageAlt }] : []),
    ...ogLocaleMeta(),
    { name: "twitter:card", content: override?.twitterCard ?? "summary_large_image" },
    { name: "twitter:title", content: ogTitle },
    ...(ogDescription ? [{ name: "twitter:description", content: ogDescription }] : []),
    { name: "twitter:image", content: image },
  ];

  // A noindexed page must not advertise a canonical (mixed signals); indexable
  // pages always get an absolute canonical (self-referencing unless the admin
  // set another one).
  const links: Tag[] = forcedNoindex ? [] : [{ rel: "canonical", href: canonical }];

  const scripts: Array<{ type: string; children: string }> = [];
  // Not for the site-wide defaults of the root layout (overridePath false).
  const jsonLd =
    forcedNoindex || input.overridePath === false
      ? input.jsonLd
      : withWebPage(input.jsonLd, { url: canonical, name: title, description });
  if (jsonLd) {
    scripts.push({ type: "application/ld+json", children: serializeJsonLd(jsonLd) });
  }
  return { meta, links, scripts };
}

export function robotsContent(noindex: boolean, nofollow: boolean): string {
  if (noindex) return nofollow ? "noindex, nofollow" : "noindex, follow";
  return `index, ${nofollow ? "nofollow" : "follow"}, max-image-preview:large`;
}

/**
 * SEO Phase 1: every indexable page describes itself as a WebPage (the visible
 * title / description, part of the WebSite). Added to the page's own graph.
 */
export function withWebPage(
  jsonLd: JsonLd | JsonLd[] | undefined,
  page: { url: string; name: string; description?: string },
): JsonLd | JsonLd[] | undefined {
  const node: JsonLd = {
    "@type": "WebPage",
    "@id": `${page.url}#webpage`,
    url: page.url,
    name: page.name,
    ...(page.description ? { description: page.description } : {}),
    inLanguage: getSiteLang(),
    isPartOf: { "@id": `${SITE_URL}/#website` },
  };
  if (!jsonLd) return graphJsonLd([node]);
  if (Array.isArray(jsonLd)) {
    return jsonLd.some((n) => n["@type"] === "WebPage") ? jsonLd : [...jsonLd, node];
  }
  if (Array.isArray(jsonLd["@graph"])) {
    const graph = jsonLd["@graph"] as JsonLd[];
    if (graph.some((n) => n["@type"] === "WebPage")) return jsonLd;
    return { ...jsonLd, "@graph": [...graph, node] };
  }
  if (jsonLd["@type"] === "WebPage") return jsonLd;
  const { "@context": _context, ...single } = jsonLd;
  return graphJsonLd([single, node]);
}

/**
 * og:locale of this deployment's language. (No og:locale:alternate: the router keeps
 * one meta tag per property, so a list of alternates would collapse to one.)
 */
function ogLocaleMeta(): Tag[] {
  const current = getSiteLang();
  const locale = SITE_LANGUAGES.find((l) => l.code === current)?.ogLocale ?? "en_GB";
  return [{ property: "og:locale", content: locale }];
}

/**
 * Reciprocal hreflang alternates for `path` (client 25/11 #2.17): the same path on
 * the English, Spanish and French deployments, English as x-default.
 */
export function hreflangLinks(path: string): Tag[] {
  const current = getSiteLang();
  const [pathname] = (path || "/").split(/[?#]/);
  const clean = pathname === "/" || !pathname ? "/" : pathname.replace(/\/+$/, "");
  return [
    ...SITE_LANGUAGES.map((l) => ({
      rel: "alternate",
      hrefLang: l.hreflang,
      href: languageUrl(l.code, current, clean),
    })),
    { rel: "alternate", hrefLang: "x-default", href: languageUrl("en", current, clean) },
  ];
}

/**
 * SEO Phase 2: hreflang alternates of a page whose path differs per language
 * (landing pages: /destinations/spain/barcelona ↔ /destinations/espana/barcelona).
 * Only the languages listed (= published) are linked; x-default = English.
 */
export function hreflangLinksFor(paths: Readonly<Record<string, string>>): Tag[] {
  const current = getSiteLang();
  const links: Tag[] = SITE_LANGUAGES.filter((l) => paths[l.code]).map((l) => ({
    rel: "alternate",
    hrefLang: l.hreflang,
    href: languageUrl(l.code, current, paths[l.code]),
  }));
  if (paths.en) {
    links.push({
      rel: "alternate",
      hrefLang: "x-default",
      href: languageUrl("en", current, paths.en),
    });
  }
  return links;
}

/** Head for pages that must never be indexed (login, booking flow, 404). */
export function privateHead(title: string, description?: string) {
  return buildHead({ title, description, path: "/", noindex: true });
}

// ---------------------------------------------------------------------------
// JSON-LD helpers — only facts visible on the page or published contact data.
// No ratings, invented offers or availability.
// ---------------------------------------------------------------------------

export function organizationJsonLd(): JsonLd {
  return {
    "@type": "TravelAgency",
    "@id": `${SITE_URL}/#organization`,
    name: ORGANIZATION.name,
    url: `${SITE_URL}/`,
    logo: absoluteUrl("/favicon-512x512.png"),
    image: absoluteUrl(DEFAULT_OG_IMAGE_PATH),
    description:
      "Travel agency specialised in architecture trips curated and guided by architects: scheduled group departures and tailor-made itineraries worldwide.",
    // Client feedback 02/12 §1.5: the email is shown anti-robot formatted, so it is
    // not published in plain text in every page's JSON-LD either.
    telephone: ORGANIZATION.telephone,
    address: { "@type": "PostalAddress", ...ORGANIZATION.address },
    sameAs: [...ORGANIZATION.sameAs],
  };
}

export function websiteJsonLd(): JsonLd {
  return {
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: `${SITE_URL}/`,
    name: SITE_NAME,
    inLanguage: getSiteLang(),
    publisher: { "@id": `${SITE_URL}/#organization` },
  };
}

export interface Crumb {
  name: string;
  path?: string;
}

export function breadcrumbJsonLd(crumbs: Crumb[]): JsonLd {
  const items = [{ name: t("nav.home", "Home"), path: "/" }, ...crumbs];
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      ...(crumb.path ? { item: canonicalUrl(crumb.path) } : {}),
    })),
  };
}

export function itemListJsonLd(name: string, items: Array<{ name: string; path: string }>): JsonLd {
  return {
    "@type": "ItemList",
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      url: canonicalUrl(item.path),
    })),
  };
}

export interface TripJsonLdInput {
  path: string;
  name: string;
  description?: string;
  image?: string;
  /** Visible itinerary day titles, in order. */
  itinerary?: string[];
  touristType?: string;
}

/**
 * TouristTrip for a trip page. Offers/prices are deliberately omitted: prices
 * are text from the CMS ("On request", "from 2.950 €") and availability changes
 * live, so publishing them as structured Offer data could become inaccurate.
 */
export function tripJsonLd(input: TripJsonLdInput): JsonLd {
  const url = canonicalUrl(input.path);
  return {
    "@type": "TouristTrip",
    "@id": `${url}#trip`,
    name: input.name,
    url,
    ...(input.description ? { description: input.description } : {}),
    ...(input.image ? { image: absoluteAssetUrl(input.image) } : {}),
    touristType: input.touristType ?? "Architecture and design travellers",
    provider: { "@id": `${SITE_URL}/#organization` },
    ...(input.itinerary?.length
      ? {
          itinerary: {
            "@type": "ItemList",
            itemListElement: input.itinerary.map((name, index) => ({
              "@type": "ListItem",
              position: index + 1,
              name,
            })),
          },
        }
      : {}),
  };
}

export function graphJsonLd(nodes: JsonLd[]): JsonLd {
  return { "@context": "https://schema.org", "@graph": nodes };
}
