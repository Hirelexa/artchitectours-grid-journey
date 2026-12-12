import type { Trip } from "@/components/site/TripCard";
import { CATALOG_SLUG_TO_REGION, type Destination } from "@/lib/api";

export type Region = {
  slug: string;
  name: string;
  trips: Trip[];
  image?: string;
  /** Holds a destination switched to Featured in the Admin (Trips record). */
  featured?: boolean;
};

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// The client's live site (artchitectourstravel.com) has a dedicated header image for each of
// these 5 top-level categories, independent of any single destination's photo. Pulled straight
// from each category page's og:image so the tile always shows the client's real chosen image
// instead of whichever destination happened to load first.
const CATEGORY_IMAGES: Record<string, string> = {
  "European Architecture": "/images/regions/european-architecture-001.jpg",
  "Mediterranean-European Architecture": "/images/regions/mediterranean-architecture-001.jpg",
  America: "/images/regions/american-architecture-001.jpg",
  "Asia and Oceania": "/images/regions/asian-architecture-001.jpg",
  "Africa and Middle East": "/images/regions/african-architecture-001.jpg",
};

// The Spanish / French API payloads carry the continent translated
// ("Arquitectura Europea", "Afrique et Moyen-Orient", "Sudamerica"…). They map
// to the same English region keys, otherwise /destinations and /trips listed
// every region twice on the ES/FR sites (06/12). Compared without accents.
const CONTINENT_ALIASES: Record<string, string> = {
  "arquitectura europea": "European Architecture",
  "architecture europeenne": "European Architecture",
  europa: "European Architecture",
  "arquitectura mediterranea-europea": "Mediterranean-European Architecture",
  "arquitectura mediterranea europea": "Mediterranean-European Architecture",
  "arquitectura mediterraneo-europea": "Mediterranean-European Architecture",
  "architecture mediterraneenne-europeenne": "Mediterranean-European Architecture",
  "architecture mediterraneenne europeenne": "Mediterranean-European Architecture",
  america: "America", // "América" (es) after the accent is stripped
  sudamerica: "America",
  "sud america": "America",
  "america del sur": "America",
  "america del norte": "America",
  "america central": "America",
  "amerique du sud": "America",
  "amerique du nord": "America",
  "amerique centrale": "America",
  amerique: "America",
  americas: "America",
  "asia y oceania": "Asia and Oceania",
  "asie et oceanie": "Asia and Oceania",
  asie: "Asia and Oceania",
  oceanie: "Asia and Oceania",
  "africa y medio oriente": "Africa and Middle East",
  "africa y oriente medio": "Africa and Middle East",
  "afrique et moyen-orient": "Africa and Middle East",
  "afrique et moyen orient": "Africa and Middle East",
  afrique: "Africa and Middle East",
  "medio oriente": "Africa and Middle East",
  "oriente medio": "Africa and Middle East",
  "moyen-orient": "Africa and Middle East",
};

export function normalizeContinent(rawContinent?: string | null): string {
  if (!rawContinent) return "Other";
  const trimmed = rawContinent.trim();
  const lower = trimmed.toLowerCase();
  if (lower === "european architecture" || lower === "europe") return "European Architecture";
  if (
    lower === "mediterranean-european architecture" ||
    lower === "mediterranean european architecture"
  ) {
    return "Mediterranean-European Architecture";
  }
  if (
    lower === "america" ||
    lower === "north & central america" ||
    lower === "north america" ||
    lower === "south america" ||
    lower === "central america"
  ) {
    return "America";
  }
  if (lower === "asia and oceania" || lower === "asia" || lower === "oceania") {
    return "Asia and Oceania";
  }
  if (
    lower === "africa and middle east" ||
    lower === "africa" ||
    lower === "middle east"
  ) {
    return "Africa and Middle East";
  }
  const plain = lower.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ");
  return CONTINENT_ALIASES[plain] ?? trimmed;
}

/** The map's region filters (Europe / Americas / Asia & ME). */
export type RegionGroup = "europe" | "americas" | "asia-me" | "other";

const REGION_GROUPS: ReadonlySet<string> = new Set(["europe", "americas", "asia-me", "other"]);

/**
 * Region group of a trip, the same in every language (QA 12/12 #5): the API's
 * untranslated `regionCode` when it sends one, else the continent mapped to
 * its English key by normalizeContinent (which knows the ES / FR labels). The
 * map used to match the translated continent text itself, so "América",
 * "Amérique" or "Architecture européenne" fell into no group and the region
 * counts differed per language (EN Americas 10 / ES 1 / FR 0).
 */
export function regionGroup(trip: Pick<Trip, "continent" | "regionCode">): RegionGroup {
  if (trip.regionCode && REGION_GROUPS.has(trip.regionCode)) return trip.regionCode as RegionGroup;
  switch (normalizeContinent(trip.continent)) {
    case "European Architecture":
    case "Mediterranean-European Architecture":
      return "europe";
    case "America":
      return "americas";
    case "Asia and Oceania":
    case "Africa and Middle East":
      return "asia-me";
    default:
      return "other";
  }
}

/**
 * Featured destinations (client 23/11 §8.2): the Admin's "Featured" switch of
 * the Trips destination records (lib/api only keeps trips/both records). A
 * trip belongs to one when its destination record (trip.city, else the
 * imported place name in trip.country) is a featured destination.
 */
export function featuredTripMatcher(destinations: Destination[] = []): (trip: Trip) => boolean {
  const featured = new Set<string>();
  for (const d of destinations) {
    if (!d.isFeatured) continue;
    if (d.name) featured.add(d.name.toLowerCase().trim());
  }
  if (featured.size === 0) return () => false;
  return (trip) =>
    [trip.city, trip.country].some((v) => Boolean(v) && featured.has(v!.toLowerCase().trim()));
}

// Trips carry their region directly via trip.continent from the backend.
// Destinations provide supplementary fallback continent and image mappings,
// and their Featured switch: regions / trips of featured destinations come
// first; with none featured the order is unchanged (alphabetical regions).
// `featuredFirst: false` keeps the caller's order (e.g. a visitor's sort).
export function groupTripsByRegion(
  trips: Trip[],
  destinations: Destination[] = [],
  { featuredFirst = true }: { featuredFirst?: boolean } = {},
): Region[] {
  const continentByCity = new Map<string, string>();
  const imageByContinent = new Map<string, string>();
  const isFeaturedTrip = featuredFirst ? featuredTripMatcher(destinations) : () => false;

  for (const d of destinations) {
    const norm = normalizeContinent(d.continent);
    if (d.name) {
      continentByCity.set(d.name.toLowerCase().trim(), norm);
    }
    if (d.country) {
      continentByCity.set(d.country.toLowerCase().trim(), norm);
    }
    if (d.image && !imageByContinent.has(norm)) {
      imageByContinent.set(norm, d.image);
    }
  }

  const regions = new Map<string, Region>();

  for (const trip of trips) {
    let continent = "Other";

    // 1. Explicit catalog region mapping takes top precedence for Catalog Trips
    if (trip.slug && CATALOG_SLUG_TO_REGION.has(trip.slug)) {
      continent = CATALOG_SLUG_TO_REGION.get(trip.slug)!;
    }
    // 2. If trip has a continent directly from the backend, normalize and use it
    else if (trip.continent && trip.continent.trim()) {
      continent = normalizeContinent(trip.continent);
    }
    // 3. Fall back to destination / city / country mapping if unresolved
    else {
      const cityKey = (trip.country || "").toLowerCase().trim();
      const destKey = (trip.destination || "").toLowerCase().trim();
      continent = continentByCity.get(cityKey) ?? continentByCity.get(destKey) ?? "Other";
    }

    const slug = slugify(continent);
    if (!regions.has(slug)) {
      regions.set(slug, {
        slug,
        name: continent,
        trips: [],
        image: CATEGORY_IMAGES[continent] ?? imageByContinent.get(continent),
      });
    }
    const region = regions.get(slug)!;
    region.trips.push(trip);
    if (isFeaturedTrip(trip)) region.featured = true;
  }

  for (const region of regions.values()) {
    if (region.featured) {
      // Stable: featured destinations' trips first, the rest in their order.
      region.trips.sort((a, b) => Number(isFeaturedTrip(b)) - Number(isFeaturedTrip(a)));
    }
  }

  return Array.from(regions.values()).sort(
    (a, b) =>
      Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || a.name.localeCompare(b.name),
  );
}
