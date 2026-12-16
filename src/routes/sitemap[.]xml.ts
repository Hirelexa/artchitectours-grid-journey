import { createFileRoute } from "@tanstack/react-router";
import {
  fetchDestinations,
  fetchLandingPages,
  fetchMotTrips,
  fetchSeoOverrides,
  fetchTrips,
} from "@/lib/api";
import { normaliseSeoPath, type SeoOverrideMap } from "@/lib/seoOverrides";
import { groupTripsByRegion } from "@/lib/regions";
import { canonicalUrl } from "@/lib/seo";

/**
 * SEO-09: XML sitemap of the publishable canonical inventory, built at request
 * time from the same public API the pages render (so it never lists deleted or
 * test trips the way the old build-time file did). Login, registration,
 * booking and filter URLs are excluded.
 *
 * SEO Phase 1: <lastmod> = the trip's last change (API `updatedAt`), else the
 * page's last SEO edit; none when neither is known (never invented). Pages set
 * to noindex or "not in sitemap" in Admin → SEO are left out.
 */
const STATIC_PATHS: Array<[string, string]> = [
  ["/", "1.0"],
  ["/trips", "0.9"],
  ["/trips/next-departures", "0.9"],
  ["/destinations", "0.8"],
  ["/services", "0.6"],
  ["/services?service=group-trips", "0.6"],
  ["/services?service=custom-itineraries", "0.6"],
  ["/services?service=corporate", "0.6"],
  ["/make-your-own-trip", "0.7"],
  ["/club", "0.5"],
  ["/about", "0.5"],
  ["/contact", "0.5"],
  ["/legal-note", "0.2"],
];

/** "2026-12-13T10:20:00+00:00" → "2026-12-13"; undefined when not a date. */
export function isoDay(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString().slice(0, 10);
}

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function buildSitemap(): Promise<string> {
  // Pages hidden from search engines in Admin → SEO (client 05/12 #16) are
  // left out: a sitemap must not list noindex URLs.
  const seo: SeoOverrideMap = await fetchSeoOverrides().catch(() => ({}));
  const hidden = new Set(
    Object.entries(seo)
      .filter(([, override]) => override.noindex || override.sitemapInclude === false)
      .map(([path]) => path),
  );
  const lines: string[] = [];
  const entry = (path: string, priority: string, changed?: string | null) => {
    const key = normaliseSeoPath(path);
    if (hidden.has(key)) return "";
    const lastmod = isoDay(changed) ?? isoDay(seo[key]?.updatedAt);
    return `  <url><loc>${xmlEscape(canonicalUrl(path))}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}<priority>${priority}</priority></url>`;
  };
  const push = (line: string) => {
    if (line) lines.push(line);
  };
  STATIC_PATHS.forEach(([p, prio]) => push(entry(p, prio)));
  try {
    const [trips, destinations] = await Promise.all([fetchTrips(), fetchDestinations()]);
    for (const region of groupTripsByRegion(trips, destinations)) {
      if (region.trips.length) push(entry(`/destinations/${region.slug}`, "0.7"));
    }
    const seen = new Set<string>();
    for (const trip of trips) {
      if (!trip.slug || seen.has(trip.slug)) continue;
      seen.add(trip.slug);
      push(entry(`/trips/${trip.slug}`, trip.status === "Open" ? "0.8" : "0.4", trip.updatedAt));
    }
  } catch (error) {
    console.error("[sitemap] trips API unavailable, static pages only", error);
  }
  // SEO Phase 2: published city / country landing pages of this language.
  for (const page of await fetchLandingPages()) {
    push(entry(page.path, page.pageType === "city" ? "0.7" : "0.6", page.updatedAt));
  }
  try {
    const seen = new Set<string>();
    for (const mot of await fetchMotTrips()) {
      if (!mot.slug || seen.has(mot.slug)) continue;
      seen.add(mot.slug);
      push(entry(`/make-your-own-trip/${mot.slug}`, "0.6"));
    }
  } catch (error) {
    console.error("[sitemap] make-your-own-trip API unavailable", error);
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${lines.join("\n")}\n</urlset>\n`;
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () =>
        new Response(await buildSitemap(), {
          status: 200,
          headers: {
            "content-type": "application/xml; charset=utf-8",
            // SEO Phase 5: a publish shows in the sitemap within minutes.
            "cache-control": "public, max-age=0, s-maxage=300, stale-while-revalidate=600",
          },
        }),
    },
  },
});
