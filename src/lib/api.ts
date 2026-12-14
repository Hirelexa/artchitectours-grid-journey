import type { GalleryItem, Trip, TripPackage, TripAddon } from "@/components/site/TripCard";
import { latLngToMapPercent } from "@/lib/mapCoordinates";
import { TRIPS } from "@/data/trips";
import { createServerFn } from "@tanstack/react-start";
import { cmsLang, getSiteLang } from "@/lib/i18n";
import { countLabel, localizeDuration } from "@/lib/localize";
import {
  parseSeoOverrides,
  parseSeoPages,
  type SeoOverrideMap,
  type SeoPagePayload,
} from "@/lib/seoOverrides";
import { sanitizeFrame, type ImageFrame } from "@/lib/frame";
import { formatDateRangeDMY } from "@/lib/dates";
import { LEGACY_PAST_SLUGS, staticFallbackTrips } from "@/lib/tripTypes";
import { upcomingDepartures } from "@/lib/nextDepartures";
import hero from "@/assets/hero-architecture.jpg";
import barcelona from "@/assets/trip-barcelona.jpg";
import chicago from "@/assets/trip-chicago.jpg";
import tokyo from "@/assets/trip-tokyo.jpg";

if (typeof process !== "undefined" && process.env) {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
}

// Trip listing/detail + bookings live in we_travel_service (see lib/apiBase).
import { WE_TRAVEL_API_BASE_URL, WE_TRAVEL_API_ROOT_URL } from "@/lib/apiBase";
import { parseLandingPage, type LandingPage } from "@/lib/landing";
import { registerSeoCache } from "@/lib/seoCache";
// Inquiries/newsletter have no equivalent route in we_travel_service yet, so they still go
// to trip-service, which already implements them.
const TRIP_SERVICE_API_BASE_URL =
  import.meta.env.VITE_TRIP_SERVICE_API_URL ??
  import.meta.env.VITE_TRIP_API_BASE_URL ??
  "http://localhost:8007/api/v1/trip";
// Brevo-clone marketing/CRM service — additive contact capture only, never blocks
// or changes the existing inquiry/newsletter flows above.
const BREVO_API_BASE_URL =
  import.meta.env.VITE_BREVO_API_BASE_URL ?? "http://localhost:8000/brevo/api/v1";

async function syncContactToBrevo(contact: {
  email: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  source: string;
}) {
  try {
    await fetch(`${BREVO_API_BASE_URL}/public/contacts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(contact),
    });
  } catch {
    // Best-effort only — never surface Brevo sync failures to the caller.
  }
}

type PublicTourMeta = { label: string; value: string };

export type PublicTourDeparture = {
  tourId: string;
  date: string;
  returnDate?: string | null;
  availableSlots: number;
  /** Last day online booking is open (QA 12/12 #4, lib/bookingWindow). */
  bookingClosesOn?: string | null;
};

type PublicTourListItem = {
  slug: string;
  /** Last change of the trip (ISO 8601) — sitemap <lastmod> (SEO Phase 1). */
  updatedAt?: string | null;
  title: string;
  city: string;
  country?: string | null;
  continent?: string | null;
  /** Untranslated region for the map filters (QA 12/12 #5). */
  regionCode?: string | null;
  /** Booking lead time (also on list items since QA 12/12 #4). */
  bookingLeadDays?: number | null;
  lat?: number | null;
  lng?: number | null;
  heroImage: string;
  gallery: string[];
  meta: PublicTourMeta[];
  relatedSlugs: string[];
  departures: PublicTourDeparture[];
  estimatedNextDate?: string | null;
  bookingCtaLabel?: string | null;
  status?: string | null;
  price?: string | null;
  dates?: string | null;
  month?: string | null;
  departureDate?: string | null;
  returnDate?: string | null;
  originalPrice?: string | null;
  /**
   * Client 05/12 #2/#4 (contract C1): Admin "Published price". `price` is the
   * price to show, `originalPrice` the struck-through real price when a
   * reduced price is published, `clubPrice` the Club members' price line.
   */
  clubPrice?: string | null;
  priceDisplay?: "real" | "reduced" | "club" | "all" | string | null;
  /** Framing of the cover photo (client 05/12 #24, contract C2). */
  heroImageFrame?: unknown;
  discountCode?: string | null;
  discountInfo?: string | null;
  duration?: string | null;
  duration_days?: number | null;
  /** Client trip type computed by the backend (we_travel crud.trip_type_of). */
  tripType?: "open" | "past" | "catalogue" | null;
  /** Itinerary places (day titles, overnight cities, hotels) for the searcher. */
  searchText?: string | null;
  /** Only with `?upcoming=true`: next departure (ISO day, after today in Madrid) and its return. */
  nextDepartureDate?: string | null;
  nextReturnDate?: string | null;
};

type PublicTourProgramDay = { date: string; title: string; body: string; images?: string[] };

type PublicHotelItem = {
  image?: string | null;
  title: string;
  location?: string | null;
  price?: string | null;
  rating?: string | null;
};

type PublicTransportOption = {
  mode: string;
  departureCity: string;
  price?: string | null;
};

type PublicTourDetail = PublicTourListItem & {
  description: string[];
  sourceUrl?: string | null;
  price?: string | null;
  duration?: string | null;
  dates?: string | null;
  status?: string | null;
  program: PublicTourProgramDay[];
  highlights: string[];
  hotels: PublicHotelItem[];
  transport: PublicTransportOption[];
  bookingConditions: string[];
  cancellation: string[];
  included: string[];
  notIncluded: string[];
  addons: string[];
  packages?: TripPackage[];
  addonsDetailed?: TripAddon[];
  customParagraphs?: {
    title?: string | null;
    content?: string | null;
    contentHtml?: string | null;
  }[];
  hasProgramPdf?: boolean;
  /** "About this trip" exactly as written in the admin editor (sanitized HTML). */
  descriptionHtml?: string | null;
  galleryItems?: {
    url: string;
    caption?: string | null;
    alt?: string | null;
    day?: number | null;
    /** Admin "Adjust framing" (client 05/12 #24): {x, y, zoom, fit}. */
    frame?: unknown;
  }[];
  allowOwnAccommodation?: boolean;
  /** Booking defaults / the trip's own policy (platform tests 25/11 #2.15). */
  bookingLeadDays?: number | null;
  cancellationTerms?: { period: string; charge: string }[];
  cancellationNote?: string | null;
  /** Balance of a deposit booking due this many days before departure (QA 12/12 #4). */
  balanceDueDays?: number | null;
  /** Deposit per traveller the API charges for packages without their own. */
  defaultDepositPerTraveler?: number | null;
  /** Served through a signed admin preview link (draft / unpublished trip). */
  isPreview?: boolean;
};

type PublicTourListResponse = {
  data: PublicTourListItem[];
  meta: { total: number; page: number | null; limit: number | null };
};

type TripListParams = {
  region?: string;
  status?: string;
  exclude?: string;
  limit?: number;
  source?: string;
  slugs?: string[];
  /**
   * "Next departures" (client feedback 02/12 §1.4): only trips with a departure
   * after today (Europe/Madrid), soonest first — filtered by the backend
   * (`?upcoming=true`) and re-checked here by lib/nextDepartures.
   */
  upcoming?: boolean;
};

export type Destination = {
  slug: string;
  name: string;
  country: string;
  continent: string;
  image: string;
  description: string;
  sourceUrl?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  /** Admin → Destinations "Featured" switch of this (Trips) record (client 23/11 §8.2). */
  isFeatured?: boolean;
};

type DestinationListResponse = {
  data: (Destination & {
    is_featured?: boolean | null;
    destination_type?: "tours" | "trips" | "both" | null;
  })[];
  meta: { total: number; page: number | null; limit: number | null };
};

async function apiFetch<T>(
  path: string,
  init?: RequestInit,
  baseUrl: string = WE_TRAVEL_API_BASE_URL,
): Promise<T> {
  const res = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    // FastAPI may answer with a structured detail ({code, message}), e.g. the 409
    // "club_already_registered" of a second Club application (client 02/12 §1.3):
    // keep its readable message and expose the HTTP status and code on the error
    // (own properties survive the server-function hop) so forms can react.
    const detail = body?.detail;
    const structured =
      detail && typeof detail === "object" && !Array.isArray(detail)
        ? (detail as { code?: unknown; message?: unknown })
        : null;
    const message =
      (typeof structured?.message === "string" ? structured.message : null) ??
      (typeof detail === "string" ? detail : null) ??
      (typeof body?.error === "string" ? body.error : null) ??
      `Request failed with status ${res.status}`;
    throw Object.assign(new Error(message), {
      status: res.status,
      ...(typeof structured?.code === "string" ? { code: structured.code } : {}),
    });
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

function metaValue(meta: PublicTourMeta[] | undefined, label: string): string | undefined {
  if (!meta) return undefined;
  return meta.find((m) => m.label.toLowerCase() === label.toLowerCase())?.value;
}

// Backend derives bookingCtaLabel (crud._booking_cta_label) in English only --
// "Book This Tour" for a completed trip re-bookable for a future departure. We
// want "Book This Trip" on-site; other explicit WordPress-sourced labels
// (e.g. "Customize & Book") pass through unchanged.
function normalizeBookingCtaLabel(label?: string | null): string | null {
  if (!label) return label ?? null;
  if (label.trim().toLowerCase() === "book this tour") return "Book This Trip";
  return label;
}

export function normalizeTripStatus(
  rawStatus?: string | null,
  returnOrDepartureDate?: string | null,
  departures?: { availableSlots?: number; capacity?: number; booked?: number }[] | null,
): "Open" | "Completed" | "Sold out" | "Past" | "Full" {
  const s = (rawStatus || "").trim().toLowerCase();
  if (
    s === "past" ||
    s === "deactive" ||
    s === "deactivated" ||
    s === "inactive" ||
    s === "completed" ||
    s === "archived" ||
    s === "draft" ||
    s === "daft"
  ) {
    return "Past";
  }
  if (s === "full") {
    return "Full";
  }
  if (s === "sold out" || s === "cancelled" || s === "closed") {
    return "Sold out";
  }

  // If return or departure date is in the past, treat as Past
  if (returnOrDepartureDate) {
    try {
      const nowStr = new Date().toISOString().slice(0, 10);
      const targetStr = returnOrDepartureDate.slice(0, 10);
      if (targetStr && nowStr > targetStr) {
        return "Past";
      }
    } catch {
      // ignore date parse errors
    }
  }

  // If all departures have reached max capacity (availableSlots <= 0), treat as Full
  if (departures && departures.length > 0) {
    const allFull = departures.every(
      (d) =>
        (d.availableSlots !== undefined && d.availableSlots !== null && d.availableSlots <= 0) ||
        (d.capacity !== undefined &&
          d.capacity !== null &&
          d.capacity > 0 &&
          (d.booked ?? 0) >= d.capacity),
    );
    if (allFull) {
      return "Full";
    }
  }

  if (s === "upcoming" || s === "active" || s === "open") {
    return "Open";
  }
  return "Open";
}

export function fixImageUrl(url?: string | null): string {
  if (!url || typeof url !== "string") return url ?? "";
  const origin = WE_TRAVEL_API_ROOT_URL.replace(/\/we-travel\/api\/v1$/, "");
  if (url.startsWith("http://localhost:8000") || url.startsWith("http://127.0.0.1:8000")) {
    return url.replace(/^http:\/\/(localhost|127\.0\.0\.1):8000/, origin);
  }
  if (url.startsWith("/uploads/")) {
    return `${origin}${url}`;
  }
  // Backend-stored uploads can end up saved as plain http:// (e.g. if the reverse proxy
  // in front of production didn't forward X-Forwarded-Proto at upload time). Rewrite any
  // insecure URL pointing at our own API host to the site's actual https origin, so it
  // never triggers mixed-content blocking regardless of what got persisted in the DB.
  try {
    const parsed = new URL(url);
    const originUrl = new URL(origin);
    if (parsed.protocol === "http:" && parsed.hostname === originUrl.hostname) {
      parsed.protocol = originUrl.protocol;
      parsed.port = originUrl.port;
      return parsed.toString();
    }
  } catch {
    // Not a valid absolute URL — leave as-is.
  }
  return url;
}

const HOURS_ONLY_RE = /^\s*\d+(?:[.,]\d+)?\s*h(?:ours?|rs?)?\s*$/i;

/**
 * Trip length shown on cards, headers and meta descriptions (client 05/12
 * #22, contract C6): duration_days -> departure/return span -> the first text
 * candidate that is not an hours value. The WordPress import stored a
 * placeholder "4h" Duration on most multi-day trips, so an hours-only text is
 * skipped (never shown for a trip) and the next candidate is used. Callers
 * pass the API's own values first and the static copy (exact slug only) last.
 * In the site language (06/12): "6 days" / "6 días" / "6 jours".
 */
export function tripDuration(
  span: {
    duration_days?: number | null;
    departureDate?: string | null;
    returnDate?: string | null;
  },
  ...candidates: Array<string | null | undefined>
): string | undefined {
  if (span.duration_days && span.duration_days > 0) {
    return countLabel(span.duration_days, "day");
  }
  if (span.departureDate && span.returnDate) {
    const start = Date.parse(span.departureDate.slice(0, 10));
    const end = Date.parse(span.returnDate.slice(0, 10));
    if (!Number.isNaN(start) && !Number.isNaN(end) && end >= start) {
      const days = Math.round((end - start) / 86_400_000) + 1;
      return countLabel(days, "day");
    }
  }
  const candidate = candidates.find((c) => c && c.trim() && !HOURS_ONLY_RE.test(c));
  return candidate ? localizeDuration(candidate.trim()) : undefined;
}

/** "N days" from the number of programme days, or undefined. */
function programDuration(program?: unknown[] | null): string | undefined {
  const days = Array.isArray(program) ? program.length : 0;
  return days > 0 ? countLabel(days, "day") : undefined;
}

/**
 * Old short slugs that point at the same trip as a static entry (old links and
 * the API-down fallback only; no live API slug uses them). Reviewed 05/12:
 * the previous keyword rules matched unrelated trips (client #22/#23:
 * "contemporary-architecture-london-olympics" became Japan, 12 days;
 * "architecture-trip-to-oslo-norway" took the static Oslo "5 days").
 */
const STATIC_TRIP_ALIASES: Readonly<Record<string, string>> = {
  inhotim: "architectural-trip-to-brazil",
  brazil: "architectural-trip-to-brazil",
  brasil: "architectural-trip-to-brazil",
  niemeyer: "brazilian-architecture-niemeyer",
};

/**
 * Static copy (src/data/trips.ts) of a trip: exact slug match (optionally
 * "/trips/<slug>"), or an alias above. No keyword or prefix matching.
 */
export function findStaticTrip(slug: string): Trip | undefined {
  if (!slug) return undefined;
  const cleanSlug = slug
    .toLowerCase()
    .trim()
    .replace(/^\/?(trips\/)?/, "")
    .replace(/\/+$/, "");
  if (!cleanSlug) return undefined;
  const wanted = STATIC_TRIP_ALIASES[cleanSlug] ?? cleanSlug;
  return TRIPS.find((t) => t.slug.toLowerCase() === wanted);
}

/**
 * Safely parses a date string into a Date object without timezone offset shifts for YYYY-MM-DD strings.
 * Returns null if parsing fails or input is missing/invalid.
 */
export function parseDateSafe(dateStr?: string | null): Date | null {
  if (!dateStr || typeof dateStr !== "string") return null;
  const trimmed = dateStr.trim();
  if (!trimmed) return null;

  const ymdMatch = /^\d{4}-\d{2}-\d{2}$/.test(trimmed);
  const dateObj = ymdMatch ? new Date(`${trimmed}T00:00:00`) : new Date(trimmed);
  if (isNaN(dateObj.getTime())) return null;
  return dateObj;
}

/**
 * Derives a clean month string for a trip according to PR #60 fallback requirements:
 * 1. Uses `itemMonth` if it contains a valid value (not empty, "-", or "—").
 * 2. If missing or placeholder ("-", "—"), derives the month from `departureDate` (e.g. "October").
 * 3. Falls back to `staticMonth` if valid.
 * 4. Defaults to "-" if all sources are missing or invalid.
 * Handles invalid date strings gracefully without throwing errors.
 */
export function deriveMonth(
  itemMonth?: string | null,
  departureDate?: string | null,
  staticMonth?: string | null,
): string {
  const isPlaceholder = (val?: string | null): boolean =>
    !val || val.trim() === "" || val.trim() === "-" || val.trim() === "—";

  if (!isPlaceholder(itemMonth)) {
    return itemMonth!.trim();
  }

  if (departureDate && departureDate.trim() !== "") {
    const d = parseDateSafe(departureDate);
    if (d) {
      try {
        const lang = getSiteLang();
        const locale = lang === "es" ? "es-ES" : lang === "fr" ? "fr-FR" : "en-US";
        return d.toLocaleDateString(locale, { month: "long" });
      } catch {
        // Fall through if locale formatting fails unexpectedly
      }
    }
  }

  if (!isPlaceholder(staticMonth)) {
    return staticMonth!.trim();
  }

  return "-";
}

/**
 * Formats trip date range according to PR #60 requirements:
 * 1. Prefers `itemDates` if meaningful (not empty, "Dates on request", "-", or "—").
 * 2. If unavailable/placeholder, generates dates from `departureDate` and `returnDate`:
 *    - Range (same month & year): `DD — DD Month YYYY` (e.g. "15 — 22 October 2026")
 *    - Range (different month, same year): `DD Month — DD Month YYYY` (e.g. "28 October — 5 November 2026")
 *    - Range (different year): `DD Month YYYY — DD Month YYYY` (e.g. "28 December 2026 — 5 January 2027")
 *    - Single date: `DD Month YYYY` (e.g. "15 October 2026")
 * 3. Falls back to `staticDates` if meaningful.
 * 4. Defaults to "Dates on request" if dates are unavailable or invalid.
 * Handles invalid date strings gracefully without throwing errors.
 */
export function formatTripDates(
  itemDates?: string | null,
  departureDate?: string | null,
  returnDate?: string | null,
  staticDates?: string | null,
): string {
  const isPlaceholder = (val?: string | null): boolean =>
    !val ||
    val.trim() === "" ||
    val.trim() === "Dates on request" ||
    val.trim() === "-" ||
    val.trim() === "—";

  // Real departure dates are shown as DD/MM/YYYY (client request, 25/11).
  if (departureDate && departureDate.trim() !== "" && parseDateSafe(departureDate.slice(0, 10))) {
    const range = formatDateRangeDMY(departureDate.slice(0, 10), returnDate ? returnDate.slice(0, 10) : null);
    if (range) return range;
  }

  if (!isPlaceholder(itemDates)) {
    return itemDates!.trim();
  }

  if (departureDate && departureDate.trim() !== "") {
    const d1 = parseDateSafe(departureDate);
    if (d1) {
      try {
        const d2 = returnDate && returnDate.trim() !== "" ? parseDateSafe(returnDate) : d1;
        const end = d2 || d1;

        const lang = getSiteLang();
        const locale = lang === "es" ? "es-ES" : lang === "fr" ? "fr-FR" : "en-US";

        const d1Day = d1.getDate();
        const d1Month = d1.toLocaleDateString(locale, { month: "long" });
        const d1Year = d1.getFullYear();

        const endDay = end.getDate();
        const endMonth = end.toLocaleDateString(locale, { month: "long" });
        const endYear = end.getFullYear();

        // Single date or start date equals end date
        if (
          d1.getTime() === end.getTime() ||
          (d1Day === endDay && d1Month === endMonth && d1Year === endYear)
        ) {
          return `${d1Day} ${d1Month} ${d1Year}`;
        }

        // Date range formatting
        if (d1Year === endYear) {
          if (d1Month === endMonth) {
            return `${d1Day} — ${endDay} ${d1Month} ${d1Year}`;
          }
          return `${d1Day} ${d1Month} — ${endDay} ${endMonth} ${d1Year}`;
        }
        return `${d1Day} ${d1Month} ${d1Year} — ${endDay} ${endMonth} ${endYear}`;
      } catch {
        // Fall through if date formatting fails
      }
    }
  }

  if (!isPlaceholder(staticDates)) {
    return staticDates!.trim();
  }

  return "Dates on request";
}

const KNOWN_DESTINATION_COORDS: Record<
  string,
  { lat: number; lng: number; country?: string; continent?: string }
> = {
  // North America
  "united states": { lat: 37.0902, lng: -95.7129, country: "USA", continent: "North America" },
  usa: { lat: 37.0902, lng: -95.7129, country: "USA", continent: "North America" },
  "los angeles": { lat: 34.0522, lng: -118.2437, country: "USA", continent: "North America" },
  "los-angeles": { lat: 34.0522, lng: -118.2437, country: "USA", continent: "North America" },
  california: { lat: 36.7783, lng: -119.4179, country: "USA", continent: "North America" },
  "san francisco": { lat: 37.7749, lng: -122.4194, country: "USA", continent: "North America" },
  seattle: { lat: 47.6062, lng: -122.3321, country: "USA", continent: "North America" },
  vancouver: { lat: 49.2827, lng: -123.1207, country: "Canada", continent: "North America" },
  chicago: { lat: 41.8781, lng: -87.6298, country: "USA", continent: "North America" },
  "new york": { lat: 40.7128, lng: -74.006, country: "USA", continent: "North America" },
  miami: { lat: 25.7617, lng: -80.1918, country: "USA", continent: "North America" },
  boston: { lat: 42.3601, lng: -71.0589, country: "USA", continent: "North America" },
  washington: { lat: 38.9072, lng: -77.0369, country: "USA", continent: "North America" },
  mexico: { lat: 19.4326, lng: -99.1332, country: "Mexico", continent: "North America" },
  "mexico city": { lat: 19.4326, lng: -99.1332, country: "Mexico", continent: "North America" },
  brazil: { lat: -15.7975, lng: -47.8919, country: "Brazil", continent: "South America" },
  brasil: { lat: -15.7975, lng: -47.8919, country: "Brazil", continent: "South America" },
  india: { lat: 20.5937, lng: 78.9629, country: "India", continent: "Asia" },
  mumbai: { lat: 19.076, lng: 72.8777, country: "India", continent: "Asia" },
  delhi: { lat: 28.6139, lng: 77.209, country: "India", continent: "Asia" },
  jaipur: { lat: 26.9124, lng: 75.7873, country: "India", continent: "Asia" },

  // South America
  "buenos aires": {
    lat: -34.6037,
    lng: -58.3816,
    country: "Argentina",
    continent: "South America",
  },
  argentina: { lat: -34.6037, lng: -58.3816, country: "Argentina", continent: "South America" },
  uruguay: { lat: -34.8833, lng: -56.1667, country: "Uruguay", continent: "South America" },
  montevideo: { lat: -34.9011, lng: -56.1645, country: "Uruguay", continent: "South America" },
  brasilia: { lat: -15.7975, lng: -47.8919, country: "Brazil", continent: "South America" },
  "rio de janeiro": { lat: -22.9068, lng: -43.1729, country: "Brazil", continent: "South America" },
  "sao paulo": { lat: -23.5505, lng: -46.6333, country: "Brazil", continent: "South America" },
  inhotim: { lat: -20.1244, lng: -44.2206, country: "Brazil", continent: "South America" },

  // Europe
  helsinki: { lat: 60.1699, lng: 24.9384, country: "Finland", continent: "Europe" },
  finland: { lat: 60.1699, lng: 24.9384, country: "Finland", continent: "Europe" },
  aalto: { lat: 60.1699, lng: 24.9384, country: "Finland", continent: "Europe" },
  france: { lat: 43.7102, lng: 7.262, country: "France", continent: "Europe" },
  "south of france": { lat: 43.7102, lng: 7.262, country: "France", continent: "Europe" },
  nice: { lat: 43.7102, lng: 7.262, country: "France", continent: "Europe" },
  marseille: { lat: 43.2965, lng: 5.3698, country: "France", continent: "Europe" },
  paris: { lat: 48.8566, lng: 2.3522, country: "France", continent: "Europe" },
  barcelona: { lat: 41.3851, lng: 2.1734, country: "Spain", continent: "Europe" },
  madrid: { lat: 40.4168, lng: -3.7038, country: "Spain", continent: "Europe" },
  spain: { lat: 40.4168, lng: -3.7038, country: "Spain", continent: "Europe" },
  andalusia: { lat: 37.3891, lng: -5.9845, country: "Spain", continent: "Europe" },
  seville: { lat: 37.3891, lng: -5.9845, country: "Spain", continent: "Europe" },
  porto: { lat: 41.1579, lng: -8.6291, country: "Portugal", continent: "Europe" },
  lisbon: { lat: 38.7223, lng: -9.1393, country: "Portugal", continent: "Europe" },
  portugal: { lat: 38.7223, lng: -9.1393, country: "Portugal", continent: "Europe" },
  london: { lat: 51.5074, lng: -0.1278, country: "United Kingdom", continent: "Europe" },
  rome: { lat: 41.9028, lng: 12.4964, country: "Italy", continent: "Europe" },
  milan: { lat: 45.4642, lng: 9.19, country: "Italy", continent: "Europe" },
  venice: { lat: 45.4408, lng: 12.3155, country: "Italy", continent: "Europe" },
  italy: { lat: 41.9028, lng: 12.4964, country: "Italy", continent: "Europe" },
  berlin: { lat: 52.52, lng: 13.405, country: "Germany", continent: "Europe" },
  germany: { lat: 52.52, lng: 13.405, country: "Germany", continent: "Europe" },
  amsterdam: { lat: 52.3676, lng: 4.9041, country: "Netherlands", continent: "Europe" },
  rotterdam: { lat: 51.9244, lng: 4.4777, country: "Netherlands", continent: "Europe" },
  vienna: { lat: 48.2082, lng: 16.3738, country: "Austria", continent: "Europe" },
  copenhagen: { lat: 55.6761, lng: 12.5683, country: "Denmark", continent: "Europe" },
  denmark: { lat: 55.6761, lng: 12.5683, country: "Denmark", continent: "Europe" },
  oslo: { lat: 59.9139, lng: 10.7522, country: "Norway", continent: "Europe" },
  norway: { lat: 59.9139, lng: 10.7522, country: "Norway", continent: "Europe" },
  stockholm: { lat: 59.3293, lng: 18.0686, country: "Sweden", continent: "Europe" },
  zurich: { lat: 47.3769, lng: 8.5417, country: "Switzerland", continent: "Europe" },
  athens: { lat: 37.9838, lng: 23.7275, country: "Greece", continent: "Europe" },
  greece: { lat: 37.9838, lng: 23.7275, country: "Greece", continent: "Europe" },
  istanbul: { lat: 41.0082, lng: 28.9784, country: "Turkey", continent: "Europe" },
  turkey: { lat: 41.0082, lng: 28.9784, country: "Turkey", continent: "Europe" },

  // Africa & Middle East
  morocco: { lat: 31.6295, lng: -7.9811, country: "Morocco", continent: "Africa" },
  marrakech: { lat: 31.6295, lng: -7.9811, country: "Morocco", continent: "Africa" },
  rabat: { lat: 34.0209, lng: -6.8416, country: "Morocco", continent: "Africa" },
  casablanca: { lat: 33.5731, lng: -7.5898, country: "Morocco", continent: "Africa" },
  dubai: { lat: 25.2048, lng: 55.2708, country: "UAE", continent: "Asia" },
  qatar: { lat: 25.2854, lng: 51.531, country: "Qatar", continent: "Asia" },
  doha: { lat: 25.2854, lng: 51.531, country: "Qatar", continent: "Asia" },
  "abu dhabi": { lat: 24.4539, lng: 54.3773, country: "UAE", continent: "Asia" },
  emirates: { lat: 25.2048, lng: 55.2708, country: "UAE", continent: "Asia" },

  // Asia & Oceania
  japan: { lat: 35.6762, lng: 139.6503, country: "Japan", continent: "Asia" },
  tokyo: { lat: 35.6762, lng: 139.6503, country: "Japan", continent: "Asia" },
  kyoto: { lat: 35.0116, lng: 135.7681, country: "Japan", continent: "Asia" },
  osaka: { lat: 34.6937, lng: 135.5023, country: "Japan", continent: "Asia" },
  china: { lat: 39.9042, lng: 116.4074, country: "China", continent: "Asia" },
  beijing: { lat: 39.9042, lng: 116.4074, country: "China", continent: "Asia" },
  shanghai: { lat: 31.2304, lng: 121.4737, country: "China", continent: "Asia" },
  shenzhen: { lat: 22.5431, lng: 114.0579, country: "China", continent: "Asia" },
  "hong kong": { lat: 22.3193, lng: 114.1694, country: "Hong Kong", continent: "Asia" },
  singapore: { lat: 1.3521, lng: 103.8198, country: "Singapore", continent: "Asia" },
  sydney: { lat: -33.8688, lng: 151.2093, country: "Australia", continent: "Oceania" },
  melbourne: { lat: -37.8136, lng: 144.9631, country: "Australia", continent: "Oceania" },
};

function resolveTripCoords(
  item: PublicTourListItem,
  staticMatch?: Trip,
  // Untranslated (English) version of `item`, when available. The name-matching
  // lookup below is keyed in English ("spain", "morocco", ...) — on the ES/FR
  // sites `item.title`/`city`/`country` come back translated ("España",
  // "Marruecos"), which never matches, so a trip with no explicit lat/lng
  // silently loses its map pin. Pass the untranslated fetch of the same trip
  // here so the match still works; omit it (e.g. on the English site, or any
  // other caller) and behaviour is unchanged — it falls back to `item` itself.
  textSource?: PublicTourListItem,
): { lat: number | null; lng: number | null; country?: string; continent?: string } {
  if (item.lat != null && item.lng != null) {
    return {
      lat: item.lat,
      lng: item.lng,
      country: item.country ?? undefined,
      continent: item.continent ?? undefined,
    };
  }
  if (staticMatch?.lat != null && staticMatch?.lng != null) {
    return {
      lat: staticMatch.lat,
      lng: staticMatch.lng,
      country: staticMatch.country,
      continent: staticMatch.continent,
    };
  }
  const src = textSource ?? item;
  const text =
    `${src.title || ""} ${src.city || ""} ${src.country || ""} ${item.slug || ""}`.toLowerCase();
  const sortedCoords = Object.entries(KNOWN_DESTINATION_COORDS).sort(
    (a, b) => b[0].length - a[0].length,
  );
  for (const [key, coords] of sortedCoords) {
    if (text.includes(key)) {
      return {
        lat: coords.lat,
        lng: coords.lng,
        country: coords.country,
        continent: coords.continent,
      };
    }
  }
  return { lat: null, lng: null };
}

// The map pin is derived from the trip's destination country (approximate centroid).
// month/dates come straight from the backend (crud._trip_calendar_info), which
// derives them from the trip's real Tour departures — never hardcoded here.
export function toTrip(item: PublicTourListItem, textSource?: PublicTourListItem): Trip {
  // Exact slug only (client 05/12 #22/#23): the static copy fills gaps, the
  // API's own values (country, duration, programme, image...) always win.
  const staticMatch = findStaticTrip(item.slug);
  // The backend's tripType (crud.trip_type_of — the same rule as the admin
  // tabs) is used as-is (platform tests 25/11 #1.1); the hard-coded slug lists
  // and the static data only apply to payloads without it.
  const sentType =
    item.tripType === "open" || item.tripType === "past" || item.tripType === "catalogue"
      ? item.tripType
      : null;
  // The static copy's hard-coded dates never stand in for a trip the backend
  // has typed: they age (client T6 — e.g. Argentina 18–29 Nov 2026 shown as
  // upcoming after it had passed).
  const staticDepartures = sentType ? [] : (staticMatch?.departures ?? []);

  const rawDepartures =
    item.departures && item.departures.length > 0
      ? item.departures.map((d) => ({
          tourId: d.tourId,
          date: d.date,
          returnDate: d.returnDate ?? undefined,
          availableSlots: d.availableSlots,
          bookingClosesOn: d.bookingClosesOn ?? undefined,
        }))
      : item.departureDate
        ? [
            {
              tourId: item.id ?? item.slug,
              date: item.departureDate,
              returnDate: item.returnDate ?? undefined,
              availableSlots: 10,
            },
          ]
        : staticDepartures;

  const departures = rawDepartures.length > 0 ? rawDepartures : staticDepartures;

  const departureDate =
    departures[0]?.date ??
    item.departureDate ??
    (sentType ? undefined : staticMatch?.departureDate) ??
    undefined;
  const returnDate =
    departures[0]?.returnDate ??
    item.returnDate ??
    (sentType ? undefined : staticMatch?.returnDate) ??
    undefined;

  const staticText = sentType ? undefined : staticMatch;
  const month = deriveMonth(item.month, departureDate, staticText?.month);
  const dates = formatTripDates(item.dates, departureDate, returnDate, staticText?.dates);

  // A trip only becomes "Past" once its LAST departure has ended — the first
  // departure may already be over while a later one is still bookable.
  const lastEnd = departures
    .map((d) => (d.returnDate ?? d.date ?? "").slice(0, 10))
    .filter(Boolean)
    .sort()
    .pop();
  const status = sentType
    ? sentType === "past"
      ? "Past"
      : sentType === "catalogue"
        ? "Open"
        : normalizeTripStatus(item.status, lastEnd ?? returnDate ?? departureDate, item.departures ?? departures)
    : LEGACY_PAST_SLUGS.has(item.slug)
      ? "Past"
      : (staticMatch?.status ??
        normalizeTripStatus(
          item.status,
          lastEnd ?? returnDate ?? departureDate,
          item.departures ?? departures,
        ));
  const resolvedCoords = resolveTripCoords(item, staticMatch, textSource);
  const resolvedLat = resolvedCoords.lat;
  const resolvedLng = resolvedCoords.lng;
  // Country: the reviewed static copy of THIS trip (exact slug / alias only —
  // never a fuzzy match, which put "Japan" on the London trip, #22) holds the
  // clean editorial name ("Japan", "Brazil", "USA") where the admin data has
  // "Tokyo", "Brasil", "Chicago, Illinois, Ee. Uu."…; every other trip shows
  // the API country.
  const resolvedCountry =
    staticMatch?.country ||
    item.country?.trim() ||
    resolvedCoords.country ||
    item.city ||
    "Worldwide";
  const resolvedContinent = item.continent ?? resolvedCoords.continent ?? undefined;

  const lang = getSiteLang();
  const defaultDestination =
    lang === "es"
      ? "Viaje de Arquitectura"
      : lang === "fr"
        ? "Voyage d'Architecture"
        : "Architectural Trip";
  const defaultPrice =
    lang === "es" ? "Bajo petición" : lang === "fr" ? "Sur demande" : "On request";

  const isNiemeyerOrBrazil =
    (item.slug?.includes("niemeyer") || item.slug?.includes("brazilian-architecture")) &&
    item.slug !== "architectural-trip-to-brazil" &&
    staticMatch?.slug !== "architectural-trip-to-brazil";

  const finalPrice = isNiemeyerOrBrazil
    ? defaultPrice
    : item.price &&
        item.price !== "On request" &&
        item.price !== "A petición" &&
        item.price !== "Sur demande"
      ? item.price
      : staticMatch?.price &&
          staticMatch.price !== "On request" &&
          staticMatch.price !== "A petición" &&
          staticMatch.price !== "Sur demande"
        ? staticMatch.price
        : (metaValue(item.meta, "Price") ?? staticMatch?.price ?? defaultPrice);

  const finalMonth = isNiemeyerOrBrazil
    ? lang === "es"
      ? "Fechas a petición"
      : lang === "fr"
        ? "Sur demande"
        : "Dates on request"
    : month;

  const finalDates = isNiemeyerOrBrazil
    ? lang === "es"
      ? "Fechas a petición"
      : lang === "fr"
        ? "Sur demande"
        : "Dates on request"
    : dates;

  // Trip "tags" (client definition, Nov 2026):
  //  - Open trip: has specific dates.
  //  - Past trip: its dates have passed (moved there automatically).
  //  - Catalogue / other trips: no established date — never shows dates.
  // Catalogue = the curated catalogue list, or any live trip with no dates at all.
  const hasDates = departures.length > 0 || Boolean(item.departureDate);
  // The backend's tripType (admin "Trip type" + dates, Past set automatically)
  // wins; the slug lists below only cover payloads from before that field.
  // Legacy WordPress editions in LEGACY_PAST_SLUGS stay Past either way —
  // their dates were never imported, so they would otherwise read as Catalogue.
  const backendType = sentType;
  const isCatalog = backendType
    ? backendType === "catalogue"
    : CATALOG_TRIP_SLUGS.has(item.slug) || (!hasDates && status !== "Past" && !isNiemeyerOrBrazil);
  const finalDepartures = isNiemeyerOrBrazil || isCatalog ? [] : departures;

  const extractedOriginalPrice =
    item.originalPrice ??
    metaValue(item.meta, "Original Price") ??
    metaValue(item.meta, "OriginalPrice") ??
    metaValue(item.meta, "Regular Price") ??
    staticMatch?.originalPrice ??
    undefined;

  const extractedDiscountCode =
    item.discountCode ??
    metaValue(item.meta, "Discount Code") ??
    metaValue(item.meta, "DiscountCode") ??
    metaValue(item.meta, "Promo Code") ??
    metaValue(item.meta, "Coupon") ??
    staticMatch?.discountCode ??
    undefined;

  const extractedDiscountInfo =
    item.discountInfo ??
    metaValue(item.meta, "Discount Info") ??
    metaValue(item.meta, "DiscountInfo") ??
    metaValue(item.meta, "Discount") ??
    staticMatch?.discountInfo ??
    undefined;

  const tripType = backendType ?? (isCatalog ? "catalogue" : status === "Past" ? "past" : "open");
  // Catalogue trips never show a price — no price line at all (#1.3).
  const isCatalogueType = tripType === "catalogue";
  // Club members' price line (client 05/12 #2/#4), only when the backend sends it.
  const clubPrice =
    typeof item.clubPrice === "string" && item.clubPrice.trim() ? item.clubPrice.trim() : undefined;

  return {
    slug: item.slug,
    updatedAt: item.updatedAt ?? undefined,
    tripType,
    searchText: item.searchText ?? undefined,
    mapCategoryOverride: isCatalog ? "catalog" : undefined,
    destination: cleanTripTitle(item.title) || staticMatch?.destination || defaultDestination,
    city: item.city || undefined,
    country: resolvedCountry,
    continent: resolvedContinent,
    // Untranslated region (QA 12/12 #5): this item's, else the English copy's
    // on the ES/FR sites (the map fetches it for pin lookups anyway).
    regionCode: item.regionCode ?? textSource?.regionCode ?? undefined,
    bookingLeadDays: item.bookingLeadDays ?? undefined,
    image: fixImageUrl(item.heroImage),
    heroImageFrame: sanitizeFrame(item.heroImageFrame),
    month: isCatalog ? "" : finalMonth,
    dates: isCatalog ? "" : finalDates,
    departureDate: isNiemeyerOrBrazil || isCatalog ? undefined : departureDate,
    returnDate: isNiemeyerOrBrazil || isCatalog ? undefined : returnDate,
    price: isCatalogueType ? "" : finalPrice,
    originalPrice: isNiemeyerOrBrazil || isCatalogueType ? undefined : extractedOriginalPrice,
    clubPrice: isNiemeyerOrBrazil || isCatalogueType ? undefined : clubPrice,
    priceDisplay: typeof item.priceDisplay === "string" ? item.priceDisplay : undefined,
    discountCode: isNiemeyerOrBrazil || isCatalogueType ? undefined : extractedDiscountCode,
    discountInfo: isNiemeyerOrBrazil || isCatalogueType ? undefined : extractedDiscountInfo,
    status:
      backendType === "past"
        ? "Past"
        : isNiemeyerOrBrazil
          ? lang === "es"
            ? "Fechas a petición"
            : lang === "fr"
              ? "Sur demande"
              : "Dates on request"
          : isCatalog && (status === "Completed" || status === "Past")
            ? "Open"
            : status,
    duration: tripDuration(
      {
        duration_days: item.duration_days,
        departureDate: isNiemeyerOrBrazil ? undefined : departureDate,
        returnDate: isNiemeyerOrBrazil ? undefined : returnDate,
      },
      item.duration,
      metaValue(item.meta, "Duration"),
      staticMatch?.duration,
    ),
    participants: metaValue(item.meta, "Group size") ?? staticMatch?.participants,
    highlightsTag: metaValue(item.meta, "Category") ?? staticMatch?.highlightsTag,
    program: staticMatch?.program ?? [],
    highlights: staticMatch?.highlights ?? [],
    hotels: staticMatch?.hotels ?? [],
    bookingConditions: staticMatch?.bookingConditions ?? [],
    cancellation: staticMatch?.cancellation ?? [],
    included: staticMatch?.included ?? [],
    notIncluded: staticMatch?.notIncluded ?? [],
    addons: staticMatch?.addons ?? [],
    gallery: item.gallery?.map((g) => fixImageUrl(g)),
    lat: resolvedLat,
    lng: resolvedLng,
    map:
      resolvedLat != null && resolvedLng != null
        ? latLngToMapPercent(resolvedLat, resolvedLng)
        : undefined,
    departures: finalDepartures,
    estimatedNextDate: isNiemeyerOrBrazil || isCatalog ? null : (item.estimatedNextDate ?? null),
    nextDepartureDate: isNiemeyerOrBrazil || isCatalog ? null : (item.nextDepartureDate ?? null),
    nextReturnDate: isNiemeyerOrBrazil || isCatalog ? null : (item.nextReturnDate ?? null),
    bookingCtaLabel: normalizeBookingCtaLabel(item.bookingCtaLabel),
  };
}

export function formatPriceWithSymbolAfter(priceStr?: string | null): string {
  if (!priceStr || !priceStr.trim()) return "—";
  const trimmed = priceStr.trim();
  const lower = trimmed.toLowerCase();
  if (lower.includes("request") || lower.includes("petición") || lower.includes("demande")) {
    return trimmed;
  }

  // If currency symbol is already after amount (e.g. "2,650 €", "2.650 €", "2650 $", "2,650 EUR")
  if (/^([0-9.,\s]+)\s*([€$£\u20AC\u0024\u00A3]|EUR|USD|GBP|CHF|AUD|CAD)$/i.test(trimmed)) {
    return trimmed;
  }

  // Match currency prefix like "€ 2,650", "€2,650", "$ 1,800", "EUR 2,650"
  const prefixMatch = trimmed.match(
    /^([€$£\u20AC\u0024\u00A3]|EUR|USD|GBP|CHF|AUD|CAD)\s*([0-9.,\s]+)$/i,
  );
  if (prefixMatch) {
    const symbol = prefixMatch[1].trim();
    const amount = prefixMatch[2].trim();
    return `${amount} ${symbol}`;
  }

  // General fallback: replace prefix symbol if present in string
  const generalPrefix = trimmed.match(/^([^\d\s]+)\s*([0-9.,\s]+)$/);
  if (generalPrefix && !generalPrefix[1].match(/[0-9]/)) {
    return `${generalPrefix[2].trim()} ${generalPrefix[1].trim()}`;
  }

  return trimmed;
}

import { cleanRawMarkup, cleanPriceZeros } from "@/lib/sanitizeProgramText";

export function toTripDetail(item: PublicTourDetail): Trip {
  const base = toTrip(item);
  const staticMatch = findStaticTrip(item.slug);
  const isCatalog = base.mapCategoryOverride === "catalog";
  const galleryItems: GalleryItem[] = (item.galleryItems ?? [])
    .filter((g) => g && g.url)
    .map((g) => {
      const frame = sanitizeFrame(g.frame);
      return {
        url: fixImageUrl(g.url),
        caption: g.caption ?? null,
        alt: g.alt ?? null,
        day: typeof g.day === "number" && g.day >= 0 ? g.day : null,
        ...(frame ? { frame } : {}),
      };
    });
  const detail: Trip = {
    ...base,
    destination: cleanTripTitle(item.title) || staticMatch?.destination || base.destination,
    continent: item.continent ?? base.continent,
    // Catalogue trips never show dates (see toTrip).
    month: isCatalog
      ? ""
      : deriveMonth(
          item.month,
          item.departureDate ?? base.departureDate,
          (item.tripType ? undefined : staticMatch?.month) ?? base.month,
        ),
    dates: isCatalog
      ? ""
      : formatTripDates(
          item.dates,
          item.departureDate ?? base.departureDate,
          item.returnDate ?? base.returnDate,
          (item.tripType ? undefined : staticMatch?.dates) ?? base.dates,
        ),
    price:
      base.tripType === "catalogue"
        ? ""
        : item.price && item.price !== "On request"
          ? item.price
          : staticMatch?.price && staticMatch.price !== "On request"
            ? staticMatch.price
            : base.price,
    status:
      isCatalog || base.status === "Past" || base.tripType === "past"
        ? base.tripType === "past"
          ? "Past"
          : base.status
        : (staticMatch?.status ??
          normalizeTripStatus(
            item.status ?? base.status,
            item.returnDate ?? item.departureDate,
            item.departures ?? base.departures,
          )),
    // API values first (client 05/12 #22): the number of programme days
    // stands in for a missing duration_days until the backend sends it.
    duration: tripDuration(
      item,
      item.duration,
      metaValue(item.meta, "Duration"),
      programDuration(item.program),
      staticMatch?.duration,
    ),
    intro: item.description?.map(cleanRawMarkup).filter(Boolean).join("\n\n") || staticMatch?.intro,
    program: item.program?.length
      ? item.program.map((p) => ({
          ...p,
          title: cleanRawMarkup(p.title),
          body: cleanRawMarkup(p.body),
          date: cleanRawMarkup(p.date),
          images: p.images?.map((img) => fixImageUrl(img)),
        }))
      : (staticMatch?.program ?? []),
    highlights: item.highlights?.length
      ? item.highlights.map(cleanRawMarkup)
      : (staticMatch?.highlights ?? []),
    hotels: item.hotels?.length
      ? item.hotels.map((h) =>
          typeof h === "object" && h
            ? { ...h, image: h.image ? fixImageUrl(h.image) : h.image }
            : h,
        )
      : (staticMatch?.hotels ?? []),
    // Transport is purely dynamic — no static/mock fallback, unlike the other fields above.
    transport: item.transport ?? [],
    bookingConditions: item.bookingConditions?.length
      ? item.bookingConditions.map(cleanRawMarkup)
      : (staticMatch?.bookingConditions ?? []),
    // The trip's own cancellation lines, else the table below (the trip's
    // policy or Site settings → Booking defaults). The old static table of
    // data/trips.ts conflicted with the Booking conditions (#2.15).
    cancellation: item.cancellation?.length ? item.cancellation.map(cleanRawMarkup) : [],
    cancellationTerms: (item.cancellationTerms ?? []).filter((r) => r && (r.period || r.charge)),
    cancellationNote: item.cancellationNote ?? null,
    bookingLeadDays: item.bookingLeadDays ?? null,
    balanceDueDays: item.balanceDueDays ?? null,
    defaultDepositPerTraveler: item.defaultDepositPerTraveler ?? null,
    isPreview: Boolean(item.isPreview),
    included: item.included?.length
      ? item.included.map(cleanRawMarkup)
      : (staticMatch?.included ?? []),
    notIncluded: item.notIncluded?.length
      ? item.notIncluded.map(cleanRawMarkup)
      : (staticMatch?.notIncluded ?? []),
    addons: item.addons?.length
      ? item.addons.map((a) => cleanPriceZeros(cleanRawMarkup(a)))
      : (staticMatch?.addons ?? []),
    packages: item.packages ?? [],
    addonsDetailed: item.addonsDetailed?.length
      ? item.addonsDetailed
      : (staticMatch?.addonsDetailed ?? []),
    customParagraphs: (item.customParagraphs ?? [])
      .map((p) => ({
        title: cleanRawMarkup(p.title ?? ""),
        content: cleanRawMarkup(p.content ?? ""),
        contentHtml: p.contentHtml ?? undefined,
      }))
      .filter((p) => p.title || p.content),
    hasProgramPdf: Boolean(item.hasProgramPdf),
    introHtml: item.descriptionHtml ?? undefined,
    galleryItems,
    // The backend sends heroImageFrame; until then, the frame of the gallery
    // photo that is the cover (contract C2).
    heroImageFrame:
      base.heroImageFrame ?? galleryItems.find((g) => g.url === base.image)?.frame ?? null,
    allowOwnAccommodation: Boolean(item.allowOwnAccommodation),
  };
  return detail.tripType === "catalogue" ? stripCataloguePrices(detail) : detail;
}

const PRICE_TEXT_RE = /([€$£]\s?\d|\d[\d.,\s]*\s?(€|\$|£|\b(EUR|USD|GBP|CHF)\b)|\b(EUR|USD|GBP|CHF)\s?\d)/i;
const PRICE_HEADING_RE = /^\W*(price|prices|precio|precios|prix|tarifs?)\b/i;

/**
 * Catalogue trips are offered on request: no price, deposit or package price
 * anywhere (client decision 25/11, #1.3). The backend already strips them; this
 * also covers the static fallbacks (data/trips.ts) used when a field is empty.
 */
export function stripCataloguePrices(trip: Trip): Trip {
  const noPrice = (line: string) => !PRICE_TEXT_RE.test(line) && !PRICE_HEADING_RE.test(line);
  return {
    ...trip,
    price: "",
    originalPrice: undefined,
    clubPrice: undefined,
    discountCode: undefined,
    discountInfo: undefined,
    packages: [],
    addonsDetailed: [],
    addons: (trip.addons ?? [])
      .map((a) => a.replace(/\s*[-–:]\s*(?:[€$£]\s?[\d.,]+|[\d.,]+\s?(?:€|EUR|USD|GBP))\s*$/i, "").trim())
      .filter((a) => a && noPrice(a)),
    bookingConditions: (trip.bookingConditions ?? []).filter(noPrice),
    cancellation: (trip.cancellation ?? []).filter(noPrice),
    hotels: (trip.hotels ?? []).map((h) => (typeof h === "string" ? h : { ...h, price: null })),
    transport: (trip.transport ?? []).map((tr) => ({ ...tr, price: null })),
    bookingCtaLabel: trip.bookingCtaLabel || "Get my budget",
  };
}

const apiMemoryCache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = 2000;

async function fetchWithMemoryCache<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const cached = apiMemoryCache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }
  try {
    const data = await fetcher();
    if (data !== undefined && data !== null) {
      apiMemoryCache.set(key, { data, timestamp: Date.now() });
    }
    return data;
  } catch (err) {
    if (cached) return cached.data;
    throw err;
  }
}

export async function fetchTripsInternal(params: TripListParams = {}): Promise<Trip[]> {
  const search = new URLSearchParams();
  search.set("limit", params.limit ? String(params.limit) : "2000");
  search.set("site", "trip");
  const lang = getSiteLang();
  if (lang !== "en") search.set("lang", lang);
  if (params.source) search.set("source", params.source);
  if (params.slugs?.length) search.set("slugs", params.slugs.join(","));
  if (params.upcoming) search.set("upcoming", "true");
  const qs = search.toString();

  let fetchedTrips: Trip[] = [];
  try {
    const res = await apiFetch<PublicTourListResponse>(`/tours${qs ? `?${qs}` : ""}`);
    fetchedTrips = res.data.map((item) => toTrip(item));
  } catch {
    // API unreachable: the static copies, without any departure that is over
    // (client T6). When the API answers, a trip missing from it is NOT added
    // back from the static data — its hard-coded dates go stale (e.g.
    // Argentina 18–29 Nov 2026, Brazil Oct 2026 shown as upcoming).
    fetchedTrips = staticFallbackTrips(
      TRIPS.filter((t) => t.status === "Open" || (t.departures && t.departures.length > 0)),
    );
  }

  if (params.upcoming) {
    // Same rule as the backend, on whatever came back (an older backend that
    // ignores `upcoming`, or the static fallback): only future departures
    // (after today in Europe/Madrid), soonest first. Catalogue destination
    // records have no dates, so they are never added here.
    fetchedTrips = upcomingDepartures(fetchedTrips);
  } else if (!params.slugs?.length) {
    const have = new Set(fetchedTrips.map((t) => t.slug));
    for (const t of await fetchCatalogDestinationTrips()) {
      if (!have.has(t.slug)) fetchedTrips.push(t);
    }
  }

  return params.exclude ? fetchedTrips.filter((t) => t.slug !== params.exclude) : fetchedTrips;
}

// Explicit, hand-maintained set of WordPress trips the homepage world map is
// allowed to show: the 7 "Upcoming" trips (future departure dates in the
// WordPress data) + the 12 "Under Request" trips (published, last scheduled
// edition already passed but still offered on request). Keyed by current slug
// because the public tours API does not expose the WordPress post id.
// wp_id is noted alongside each slug so the list stays traceable to the source.
// The 7 trips with a real upcoming edition — coral "OPEN TRIP" pins.
const MAP_UPCOMING_SLUGS: readonly string[] = [
  "architecture-trip-to-chicago", // 7236 — Chicago: FLW & Mies (8–15 May 2027)
  "architecture-trip-to-helsinki-alvar-aalto", // 7445 — Finland: Aalto (June 2027)
  "architecture-trip-to-japan-tradition-contemporary-copy", // Japan: Tradition + Contemporary (Copy) (to 28 Mar 2027)
  "architecture-trip-to-japan-2", // 7970 — Japan: Tradition + Contemporary (to 28 Mar 2027)
  "architectural-trip-to-brazil", // 8589 — Brazil, Inhotim Edition (to 30 Jan 2027)
  "a-journey-through-moroccan-architecture-rabat-casablanca-marrakech", // 9591 — Morocco (5–10 Dec 2026)
  "trip-architecture-south-of-france", // 11780 — South of France (to 24 Apr 2027)
  "architecture-trip-to-argentinauruguay", // 12517 — Argentina + Uruguay (to 29 Nov 2026)
];

// Legacy WordPress editions kept on the map. Their pin colour follows the
// backend's tripType like every other trip (most are Catalogue trips now; a
// Past one gets the grey "Past trip" pin) — see lib/tripTypes for the
// fallback used when a payload has no tripType.
const MAP_LEGACY_SLUGS: readonly string[] = [
  "architecture-trip-to-dubai-and-abu-dhabi", // 7114 — 14–20 Jan 2024
  "architecture-trip-andalusia", // 7603 — 28 Dec 2024 – 5 Jan 2025
  "trip-of-architecture-and-design-milan", // 7781 — 31 Oct – 3 Nov 2024
  "venice-art-biennale-architecture-2024", // 7888 — 2024 season
  "study-trip-to-copenhagen-2023", // 8093 — 3–8 Jul 2023
  "workshop-for-architectours-in-venice-2023", // 8417 — 11–17 Sep 2023
  "architecture-trip-to-oslo-norway", // 9575 — 18 Jun – 1 Jul 2024
  "architectural-trip-to-seattle-and-vancouver", // 9582 — 1–9 Sep 2025
  "architecture-trip-to-andalusia-an-architecture-of-the-senses", // 9875 — 28 Dec 2023 – 3 Jan 2024
  "milan-salone-del-mobile", // 9938 — 22–26 Apr 2026
  "venice-biennale-architecture-2025", // 10823 — Sep 2025
  "professional-architectural-trip-to-barcelona-uia-congress-special-architectural-tours", // 12022 — ends 2 Jul 2026
];

// Catalog trips — offered on request, blue "CATALOG TRIP" pins on the map and a
// "Catalog" badge on trip cards. Grouped by the backend's `continent` value, in
// display order.
export const CATALOG_TRIPS_BY_REGION: ReadonlyArray<{ region: string; slugs: readonly string[] }> =
  [
    {
      region: "European Architecture",
      slugs: [
        "alvar-aalto-architecture", // Finland: Alvar Aalto (on request; destination record, see below)
        "dutch-architecture",
        "french-architecture-firminy-le-corbusier-jean-nouvel",
        "contemporary-architecture-london-olympics",
        "basel-architecture-ronchamp-le-corbusier",
        "swedish-danish-architecture",
        "architecture-of-france", // France and Switzerland: Le Corbusier
        "switzerland-architecture-peter-zumthor",
        "german-architecture-mies-van-der-rohe-bauhaus",
        "glasgow", // Glasgow and Edinburgh: Mackintosh's Modernism
      ],
    },
    {
      region: "Mediterranean-European Architecture",
      slugs: [
        "spanish-architecture-catalan-modernism",
        "cultural-activities",
        "portuguese-architecture-of-light-alvaro-siza",
        "italian-architecture",
        "greek-architecture",
      ],
    },
    {
      region: "America",
      slugs: [
        "new-york-architecture",
        "brazilian-architecture-niemeyer",
        "chile-architecture-landscape",
        "peru-architecture",
        "mexican-architecture-luis-barragan",
      ],
    },
    {
      region: "Asia and Oceania",
      slugs: [
        "ancient-indian-architecture-chandigarh-le-corbusier",
        "modern-japanese-architecture-metabolism-tadao-ando-toyoo-ito",
        "chinese-architecture",
      ],
    },
    {
      region: "Africa and Middle East",
      slugs: ["dubai-abu-dhabi-architecture-buildings"],
    },
  ];

export const CATALOG_TRIP_SLUGS: ReadonlySet<string> = new Set(
  CATALOG_TRIPS_BY_REGION.flatMap((g) => g.slugs),
);

export const CATALOG_SLUG_TO_REGION: ReadonlyMap<string, string> = new Map(
  CATALOG_TRIPS_BY_REGION.flatMap((g) => g.slugs.map((slug) => [slug, g.region] as const)),
);

export function isCatalogTrip(trip: {
  slug?: string;
  mapCategoryOverride?: string | null;
}): boolean {
  if (trip.mapCategoryOverride === "catalog") return true;
  if (trip.slug && CATALOG_TRIP_SLUGS.has(trip.slug)) return true;
  return false;
}

// Catalog entries that exist only as a destination record (no tour row) — e.g. the
// on-request "Finland: Alvar Aalto" listing, distinct from the dated Aalto tour
// (architecture-trip-to-helsinki-alvar-aalto), which stays an Open trip.
const CATALOG_DESTINATION_SLUGS: ReadonlySet<string> = new Set(["alvar-aalto-architecture"]);
// Programme text of those on-request listings: the same Aalto itinerary as the
// dated trip's static copy (explicit, reviewed 05/12; it used to be found by
// the keyword rule "aalto" in findStaticTrip).
const CATALOG_DESTINATION_STATIC: Readonly<Record<string, string>> = {
  "alvar-aalto-architecture": "architecture-trip-to-helsinki-alvar-aalto",
};

function catalogDestinationToTrip(d: Destination): Trip {
  const lang = getSiteLang();
  const onRequest =
    lang === "es" ? "Fechas a petición" : lang === "fr" ? "Sur demande" : "Dates on request";
  const lat = d.latitude ?? null;
  const lng = d.longitude ?? null;
  return {
    slug: d.slug,
    destination: d.name,
    country: d.country,
    continent: d.continent,
    image: d.image,
    month: onRequest,
    dates: onRequest,
    price: "On request",
    status: "Open",
    departures: [],
    lat,
    lng,
    map: lat != null && lng != null ? latLngToMapPercent(lat, lng) : undefined,
    mapCategoryOverride: "catalog",
  };
}

async function fetchCatalogDestinationTrips(): Promise<Trip[]> {
  try {
    const destinations = await fetchDestinationsInternal();
    return destinations
      .filter((d) => CATALOG_DESTINATION_SLUGS.has(d.slug))
      .map(catalogDestinationToTrip);
  } catch {
    return [];
  }
}

const MAP_TRIP_SLUGS: readonly string[] = [
  ...MAP_UPCOMING_SLUGS,
  ...MAP_LEGACY_SLUGS,
  ...CATALOG_TRIP_SLUGS,
];

function getMotFallbackImage(mot: MotTripListItem): string {
  if (mot.hero_image && mot.hero_image.trim().length > 0) {
    const fixed = fixImageUrl(mot.hero_image);
    if (fixed && fixed.trim().length > 0) return fixed;
  }
  const text = `${mot.destination || ""} ${mot.title || ""} ${mot.slug || ""}`.toLowerCase();
  if (text.includes("southern-france") || text.includes("marseille") || text.includes("firminy")) {
    return "https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1200&q=80";
  }
  if (text.includes("lyon") || text.includes("basel") || text.includes("rhine")) {
    return "https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=1200&q=80";
  }
  if (text.includes("barcelona")) return barcelona;
  if (text.includes("chicago") || text.includes("los angeles") || text.includes("california"))
    return chicago;
  if (text.includes("japan") || text.includes("tokyo")) return tokyo;
  return hero;
}

export const DEFAULT_MOT_TRIPS: MotTripListItem[] = [
  {
    id: "mot-southern-france",
    slug: "southern-france",
    title: "Southern France — Marseille to Firminy",
    destination: "Marseille, Firminy & Ronchamp",
    status: "active",
    currency: "EUR",
    starting_price: 1490,
    min_days: 4,
    hero_image:
      "https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1200&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1200&q=80",
    ],
  },
  {
    id: "mot-lyon-and-basel",
    slug: "lyon-and-basel",
    title: "Lyon & Basel — Le Corbusier and the Rhine",
    destination: "Lyon, La Tourette & Basel",
    status: "active",
    currency: "EUR",
    starting_price: 1850,
    min_days: 5,
    hero_image:
      "https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=1200&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=1200&q=80",
    ],
  },
  {
    id: "mot-barcelona-and-catalonia",
    slug: "barcelona-and-catalonia",
    title: "Barcelona & Catalonia — Modernism to Contemporary",
    destination: "Barcelona, Girona & Reus",
    status: "active",
    currency: "EUR",
    starting_price: 1350,
    min_days: 4,
    hero_image:
      "https://images.unsplash.com/photo-1583422409516-2895a77efded?auto=format&fit=crop&w=1200&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1583422409516-2895a77efded?auto=format&fit=crop&w=1200&q=80",
    ],
  },
  {
    id: "mot-japan-tokyo-kyoto",
    slug: "japan-tokyo-kyoto",
    title: "Japan — Tokyo, Kyoto & Naoshima Architecture",
    destination: "Tokyo, Kyoto & Naoshima",
    status: "active",
    currency: "EUR",
    starting_price: 2450,
    min_days: 7,
    hero_image:
      "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=1200&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=1200&q=80",
    ],
  },
];

export const DEFAULT_MOT_TRIP_DETAILS: Record<string, MotTrip> = {
  "barcelona-and-catalonia": {
    id: "mot-barcelona-and-catalonia",
    slug: "barcelona-and-catalonia",
    title: "Barcelona & Catalonia — Modernism to Contemporary",
    destination: "Barcelona, Girona & Reus",
    country: "Spain",
    summary:
      "Immerse yourself in Antoni Gaudí's masterpiece Sagrada Família, Catalan Modernism, and world-class contemporary architecture across Barcelona.",
    hero_image:
      "https://images.unsplash.com/photo-1583422409516-2895a77efded?auto=format&fit=crop&w=1200&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1583422409516-2895a77efded?auto=format&fit=crop&w=1200&q=80",
    ],
    currency: "EUR",
    min_days: 4,
    starting_price: 1350,
    season_months: ["Mar", "Apr", "May", "Jun", "Jul", "Sep", "Oct", "Nov"],
    start_weekdays: ["Tue", "Fri"],
    booking_lead_days: 14,
    min_pax: 2,
    max_pax: 16,
    activity_level: "Moderate",
    city_nights: [
      { city: "Barcelona", nights: 3 },
      { city: "Girona", nights: 1 },
    ],
    deposit_per_person: 300,
    pre_night_price_per_person: 160,
    booking_conditions: ["Flexible cancellation up to 30 days prior to departure."],
    cancellation_terms: ["Full refund minus deposit up to 30 days before start date."],
    packages: [
      {
        id: "pkg-std",
        name: "Standard Package",
        description: "4-star boutique hotel & Sagrada Família priority access",
        price: 1350,
      },
    ],
    addons: [],
    itinerary: [
      {
        id: "day-1",
        day_number: 1,
        title: "Arrival in Barcelona & Gothic Quarter",
        body: "Check in and guided orientation walk through Barcelona's historic architecture.",
      },
      {
        id: "day-2",
        day_number: 2,
        title: "Gaudí Masterpieces & Eixample",
        body: "Exclusive architectural tour of Sagrada Família, Casa Batlló & Park Güell.",
      },
      {
        id: "day-3",
        day_number: 3,
        title: "Mies van der Rohe Pavilion & Montjuïc",
        body: "Private visit to the Barcelona Pavilion and Olympic Ring masterplan.",
      },
      {
        id: "day-4",
        day_number: 4,
        title: "Girona Old Town & Return Departure",
        body: "Excursion to Girona's medieval quarter and modern interventions.",
      },
    ],
    highlights: [
      {
        id: "h-1",
        sort_order: 1,
        title: "Sagrada Família & Casa Batlló",
        description: "Antoni Gaudí's iconic modernist architectural landmarks.",
      },
      {
        id: "h-2",
        sort_order: 2,
        title: "Barcelona Pavilion by Mies van der Rohe",
        description: "A foundational icon of modern 20th-century architecture.",
      },
    ],
  },
  "japan-tokyo-kyoto": {
    id: "mot-japan-tokyo-kyoto",
    slug: "japan-tokyo-kyoto",
    title: "Japan — Tokyo, Kyoto & Naoshima Architecture",
    destination: "Tokyo, Kyoto & Naoshima",
    country: "Japan",
    summary:
      "Experience Japan's architectural contrast: Tokyo's avant-garde skyscrapers, Kyoto's traditional wooden sanctuaries, and Tadao Ando's Naoshima art island.",
    hero_image:
      "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=1200&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=1200&q=80",
    ],
    currency: "EUR",
    min_days: 7,
    starting_price: 2450,
    season_months: ["Mar", "Apr", "May", "Sep", "Oct", "Nov"],
    start_weekdays: ["Mon", "Thu"],
    booking_lead_days: 21,
    min_pax: 2,
    max_pax: 16,
    activity_level: "Moderate",
    city_nights: [
      { city: "Tokyo", nights: 3 },
      { city: "Kyoto", nights: 2 },
      { city: "Naoshima", nights: 2 },
    ],
    deposit_per_person: 500,
    pre_night_price_per_person: 220,
    booking_conditions: ["Flexible cancellation up to 30 days prior to departure."],
    cancellation_terms: ["Full refund minus deposit up to 30 days before start date."],
    packages: [
      {
        id: "pkg-std",
        name: "Standard Package",
        description: "4-star hotels, bullet train pass & art island ferry entries",
        price: 2450,
      },
    ],
    addons: [],
    itinerary: [
      {
        id: "day-1",
        day_number: 1,
        title: "Arrival in Tokyo & Ginza/Omotesando Tour",
        body: "Check in and guided tour of SANAA, Herzog & de Meuron, and Toyo Ito flagship buildings.",
      },
      {
        id: "day-2",
        day_number: 2,
        title: "Yoyogi & Modernist Tokyo",
        body: "Kenzo Tange's Olympic Gymnasiums and Ueno National Museum of Western Art by Le Corbusier.",
      },
      {
        id: "day-3",
        day_number: 3,
        title: "Shinkansen to Kyoto & Temple Architecture",
        body: "High-speed train to Kyoto; visit Katsura Imperial Villa and Kinkaku-ji.",
      },
      {
        id: "day-4",
        day_number: 4,
        title: "Kyoto Contemporary & Joiner Tradition",
        body: "Explore Kyoto Station by Hiroshi Hara and traditional machiya carpentry.",
      },
      {
        id: "day-5",
        day_number: 5,
        title: "Naoshima Art Island & Chichu Art Museum",
        body: "Ferry to Naoshima; full day exploring Tadao Ando's underground museum and Benesse House.",
      },
      {
        id: "day-6",
        day_number: 6,
        title: "Teshima Art Museum & Lee Ufan Museum",
        body: "Excursion to Ryue Nishizawa's Teshima Art Museum concrete water drop structure.",
      },
      {
        id: "day-7",
        day_number: 7,
        title: "Return Transfer & Departure",
        body: "Transfer to Osaka/Tokyo airport for international departure flight.",
      },
    ],
    highlights: [
      {
        id: "h-1",
        sort_order: 1,
        title: "Naoshima & Teshima Art Islands",
        description: "Tadao Ando and Ryue Nishizawa's subterranean museum architecture.",
      },
      {
        id: "h-2",
        sort_order: 2,
        title: "Omotesando Architecture Avenue",
        description: "Flagship architectural masterpieces by Pritzker Prize winners in Tokyo.",
      },
    ],
  },
  "southern-france": {
    id: "mot-southern-france",
    slug: "southern-france",
    title: "Southern France — Marseille to Firminy",
    destination: "Marseille, Firminy & Ronchamp",
    country: "France",
    summary:
      "Discover iconic masterpieces by Le Corbusier and modern French masters along the Mediterranean coast through Provence and Firminy.",
    hero_image:
      "https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1200&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1200&q=80",
    ],
    currency: "EUR",
    min_days: 4,
    starting_price: 1490,
    season_months: ["May", "Jun", "Jul", "Aug", "Sep", "Oct"],
    start_weekdays: ["Mon", "Thu"],
    booking_lead_days: 14,
    min_pax: 2,
    max_pax: 16,
    activity_level: "Moderate",
    city_nights: [
      { city: "Marseille", nights: 2 },
      { city: "Firminy", nights: 2 },
    ],
    deposit_per_person: 300,
    pre_night_price_per_person: 150,
    booking_conditions: ["Flexible cancellation up to 30 days prior to departure."],
    cancellation_terms: ["Full refund minus deposit up to 30 days before start date."],
    packages: [
      {
        id: "pkg-std",
        name: "Standard Package",
        description: "4-star hotels & guided architectural visits",
        price: 1490,
      },
    ],
    addons: [],
    itinerary: [
      {
        id: "day-1",
        day_number: 1,
        title: "Arrival in Marseille & Unité d'Habitation",
        body: "Check into your hotel and explore Le Corbusier's famous Cité Radieuse.",
      },
      {
        id: "day-2",
        day_number: 2,
        title: "Marseille Architecture & MuCEM",
        body: "Guided tour of MuCEM and old port architectural interventions.",
      },
      {
        id: "day-3",
        day_number: 3,
        title: "Travel to Firminy & Site Le Corbusier",
        body: "Discover the largest Le Corbusier architectural ensemble in Europe.",
      },
      {
        id: "day-4",
        day_number: 4,
        title: "Ronchamp Chapel Excursion & Departure",
        body: "Visit Notre Dame du Haut in Ronchamp before farewell transfer.",
      },
    ],
    highlights: [
      {
        id: "h-1",
        sort_order: 1,
        title: "Unité d'Habitation Marseille",
        description: "Le Corbusier's pioneering modern living vertical city.",
      },
      {
        id: "h-2",
        sort_order: 2,
        title: "Firminy-Vert Complex",
        description: "Europe's largest Le Corbusier urban site including Church of Saint-Pierre.",
      },
    ],
  },
  "lyon-and-basel": {
    id: "mot-lyon-and-basel",
    slug: "lyon-and-basel",
    title: "Lyon & Basel — Le Corbusier and the Rhine",
    destination: "Lyon, La Tourette & Basel",
    country: "France / Switzerland",
    summary:
      "Explore Couvent Sainte Marie de La Tourette, Vitra Design Campus in Weil am Rhein, and contemporary architectural highlights of Basel.",
    hero_image:
      "https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=1200&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=1200&q=80",
    ],
    currency: "EUR",
    min_days: 5,
    starting_price: 1850,
    season_months: ["Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct"],
    start_weekdays: ["Mon", "Wed"],
    booking_lead_days: 14,
    min_pax: 2,
    max_pax: 16,
    activity_level: "Moderate",
    city_nights: [
      { city: "Lyon", nights: 2 },
      { city: "Basel", nights: 3 },
    ],
    deposit_per_person: 350,
    pre_night_price_per_person: 180,
    booking_conditions: ["Flexible cancellation up to 30 days prior to departure."],
    cancellation_terms: ["Full refund minus deposit up to 30 days before start date."],
    packages: [
      {
        id: "pkg-std",
        name: "Standard Package",
        description: "4-star hotels, Vitra Campus entry & guided tours",
        price: 1850,
      },
    ],
    addons: [],
    itinerary: [
      {
        id: "day-1",
        day_number: 1,
        title: "Arrival in Lyon & Historic Old Town",
        body: "Check into Lyon hotel and orientation walk.",
      },
      {
        id: "day-2",
        day_number: 2,
        title: "Sainte Marie de La Tourette Convent",
        body: "Full day excursion to Le Corbusier's monastery masterpiece in Éveux.",
      },
      {
        id: "day-3",
        day_number: 3,
        title: "Transfer to Basel & Rhine Promenade",
        body: "Scenic train journey across the border into Basel, Switzerland.",
      },
      {
        id: "day-4",
        day_number: 4,
        title: "Vitra Design Campus & Weil am Rhein",
        body: "Explore buildings by Frank Gehry, Zaha Hadid, Herzog & de Meuron, and Tadao Ando.",
      },
      {
        id: "day-5",
        day_number: 5,
        title: "Basel Contemporary Architecture & Departure",
        body: "Visit Fondation Beyeler and Kunstmuseum Basel before departure.",
      },
    ],
    highlights: [
      {
        id: "h-1",
        sort_order: 1,
        title: "Couvent de La Tourette",
        description: "Le Corbusier's brutalist Dominican monastery.",
      },
      {
        id: "h-2",
        sort_order: 2,
        title: "Vitra Campus",
        description: "World-class architectural park showcasing world-renowned architects.",
      },
    ],
  },
};

// Approximate map coordinates for the canonical Make-Your-Own-Trip routes, so
// they always get a pin on the homepage world map even when the text-based
// geocoder (resolveTripCoords) can't place them (e.g. "lyon-and-basel").
const MOT_MAP_COORDS: Record<
  string,
  { lat: number; lng: number; country: string; continent: string }
> = {
  "southern-france": { lat: 43.2965, lng: 5.3698, country: "France", continent: "Europe" }, // Marseille
  "lyon-and-basel": { lat: 45.764, lng: 4.8357, country: "France", continent: "Europe" }, // Lyon
};

/**
 * `english`: the same MOT trip from the untranslated list (ES / FR sites).
 * Pin place and region are looked up by name, and the dictionary knows the
 * English names only: the Spanish "Dubái" / French "Dubaï" fell back to
 * Europe and a Paris pin (QA 12/12 #5 — the map's region counts differed).
 */
export function motTripToMapTrip(mot: MotTripListItem, english?: MotTripListItem): Trip {
  const destination = mot.destination || mot.title || "Custom Architecture Trip";
  const cleanSlug = mot.slug
    .toLowerCase()
    .replace(/^(mot-|make-your-own-trip-|make-your-own-trip\/)/, "");
  const forced = MOT_MAP_COORDS[normalizeMotSlug(cleanSlug)] ?? MOT_MAP_COORDS[cleanSlug];
  const place = english ?? mot;
  const resolved = resolveTripCoords({
    slug: mot.slug,
    title: place.title,
    city: place.destination || "",
    country: "",
    heroImage: mot.hero_image || "",
    gallery: mot.gallery || [],
    meta: [],
    relatedSlugs: [],
    departures: [],
  });

  const lat = forced?.lat ?? resolved.lat ?? 48.8566;
  const lng = forced?.lng ?? resolved.lng ?? 2.3522;
  const country = forced?.country ?? resolved.country ?? (mot.destination || "Worldwide");
  const continent = forced?.continent ?? resolved.continent ?? "Europe";

  return {
    slug:
      mot.slug.startsWith("make-your-own-trip") || mot.slug.startsWith("mot")
        ? mot.slug
        : `mot-${mot.slug}`,
    destination: cleanTripTitle(mot.title) || destination,
    country,
    continent,
    image: getMotFallbackImage(mot),
    month: "Flexible Dates",
    dates: "Choose your dates",
    price: mot.starting_price
      ? `From ${mot.currency === "USD" ? "$" : "€"}${Math.round(mot.starting_price)}`
      : "On request",
    status: "Open",
    bookingCtaLabel: "Customize & Book",
    duration: localizeDuration(`${mot.min_days || 3}+ days`),
    lat,
    lng,
    map: latLngToMapPercent(lat, lng),
    departures: [],
    // Blue "catalog" pin on the world map (routing still goes to the MYO page).
    mapCategoryOverride: "customize",
  };
}

export async function fetchMapTripsInternal(): Promise<Trip[]> {
  const allow = new Set(MAP_TRIP_SLUGS);
  let standardTrips: Trip[] = [];
  try {
    const lang = getSiteLang();
    const res = await apiFetch<PublicTourListResponse>(
      `/tours?site=trip&limit=2000${lang !== "en" ? `&lang=${lang}` : ""}`,
    );

    // Map-pin resolution (below) matches against English place names and must
    // never run on translated text. On a localized site, fetch the same trips
    // untranslated once, purely for that lookup; the English site never
    // translates in the first place so this is skipped there.
    let enBySlug: Map<string, PublicTourListItem> | null = null;
    if (lang !== "en") {
      try {
        const enRes = await apiFetch<PublicTourListResponse>(`/tours?site=trip&limit=2000`);
        enBySlug = new Map(enRes.data.map((it) => [it.slug, it]));
      } catch {
        enBySlug = null; // best effort — falls back to (possibly translated) item text
      }
    }
    const textFor = (item: PublicTourListItem) => enBySlug?.get(item.slug);

    standardTrips = res.data
      .filter((item) => allow.has(item.slug))
      .map((item) => {
        const trip = toTrip(item, textFor(item));
        // Backend tripType (catalogue / open / past) already decided the status.
        if (item.tripType) return trip;
        // Catalog trips keep toTrip's status (never "Completed"); the blue pin comes from mapCategoryOverride.
        if (CATALOG_TRIP_SLUGS.has(item.slug)) return trip;
        return {
          ...trip,
          status: LEGACY_PAST_SLUGS.has(item.slug)
            ? ("Past" as const)
            : normalizeTripStatus(
                item.status,
                item.returnDate ?? item.departureDate,
                item.departures,
              ),
        };
      });

    // Any other published trip with a destination, a real price and a scheduled date --
    // e.g. one created via Admin Portal -> Destination -> Trip -- also gets an "Open"
    // (orange) pin on the map automatically, even if it isn't in the curated
    // MAP_TRIP_SLUGS list above. It is never treated as a Make Your Own Trip.
    const extraOpenTrips = res.data
      .filter((item) => {
        if (allow.has(item.slug)) return false;
        if (item.tripType && item.tripType !== "open") return false;
        const hasDestination = !!(item.city || item.country || item.title);
        const hasPrice = !!item.price && !/on request|a petici[oó]n|sur demande/i.test(item.price);
        const hasDate =
          (item.departures && item.departures.length > 0) || !!item.departureDate || !!item.dates;
        const resolved = resolveTripCoords(item, undefined, textFor(item));
        const hasCoords =
          (item.lat != null && item.lng != null) || (resolved.lat != null && resolved.lng != null);
        return hasDestination && hasPrice && hasDate && hasCoords;
      })
      // Keeps toTrip's status: a Full open trip stays Open, with its Full marker.
      .map((item) => toTrip(item, textFor(item)));

    // Every Past trip of the API gets its grey pin when it has a location, not
    // only the hand-picked slugs above — the map legend's "Past trips" count
    // must match the homepage "Show past trips" shelf (client T11/T16).
    const extraPastTrips = res.data
      .filter((item) => !allow.has(item.slug) && item.tripType === "past")
      .map((item) => toTrip(item, textFor(item)))
      .filter((trip) => trip.lat != null && trip.lng != null);

    const catalogDestinationTrips = await fetchCatalogDestinationTrips();
    standardTrips = [
      ...standardTrips,
      ...extraOpenTrips,
      ...extraPastTrips,
      ...catalogDestinationTrips,
    ];
  } catch {
    standardTrips = staticFallbackTrips(TRIPS.filter((t) => allow.has(t.slug)));
  }

  // Make Your Own Trips ("Customize & Book" pins): exactly the trips published
  // in Admin -> Make Your Own Trip (client 05/12 #8). fetchMotTripsInternal
  // already falls back to DEFAULT_MOT_TRIPS when the API call fails; an empty
  // successful list means no pins (the defaults used to be appended: 6 pins
  // for 4 published trips).
  let motList: MotTripListItem[] = [];
  try {
    motList = [...(await fetchMotTripsInternal())];
  } catch {
    motList = [];
  }

  // Deduplicate: remove any MOT trip that duplicates a standard tour already on the map
  const standardSlugs = new Set(standardTrips.map((t) => t.slug.toLowerCase()));
  const uniqueMotList = motList.filter((m) => {
    const raw = m.slug.toLowerCase();
    const clean = raw.replace(/^(mot-|make-your-own-trip-)/, "");
    return !standardSlugs.has(clean) && !standardSlugs.has(raw);
  });

  // ES / FR: place the pins from the English names (see motTripToMapTrip).
  let motEnglish: Map<string, MotTripListItem> | null = null;
  if (getSiteLang() !== "en" && uniqueMotList.length) {
    try {
      const en = await apiFetch<MotTripListItem[]>(
        "/mot/public/trips",
        undefined,
        WE_TRAVEL_API_ROOT_URL,
      );
      motEnglish = Array.isArray(en) ? new Map(en.map((m) => [m.slug, m])) : null;
    } catch {
      motEnglish = null; // best effort: the translated names, as before
    }
  }
  const motMapTrips = uniqueMotList.map((m) => motTripToMapTrip(m, motEnglish?.get(m.slug)));

  return [...standardTrips, ...motMapTrips];
}

/**
 * A draft / unpublished trip through the admin's signed preview link
 * (?preview=<token>, platform tests 25/11 #1.5). No static fallback: an
 * invalid or expired token simply finds nothing.
 */
export async function fetchTripPreviewInternal(slug: string, preview: string): Promise<Trip | undefined> {
  if (!slug || !preview) return undefined;
  try {
    const lang = getSiteLang();
    const langParam = lang !== "en" ? `&lang=${lang}` : "";
    const item = await apiFetch<PublicTourDetail>(
      `/tours/${encodeURIComponent(slug)}?site=trip${langParam}&preview=${encodeURIComponent(preview)}`,
    );
    return item && item.slug ? toTripDetail(item) : undefined;
  } catch {
    return undefined;
  }
}

export async function fetchTripInternal(slug: string): Promise<Trip | undefined> {
  if (!slug) return undefined;
  if (CATALOG_DESTINATION_SLUGS.has(slug)) {
    const base = (await fetchCatalogDestinationTrips()).find((t) => t.slug === slug);
    if (base) return { ...findStaticTrip(CATALOG_DESTINATION_STATIC[slug] ?? slug), ...base };
  }
  try {
    const lang = getSiteLang();
    const langParam = lang !== "en" ? `&lang=${lang}` : "";
    const item = await apiFetch<PublicTourDetail>(
      `/tours/${encodeURIComponent(slug)}?site=trip${langParam}`,
    );
    if (item && item.slug) {
      return toTripDetail(item);
    }
    console.warn(
      `[fetchTripInternal] API returned empty result for slug "${slug}", falling back to static trip data.`,
    );
    return findStaticTrip(slug);
  } catch (error) {
    console.warn(
      `[fetchTripInternal] Failed to fetch trip for slug "${slug}" from API, falling back to static trip data:`,
      error,
    );
    return findStaticTrip(slug);
  }
}

// ── Make Your Own Trip (MOT) — standalone product in we_travel_service ──
// MOT is its own catalogue / booking / payment entity: nothing here touches the
// regular trip or booking flow. Reads go through a server function (SSR proxy);
// quote / checkout / confirm are browser-direct so the customer bearer token
// reaches the backend.
const MOT_API_URL = import.meta.env.VITE_API_BASE_URL
  ? `${import.meta.env.VITE_API_BASE_URL}/mot/public`
  : "http://localhost:8000/we-travel/api/v1/mot/public";

export interface MotAddon {
  id: string;
  config_id: string;
  title: string;
  description?: string | null;
  image_url?: string | null;
  price: number;
  currency: string;
  pricing_type: "PER_PERSON" | "PER_BOOKING" | "PER_ROOM" | "PER_NIGHT";
  category: string;
  is_default: boolean;
  max_quantity: number;
  is_active: boolean;
}

export interface MotCityNight {
  city: string;
  country?: string | null;
  nights: number;
}
export interface MotPackage {
  id: string;
  name: string;
  price: number;
  description?: string | null;
  deposit_amount?: number | null;
  currency?: string;
  min_pax?: number | null;
  max_pax?: number | null;
}
export interface MotItineraryDay {
  id: string;
  day_number: number;
  title?: string | null;
  body?: string | null;
  image_url?: string | null;
}
export interface MotHighlight {
  id: string;
  sort_order: number;
  title?: string | null;
  description?: string | null;
  image_url?: string | null;
}

export interface MotTripListItem {
  id: string;
  slug: string;
  title: string;
  destination?: string | null;
  status: string;
  currency: string;
  starting_price: number;
  min_days: number;
  hero_image?: string | null;
  gallery?: string[];
}

export interface MotTrip {
  id: string;
  slug: string;
  title: string;
  destination?: string | null;
  country?: string | null;
  summary?: string | null;
  hero_image?: string | null;
  gallery: string[];
  currency: string;
  min_days: number;
  starting_price: number;
  season_months: string[];
  start_weekdays: string[];
  booking_lead_days: number;
  min_pax: number;
  max_pax: number;
  activity_level: string;
  city_nights: MotCityNight[];
  deposit_per_person: number;
  pre_night_price_per_person: number;
  booking_conditions: string[];
  cancellation_terms: string[];
  transportation?: string | null;
  included?: string[];
  not_included?: string[];
  packages?: MotPackage[];
  duration_flex_days?: number;
  extra_night_land_price_per_person?: number;
  flight_service_fee?: number;
  flight_card_fee_percent?: number;
  co2_min_amount?: number;
  co2_max_amount?: number;
  addons: MotAddon[];
  itinerary: MotItineraryDay[];
  highlights: MotHighlight[];
  /** Admin → Site settings → Booking defaults → insurance clauses PDF (QA 12/12 #3). */
  insurance_clauses_url?: string | null;
}

export interface MotAvailableDates {
  slug: string;
  year: number;
  allowed_months: string[];
  allowed_weekdays: string[];
  min_lead_days: number;
  available_dates: string[];
}
export interface MotQuoteBreakdown {
  currency: string;
  land: number;
  hotels: number;
  flights: number;
  /** Flight Service Fee: per-traveller fee × everyone on a flight booked through us. */
  flight_fees: number;
  /** Card fee on the total booking amount (every booking); absent on older backends. */
  card_fee?: number;
  card_fee_percent?: number;
  addons: number;
  pre_night: number;
  duration_adjust: number;
  /** Voluntary "Save Carbon CO2" contribution included in grand_total (absent on older backends). */
  co2_offset?: number;
  discount: number;
  deposit: number;
  grand_total: number;
  due_now: number;
  pending_balance: number;
}
export interface MotScheduleRow {
  name: string;
  kind: string;
  due_date?: string | null;
  amount: number;
  currency: string;
}
export interface MotQuoteResponse {
  quote_id: string;
  expires_at: string;
  breakdown: MotQuoteBreakdown;
  schedule: MotScheduleRow[];
  warnings: string[];
  discount_code_valid?: boolean | null;
  discount_code_message?: string | null;
  promotion_password_valid?: boolean | null;
  promotion_password_message?: string | null;
}
export interface MotScheduleOut {
  id: string;
  sort_order: number;
  name?: string | null;
  kind: string;
  due_date?: string | null;
  amount: number;
  currency: string;
  status: string;
  paid_at?: string | null;
}
export interface MotCheckoutResponse {
  id: string;
  reference?: string | null;
  status: string;
  payment_status: string;
  currency: string;
  grand_total: number;
  due_now: number;
  pending_balance: number;
  client_secret?: string | null;
  payment_intent_id?: string | null;
  paypal_order_id?: string | null;
  /** Global Payments Open Banking (Bank Transfer → pay by bank). */
  bank_transaction_id?: string | null;
  bank_redirect_url?: string | null;
  /** false only on a http://localhost dev site with no return bridge — the bank's
   *  "Return to merchant" can't reach us, so the bank opens in a new tab. */
  bank_return_reachable?: boolean | null;
  paid_amount?: number;
  schedule: MotScheduleOut[];
}
export interface MotHotelResult {
  hotel_id: string;
  name: string;
  stars?: number;
  rating?: number;
  address?: string;
  image_url?: string;
  room_type?: string | null;
  /** Bed configuration set by the admin; null = not specified (never guessed). */
  bed_type?: "SINGLE" | "DOUBLE" | "TWIN" | "TRIPLE" | null;
  /** Guests the room sleeps, derived from bed_type by the backend. */
  capacity?: number | null;
  price_per_night: number;
  total_price?: number;
  currency?: string;
  cancellation_policy?: string;
}
export interface MotFlightResult {
  offer_id?: string;
  flight_ref?: string;
  search_id?: string;
  provider?: string;
  airline?: string;
  flight_number?: string;
  origin?: string;
  destination?: string;
  departure_time?: string;
  arrival_time?: string;
  return_departure_time?: string | null;
  return_arrival_time?: string | null;
  duration?: string;
  stops?: number;
  cabin_class?: string;
  baggage_included?: string;
  is_fare_families?: boolean;
  available_seats?: number | null;
  booked_seats?: number | null;
  is_sold_out?: boolean;
  ticket_issue_date_limit?: string | null;
  price_per_passenger?: number;
  total_price?: number;
  price?: number;
  currency?: string;
  summary?: string;
  [k: string]: unknown;
}
export interface MotFlightSearchResult {
  flights: MotFlightResult[];
  alternatives: MotFlightResult[];
  message: string | null;
  search_id: string | null;
}
export interface MotAirport {
  iata: string;
  name?: string | null;
  country?: string | null;
  is_city?: boolean;
  is_train_or_bus?: boolean;
}
export interface MotFlightLeg {
  origin: string;
  destination: string;
  departure_date: string;
}
export interface MotFlightPaxInput {
  adults: number;
  children?: number;
  youths?: number;
  infants?: number;
  adult_residents?: number;
  child_residents?: number;
  youth_residents?: number;
  infant_residents?: number;
}

async function motFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${MOT_API_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    // Pydantic validator messages arrive as "Value error, <reason>" — show just the reason.
    const detail = Array.isArray(body?.detail)
      ? body.detail
          .map((d: { msg?: string }) => (d?.msg ?? "").replace(/^Value error, /, ""))
          .join("; ")
      : body?.detail;
    throw new Error(detail || body?.error || `Request failed with status ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export function normalizeMotSlug(slug: string): string {
  if (!slug) return "";
  const s = slug
    .toLowerCase()
    .replace(/^(mot-|make-your-own-trip-|make-your-own-trip\/)/, "")
    .trim();
  if (
    s === "sur-de-francia" ||
    s === "sud-de-la-france" ||
    s === "trip-architecture-south-of-france" ||
    s === "southern-france"
  ) {
    return "southern-france";
  }
  if (
    s === "lyon-y-basilea" ||
    s === "lyon-et-bale" ||
    s === "lyon-et-bâle" ||
    s === "lyon-and-basel"
  ) {
    return "lyon-and-basel";
  }
  return s;
}

const MOT_MONTH_MAP: Record<string, number> = {
  jan: 0,
  january: 0,
  ene: 0,
  enero: 0,
  janv: 0,
  janvier: 0,
  feb: 1,
  february: 1,
  febr: 1,
  febrero: 1,
  fevr: 1,
  fevrier: 1,
  mar: 2,
  march: 2,
  marzo: 2,
  mars: 2,
  apr: 3,
  april: 3,
  abr: 3,
  abril: 3,
  avr: 3,
  avril: 3,
  may: 4,
  mayo: 4,
  mai: 4,
  jun: 5,
  june: 5,
  junio: 5,
  juin: 5,
  jul: 6,
  july: 6,
  julio: 6,
  juil: 6,
  juillet: 6,
  aug: 7,
  august: 7,
  ago: 7,
  agosto: 7,
  aout: 7,
  sep: 8,
  september: 8,
  septiembre: 8,
  sept: 8,
  septembre: 8,
  oct: 9,
  october: 9,
  octubre: 9,
  octobre: 9,
  nov: 10,
  november: 10,
  noviembre: 10,
  novembre: 10,
  dec: 11,
  december: 11,
  dic: 11,
  diciembre: 11,
  decembre: 11,
};

const MOT_WEEKDAY_MAP: Record<string, number> = {
  sun: 0,
  sunday: 0,
  dom: 0,
  domingo: 0,
  dim: 0,
  dimanche: 0,
  mon: 1,
  monday: 1,
  lun: 1,
  lunes: 1,
  lundi: 1,
  tue: 2,
  tuesday: 2,
  mar: 2,
  martes: 2,
  mardi: 2,
  wed: 3,
  wednesday: 3,
  mie: 3,
  miercoles: 3,
  mer: 3,
  mercredi: 3,
  thu: 4,
  thursday: 4,
  jue: 4,
  jueves: 4,
  jeu: 4,
  jeudi: 4,
  fri: 5,
  friday: 5,
  vie: 5,
  viernes: 5,
  ven: 5,
  vendredi: 5,
  sat: 6,
  saturday: 6,
  sab: 6,
  sabado: 6,
  sam: 6,
  samedi: 6,
};

export function computeAvailableDatesForTrip(trip: MotTrip, targetYear?: number): string[] {
  const allowedMonthNums = new Set<number>();
  for (const m of trip.season_months || []) {
    const key = m.toLowerCase().slice(0, 3);
    if (MOT_MONTH_MAP[key] !== undefined) {
      allowedMonthNums.add(MOT_MONTH_MAP[key]);
    }
  }
  if (allowedMonthNums.size === 0) {
    for (let i = 0; i < 12; i++) allowedMonthNums.add(i);
  }

  const allowedWeekdayNums = new Set<number>();
  for (const w of trip.start_weekdays || []) {
    const key = w.toLowerCase().slice(0, 3);
    if (MOT_WEEKDAY_MAP[key] !== undefined) {
      allowedWeekdayNums.add(MOT_WEEKDAY_MAP[key]);
    }
  }
  if (allowedWeekdayNums.size === 0) {
    allowedWeekdayNums.add(1);
    allowedWeekdayNums.add(4);
  }

  const leadDays = trip.booking_lead_days ?? 14;
  const now = new Date();
  const earliestDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + leadDays);

  const currentYear = now.getFullYear();
  const years = targetYear ? [targetYear] : [currentYear, currentYear + 1];

  const results: string[] = [];
  for (const y of years) {
    for (let m = 0; m < 12; m++) {
      if (!allowedMonthNums.has(m)) continue;
      const daysInMonth = new Date(y, m + 1, 0).getDate();
      for (let d = 1; d <= daysInMonth; d++) {
        const testDate = new Date(y, m, d);
        if (testDate < earliestDate) continue;
        if (allowedWeekdayNums.has(testDate.getDay())) {
          const mStr = String(m + 1).padStart(2, "0");
          const dStr = String(d).padStart(2, "0");
          results.push(`${y}-${mStr}-${dStr}`);
        }
      }
    }
  }
  return results;
}

async function fetchMotTripsInternal(): Promise<MotTripListItem[]> {
  const key = `mot_trips_${getSiteLang()}`;
  return fetchWithMemoryCache(key, async () => {
    try {
      const list = await apiFetch<MotTripListItem[]>(
        `/mot/public/trips?lang=${getSiteLang()}`,
        undefined,
        WE_TRAVEL_API_ROOT_URL,
      );
      // Exactly what is published (client 05/12 #8), an empty list included.
      if (Array.isArray(list)) {
        return list.map((t) => ({
          ...t,
          hero_image: t.hero_image ? fixImageUrl(t.hero_image) : t.hero_image,
          gallery: (t.gallery ?? []).map((u) => fixImageUrl(u)),
        }));
      }
    } catch (error) {
      console.warn("[fetchMotTripsInternal] falling back to defaults:", error);
    }
    // Only when the API call failed (or answered something that is not a list).
    return DEFAULT_MOT_TRIPS;
  });
}

async function fetchMotTripInternal(slug: string): Promise<MotTrip | undefined> {
  if (!slug) return undefined;
  const normalizedSlug = normalizeMotSlug(slug);
  const cleanSlug = slug.replace(/^mot-/, "");
  const lang = getSiteLang();
  const key = `mot_trip_${slug}_${lang}`;
  return fetchWithMemoryCache(key, async () => {
    try {
      const t = await apiFetch<MotTrip>(
        `/mot/public/trips/${encodeURIComponent(normalizedSlug)}?lang=${lang}`,
        undefined,
        WE_TRAVEL_API_ROOT_URL,
      )
        .catch(() =>
          apiFetch<MotTrip>(
            `/mot/public/trips/${encodeURIComponent(cleanSlug)}?lang=${lang}`,
            undefined,
            WE_TRAVEL_API_ROOT_URL,
          ),
        )
        .catch(() =>
          apiFetch<MotTrip>(
            `/mot/public/trips/${encodeURIComponent(slug)}?lang=${lang}`,
            undefined,
            WE_TRAVEL_API_ROOT_URL,
          ),
        );
      if (t) {
        return {
          ...t,
          hero_image: t.hero_image ? fixImageUrl(t.hero_image) : t.hero_image,
          gallery: (t.gallery ?? []).map((u) => fixImageUrl(u)),
          itinerary: (t.itinerary ?? []).map((d) => ({
            ...d,
            image_url: d.image_url ? fixImageUrl(d.image_url) : d.image_url,
          })),
          highlights: (t.highlights ?? []).map((h) => ({
            ...h,
            image_url: h.image_url ? fixImageUrl(h.image_url) : h.image_url,
          })),
          addons: (t.addons ?? []).map((a) => ({
            ...a,
            image_url: a.image_url ? fixImageUrl(a.image_url) : a.image_url,
          })),
        };
      }
    } catch (error) {
      console.warn(`[fetchMotTripInternal] no MOT trip "${slug}":`, error);
    }
    return (
      DEFAULT_MOT_TRIP_DETAILS[normalizedSlug] ??
      DEFAULT_MOT_TRIP_DETAILS[cleanSlug] ??
      DEFAULT_MOT_TRIP_DETAILS[slug]
    );
  });
}

export interface MotQuotePayload {
  slug: string;
  start_date: string;
  num_pax: number;
  room_selection?: { single: number; double: number; twin: number };
  wants_pre_night?: boolean;
  pre_night_date?: string;
  // PER_PERSON add-ons send traveller_indexes (0-based) — priced per selected traveller.
  selected_addons?: Array<{ addon_id: string; quantity: number; traveller_indexes?: number[] }>;
  selected_hotels?: Array<{
    city: string;
    hotel_id?: string;
    name?: string;
    nights: number;
    price_per_night: number;
    room_type?: string;
    quantity?: number;
    capacity?: number;
    total_price?: number;
    image_url?: string;
    stars?: number;
    board?: string;
  }>;
  selected_flight?: {
    offer_id?: string;
    provider?: string;
    total_price: number;
    summary?: string;
    // Stored on the booking so staff see every leg of the chosen flight.
    airline?: string;
    flight_number?: string;
    departure_time?: string;
    cabin_class?: string;
    segments?: Array<Record<string, unknown>>;
  } | null;
  // Who the selected flight was searched for — checkout only auto-books the GDS
  // seats when these match the travellers exactly.
  flight_pax?: MotFlightPaxInput;
  flight_needed?: boolean;
  flight_mode?: "own" | "recommended" | "arrange";
  selected_package_id?: string;
  duration_adjust_nights?: number;
  payment_plan?: "full" | "deposit";
  payment_method?: string;
  discount_code?: string;
  promotion_password?: string;
  /** Optional voluntary "Save Carbon CO2" contribution in the trip currency (1–10,000). */
  co2_offset_amount?: number;
}

export interface MotCheckoutPayload {
  quote_id: string;
  buyer_name: string;
  buyer_email: string;
  buyer_phone?: string;
  passengers: Array<{
    first_name: string;
    last_name: string;
    email?: string;
    phone?: string;
    passport_number?: string;
    nationality?: string;
    date_of_birth?: string;
    address?: string;
    // Form fields 01/12 — structured address (mot_booking_passengers columns).
    address_street?: string;
    address_number?: string;
    address_floor?: string;
    postal_code?: string;
    city?: string;
    province?: string;
    country?: string;
  }>;
  flight_notes?: string;
  flight_mode?: "own" | "recommended" | "arrange";
  payment_method: "paypal" | "card" | "bank" | "openbank" | "stripe" | string;
  /** openbank only — where Global Payments sends the customer back after their bank. */
  bank_return_url?: string;
  newsletter_subscribed?: boolean;
  privacy_consent?: boolean;
  /** The checkout's consent box covers the booking conditions too. */
  terms_accepted?: boolean;
  discount_code?: string;
  promotion_password?: string;
  language?: string;
  authToken?: string;
}

export async function fetchMotAvailableDates(
  slug: string,
  year?: number,
): Promise<MotAvailableDates> {
  return motFetch<MotAvailableDates>(
    `/trips/${encodeURIComponent(slug)}/available-dates${year ? `?year=${year}` : ""}`,
  );
}

export async function searchMotHotels(payload: {
  slug: string;
  city: string;
  checkin: string;
  checkout: string;
  guests: number;
  rooms: number;
}): Promise<MotHotelResult[]> {
  // Hotel photos are uploaded in the admin; stored upload URLs are made loadable here.
  const r = await motFetch<{ hotels: MotHotelResult[] }>("/hotels/search", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return (r.hotels || []).map((h) => ({
    ...h,
    image_url: h.image_url ? fixImageUrl(h.image_url) : h.image_url,
  }));
}

export async function searchMotFlights(payload: {
  legs: MotFlightLeg[];
  pax: MotFlightPaxInput;
  return_date?: string;
  one_way?: boolean;
  direct_only?: boolean;
  low_cost?: boolean;
  multi_destination?: boolean;
  cabin_class?: "ECONOMY" | "PREMIUM_ECONOMY" | "BUSINESS" | "FIRST";
}): Promise<MotFlightSearchResult> {
  const r = await motFetch<MotFlightSearchResult>("/flights/search", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return {
    flights: r.flights || [],
    alternatives: r.alternatives || [],
    message: r.message ?? null,
    search_id: r.search_id ?? null,
  };
}

export async function searchMotAirports(q: string): Promise<MotAirport[]> {
  if (!q || q.trim().length < 2) return [];
  return motFetch<MotAirport[]>(`/flights/airports?q=${encodeURIComponent(q.trim())}&limit=20`);
}

export async function requestMotQuote(payload: MotQuotePayload): Promise<MotQuoteResponse> {
  return motFetch<MotQuoteResponse>("/quote", { method: "POST", body: JSON.stringify(payload) });
}

export async function createMotBooking(payload: MotCheckoutPayload): Promise<MotCheckoutResponse> {
  const { authToken, ...body } = payload;
  return motFetch<MotCheckoutResponse>("/checkout", {
    method: "POST",
    headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
    body: JSON.stringify(body),
  });
}

export async function confirmMotPayment(
  bookingId: string,
  paymentIntentId: string,
): Promise<MotCheckoutResponse> {
  return motFetch<MotCheckoutResponse>("/checkout/confirm", {
    method: "POST",
    body: JSON.stringify({ booking_id: bookingId, payment_intent_id: paymentIntentId }),
  });
}

export async function confirmMotPaypalPayment(orderId: string): Promise<MotCheckoutResponse> {
  // No booking_id needed — the backend finds the booking from order_id alone,
  // so this only depends on data.orderID from PayPalButtons' onApprove
  // callback, not on anything remembered client-side across the popup's
  // async round-trip.
  return motFetch<MotCheckoutResponse>("/checkout/confirm", {
    method: "POST",
    body: JSON.stringify({ order_id: orderId }),
  });
}

// ── Global Payments Open Banking ("Bank Transfer" → pay by bank) ──────────
// The backend looks the status up server-to-server with Global Payments; the
// browser redirect back from the bank is never trusted on its own.
export async function fetchMotBankPaymentStatus(bookingId: string): Promise<MotCheckoutResponse> {
  return motFetch<MotCheckoutResponse>(`/checkout/${encodeURIComponent(bookingId)}/bank-status`, {
    method: "POST",
  });
}

export async function retryMotBankPayment(
  bookingId: string,
  returnUrl: string,
): Promise<{
  bank_transaction_id: string;
  bank_redirect_url: string;
  bank_return_reachable: boolean;
}> {
  return motFetch<{
    bank_transaction_id: string;
    bank_redirect_url: string;
    bank_return_reachable: boolean;
  }>(`/checkout/${encodeURIComponent(bookingId)}/bank-retry`, {
    method: "POST",
    body: JSON.stringify({ bank_return_url: returnUrl }),
  });
}

export async function retryMotPaypalOrder(bookingId: string): Promise<{ paypal_order_id: string }> {
  // Issues a new PayPal order against the booking already created by the first
  // createMotBooking call, instead of creating a second full booking — used
  // when PayPal's SDK restarts the button after a declined funding source.
  return motFetch<{ paypal_order_id: string }>(`/checkout/${bookingId}/retry-payment`, {
    method: "POST",
  });
}

async function fetchDestinationsInternal(): Promise<Destination[]> {
  const key = `destinations_${getSiteLang()}`;
  return fetchWithMemoryCache(key, async () => {
    // Destinations only group the trips by region: if the call fails the
    // trips pages still render (grouped by continent) instead of a 500.
    const res = await apiFetch<DestinationListResponse>(
      `/destinations?lang=${getSiteLang()}&limit=500`,
    ).catch((err) => {
      console.warn("[fetchDestinations] falling back to no destinations:", err);
      return { data: [], meta: { total: 0, page: null, limit: null } } as DestinationListResponse;
    });
    // The raw `description` column carries imported WordPress markup (incl.
    // base64 FareHarbor embeds) that no page renders; dropping it keeps it out
    // of every listing page's serialised loader data (~300 KB per page).
    // Client feedback 23/11 §8.2: Tours and Trips destinations are separate
    // records — this site only lists Trips destinations ("both" kept for
    // legacy rows until they are split by fix_destination_hierarchy.py) — and
    // "featured" is managed per website: only the Featured switch of a Trips
    // record counts here. Featured destinations come first.
    return res.data
      .filter((d) => {
        const type = d.destination_type;
        return !type || type === "trips" || type === "both";
      })
      .map(({ is_featured, destination_type: _type, ...d }) => ({
        ...d,
        image: fixImageUrl(d.image),
        description: "",
        isFeatured: Boolean(is_featured),
      }))
      .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
  });
}

export type SiteStats = {
  countriesVisited: string;
  clientsPerYear: string;
};

export type SiteReview = {
  id: string;
  tripTitle?: string | null;
  month?: string | null;
  year?: number | null;
  content: string;
  authorName?: string | null;
  rating?: number | null;
  /** Country / city of the traveller (Admin → Content → Reviews). */
  location?: string | null;
  tripSlug?: string | null;
  photoUrl?: string | null;
  source?: "manual" | "google" | string | null;
};

/** Duplicated trips were saved as "… (COPY)" in the Admin; never show that
 *  suffix to visitors (client 27/10 #2.4). */
export function cleanTripTitle(title?: string | null): string {
  return (title || "")
    .replace(/\s*[([]\s*(copy|copia|copie)\s*(\d+)?\s*[)\]]\s*$/i, "")
    .replace(/\s+-\s*(copy|copia|copie)\s*$/i, "")
    .trim();
}

/** Reviews were often typed with their own quotation marks; the page adds one
 *  big opening quote, so strip them (client 27/10 #6.2 "doubled quotes"). */
export function stripReviewQuotes(text: string): string {
  return (text || "")
    .trim()
    .replace(/^["“”«»„‘'\s]+/, "")
    .replace(/["“”«»„\s]+$/, "")
    .trim();
}

export type ReviewsSummary = {
  rating: number | null;
  total: number | null;
  url: string;
  source: string;
};

/** Google rating + total for the Reviews box (client 27/10 #6.3): live from
 *  Google when the server is connected, else the Admin figures. */
async function fetchReviewsSummaryInternal(): Promise<ReviewsSummary | null> {
  try {
    const r = await apiFetch<{
      rating?: number | string | null;
      total?: number | string | null;
      url?: string | null;
      source?: string | null;
    }>("/site-reviews/summary", undefined, WE_TRAVEL_API_ROOT_URL);
    const rating = Number(String(r.rating ?? "").replace(",", "."));
    const total = Number(String(r.total ?? "").replace(/[^\d]/g, ""));
    return {
      rating: Number.isFinite(rating) && rating > 0 ? rating : null,
      total: Number.isFinite(total) && total > 0 ? total : null,
      url: r.url || "https://www.google.com/maps/search/?api=1&query=Artchitectours",
      source: r.source || "none",
    };
  } catch {
    return null;
  }
}

async function fetchReviewsInternal(): Promise<SiteReview[]> {
  try {
    const res = await apiFetch<
      {
        id: string;
        trip_title?: string | null;
        month?: string | null;
        year?: number | null;
        content: string;
        author_name?: string | null;
        rating?: number | null;
        location?: string | null;
        trip_slug?: string | null;
        photo_url?: string | null;
        source?: string | null;
      }[]
    >(
      // Testimonials stay in the traveller's own words (not machine-translated).
      "/site-reviews",
      undefined,
      WE_TRAVEL_API_ROOT_URL,
    );
    return res.map((r) => ({
      id: r.id,
      tripTitle: r.trip_title,
      month: r.month,
      year: r.year,
      content: stripReviewQuotes(r.content),
      authorName: r.author_name,
      rating: r.rating,
      location: r.location,
      tripSlug: r.trip_slug,
      photoUrl: r.photo_url ? fixImageUrl(r.photo_url) : null,
      source: r.source ?? (r.id.startsWith("google-") ? "google" : "manual"),
    }));
  } catch {
    return [];
  }
}

// Manually entered from the WeTravel CRM (Website Trips page) — never computed
// from trip/booking counts. Falls back to the site's long-standing marketing
// numbers if the CRM hasn't set a value yet or the request fails.
const SITE_STATS_FALLBACK: SiteStats = { countriesVisited: "50", clientsPerYear: "20,000" };

async function fetchSiteStatsInternal(): Promise<SiteStats> {
  try {
    const res = await apiFetch<{
      countries_visited?: string | null;
      clients_per_year?: string | null;
    }>("/site-stats", undefined, WE_TRAVEL_API_ROOT_URL);
    return {
      countriesVisited: res.countries_visited || SITE_STATS_FALLBACK.countriesVisited,
      clientsPerYear: res.clients_per_year || SITE_STATS_FALLBACK.clientsPerYear,
    };
  } catch {
    return SITE_STATS_FALLBACK;
  }
}

export type CmsSectionItem = {
  id: string;
  title?: string | null;
  subtitle?: string | null;
  body?: string | null;
  imageUrl?: string | null;
  linkUrl?: string | null;
  /** Admin order (the main menu is sorted by it, client 05/12 #9). */
  sortOrder?: number | null;
};

export type CmsSection = {
  sectionKey: string;
  title?: string | null;
  subtitle?: string | null;
  body?: string | null;
  imageUrl?: string | null;
  /** Raw JSON string of language-independent structured media config (see HeroMedia). */
  mediaJson?: string | null;
  items: CmsSectionItem[];
};

/** Parsed shape of CmsSection.mediaJson for the home hero. */
export type HeroMedia = {
  mode: "image" | "images" | "video" | "videos";
  /** Resolved media URLs. "image"/"video" use items[0]; "images"/"videos" use items[0..2]. */
  items: string[];
  links?: string[];
};

/**
 * Parse CmsSection.mediaJson into a normalized HeroMedia. Falls back to a single
 * image built from `imageUrl` when no valid media_json is present, so heroes
 * seeded before this feature keep working unchanged.
 */
export function parseHeroMedia(section: CmsSection | undefined): HeroMedia {
  const fallback: HeroMedia = {
    mode: "image",
    items: section?.imageUrl ? [section.imageUrl] : [],
    links: [],
  };
  if (!section?.mediaJson) return fallback;
  try {
    const raw = JSON.parse(section.mediaJson) as {
      mode?: string;
      items?: unknown;
      links?: unknown;
    };
    const mode = ["image", "images", "video", "videos"].includes(raw.mode as any)
      ? (raw.mode as any)
      : "image";
    const urls = Array.isArray(raw.items)
      ? raw.items
          .filter((u): u is string => typeof u === "string" && u.trim().length > 0)
          .map((u) => fixImageUrl(u) as string)
      : [];
    const links = Array.isArray(raw.links)
      ? raw.links.map((l) => (typeof l === "string" ? l.trim() : ""))
      : [];
    if (urls.length === 0) return fallback;
    const max = mode === "videos" || mode === "images" ? 3 : 1;
    return { mode, items: urls.slice(0, max), links: links.slice(0, max) };
  } catch {
    return fallback;
  }
}

export type CmsPage = {
  slug: string;
  title?: string | null;
  sections: CmsSection[];
};

async function fetchCmsPageInternal(slug: string, lang?: string): Promise<CmsPage | undefined> {
  try {
    const query = lang ? `?lang=${encodeURIComponent(lang)}` : "";
    const res = await apiFetch<{
      slug: string;
      title?: string | null;
      sections: {
        section_key: string;
        title?: string | null;
        subtitle?: string | null;
        body?: string | null;
        image_url?: string | null;
        media_json?: string | null;
        items?: {
          id: string;
          title?: string | null;
          subtitle?: string | null;
          body?: string | null;
          image_url?: string | null;
          link_url?: string | null;
          sort_order?: number | null;
        }[];
      }[];
    }>(`/cms/pages/${slug}${query}`, undefined, WE_TRAVEL_API_ROOT_URL);
    return {
      slug: res.slug,
      title: res.title,
      sections: (res.sections || []).map((sec) => ({
        sectionKey: sec.section_key,
        title: sec.title,
        subtitle: sec.subtitle,
        body: sec.body,
        imageUrl: fixImageUrl(sec.image_url),
        mediaJson: sec.media_json ?? null,
        items: (sec.items || []).map((item) => ({
          id: item.id,
          title: item.title,
          subtitle: item.subtitle,
          body: item.body,
          imageUrl: fixImageUrl(item.image_url),
          linkUrl: item.link_url,
          sortOrder: typeof item.sort_order === "number" ? item.sort_order : null,
        })),
      })),
    };
  } catch {
    // Page not seeded yet, or the CMS is unreachable — caller falls back to hardcoded copy.
    return undefined;
  }
}

// ── Admin → SEO per page (client feedback 05/12 #16, contract C5) ──────────
// CMS page `seo`, one section per path. Fetched server-side by the root route
// loader and kept 5 minutes per language; a missing page (404 until the admin
// saves the first override) or an unreachable API just means "no overrides".
const SEO_OVERRIDES_TTL = 5 * 60_000;
const seoOverridesCache = new Map<string, { data: SeoOverrideMap; expires: number }>();

const SEO_LOCALES: Record<string, string> = { ENG: "en", ESP: "es", FRA: "fr", PORT: "pt", CAT: "ca" };
const seoRobotsCache = new Map<string, string>();

type SeoPagesResponse = {
  pages?: Record<string, SeoPagePayload>;
  robots?: { extra?: string | null } | null;
};

/**
 * SEO Management Phase 1: Admin → SEO (backend table seo_pages, published
 * rows of this site and language). Falls back to the older CMS page `seo`
 * while the backend endpoint is not deployed (404).
 */
async function fetchSeoOverridesInternal(lang: string): Promise<SeoOverrideMap> {
  const key = (lang || "ENG").toUpperCase();
  const cached = seoOverridesCache.get(key);
  if (cached && cached.expires > Date.now()) return cached.data;
  const locale = SEO_LOCALES[key] ?? key.toLowerCase();
  try {
    let data: SeoOverrideMap;
    try {
      const res = await apiFetch<SeoPagesResponse>(
        `/seo/pages?site=trips&locale=${encodeURIComponent(locale)}`,
      );
      data = parseSeoPages(res?.pages, (url) => fixImageUrl(url));
      seoRobotsCache.set(key, (res?.robots?.extra ?? "").toString());
    } catch {
      const page = await fetchCmsPageInternal("seo", key);
      data = parseSeoOverrides(page, (url) => fixImageUrl(url));
    }
    seoOverridesCache.set(key, { data, expires: Date.now() + SEO_OVERRIDES_TTL });
    return data;
  } catch {
    return cached?.data ?? {};
  }
}

/** Extra robots.txt rules from Admin → SEO (fetched with the SEO overrides). */
async function fetchSeoRobotsExtraInternal(lang: string): Promise<string> {
  const key = (lang || "ENG").toUpperCase();
  await fetchSeoOverridesInternal(lang);
  return seoRobotsCache.get(key) ?? "";
}

export function getCmsSection(
  page: CmsPage | undefined,
  sectionKey: string,
): CmsSection | undefined {
  return page?.sections.find((sec) => sec.sectionKey === sectionKey);
}

export function getCmsSectionItems(
  page: CmsPage | undefined,
  sectionKey: string,
): CmsSectionItem[] {
  return page?.sections.find((sec) => sec.sectionKey === sectionKey)?.items ?? [];
}

export type BankTransferSettings = {
  bankAccountHolder?: string | null;
  bankIban?: string | null;
  bankSwift?: string | null;
  bankName?: string | null;
  account_holder?: string | null;
  iban?: string | null;
  swift_bic?: string | null;
  bank_name?: string | null;
};

// Company-wide bank transfer receiving account, shown at checkout -- database-driven
// (we_travel.company_settings), not hardcoded. Returns undefined if unreachable so the
// caller can show an empty/loading state rather than fabricated bank details.
export async function fetchBankTransferSettings(): Promise<BankTransferSettings | undefined> {
  try {
    return await apiFetch<BankTransferSettings>("/settings/bank-transfer");
  } catch {
    return undefined;
  }
}

// cf261126 payments — Admin → Payments → Payment methods (GET /public/settings/payment-methods).
// A gateway flag is true only when it is switched on AND configured on the server.
// Bank details are whatever the team entered; when bank_details_configured is false
// the checkout says the team will email them — an IBAN is never invented.
export type PublicPaymentMethods = {
  paypal_enabled: boolean;
  stripe_enabled: boolean;
  openbanking_enabled: boolean;
  bank_transfer_enabled: boolean;
  bank_details_configured: boolean;
  bank_account_holder: string | null;
  bank_iban: string | null;
  bank_swift: string | null;
  bank_name: string | null;
  bank_transfer_instructions: string | null;
};

// undefined when unreachable: callers then keep every method visible (the
// checkout endpoint still refuses a method that is switched off).
export async function fetchPaymentMethods(): Promise<PublicPaymentMethods | undefined> {
  try {
    return await apiFetch<PublicPaymentMethods>("/settings/payment-methods");
  } catch {
    return undefined;
  }
}

export type CmsFormField = {
  name: string;
  label: string;
  fieldType: string;
  required: boolean;
  options: string[] | null;
};

export type CmsForm = {
  formKey: string;
  title?: string | null;
  description?: string | null;
  buttonText?: string | null;
  successMessage?: string | null;
  fields: CmsFormField[];
};

async function fetchCmsFormInternal(formKey: string, lang?: string): Promise<CmsForm | undefined> {
  try {
    const query = lang ? `?lang=${encodeURIComponent(lang)}` : "";
    const res = await apiFetch<{
      form_key: string;
      title?: string | null;
      description?: string | null;
      button_text?: string | null;
      success_message?: string | null;
      fields: {
        name: string;
        label: string;
        field_type: string;
        required: boolean;
        options?: string[] | null;
      }[];
    }>(`/cms/forms/${formKey}${query}`, undefined, WE_TRAVEL_API_ROOT_URL);
    return {
      formKey: res.form_key,
      title: res.title,
      description: res.description,
      buttonText: res.button_text,
      successMessage: res.success_message,
      fields: (res.fields || []).map((f) => ({
        name: f.name,
        label: f.label,
        fieldType: f.field_type,
        required: f.required,
        options: f.options ?? null,
      })),
    };
  } catch {
    return undefined;
  }
}

// A select option can be encoded as "value::Label" when the submitted value
// must differ from the displayed text (e.g. a yes/no select whose value is
// the literal string "true"/"false"); otherwise the same string is both.
export function parseCmsOption(raw: string): { value: string; label: string } {
  const sep = raw.indexOf("::");
  return sep === -1
    ? { value: raw, label: raw }
    : { value: raw.slice(0, sep), label: raw.slice(sep + 2) };
}

export type PublicParticipant = {
  firstName: string;
  lastName: string;
  email?: string;
  passportNumber?: string;
  /** One-line address — older clients only; new forms send the parts below. */
  address?: string;
  phone?: string;
  dob?: string;
  notes?: string;
  vatNumber?: string;
  // Form fields 01/12 — each saved in its own booking_participants column.
  nationality?: string;
  addressStreet?: string;
  addressNumber?: string;
  addressFloor?: string;
  postalCode?: string;
  city?: string;
  province?: string;
  country?: string;
  preferredLanguage?: string;
  dietary?: string;
};

/** Invoice details of a booking (we_travel.bookings.billing_* columns). When
 * no billing address is sent the lead traveller's address is used. */
export type BillingDetails = {
  billingName?: string;
  billingVatNumber?: string;
  billingStreet?: string;
  billingNumber?: string;
  billingFloor?: string;
  billingPostalCode?: string;
  billingCity?: string;
  billingProvince?: string;
  billingCountry?: string;
};

export type PublicAddon = {
  name: string;
  quantity: number;
  price?: number;
};

export type BookingPayload = BillingDetails & {
  tripSlug: string;
  name: string;
  email: string;
  phone: string;
  // Form fields 01/12: contact person + consents ticked on the form.
  firstName?: string;
  lastName?: string;
  country?: string;
  comments?: string;
  termsAccepted?: boolean;
  privacyConsent?: boolean;
  subscribeNewsletter?: boolean;
  travelers: number;
  paymentMethod: "paypal" | "bank";
  paymentToken?: string;
  tourId?: string;
  departureDate?: string;
  participants?: PublicParticipant[];
  addons?: PublicAddon[];
  paymentAmountType?: "full" | "deposit";
  // id of one of Trip.packages, selected on the "Select Package" step.
  packageId?: string;
  discountCode?: string;
  // Site language the booking was made from ("en" | "es" | "fr"); stored on the booking.
  language?: string;
  // Customer's access token (see src/lib/auth.ts) — Trip Registration requires
  // being logged in; the backend rejects this call without it. Stripped out
  // before the rest of the payload is sent as the JSON body, sent instead as
  // an Authorization header.
  authToken?: string;
};

export type BookingResult = {
  id: string;
  status: string;
  message: string;
  clientSecret?: string | null;
  paymentIntentId?: string | null;
  paypalOrderId?: string | null;
};

async function createBookingInternal(payload: BookingPayload): Promise<BookingResult> {
  // This function runs server-side via createServerFn, so authToken must be
  // forwarded explicitly. We keep this for SSR compatibility but the exported
  // createBooking() calls directly from the browser to avoid header stripping.
  const { authToken, ...body } = payload;
  return apiFetch<BookingResult>("/bookings", {
    method: "POST",
    body: JSON.stringify(body),
    headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
  });
}

async function confirmBookingPaymentInternal(paymentIntentId: string) {
  return apiFetch<{
    status: string;
    paymentStatus: string;
    bookingId: string;
    bookingStatus: string | null;
  }>("/bookings/confirm-payment", { method: "POST", body: JSON.stringify({ paymentIntentId }) });
}

export type InquiryPayload = {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  destination?: string;
  groupSize?: number;
  inquiryType: string;
  message: string;
  language: string;
  subscribeNewsletter?: boolean;
  // reCAPTCHA v2 token from forms that show the widget; verified by trip-service.
  recaptchaToken?: string;
  // Client feedback 26/11: saved on the contact (trip-service InquiryCreateSchema).
  country?: string;
  city?: string;
  interests?: string;
  // Admin-added CMS form fields as {fieldKey: value}; saved on the inquiry and
  // on the contact through the contact field dictionary.
  fields?: Record<string, string | string[]>;
  // Form fields 01/12 — own trip.inquiries columns.
  privacyConsent?: boolean;
  profession?: string;
  company?: string;
};

async function syncBrevoSubscriber(email: string, firstName?: string, lastName?: string) {
  try {
    await apiFetch(
      "/public/subscribe",
      {
        method: "POST",
        body: JSON.stringify({
          email,
          first_name: firstName || undefined,
          last_name: lastName || undefined,
          source: "artchitectours-grid-journey",
        }),
      },
      BREVO_API_BASE_URL,
    );
  } catch (err) {
    console.error("[brevo] subscriber sync failed (non-blocking):", err);
  }
}

async function createInquiryInternal(payload: InquiryPayload) {
  const result = await apiFetch<{ id: string; status: string }>(
    "/inquiries",
    { method: "POST", body: JSON.stringify(payload) },
    TRIP_SERVICE_API_BASE_URL,
  );
  await syncContactToBrevo({
    email: payload.email,
    first_name: payload.firstName,
    last_name: payload.lastName,
    phone: payload.phone,
    source: "Trips Portal Inquiry",
  });
  return result;
}

export type NewsletterPayload = {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  destination: string;
  groupSize: number;
  inquiryType: string;
  message?: string;
  subscribeNewsletter: boolean;
  language: string;
  // Admin-added CMS form fields as {fieldKey: value} (see InquiryPayload.fields).
  fields?: Record<string, string | string[]>;
  privacyConsent?: boolean;
};

async function subscribeNewsletterInternal(payload: NewsletterPayload) {
  let result = { status: "subscribed" };

  // 1. If user checked "Yes, subscribe me", register email in the newsletter list (triggers welcome email)
  if (payload.subscribeNewsletter) {
    try {
      result = await apiFetch<{ status: string }>(
        "/newsletter",
        {
          method: "POST",
          // Form fields 01/12: who subscribed, in which language, from which form.
          body: JSON.stringify({
            email: payload.email,
            firstName: payload.firstName || undefined,
            lastName: payload.lastName || undefined,
            language: payload.language || undefined,
            source: "Trips Portal Newsletter",
          }),
        },
        TRIP_SERVICE_API_BASE_URL,
      );
    } catch (err) {
      console.error("[newsletter] subscription call failed:", err);
    }
  }

  // 2. Register as a complete inquiry lead in the backend so it maps to the CRM, lists, etc.
  try {
    await apiFetch(
      "/inquiries",
      {
        method: "POST",
        body: JSON.stringify({
          firstName: payload.firstName,
          lastName: payload.lastName,
          email: payload.email,
          phone: payload.phone || "",
          destination: payload.destination,
          groupSize: payload.groupSize,
          inquiryType: payload.inquiryType,
          message: payload.message || "Newsletter subscription request.",
          language: payload.language,
          subscribeNewsletter: payload.subscribeNewsletter,
          fields: payload.fields,
          privacyConsent: payload.privacyConsent,
        }),
      },
      TRIP_SERVICE_API_BASE_URL,
    );
  } catch (err) {
    console.error("[newsletter] inquiry sync failed:", err);
  }

  // 3. Sync to Brevo-clone database
  await syncContactToBrevo({
    email: payload.email,
    first_name: payload.firstName,
    last_name: payload.lastName,
    phone: payload.phone,
    source: `Trips Portal Newsletter (${payload.destination})`,
  });

  return result;
}

const getTripsServer = createServerFn({ method: "GET" })
  .validator((params: TripListParams) => params)
  .handler(async ({ data }) => {
    return fetchTripsInternal(data);
  });

const getTripServer = createServerFn({ method: "GET" })
  .validator((slug: string) => slug)
  .handler(async ({ data }) => {
    return fetchTripInternal(data);
  });

const getTripPreviewServer = createServerFn({ method: "GET" })
  .validator((payload: { slug: string; preview: string }) => payload)
  .handler(async ({ data }) => {
    return fetchTripPreviewInternal(data.slug, data.preview);
  });

const getMotTripsServer = createServerFn({ method: "GET" }).handler(async () => {
  return fetchMotTripsInternal();
});

const getMotTripServer = createServerFn({ method: "GET" })
  .validator((slug: string) => slug)
  .handler(async ({ data }) => {
    return fetchMotTripInternal(data);
  });

const getDestinationsServer = createServerFn({ method: "GET" }).handler(async () => {
  return fetchDestinationsInternal();
});

const getMapTripsServer = createServerFn({ method: "GET" }).handler(async () => {
  return fetchMapTripsInternal();
});

const getSiteStatsServer = createServerFn({ method: "GET" }).handler(async () => {
  return fetchSiteStatsInternal();
});

const getReviewsServer = createServerFn({ method: "GET" }).handler(async () => {
  return fetchReviewsInternal();
});

const getReviewsSummaryServer = createServerFn({ method: "GET" }).handler(async () => {
  return fetchReviewsSummaryInternal();
});

const getCmsPageServer = createServerFn({ method: "GET" })
  .validator((params: { slug: string; lang?: string }) => params)
  .handler(async ({ data, context }) => {
    let lang = data.lang;
    if (!lang) {
      const req = (context as Record<string, unknown>)?.request as
        { headers?: Headers } | undefined;
      const cookie = req?.headers?.get?.("cookie") || "";
      const match = cookie.match(/trips_lang=([^;]+)/);
      lang = match ? match[1] : "ENG";
    }
    return fetchCmsPageInternal(data.slug, lang);
  });

// QA 12/12 batch 2 #7: the travel-agency licence number, one global setting
// (Admin → Site settings → Company). null until it is set there.
async function fetchLicenceNumberInternal(): Promise<string | null> {
  try {
    const res = await apiFetch<{ licenceNumber?: string | null }>("/settings/company");
    const value = (res?.licenceNumber || "").trim();
    return value || null;
  } catch {
    return null;
  }
}

const getLicenceNumberServer = createServerFn({ method: "GET" }).handler(async () => {
  return fetchLicenceNumberInternal();
});

export async function fetchLicenceNumber(): Promise<string | null> {
  return getLicenceNumberServer();
}

const getSeoOverridesServer = createServerFn({ method: "GET" })
  .validator((lang: string) => lang)
  .handler(async ({ data }) => {
    return fetchSeoOverridesInternal(data);
  });

const getCmsFormServer = createServerFn({ method: "GET" })
  .validator((params: { formKey: string; lang?: string }) => params)
  .handler(async ({ data, context }) => {
    let lang = data.lang;
    if (!lang) {
      const req = (context as Record<string, unknown>)?.request as
        { headers?: Headers } | undefined;
      const cookie = req?.headers?.get?.("cookie") || "";
      const match = cookie.match(/trips_lang=([^;]+)/);
      lang = match ? match[1] : "ENG";
    }
    return fetchCmsFormInternal(data.formKey, lang);
  });

const createBookingServer = createServerFn({ method: "POST" })
  .validator((payload: BookingPayload) => payload)
  .handler(async ({ data }) => {
    return createBookingInternal(data);
  });

const confirmBookingPaymentServer = createServerFn({ method: "POST" })
  .validator((paymentIntentId: string) => paymentIntentId)
  .handler(async ({ data }) => {
    return confirmBookingPaymentInternal(data);
  });

const createInquiryServer = createServerFn({ method: "POST" })
  .validator((payload: InquiryPayload) => payload)
  .handler(async ({ data }) => {
    return createInquiryInternal(data);
  });

const subscribeNewsletterServer = createServerFn({ method: "POST" })
  .validator((payload: NewsletterPayload) => payload)
  .handler(async ({ data }) => {
    return subscribeNewsletterInternal(data);
  });

export async function fetchTrips(params: TripListParams = {}): Promise<Trip[]> {
  return getTripsServer({ data: params });
}

export async function fetchTrip(slug: string): Promise<Trip | undefined> {
  return getTripServer({ data: slug });
}

export async function fetchTripPreview(slug: string, preview: string): Promise<Trip | undefined> {
  return getTripPreviewServer({ data: { slug, preview } });
}

// Curated WordPress trips for the homepage world map (see MAP_TRIP_SLUGS).
export async function fetchMapTrips(): Promise<Trip[]> {
  return getMapTripsServer();
}

export async function fetchMotTrips(): Promise<MotTripListItem[]> {
  return getMotTripsServer();
}

export async function fetchMotTrip(slug: string): Promise<MotTrip | undefined> {
  return getMotTripServer({ data: slug });
}

export async function fetchDestinations(): Promise<Destination[]> {
  return getDestinationsServer();
}

export async function fetchSiteStats(): Promise<SiteStats> {
  return getSiteStatsServer();
}

export async function fetchReviews(): Promise<SiteReview[]> {
  return getReviewsServer();
}

export async function fetchReviewsSummary(): Promise<ReviewsSummary | null> {
  return getReviewsSummaryServer();
}

export function getLanguageFromCookie(): string {
  if (typeof document !== "undefined") {
    const match = document.cookie.match(/trips_lang=([^;]+)/);
    return match ? match[1] : "ENG";
  }
  return "ENG";
}

export async function fetchCmsPage(slug: string, lang?: string): Promise<CmsPage | undefined> {
  const resolvedLang = lang || getSiteLang();
  return getCmsPageServer({ data: { slug, lang: resolvedLang } });
}

/** Admin → SEO overrides of this site's language (path → override). */
export async function fetchSeoOverrides(lang: string = cmsLang()): Promise<SeoOverrideMap> {
  return getSeoOverridesServer({ data: lang });
}

// ── SEO Phase 2: city / country landing pages (lib/landing.ts) ──────────────
const LANDING_LIST_TTL = 60_000;
let landingListCache: { at: number; value: LandingPage[] } | null = null;
// SEO Phase 5: dropped as soon as the backend's SEO content version changes.
registerSeoCache(() => {
  landingListCache = null;
  seoOverridesCache.clear();
  seoRobotsCache.clear();
});

export type LandingLookup = {
  page: LandingPage | null;
  /** The path is this page in another language: its path in this one (301). */
  redirect: string | null;
};

async function fetchLandingPreviewInternal(token: string): Promise<LandingPage | null> {
  try {
    const raw = await apiFetch<unknown>(`/seo/landing/preview?token=${encodeURIComponent(token)}`);
    return parseLandingPage(raw, (url) => fixImageUrl(url));
  } catch {
    return null; // invalid / expired link
  }
}

const getLandingPreviewServer = createServerFn({ method: "GET" })
  .validator((token: string) => String(token || ""))
  .handler(async ({ data }) => fetchLandingPreviewInternal(data));

/** SEO Phase 5: a draft through a signed, expiring preview link (noindex). */
export async function fetchLandingPreview(token: string): Promise<LandingPage | null> {
  return getLandingPreviewServer({ data: token }).catch(() => null);
}

async function fetchLandingPageInternal(path: string): Promise<LandingLookup> {
  const locale = getSiteLang();
  try {
    const raw = await apiFetch<{ redirect?: unknown }>(
      `/seo/landing?site=trips&locale=${locale}&path=${encodeURIComponent(path)}`,
    );
    const redirect =
      typeof raw?.redirect === "string" && raw.redirect.startsWith("/") ? raw.redirect : null;
    return { page: redirect ? null : parseLandingPage(raw, (url) => fixImageUrl(url)), redirect };
  } catch {
    return { page: null, redirect: null }; // not published / API unavailable: 404
  }
}

async function fetchLandingPagesInternal(): Promise<LandingPage[]> {
  if (landingListCache && Date.now() - landingListCache.at < LANDING_LIST_TTL) {
    return landingListCache.value;
  }
  try {
    const body = await apiFetch<{ items?: unknown[] }>(
      `/seo/landing/list?site=trips&locale=${getSiteLang()}`,
    );
    const value = (body?.items ?? [])
      .map((raw) => parseLandingPage(raw, (url) => fixImageUrl(url)))
      .filter((p): p is LandingPage => p !== null);
    landingListCache = { at: Date.now(), value };
    return value;
  } catch {
    return landingListCache?.value ?? [];
  }
}

const getLandingPageServer = createServerFn({ method: "GET" })
  .validator((path: string) => String(path || ""))
  .handler(async ({ data }) => fetchLandingPageInternal(data));

const getLandingPagesServer = createServerFn({ method: "GET" }).handler(async () =>
  fetchLandingPagesInternal(),
);

/** The published landing page at `path` in this site's language (or where it lives in this language). */
export async function fetchLandingPage(path: string): Promise<LandingLookup> {
  return getLandingPageServer({ data: path });
}

/** Every published landing page in this site's language (sitemap, breadcrumbs). */
export async function fetchLandingPages(): Promise<LandingPage[]> {
  return getLandingPagesServer().catch(() => []);
}

const getSeoRobotsExtraServer = createServerFn({ method: "GET" })
  .validator((lang: string) => lang)
  .handler(async ({ data }) => fetchSeoRobotsExtraInternal(data));

/** Extra robots.txt rules typed in Admin → SEO → Robots (this site). */
export async function fetchSeoRobotsExtra(lang: string = cmsLang()): Promise<string> {
  return getSeoRobotsExtraServer({ data: lang }).catch(() => "");
}

export async function fetchCmsForm(formKey: string, lang?: string): Promise<CmsForm | undefined> {
  const resolvedLang = lang || getSiteLang();
  return getCmsFormServer({ data: { formKey, lang: resolvedLang } });
}

// Called directly from the browser (bypasses createServerFn) so that the
// Authorization: Bearer <token> header is sent straight to the backend.
// createServerFn proxies through Node which caused the token to not reach
// the we_travel_service's require_customer_login guard reliably.
export async function createBooking(payload: BookingPayload): Promise<BookingResult> {
  const { authToken, ...body } = payload;
  const BOOKING_API_URL = import.meta.env.VITE_API_BASE_URL
    ? `${import.meta.env.VITE_API_BASE_URL}/public`
    : "http://localhost:8000/we-travel/api/v1/public";
  const res = await fetch(`${BOOKING_API_URL}/bookings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail ?? err.error ?? `Booking failed with status ${res.status}`);
  }
  return res.json() as Promise<BookingResult>;
}

export type PublicDiscountResult = {
  valid: boolean;
  type?: "percent" | "amount";
  value?: number;
  message?: string;
};

export async function validatePublicDiscount(
  code: string,
  tripSlug: string,
): Promise<PublicDiscountResult> {
  const BOOKING_API_URL = import.meta.env.VITE_API_BASE_URL
    ? `${import.meta.env.VITE_API_BASE_URL}/public`
    : "http://localhost:8000/we-travel/api/v1/public";
  const res = await fetch(`${BOOKING_API_URL}/bookings/validate-discount`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, tripSlug }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    return { valid: false, message: err.detail ?? "Could not validate discount code." };
  }
  return res.json() as Promise<PublicDiscountResult>;
}

export async function confirmBookingPayment(paymentIntentId: string) {
  const BOOKING_API_URL = import.meta.env.VITE_API_BASE_URL
    ? `${import.meta.env.VITE_API_BASE_URL}/public`
    : "http://localhost:8000/we-travel/api/v1/public";
  const res = await fetch(`${BOOKING_API_URL}/bookings/confirm-payment`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paymentIntentId }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      err.detail ?? err.error ?? `Payment confirmation failed with status ${res.status}`,
    );
  }
  return res.json();
}

export async function confirmPaypalOrder(orderId: string) {
  const BOOKING_API_URL = import.meta.env.VITE_API_BASE_URL
    ? `${import.meta.env.VITE_API_BASE_URL}/public`
    : "http://localhost:8000/we-travel/api/v1/public";
  const res = await fetch(`${BOOKING_API_URL}/bookings/confirm-payment`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orderId }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      err.detail ?? err.error ?? `Payment confirmation failed with status ${res.status}`,
    );
  }
  return res.json();
}

export async function createInquiry(payload: InquiryPayload) {
  return createInquiryServer({ data: payload });
}

export async function subscribeNewsletter(payload: NewsletterPayload) {
  return subscribeNewsletterServer({ data: payload });
}

// ── Email-gated PDF downloads (trips catalogue / programmed-trip programme) ──
// trip-service POST /leads/download stores the lead (inquiry + CRM/Brevo
// contact), emails the link and returns it. The PDF URL is resolved
// server-side from the CMS / trip record; without an uploaded PDF the link
// points at the website's own catalogue / printable programme page.
export type PdfLeadPayload = {
  email: string;
  firstName?: string;
  lastName?: string;
  kind: "catalogue" | "programme";
  tripSlug?: string;
  language?: string;
  /** Site language code (en / es / fr) — picks the PDF language. */
  lang?: string;
  subscribeNewsletter?: boolean;
  /** GDPR: privacy policy accepted (required by the backend). */
  privacyConsent?: boolean;
  pageUrl?: string;
};

export type PdfLeadResult = {
  id: string;
  status: string;
  downloadUrl: string;
  isPdf: boolean;
  emailSent: boolean;
};

async function requestPdfDownloadInternal(payload: PdfLeadPayload): Promise<PdfLeadResult> {
  const result = await apiFetch<PdfLeadResult>(
    "/leads/download",
    { method: "POST", body: JSON.stringify(payload) },
    TRIP_SERVICE_API_BASE_URL,
  );
  return { ...result, downloadUrl: fixImageUrl(result.downloadUrl) };
}

const requestPdfDownloadServer = createServerFn({ method: "POST" })
  .validator((payload: PdfLeadPayload) => payload)
  .handler(async ({ data }) => requestPdfDownloadInternal(data));

export async function requestPdfDownload(payload: PdfLeadPayload): Promise<PdfLeadResult> {
  return requestPdfDownloadServer({ data: payload });
}

// ── Participant tasks ("My trip tasks", client feedback 02/11 #4) ──
// The booking's private token is the only credential; calls go straight from
// the browser to we_travel (same as the Make Your Own Trip checkout calls).
export type ParticipantTaskType = "text" | "textarea" | "file" | "checkbox" | "select" | "date";

export type ParticipantTask = {
  id: string;
  title: string;
  description?: string | null;
  stage: "registration" | "post_deposit" | "health_medical" | "pre_departure";
  is_mandatory: boolean;
  task_type: ParticipantTaskType;
  options: string[];
  optionLabels?: string[];
};

export type ParticipantTaskStage = {
  key: ParticipantTask["stage"];
  label: string;
  unlockRule: string;
  unlocked: boolean;
  unlockedAt: string | null;
  tasks: ParticipantTask[];
};

export type ParticipantTaskAnswer = {
  taskId: string;
  participantKey: string;
  participantName?: string | null;
  text?: string | null;
  fileUrl?: string | null;
  completed: boolean;
  updatedAt?: string;
};

export type ParticipantTasksPage = {
  trip: {
    title: string;
    slug?: string | null;
    image?: string | null;
    departureDate?: string | null;
  };
  booking: { ref: string; contactName: string; cancelled: boolean };
  participants: { key: string; name: string }[];
  stages: ParticipantTaskStage[];
  responses: ParticipantTaskAnswer[];
};

/** A booking's private itinerary page (QA 12/12 #1): the voucher email's
 *  "View Full Trip Itinerary" opens /my-trip/<token>. */
export type MyTripPage = {
  kind: "mot";
  reference: string;
  status: string;
  approval: string;
  language: string;
  customerName: string;
  tripTitle: string;
  destination: string;
  heroImage?: string | null;
  tripUrl?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  travelers: number;
  days: {
    day: number;
    date?: string | null;
    title: string;
    body: string;
    imageUrl?: string | null;
  }[];
  hotels: {
    city: string;
    name: string;
    nights: number;
    stars?: number | null;
    board?: string | null;
    imageUrl?: string | null;
    checkIn?: string | null;
    checkOut?: string | null;
    ownHotel: boolean;
  }[];
  addons: { name: string; quantity: number }[];
  flights?: {
    airline?: string | null;
    pnr?: string | null;
    outbound?: MyTripFlightLeg | null;
    inbound?: MyTripFlightLeg | null;
  } | null;
  payments: {
    currency: string;
    grandTotal: number;
    paid: number;
    balance: number;
    schedule: { name: string; dueDate?: string | null; amount: number; status: string }[];
  };
};

export type MyTripFlightLeg = {
  from?: string | null;
  to?: string | null;
  departure?: string | null;
  arrival?: string | null;
  flightNumber?: string | null;
};

/** Straight from the browser, like the tasks page: private, never cached. */
export async function fetchMyTrip(token: string): Promise<MyTripPage> {
  const lang = getSiteLang();
  const res = await fetch(
    `${WE_TRAVEL_API_BASE_URL}/my-trip/${encodeURIComponent(token)}${lang !== "en" ? `?lang=${lang}` : ""}`,
    { cache: "no-store" },
  );
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

const TASKS_URL = `${WE_TRAVEL_API_BASE_URL}/participant-tasks`;

export async function fetchParticipantTasks(token: string): Promise<ParticipantTasksPage> {
  const lang = getSiteLang();
  const res = await fetch(
    `${TASKS_URL}/${encodeURIComponent(token)}${lang !== "en" ? `?lang=${lang}` : ""}`,
  );
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

export async function saveParticipantTaskAnswer(
  token: string,
  answer: {
    taskId: string;
    participantKey: string;
    text?: string;
    fileName?: string;
    completed?: boolean;
  },
): Promise<ParticipantTaskAnswer> {
  const res = await fetch(`${TASKS_URL}/${encodeURIComponent(token)}/responses`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(answer),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Request failed (${res.status})`);
  }
  return res.json();
}

export async function uploadParticipantTaskFile(
  token: string,
  file: File,
): Promise<{ fileName: string; url: string }> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${TASKS_URL}/${encodeURIComponent(token)}/upload`, {
    method: "POST",
    body: form,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Upload failed (${res.status})`);
  }
  return res.json();
}
