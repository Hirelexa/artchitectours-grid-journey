import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMapHighlight } from "./MapHighlightContext";
import { CTAButton } from "./CTAButton";
import { tripKind, type Trip } from "./TripCard";
import { t, tf } from "@/lib/i18n";
import { monthLong, monthShort } from "@/lib/localize";
import type { CmsSectionItem } from "@/lib/api";
import { frameStyle } from "@/lib/frame";
import { responsiveImg, SIZES } from "@/lib/images";
import { isPastTrip, pastTrips } from "@/lib/tripTypes";
import { SITE_URL } from "@/lib/site";
import { PdfLeadButton } from "./PdfLeadDialog";
import csrCo2Image from "@/assets/csr-co2.jpg";
import architectureTripImg from "@/assets/architecture_trip.jpg";
import tailorMadeImg from "@/assets/tailor_made_trips.jpg";
import studentTripsImg from "@/assets/student_trips.jpg";

/** Last-resort tile photos (Artchitectours' own photos bundled with the site). */
const DEFAULT_TILE_IMAGES = {
  catalogue: architectureTripImg,
  co2: csrCo2Image,
  club: tailorMadeImg,
  reviews: studentTripsImg,
} as const;

// Month tiles (JAN / ENE / JANV.) and range headings (JANUARY / ENERO / JANVIER)
// in the site language.
const monthTile = (month: number) => monthShort(month);
const monthHeading = (month: number) => monthLong(month).toUpperCase();

function departureMonths(trip: Trip): { date: Date; year: number; month: number }[] {
  const byMonthYear = new Map<string, { date: Date; year: number; month: number }>();
  const currentYear = new Date().getFullYear();
  for (const d of trip.departures ?? []) {
    const date = new Date(d.date);
    if (Number.isNaN(date.getTime())) continue;
    const year = date.getUTCFullYear();
    if (year < currentYear) continue;
    const month = date.getUTCMonth();
    const key = `${year}-${month}`;
    const existing = byMonthYear.get(key);
    if (!existing || date.getTime() < existing.date.getTime()) {
      byMonthYear.set(key, { date, year, month });
    }
  }
  if (byMonthYear.size === 0 && trip.departureDate) {
    const date = new Date(trip.departureDate);
    if (!Number.isNaN(date.getTime())) {
      const year = date.getUTCFullYear();
      if (year >= currentYear) {
        const month = date.getUTCMonth();
        const key = `${year}-${month}`;
        byMonthYear.set(key, { date, year, month });
      }
    }
  }
  return Array.from(byMonthYear.values());
}

const TOP =
  "PLAN YOUR YEAR OF ARCHITECTURE TOURS · BOOK YOUR SPOT NOW · START DISCOVERING · PLAN YOUR YEAR OF ARCHITECTURE TOURS · BOOK YOUR SPOT NOW ·";
const topMarquee = () => t("hm.cal.marquee", TOP);

function extractSlug(urlOrSlug: string): string {
  if (!urlOrSlug) return "";
  const cleaned = urlOrSlug.trim();
  try {
    if (cleaned.startsWith("http://") || cleaned.startsWith("https://")) {
      const url = new URL(cleaned);
      const segments = url.pathname.split("/").filter(Boolean);
      return segments[segments.length - 1] || cleaned;
    }
  } catch {
    // Fall back to path parsing
  }
  const parts = cleaned.replace(/^\/+|\/+$/g, "").split("/");
  return parts[parts.length - 1] || cleaned;
}

/** CMS links are often stored absolute ("https://<this site>/club"); turn links
 *  to this site back into paths so they don't open a new tab. */
function sameSitePath(link?: string): string | undefined {
  if (!link) return link;
  try {
    if (/^https?:\/\//i.test(link)) {
      const url = new URL(link);
      const own = [SITE_URL, "https://artchitectours-grid-journey.vercel.app"].map(
        (o) => new URL(o).host,
      );
      if (own.includes(url.host)) return `${url.pathname}${url.search}${url.hash}` || "/";
    }
  } catch {
    // leave unparsable links untouched
  }
  return link;
}

/**
 * SpotlightCard for Proposed Architecture Trips (Restored Previous Spotlight Design)
 */
function SpotlightCard({
  trip,
  delay,
  className = "",
  overrideLink,
  overrideImage,
  overrideTitle,
  overrideSubtitle,
  fallbackImage,
  sizes = SIZES.card,
}: {
  trip: Trip;
  delay: number;
  className?: string;
  overrideLink?: string;
  overrideImage?: string | null;
  overrideTitle?: string | null;
  overrideSubtitle?: string | null;
  fallbackImage?: string;
  sizes?: string;
}) {
  const displayImage = overrideImage || trip.image;
  const displayTitle = overrideTitle || trip.destination;
  const displaySubtitle = overrideSubtitle || trip.country;

  const content = (
    <>
      {/* Decorative: the tile's title is real text below. alt="" also means a
          failed image never leaves its alt text as a stray label in the corner;
          a broken CMS image falls back to the tile's default photo. */}
      <img
        {...responsiveImg(displayImage, sizes, 1200)}
        alt=""
        loading="lazy"
        decoding="async"
        width={800}
        height={1000}
        onError={(e) => {
          const img = e.currentTarget;
          if (fallbackImage && img.dataset.fallback !== "1") {
            img.dataset.fallback = "1";
            img.removeAttribute("srcset");
            img.src = fallbackImage;
          }
        }}
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
        // Admin framing of the trip's cover (client 05/12 #24); a CMS
        // override image is not the trip photo, so it keeps the default.
        style={overrideImage ? undefined : frameStyle(trip.heroImageFrame)}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent transition-colors duration-500" />
      <div className="absolute inset-x-0 bottom-0 p-4 md:p-6 text-[var(--paper)]">
        <span className="text-xs md:text-sm tracking-[0.14em] uppercase font-bold text-white/90 block mb-1">
          {displaySubtitle}
        </span>
        <h3 className="text-base md:text-xl font-extrabold uppercase leading-tight tracking-tight text-white drop-shadow-sm transition-transform duration-500 ease-out group-hover:-translate-y-0.5">
          {displayTitle}
        </h3>
      </div>
    </>
  );
  const className2 =
    "group relative block overflow-hidden border-[var(--ink)] animate-fade-in " + className;
  const style = { animationDelay: `${delay}ms` };

  if (overrideLink && (overrideLink.startsWith("http") || overrideLink.startsWith("//"))) {
    return (
      <a href={overrideLink} target="_blank" rel="noreferrer" style={style} className={className2}>
        {content}
      </a>
    );
  }

  if (overrideLink && overrideLink.startsWith("/")) {
    return (
      <a href={overrideLink} style={style} className={className2}>
        {content}
      </a>
    );
  }

  const destinationSlug = trip.slug || (overrideLink ? extractSlug(overrideLink) : "");

  return (
    <Link to="/trips/$slug" params={{ slug: destinationSlug }} style={style} className={className2}>
      {content}
    </Link>
  );
}

type MonthEntry = { trip: Trip; date: Date; year: number };

/**
 * Upgraded MonthCard for Scheduled Open Travel Packages.
 * Clean, modern, light paper background with 1px ink borders, improved typography & hierarchy,
 * green Destination tag, smooth trip cycling, and crisp responsive layout.
 */
function MonthCard({
  monthName,
  year,
  entries,
  hovered,
  setHovered,
  destinationLabel = t("hm.cal.destination", "Destination"),
  upcomingScheduleLabel = t("hm.cal.upcoming", "Upcoming Schedule"),
  tripsUnitLabel = t("hm.cal.tripsUnit", "trips"),
}: {
  monthName: string;
  year: number;
  entries: MonthEntry[];
  hovered: string | null;
  setHovered: (slug: string | null) => void;
  destinationLabel?: string;
  upcomingScheduleLabel?: string;
  tripsUnitLabel?: string;
}) {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (entries.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % entries.length);
    }, 3500);
    return () => clearInterval(interval);
  }, [entries.length]);

  // Month cells (empty and trip) are w-full: with an aspect ratio and an auto
  // width, a grid item takes its width from min-height × ratio (~200px)
  // instead of its column, so between 768px and ~1360px the six-month rows
  // overlapped their neighbours by up to ~60px.
  if (entries.length === 0) {
    return (
      <div className="w-full min-w-0 sm:aspect-[3/4.2] min-h-[280px] md:min-h-[340px] relative flex flex-col justify-between p-4 bg-[var(--paper)] border-r border-b border-[var(--ink)] overflow-hidden text-[var(--ink)] group">
        <div className="flex items-center justify-between text-xs md:text-sm font-mono font-extrabold tracking-[0.25em] uppercase text-[var(--ink)] z-10 border-b border-[var(--ink)]/15 pb-2">
          <span>{monthName}</span>
          <span className="opacity-50">{year}</span>
        </div>
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none stroke-[var(--ink)]/20 text-[var(--ink)]"
          preserveAspectRatio="none"
          viewBox="0 0 100 100"
        >
          <line
            x1="100"
            y1="0"
            x2="0"
            y2="100"
            stroke="currentColor"
            strokeWidth="0.75"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
    );
  }

  const activeEntry = entries[currentIndex % entries.length];
  const activeTrip = activeEntry.trip;
  const isHighlighted = !!activeTrip && hovered === activeTrip.slug;
  const hasMultiple = entries.length > 1;

  return (
    <div
      className={
        "group w-full min-w-0 sm:aspect-[3/4.2] min-h-[280px] md:min-h-[340px] relative flex flex-col bg-[var(--paper)] border-r border-b border-[var(--ink)] outline-none transition-all duration-300 overflow-hidden hover:z-20 " +
        (isHighlighted ? "ring-2 ring-inset ring-[var(--coral)]" : "")
      }
    >
      {/* Month & Year Header Bar — wraps the "1/2 · N trips" group onto a second
          line when the column is narrow instead of printing over the year. */}
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 px-3.5 py-3 text-[12px] md:text-[14px] font-mono font-extrabold tracking-[0.25em] uppercase text-[var(--ink)] z-10 bg-[var(--paper)] border-b border-[var(--ink)]">
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span>{monthName}</span>
          <span className="opacity-50 text-xs">{activeEntry.year || year}</span>
        </div>
        {hasMultiple && (
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="text-[11px] font-mono font-bold opacity-70">
              {(currentIndex % entries.length) + 1}/{entries.length}
            </span>
            <span className="bg-[var(--coral)] text-[var(--ink)] text-[10px] font-mono font-bold tracking-[0.12em] px-2 py-0.5 uppercase rounded-full shadow-xs">
              {entries.length} {tripsUnitLabel}
            </span>
          </div>
        )}
      </div>

      {/* Main Trip Image & Controls */}
      <div className="flex-1 overflow-hidden relative block bg-neutral-100">
        <Link
          to="/trips/$slug"
          params={{ slug: activeTrip.slug }}
          onMouseEnter={() => setHovered(activeTrip.slug)}
          onMouseLeave={() => setHovered(null)}
          onFocus={() => setHovered(activeTrip.slug)}
          onBlur={() => setHovered(null)}
          className="absolute inset-0 block"
        >
          {entries.map((entry, idx) => {
            const isCurrent = idx === currentIndex % entries.length;
            const isPast = isPastTrip(entry.trip) || entry.date.getTime() < Date.now();
            const isFull =
              !isPast &&
              (entry.trip.status === "Full" ||
                (entry.trip.departures &&
                  entry.trip.departures.length > 0 &&
                  entry.trip.departures.every(
                    (d) =>
                      d.availableSlots !== undefined &&
                      d.availableSlots !== null &&
                      d.availableSlots <= 0,
                  )));
            return (
              <div
                key={entry.trip.slug}
                className={
                  "absolute inset-0 transition-opacity duration-500 ease-in-out " +
                  (isCurrent ? "opacity-100 z-10" : "opacity-0 pointer-events-none z-0")
                }
              >
                <img
                  {...responsiveImg(entry.trip.image, SIZES.card)}
                  alt={entry.trip.destination}
                  loading="lazy"
                  decoding="async"
                  width={500}
                  height={600}
                  className={
                    "w-full h-full object-cover transition-transform duration-700 ease-out " +
                    (isPast ? "grayscale filter contrast-125 " : "") +
                    (isHighlighted && isCurrent ? "scale-110" : "group-hover:scale-105")
                  }
                  style={frameStyle(entry.trip.heroImageFrame)}
                />
                {isPast ? (
                  <span className="absolute top-2.5 left-2.5 z-30 bg-[var(--tag-past)] text-white border border-white/80 text-[10px] font-mono font-bold tracking-[0.18em] uppercase px-2.5 py-1 shadow-lg">
                    {t("tag.past")}
                  </span>
                ) : isFull ? (
                  <span className="absolute top-2.5 left-2.5 z-30 bg-amber-600 text-white border border-white/80 text-[10px] font-mono font-bold tracking-[0.18em] uppercase px-2.5 py-1 shadow-lg">
                    {t("tag.full")}
                  </span>
                ) : null}
                <div
                  className={
                    "absolute inset-0 bg-[var(--coral)]/0 transition-colors duration-500 mix-blend-multiply pointer-events-none " +
                    (isHighlighted && isCurrent
                      ? "bg-[var(--coral)]/25"
                      : "group-hover:bg-[var(--coral)]/20")
                  }
                />
              </div>
            );
          })}
        </Link>

        {/* Left Arrow (<) Button */}
        {hasMultiple && (
          <button
            type="button"
            aria-label={t("hm.cal.prevTrip", "Previous trip")}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setCurrentIndex((prev) => (prev - 1 + entries.length) % entries.length);
            }}
            className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-7 h-7 md:w-8 md:h-8 flex items-center justify-center rounded-full bg-[var(--paper)]/95 text-[var(--ink)] hover:bg-[var(--coral)] hover:text-[var(--ink)] transition-all duration-200 border border-[var(--ink)] shadow-sm active:scale-90 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
          </button>
        )}

        {/* Right Arrow (>) Button */}
        {hasMultiple && (
          <button
            type="button"
            aria-label={t("hm.cal.nextTrip", "Next trip")}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setCurrentIndex((prev) => (prev + 1) % entries.length);
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-7 h-7 md:w-8 md:h-8 flex items-center justify-center rounded-full bg-[var(--paper)]/95 text-[var(--ink)] hover:bg-[var(--coral)] hover:text-[var(--ink)] transition-all duration-200 border border-[var(--ink)] shadow-sm active:scale-90 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4 stroke-[2.5]" />
          </button>
        )}
      </div>

      {/* Destination Footer Bar */}
      <Link
        to="/trips/$slug"
        params={{ slug: activeTrip.slug }}
        className={
          "px-3 py-3 flex flex-col items-center justify-center gap-0.5 text-center z-10 border-t border-[var(--ink)] transition-colors duration-300 " +
          (isHighlighted
            ? "bg-[var(--coral)] text-[var(--paper)]"
            : "bg-[var(--paper)] text-[var(--ink)] group-hover:bg-[var(--coral)] group-hover:text-[var(--paper)]")
        }
      >
        <span className="truncate max-w-full text-xs md:text-sm font-extrabold uppercase tracking-[0.18em]">
          {activeTrip.destination}
        </span>
        <span className="text-[10px] md:text-xs font-semibold text-[var(--coral-ink)] group-hover:text-white tracking-wider uppercase">
          {destinationLabel}
        </span>

        {/* Interactive Dots for Multiple Trips */}
        {hasMultiple && (
          <div className="flex items-center gap-1 pt-1">
            {entries.map((_, dotIdx) => (
              <button
                key={dotIdx}
                type="button"
                aria-label={tf("hm.cal.viewTrip", { n: dotIdx + 1 })}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setCurrentIndex(dotIdx);
                }}
                className={
                  "h-1.5 rounded-full transition-all duration-300 cursor-pointer " +
                  (dotIdx === currentIndex % entries.length
                    ? "w-3.5 bg-[var(--ink)] group-hover:bg-[var(--paper)]"
                    : "w-1.5 bg-[var(--ink)]/40 group-hover:bg-[var(--paper)]/50")
                }
              />
            ))}
          </div>
        )}
      </Link>
    </div>
  );
}

export type CalendarGridCopy = {
  scheduledMarquee?: string;
  scheduledMarqueeAnimation?: string;
  scheduledMarqueeLink?: string;
  contactLinkUrl?: string;
  scheduledHeading?: string;
  scheduledSubtitle?: string;
  scheduledNotice?: string;
  proposedHeading?: string;
  proposedSubtitle?: string;
  proposedFooter?: string;
  proposedLinks?: (string | undefined)[];
  proposedItems?: CmsSectionItem[];
  destinationLabel?: string;
  contactUsLabel?: string;
  expressInterestLabel?: string;
  viewAllTripsLabel?: string;
  upcomingScheduleLabel?: string;
  tripsUnitLabel?: string;
  showPastTripsLabel?: string;
  hidePastTripsLabel?: string;
  pastTripsHeading?: string;
};

export function CalendarGrid({
  trips,
  scheduledTrips,
  copy = {},
  afterScheduled,
}: {
  trips: Trip[];
  scheduledTrips?: Trip[];
  copy?: CalendarGridCopy;
  afterScheduled?: ReactNode;
}) {
  const [showPastTrips, setShowPastTrips] = useState(false);
  const { hovered, setHovered } = useMapHighlight();
  const isFastDisabled =
    copy.scheduledMarquee === "" ||
    copy.scheduledMarquee === "disabled" ||
    copy.scheduledMarqueeAnimation === "disabled";
  const isFastPaused = copy.scheduledMarqueeAnimation === "paused";
  const fastText = !isFastDisabled ? copy.scheduledMarquee || topMarquee() : null;
  const fastLink = copy.scheduledMarqueeLink;
  const scheduledHeading =
    copy.scheduledHeading || t("hm.cal.scheduledHeading", "Scheduled Open Travel Packages");
  const scheduledSubtitle =
    copy.scheduledSubtitle ||
    t("hm.cal.scheduledSubtitle", "The best architectural destinations worldwide");
  const scheduledNotice =
    copy.scheduledNotice ||
    t("hm.cal.scheduledNotice", "Contact us for information on current open trips");
  const showPastTripsLabel = copy.showPastTripsLabel || t("calendar.showPast");
  const hidePastTripsLabel = copy.hidePastTripsLabel || t("calendar.hidePast");
  const pastTripsHeading = copy.pastTripsHeading || t("calendar.pastHeading");
  const proposedHeading =
    copy.proposedHeading || t("hm.cal.proposedHeading", "Proposed Architecture Trips");
  const proposedSubtitle =
    copy.proposedSubtitle || t("hm.cal.proposedSubtitle", "Curated itineraries we're planning next");
  const proposedFooter =
    copy.proposedFooter ||
    t(
      "hm.cal.proposedFooter",
      "Your perspective is unique. Our tours are too · Travel with those who share your passion for lines, shapes, and spaces · Exclusive itineraries and technical access to the world's architectural masterpieces.",
    );

  const destinationLabel = copy.destinationLabel || t("hm.cal.destination", "Destination");
  const contactUsLabel = copy.contactUsLabel || t("hm.cal.contactUs", "Contact us");
  const expressInterestLabel =
    copy.expressInterestLabel ||
    t("hm.cal.expressInterest", "to express your interest or suggest a destination");
  const viewAllTripsLabel = copy.viewAllTripsLabel || t("cta.viewAllTrips");
  const upcomingScheduleLabel =
    copy.upcomingScheduleLabel || t("hm.cal.upcoming", "Upcoming Schedule");
  const tripsUnitLabel = copy.tripsUnitLabel || t("hm.cal.tripsUnit", "trips");

  const CALENDAR_FEATURED_SLUGS = [
    "architecture-trip-to-helsinki-alvar-aalto",
    "architecture-trip-to-argentinauruguay",
    "a-journey-through-moroccan-architecture-rabat-casablanca-marrakech",
    "architectural-trip-to-brazil",
    "architecture-trip-to-japan-tradition-contemporary-copy",
    "trip-architecture-south-of-france",
    "architecture-trip-to-chicago",
  ];

  const sourceTrips = [...(scheduledTrips ?? []), ...trips];
  const calendarTrips: Trip[] = [];
  const seenSlugs = new Set<string>();

  for (const slug of CALENDAR_FEATURED_SLUGS) {
    // Only trips the API returned (client T6): a static copy from data/trips.ts
    // is never injected here — its hard-coded dates go stale. When the API is
    // down, fetchTrips already falls back to the static data minus past dates.
    let found = sourceTrips.find((t) => t.slug === slug);
    if (found && !seenSlugs.has(found.slug)) {
      seenSlugs.add(found.slug);
      // Only Open trips belong in the calendar (never Catalogue or Past ones).
      if (tripKind(found) !== "open") continue;
      if ((!found.departures || found.departures.length === 0) && found.departureDate) {
        found = {
          ...found,
          departures: [{ tourId: found.slug, date: found.departureDate, availableSlots: 10 }],
        };
      }
      calendarTrips.push(found);
    }
  }

  const SEED_DUPLICATE_SLUGS = new Set([
    "brasil",
    "tokyo",
    "marseille",
    "japan",
    "brazil",
    "south-of-france",
    "france",
    "argentina",
    "morocco",
    "chicago",
    "finland",
    "helsinki",
  ]);

  for (const t of sourceTrips) {
    if (!t || seenSlugs.has(t.slug)) continue;
    if (SEED_DUPLICATE_SLUGS.has(t.slug.toLowerCase())) continue;

    const hasDepartures = (t.departures && t.departures.length > 0) || Boolean(t.departureDate);
    if (hasDepartures) {
      seenSlugs.add(t.slug);
      let tripItem = t;
      if ((!tripItem.departures || tripItem.departures.length === 0) && tripItem.departureDate) {
        tripItem = {
          ...tripItem,
          departures: [{ tourId: tripItem.slug, date: tripItem.departureDate, availableSlots: 10 }],
        };
      }
      calendarTrips.push(tripItem);
    }
  }

  // Calendar = Open trips (client 02/11 #16): dated, never Catalogue.
  const openTrips = calendarTrips.filter((trip) => {
    if (tripKind(trip) === "catalogue") return false;
    const hasDepartures = (trip.departures?.length ?? 0) > 0 || Boolean(trip.departureDate);
    return hasDepartures;
  });

  const entriesByKey = new Map<string, MonthEntry[]>();

  for (const trip of openTrips) {
    for (const { month, date, year } of departureMonths(trip)) {
      const key = `${year}-${month}`;
      const listKey = entriesByKey.get(key) ?? [];
      if (
        !listKey.some((e) => e.trip.destination === trip.destination || e.trip.slug === trip.slug)
      ) {
        listKey.push({ trip, date, year });
      }
      entriesByKey.set(key, listKey);
    }
  }
  for (const list of entriesByKey.values()) {
    list.sort((a, b) => a.date.getTime() - b.date.getTime());
  }

  // ── The 4 tiles of the catalogue section (client comments 27/10 #1) ──
  // Each tile has a ROLE with a fixed destination, so a tile can never link to
  // the wrong page again (the catalogue tile used to open the CSR section):
  // the role comes from the tile's title in the Admin, else its position in
  // the Admin list (catalogue · CO₂ · club · reviews), else its link. A link
  // from the Admin is kept only when it points to the right kind of page.
  type TileRole = "catalogue" | "co2" | "club" | "reviews";
  const ROLE_ORDER: TileRole[] = ["catalogue", "co2", "club", "reviews"];
  const ROLE_LINK: Record<TileRole, string> = {
    catalogue: "/trips?type=catalog",
    co2: "/about#csr",
    club: "/club",
    reviews: "/about#reviews",
  };
  const ROLE_LINK_OK: Record<TileRole, RegExp> = {
    catalogue: /trips|catalog/i,
    co2: /csr|sustainab|co2/i,
    club: /\/club\b/i,
    reviews: /review|google|opinion|avis/i,
  };
  const ROLE_TEXT: Record<TileRole, RegExp> = {
    catalogue: /catalog|catálogo/i,
    co2: /co₂|co2|sustainab|sostenib|durabil|csr/i,
    club: /club/i,
    reviews: /review|testimon|opini|avis|témoign/i,
  };
  const roleFromText = (text: string): TileRole | null =>
    ROLE_ORDER.find((r) => ROLE_TEXT[r].test(text)) ?? null;
  const roleFromLink = (link: string): TileRole | null =>
    /\/club\b/i.test(link)
      ? "club"
      : /csr|sustainab|co2/i.test(link)
        ? "co2"
        : /review/i.test(link)
          ? "reviews"
          : /trips|catalog/i.test(link)
            ? "catalogue"
            : null;
  const ROLE_TITLE: Record<TileRole, [string, string]> = {
    catalogue: [t("tile.catalogue"), t("tile.catalogueSub")],
    co2: [t("tile.co2"), t("tile.co2Sub")],
    club: [t("tile.club"), t("tile.clubSub")],
    reviews: [t("tile.reviews"), t("tile.reviewsSub")],
  };
  // Real Artchitectours photos when the Admin has not chosen one (no stock photos).
  const firstImage = (pred: (trip: Trip) => boolean) =>
    sourceTrips.find(
      (trip) => trip && trip.image && !/placeholder|data:image/.test(trip.image) && pred(trip),
    )?.image;
  const ROLE_IMAGE: Record<TileRole, string | undefined> = {
    catalogue: firstImage((trip) => tripKind(trip) === "catalogue"),
    co2: csrCo2Image,
    club: firstImage((trip) => tripKind(trip) === "open"),
    reviews: firstImage((trip) => tripKind(trip) === "past") ?? firstImage(() => true),
  };

  const cmsItems = copy.proposedItems || [];
  const taken = new Set<TileRole>();
  const tiles = ROLE_ORDER.map((_, i) => {
    const item = cmsItems[i];
    const rawTitle = item?.title?.trim() || "";
    const placeholder = !rawTitle || /^(image|imagen|imatge|imagem|bild)\s*\d*$/i.test(rawTitle);
    const link = item?.linkUrl || copy.proposedLinks?.[i] || "";
    const candidates = [
      placeholder ? null : roleFromText(`${rawTitle} ${item?.subtitle ?? ""}`),
      ROLE_ORDER[i],
      roleFromLink(link),
    ].filter((r): r is TileRole => Boolean(r));
    const role =
      candidates.find((r) => !taken.has(r)) ??
      ROLE_ORDER.find((r) => !taken.has(r)) ??
      ROLE_ORDER[i];
    taken.add(role);
    const ownLink = sameSitePath(link);
    return {
      role,
      overrideLink: ownLink && ROLE_LINK_OK[role].test(ownLink) ? ownLink : ROLE_LINK[role],
      overrideTitle: placeholder ? ROLE_TITLE[role][0] : rawTitle,
      overrideSubtitle: item?.subtitle?.trim() || ROLE_TITLE[role][1],
      overrideImage: item?.imageUrl || ROLE_IMAGE[role] || DEFAULT_TILE_IMAGES[role],
      fallbackImage: ROLE_IMAGE[role] || DEFAULT_TILE_IMAGES[role],
    };
  });
  const byRole = (r: TileRole) => tiles.find((tile) => tile.role === r)!;
  // Client layout (02/11 #15): Travel Club big first, CO₂ small; catalogue small, reviews big.
  const proposedResolved = (["club", "co2", "catalogue", "reviews"] as TileRole[]).map((r) => ({
    ...byRole(r),
    trip: {
      slug: "",
      destination: byRole(r).overrideTitle,
      country: "",
      image: "",
    } as unknown as Trip,
  }));
  const catalogueTile = proposedResolved[2];

  const renderNotice = () => {
    if (!scheduledNotice) return null;
    const match = scheduledNotice.match(
      /^(contact us|contáctenos|contáctanos|contactez-nous)(.*)/i,
    );
    if (match) {
      return (
        <>
          <a
            href={copy.contactLinkUrl || "/contact"}
            className="underline hover:text-[var(--coral)] transition-colors"
          >
            {match[1]}
          </a>
          {match[2]}
        </>
      );
    }
    const idx = scheduledNotice.toLowerCase().indexOf(contactUsLabel.toLowerCase());
    if (idx !== -1) {
      const before = scheduledNotice.slice(0, idx);
      const matched = scheduledNotice.slice(idx, idx + contactUsLabel.length);
      const after = scheduledNotice.slice(idx + contactUsLabel.length);
      return (
        <>
          {before}
          <a
            href={copy.contactLinkUrl || "/contact"}
            className="underline hover:text-[var(--coral)] transition-colors"
          >
            {matched}
          </a>
          {after}
        </>
      );
    }
    return (
      <a
        href={copy.contactLinkUrl || "/contact"}
        className="underline hover:text-[var(--coral)] transition-colors"
      >
        {scheduledNotice}
      </a>
    );
  };

  // A departure that is over never sits in the month grid (nor does any
  // departure of a Past trip). That does NOT make its trip Past: an Open trip
  // with a later departure stays Open (client T11/T16).
  const isOverEntry = (entry: MonthEntry) => {
    if (isPastTrip(entry.trip)) return true;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return entry.date.getTime() < today.getTime();
  };

  const resolveMonthEntries = (year: number, month: number): MonthEntry[] =>
    (entriesByKey.get(`${year}-${month}`) || []).filter((e) => !isOverEntry(e));

  // "Show past trips" shelf = the Past trips (backend tripType), the same set
  // the /trips map legend and "Trip type" filter count.
  const pastTripsList: Trip[] = pastTrips(sourceTrips);

  const buildSectionMonths = (year: number, monthIdxs: number[]) =>
    monthIdxs.map((month) => ({
      name: monthTile(month),
      month,
      year,
      entries: resolveMonthEntries(year, month),
    }));

  // Rolling 12-month window that starts at the month of the NEXT departure, so
  // the calendar moves forward on its own every month (no hard-coded years).
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  let nextDeparture: MonthEntry | undefined;
  for (const list of entriesByKey.values()) {
    for (const e of list) {
      if (isOverEntry(e)) continue;
      if (!nextDeparture || e.date.getTime() < nextDeparture.date.getTime()) nextDeparture = e;
    }
  }
  const startYear = nextDeparture ? nextDeparture.date.getUTCFullYear() : todayStart.getFullYear();
  const startMonth = nextDeparture ? nextDeparture.date.getUTCMonth() : todayStart.getMonth();
  const windowMonths = Array.from({ length: 12 }, (_, i) => {
    const abs = startMonth + i;
    return { year: startYear + Math.floor(abs / 12), month: abs % 12 };
  });
  const toSection = (slice: { year: number; month: number }[]) =>
    slice.flatMap(({ year, month }) => buildSectionMonths(year, [month]));
  const section1Months = toSection(windowMonths.slice(0, 6));
  const section2Months = toSection(windowMonths.slice(6, 12));
  const hasScheduled =
    section1Months.some((m) => m.entries.length > 0) ||
    section2Months.some((m) => m.entries.length > 0);

  const rangeLabel = (months: { month: number; year: number }[]) => {
    const first = months[0];
    const last = months[months.length - 1];
    const startLbl = `${monthHeading(first.month)} ${first.year}`;
    const endLbl = `${monthHeading(last.month)} ${last.year}`;
    return startLbl === endLbl ? startLbl : `${startLbl} — ${endLbl}`;
  };

  const statementLines = proposedFooter
    .split(/\s+[·•|–—-]\s+/)
    .map((line) => line.trim().replace(/[.·]\s*$/, ""))
    .filter(Boolean);

  const renderTile = (idx: number, delay: number, sizeClass: string) => {
    const p = proposedResolved[idx];
    if (!p) return null;
    const card = (
      <SpotlightCard
        trip={p.trip}
        delay={delay}
        overrideLink={p.overrideLink}
        overrideImage={p.overrideImage}
        overrideTitle={p.overrideTitle}
        overrideSubtitle={p.overrideSubtitle}
        fallbackImage={p.fallbackImage}
        // big tiles are 2/3 of the row on desktop: ask for a full-resolution photo
        sizes={
          idx === 0 || idx === 3
            ? "(min-width: 768px) 67vw, 100vw"
            : "(min-width: 768px) 34vw, 100vw"
        }
        className={p === catalogueTile ? "h-full w-full" : sizeClass}
      />
    );
    // Client T12: the catalogue tile also offers the email-gated PDF. The
    // button is a SIBLING laid over the tile (never a button inside the link),
    // so the rest of the tile still opens the catalogue list.
    return (
      <div
        key={idx}
        className={p === catalogueTile ? "relative overflow-hidden " + sizeClass : "contents"}
      >
        {card}
        {p === catalogueTile && (
          <div className="absolute top-3 right-3 md:top-4 md:right-4 z-10">
            <PdfLeadButton kind="catalogue" />
          </div>
        )}
      </div>
    );
  };

  return (
    <section className="border-t border-[var(--ink)] bg-[var(--paper)]">
      {/* Heading */}
      <div className="px-6 md:px-10 py-10 border-b border-[var(--ink)] text-center bg-[var(--paper)]">
        <h2 className="text-3xl md:text-5xl font-bold uppercase leading-[0.95] text-[var(--ink)]">
          {scheduledHeading}
        </h2>
        <p className="mt-3 text-sm md:text-base uppercase tracking-[0.14em] text-[var(--ink)]/80 font-medium">
          {scheduledSubtitle}
        </p>
        <p className="mt-2 text-xs md:text-sm tracking-[0.2em] uppercase font-mono text-[var(--ink)]/70">
          {renderNotice()}
        </p>
      </div>

      {/* Marquee ticker */}
      {fastText &&
        (fastLink ? (
          <a href={fastLink} className="block no-underline">
            <div className="border-b border-[var(--ink)] overflow-hidden bg-[var(--paper)] h-[48px] md:h-[56px] flex items-center cursor-pointer hover:opacity-95">
              <div
                className="marquee-fast text-[14px] md:text-[16px] tracking-[0.22em] uppercase font-bold text-[var(--ink)]"
                style={
                  isFastPaused ? { animation: "none", animationPlayState: "paused" } : undefined
                }
              >
                <span>{fastText} </span>
                <span aria-hidden>{fastText} </span>
              </div>
            </div>
          </a>
        ) : (
          <div className="border-b border-[var(--ink)] overflow-hidden bg-[var(--paper)] h-[48px] md:h-[56px] flex items-center">
            <div
              className="marquee-fast text-[14px] md:text-[16px] tracking-[0.22em] uppercase font-bold text-[var(--ink)]"
              style={isFastPaused ? { animation: "none", animationPlayState: "paused" } : undefined}
            >
              <span>{fastText} </span>
              <span aria-hidden>{fastText} </span>
            </div>
          </div>
        ))}

      {/* CHRONOLOGICAL CALENDAR MONTH GRID (Scheduled Open Travel Packages) */}
      {hasScheduled ? (
        <div className="flex flex-col bg-[var(--paper)] border-b border-[var(--ink)]">
          {/* Section 1: Late Year (JULY — DECEMBER) */}
          {section1Months.length > 0 && (
            <div className="bg-[var(--paper)]">
              <div className="bg-[var(--paleblue)]/60 text-[var(--ink)] px-4 py-3 text-xs md:text-sm font-mono font-extrabold uppercase tracking-[0.28em] text-center border-b border-[var(--ink)]">
                {rangeLabel(section1Months)}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border-t border-l border-[var(--ink)] bg-[var(--paper)]">
                {section1Months.map(({ name, year, entries }) => (
                  <MonthCard
                    key={`${name}-${year}`}
                    monthName={name}
                    year={year}
                    entries={entries}
                    hovered={hovered}
                    setHovered={setHovered}
                    destinationLabel={destinationLabel}
                    upcomingScheduleLabel={upcomingScheduleLabel}
                    tripsUnitLabel={tripsUnitLabel}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Section 2: Early Year (JANUARY — JUNE) */}
          {section2Months.length > 0 && (
            <div className="bg-[var(--paper)]">
              <div className="bg-[var(--paleblue)]/60 text-[var(--ink)] px-4 py-3 text-xs md:text-sm font-mono font-extrabold uppercase tracking-[0.28em] text-center border-b border-[var(--ink)] border-t">
                {rangeLabel(section2Months)}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border-t border-l border-[var(--ink)] bg-[var(--paper)]">
                {section2Months.map(({ name, year, entries }) => (
                  <MonthCard
                    key={`${name}-${year}`}
                    monthName={name}
                    year={year}
                    entries={entries}
                    hovered={hovered}
                    setHovered={setHovered}
                    destinationLabel={destinationLabel}
                    upcomingScheduleLabel={upcomingScheduleLabel}
                    tripsUnitLabel={tripsUnitLabel}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="border-b border-[var(--ink)] px-6 md:px-10 py-16 text-center bg-[var(--paper)]">
          <p className="text-sm md:text-base uppercase tracking-[0.16em] font-bold text-[var(--ink)]">
            {t("hm.cal.noDepartures", "No scheduled departures at the moment")}
          </p>
          <p className="mt-2 text-xs md:text-sm tracking-[0.2em] uppercase font-mono text-[var(--ink)]/70">
            <a
              href={copy.contactLinkUrl || "/contact"}
              className="underline hover:text-[var(--coral)] transition-colors"
            >
              {contactUsLabel}
            </a>{" "}
            {t("hm.cal.upcomingInfo", "for information on upcoming trips")}
          </p>
        </div>
      )}

      {/* Past trips are secondary: an opt-in toggle at the END of the calendar. */}
      {pastTripsList.length > 0 && (
        <div className="border-b border-[var(--ink)] bg-[var(--paper)] px-6 md:px-10 py-4 flex items-center justify-center">
          <button
            type="button"
            aria-expanded={showPastTrips}
            aria-controls="past-trips-shelf"
            onClick={() => setShowPastTrips((prev) => !prev)}
            className="inline-flex items-center gap-2 px-4 py-2 border border-[var(--ink)]/40 text-[11px] md:text-xs font-mono font-bold uppercase tracking-[0.2em] text-[var(--ink)]/80 hover:border-[var(--ink)] hover:text-[var(--ink)] transition-colors cursor-pointer"
          >
            <span aria-hidden>{showPastTrips ? "−" : "+"}</span>
            <span>
              {showPastTrips
                ? hidePastTripsLabel
                : `${showPastTripsLabel} (${pastTripsList.length})`}
            </span>
          </button>
        </div>
      )}
      {showPastTrips && pastTripsList.length > 0 && (
        <div id="past-trips-shelf" className="border-b border-[var(--ink)] bg-[#f4f1ea]">
          <div className="px-6 md:px-10 py-6 border-b border-[var(--ink)]/40 flex items-center justify-between flex-wrap gap-3">
            <div>
              <h3 className="text-xl md:text-2xl font-bold uppercase tracking-tight text-[var(--ink)]">
                {pastTripsHeading}
              </h3>
              <p className="text-xs uppercase font-mono tracking-wider text-[var(--ink)]/70">
                {t("calendar.pastSub")}
              </p>
            </div>
            <span className="text-xs font-mono font-bold uppercase px-3 py-1 bg-black text-white tracking-[0.16em]">
              {pastTripsList.length === 1
                ? tf("hm.cal.pastCountOne", { n: 1 })
                : tf("hm.cal.pastCount", { n: pastTripsList.length })}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 border-l border-[var(--ink)] bg-[var(--paper)]">
            {pastTripsList.map((trip) => (
              <Link
                key={trip.slug}
                to="/trips/$slug"
                params={{ slug: trip.slug }}
                className="group relative flex flex-col border-r border-b border-[var(--ink)] bg-[var(--paper)] overflow-hidden"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-neutral-200">
                  <img
                    src={trip.image}
                    alt={trip.destination}
                    loading="lazy"
                    className="w-full h-full object-cover grayscale contrast-125 transition-transform duration-500 group-hover:scale-105"
                    style={frameStyle(trip.heroImageFrame)}
                  />
                  <span className="absolute top-2.5 left-2.5 z-10 bg-[var(--tag-past)] text-white border border-white/80 text-[9px] font-mono font-bold tracking-[0.18em] uppercase px-2 py-0.5 shadow-md">
                    {t("tag.past")}
                  </span>
                </div>
                <div className="p-3 bg-[var(--paper)] group-hover:bg-[var(--coral)] group-hover:text-white transition-colors duration-200 border-t border-[var(--ink)]">
                  <p className="text-xs font-mono uppercase tracking-wider text-[var(--ink)]/60 group-hover:text-white/80">
                    {trip.country}
                  </p>
                  <p className="text-sm font-extrabold uppercase tracking-tight truncate">
                    {trip.destination}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {afterScheduled}

      {/* Spacer band */}
      <div className="h-6 md:h-10 bg-[var(--paper)] border-b border-[var(--ink)]" />

      {/* PROPOSED ARCHITECTURE TRIPS SECTION */}
      <div className="border-b border-[var(--ink)] bg-[var(--paper)]">
        <div className="px-6 md:px-10 py-10 border-b border-[var(--ink)] text-center">
          <h2 className="text-3xl md:text-5xl font-bold uppercase leading-[0.95] text-[var(--ink)]">
            {proposedHeading}
          </h2>
          <p className="mt-3 text-sm md:text-base uppercase tracking-[0.14em] text-[var(--ink)]/80 font-medium">
            {proposedSubtitle}
          </p>
          <p className="mt-2 text-xs md:text-sm tracking-[0.2em] uppercase font-mono text-[var(--ink)]/70">
            <a
              href={copy.contactLinkUrl || "/contact"}
              className="underline hover:text-[var(--coral)] transition-colors"
            >
              {contactUsLabel}
            </a>{" "}
            {expressInterestLabel}
          </p>
          {/* Email-gated catalogue PDF (Admin → Content → Home page → Catalogue PDF). */}
          <div className="mt-5 flex justify-center">
            <PdfLeadButton kind="catalogue" />
          </div>
        </div>

        {proposedResolved.length >= 2 && (
          <div>
            {/* Row 1: big tile (left) + small tile (right) */}
            <div className="flex flex-col md:flex-row border-b border-[var(--ink)]">
              {renderTile(
                0,
                0,
                "aspect-[4/3] md:aspect-auto md:h-[420px] md:w-2/3 border-b md:border-b-0 md:border-r border-[var(--ink)]",
              )}
              {renderTile(1, 120, "aspect-[4/3] md:aspect-auto md:h-[420px] md:w-1/3")}
            </div>

            {/* Row 2: small tile (left) + big tile (right) */}
            {proposedResolved.length >= 4 && (
              <div className="flex flex-col md:flex-row border-b border-[var(--ink)]">
                {renderTile(
                  2,
                  240,
                  "aspect-[4/3] md:aspect-auto md:h-[420px] md:w-1/3 border-b md:border-b-0 md:border-r border-[var(--ink)]",
                )}
                {renderTile(3, 360, "aspect-[4/3] md:aspect-auto md:h-[420px] md:w-2/3")}
              </div>
            )}
          </div>
        )}

        <Link
          to="/trips"
          className="group relative block overflow-hidden border-t border-[var(--ink)] bg-[var(--paper)] text-[var(--ink)] px-6 md:px-10 py-6 md:py-8 text-center transition-colors duration-500 hover:bg-[var(--coral)] hover:text-[var(--ink)]"
        >
          <span className="relative z-10 inline-flex items-center justify-center gap-3 text-sm md:text-lg tracking-[0.22em] uppercase font-bold">
            <span className="transition-transform duration-500 group-hover:-translate-y-0.5">
              {viewAllTripsLabel}
            </span>
            <span
              className="inline-block transition-transform duration-500 group-hover:translate-x-2"
              aria-hidden
            >
              →
            </span>
          </span>
        </Link>
      </div>

      {/* Brand statement + "Customize your trip" (client 02/11 #17): one
          balanced block — the statement as a heading on the left, the
          supporting lines at a comfortable measure on the right, and the
          button directly under the text it belongs to (it used to float alone
          above a narrow, cramped paragraph). Stacks on mobile. */}
      <div className="border-t border-[var(--ink)] bg-[var(--paper)] px-6 md:px-10 py-10 md:py-16">
        <div className="grid gap-6 md:gap-12 md:grid-cols-2 md:items-center">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold uppercase leading-[1.05] tracking-tight text-[var(--ink)] text-balance">
            {statementLines[0]}
          </h2>
          <div className="grid gap-4 justify-items-start">
            {statementLines.slice(1).map((line, i) => (
              <p
                key={i}
                className="text-sm md:text-base uppercase tracking-[0.1em] leading-relaxed font-medium text-[var(--ink)]/80 max-w-[48ch] text-pretty"
              >
                {line}
              </p>
            ))}
            <div className="pt-2">
              <CTAButton to="/contact" hash="form">
                {t("cta.customizeTrip")}
              </CTAButton>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
