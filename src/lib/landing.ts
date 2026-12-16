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

/**
 * SEO Phase 3: a content block of the page (Admin → SEO → landing page →
 * Blocks), resolved by the API for this language: visible, with its texts
 * and, for data blocks, its data. Rendered in order by LandingView.
 */
export type LandingBlockItem = {
  title?: string;
  subtitle?: string;
  body?: string;
  image?: string;
  imageAlt?: string | null;
  link?: string;
};
export type LandingBlock = {
  id: string;
  type: string;
  headingLevel: 2 | 3;
  layout: string;
  variant?: string;
  title?: string;
  subtitle?: string;
  body?: string;
  image?: string;
  imageAlt?: string | null;
  videoUrl?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  items: LandingBlockItem[];
  /** featured_tours: trip slugs, in order. */
  slugs: string[];
  /** upcoming_trips */
  departures: Array<{
    tripSlug: string;
    tripTitle: string;
    date: string;
    returnDate: string | null;
    availableSlots: number | null;
    bookingClosesOn: string | null;
  }>;
  /** related_destinations */
  pages: Array<{
    path: string;
    name: string;
    country?: string;
    image?: string | null;
    imageAlt?: string | null;
  }>;
  /** testimonials (verified reviews only) */
  reviews: Array<{
    body: string;
    author?: string | null;
    context?: string | null;
    rating?: number | null;
  }>;
};

function parseBlocks(raw: unknown, fixImage?: (url: string) => string): LandingBlock[] | null {
  if (!Array.isArray(raw)) return null;
  const img = (v: unknown) => {
    const u = str(v).trim();
    return u ? (fixImage ? fixImage(u) : u) : undefined;
  };
  const list = (v: unknown): Raw[] =>
    Array.isArray(v) ? v.filter((x): x is Raw => Boolean(x) && typeof x === "object") : [];
  return list(raw)
    .filter((b) => str(b.type))
    .map((b) => ({
      id: str(b.id),
      type: str(b.type),
      headingLevel: b.heading_level === 3 ? 3 : 2,
      layout: str(b.layout) || "default",
      variant: str(b.variant) || undefined,
      title: str(b.title) || undefined,
      subtitle: str(b.subtitle) || undefined,
      body: str(b.body) || undefined,
      image: img(b.image),
      imageAlt: str(b.image_alt) || null,
      videoUrl: str(b.video_url) || undefined,
      ctaLabel: str(b.cta_label) || undefined,
      ctaUrl: str(b.cta_url) || undefined,
      items: list(b.items).map((it) => ({
        title: str(it.title) || undefined,
        subtitle: str(it.subtitle) || undefined,
        body: str(it.body) || undefined,
        image: img(it.image),
        imageAlt: str(it.image_alt) || null,
        link: str(it.link) || undefined,
      })),
      slugs: Array.isArray(b.slugs) ? b.slugs.map(String) : [],
      departures: list(b.departures).map((d) => ({
        tripSlug: str(d.trip_slug),
        tripTitle: str(d.trip_title),
        date: str(d.date),
        returnDate: str(d.return_date) || null,
        availableSlots: typeof d.available_slots === "number" ? d.available_slots : null,
        bookingClosesOn: str(d.booking_closes_on) || null,
      })),
      pages: list(b.pages).map((p) => ({
        path: str(p.path),
        name: str(p.name),
        country: str(p.country) || undefined,
        image: img(p.image) ?? null,
        imageAlt: str(p.image_alt) || null,
      })),
      reviews: list(b.reviews)
        .filter((r) => str(r.body).trim())
        .map((r) => ({
          body: str(r.body),
          author: str(r.author) || null,
          context: str(r.context) || null,
          rating: typeof r.rating === "number" ? r.rating : null,
        })),
    }));
}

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
  /** Phase 3 blocks; null = older API (the Phase 2 layout is used). */
  blocks: LandingBlock[] | null;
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
    blocks: parseBlocks(r.blocks, fixImage),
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

/**
 * The blocks to render: the API's, or (older API without blocks) the Phase 2
 * layout expressed as blocks.
 */
export function blocksToRender(page: Pick<LandingPage, "blocks" | "tripSlugs">): LandingBlock[] {
  if (page.blocks) return page.blocks;
  const b = (type: string, extra: Partial<LandingBlock> = {}): LandingBlock => ({
    id: `fallback-${type}`,
    type,
    headingLevel: 2,
    layout: "default",
    items: [],
    slugs: [],
    departures: [],
    pages: [],
    reviews: [],
    ...extra,
  });
  return [
    b("breadcrumbs"),
    b("intro"),
    b("hero"),
    b("related_destinations"),
    b("featured_tours", { slugs: page.tripSlugs }),
  ];
}

/** FAQPage JSON-LD from the visible FAQ blocks (questions with an answer). */
export function faqJsonLd(blocks: LandingBlock[]): JsonLd | null {
  const qa = blocks
    .filter((b) => b.type === "faq")
    .flatMap((b) => b.items)
    .filter((it) => it.title && it.body);
  if (!qa.length) return null;
  return {
    "@type": "FAQPage",
    mainEntity: qa.map((it) => ({
      "@type": "Question",
      name: it.title,
      acceptedAnswer: { "@type": "Answer", text: landingPlainIntro({ intro: it.body ?? "" }) },
    })),
  };
}

/** FAQPage node(s) for the page's head: only when chosen in Admin (Schema tab). */
export function faqNodes(
  page: Pick<LandingPage, "blocks" | "tripSlugs" | "schemaTypes">,
): JsonLd[] {
  if (!page.schemaTypes.includes("FAQPage")) return [];
  const node = faqJsonLd(blocksToRender(page));
  return node ? [node] : [];
}

/** Embeddable player address of a YouTube / Vimeo link, or null. */
export function videoEmbedUrl(url: string | undefined): string | null {
  if (!url) return null;
  const yt = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/,
  );
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
  return null;
}
