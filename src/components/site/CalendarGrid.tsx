import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMapHighlight } from "./MapHighlightContext";
import { CTAButton } from "./CTAButton";
import type { Trip } from "./TripCard";
import type { CmsSectionItem } from "@/lib/api";
import { responsiveImg, SIZES } from "@/lib/images";
import { TRIPS } from "@/data/trips";
import { SITE_URL } from "@/lib/site";
import { PdfLeadButton } from "./PdfLeadDialog";

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const MONTHS_LONG = [
  "JANUARY",
  "FEBRUARY",
  "MARCH",
  "APRIL",
  "MAY",
  "JUNE",
  "JULY",
  "AUGUST",
  "SEPTEMBER",
  "OCTOBER",
  "NOVEMBER",
  "DECEMBER",
];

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
}: {
  trip: Trip;
  delay: number;
  className?: string;
  overrideLink?: string;
  overrideImage?: string | null;
  overrideTitle?: string | null;
  overrideSubtitle?: string | null;
}) {
  const displayImage = overrideImage || trip.image;
  const displayTitle = overrideTitle || trip.destination;
  const displaySubtitle = overrideSubtitle || trip.country;

  const content = (
    <>
      <img
        {...responsiveImg(displayImage, SIZES.card)}
        alt={displayTitle}
        loading="lazy"
        decoding="async"
        width={800}
        height={1000}
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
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
  destinationLabel = "Destination",
  upcomingScheduleLabel = "Upcoming Schedule",
  tripsUnitLabel = "trips",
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

  if (entries.length === 0) {
    return (
      <div className="min-w-0 sm:aspect-[3/4.2] min-h-[280px] md:min-h-[340px] relative flex flex-col justify-between p-4 bg-[var(--paper)] border-r border-b border-[var(--ink)] overflow-hidden text-[var(--ink)] group">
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
        "group min-w-0 sm:aspect-[3/4.2] min-h-[280px] md:min-h-[340px] relative flex flex-col bg-[var(--paper)] border-r border-b border-[var(--ink)] outline-none transition-all duration-300 overflow-hidden hover:z-20 " +
        (isHighlighted ? "ring-2 ring-inset ring-[var(--coral)]" : "")
      }
    >
      {/* Month & Year Header Bar */}
      <div className="flex items-center justify-between px-3.5 py-3 text-[12px] md:text-[14px] font-mono font-extrabold tracking-[0.25em] uppercase text-[var(--ink)] z-10 bg-[var(--paper)] border-b border-[var(--ink)]">
        <div className="flex items-center gap-1.5">
          <span>{monthName}</span>
          <span className="opacity-50 text-xs">{activeEntry.year || year}</span>
        </div>
        {hasMultiple && (
          <div className="flex items-center gap-1.5">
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
            const isPast =
              entry.trip.status === "Past" ||
              entry.trip.status === "Completed" ||
              entry.trip.status === "past" ||
              entry.date.getTime() < Date.now();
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
                />
                {isPast ? (
                  <span className="absolute top-2.5 left-2.5 z-30 bg-black text-white border border-white/80 text-[10px] font-mono font-bold tracking-[0.18em] uppercase px-2.5 py-1 shadow-lg">
                    PAST
                  </span>
                ) : isFull ? (
                  <span className="absolute top-2.5 left-2.5 z-30 bg-amber-600 text-white border border-white/80 text-[10px] font-mono font-bold tracking-[0.18em] uppercase px-2.5 py-1 shadow-lg">
                    FULL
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
            aria-label="Previous trip"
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
            aria-label="Next trip"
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
        <span className="text-[10px] md:text-xs font-semibold text-[#10b981] group-hover:text-white tracking-wider uppercase">
          {destinationLabel}
        </span>

        {/* Interactive Dots for Multiple Trips */}
        {hasMultiple && (
          <div className="flex items-center gap-1 pt-1">
            {entries.map((_, dotIdx) => (
              <button
                key={dotIdx}
                type="button"
                aria-label={`View trip ${dotIdx + 1}`}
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
  const fastText = !isFastDisabled ? copy.scheduledMarquee || TOP : null;
  const fastLink = copy.scheduledMarqueeLink;
  const scheduledHeading = copy.scheduledHeading || "Scheduled Open Travel Packages";
  const scheduledSubtitle =
    copy.scheduledSubtitle || "The best architectural destinations worldwide";
  const scheduledNotice =
    copy.scheduledNotice || "Contact us for information on current open trips";
  const showPastTripsLabel = copy.showPastTripsLabel || "Show past trips";
  const hidePastTripsLabel = copy.hidePastTripsLabel || "Hide past trips";
  const pastTripsHeading = copy.pastTripsHeading || "Past trips";
  const proposedHeading = copy.proposedHeading || "Proposed Architecture Trips";
  const proposedSubtitle = copy.proposedSubtitle || "Curated itineraries we're planning next";
  const proposedFooter =
    copy.proposedFooter ||
    "Your perspective is unique. Our tours are too · Travel with those who share your passion for lines, shapes, and spaces · Exclusive itineraries and technical access to the world's architectural masterpieces.";

  const destinationLabel = copy.destinationLabel || "Destination";
  const contactUsLabel = copy.contactUsLabel || "Contact us";
  const expressInterestLabel =
    copy.expressInterestLabel || "to express your interest or suggest a destination";
  const viewAllTripsLabel = copy.viewAllTripsLabel || "View all trips";
  const upcomingScheduleLabel = copy.upcomingScheduleLabel || "Upcoming Schedule";
  const tripsUnitLabel = copy.tripsUnitLabel || "trips";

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
    let found = sourceTrips.find((t) => t.slug === slug) ?? TRIPS.find((t) => t.slug === slug);
    if (found && !seenSlugs.has(found.slug)) {
      seenSlugs.add(found.slug);
      if (!found.departures || found.departures.length === 0) {
        const staticData = TRIPS.find((t) => t.slug === slug);
        if (staticData?.departures && staticData.departures.length > 0) {
          found = { ...found, departures: staticData.departures };
        } else if (found.departureDate) {
          found = {
            ...found,
            departures: [{ tourId: found.slug, date: found.departureDate, availableSlots: 10 }],
          };
        }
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

  const openTrips = calendarTrips.filter((t) => {
    const hasDepartures = (t.departures?.length ?? 0) > 0 || Boolean(t.departureDate);
    return hasDepartures;
  });

  const entriesByKey = new Map<string, MonthEntry[]>();

  const CANONICAL_SLUG_BY_MONTH_KEY = new Map<string, string>([
    ["2026-7", "architecture-trip-to-helsinki-alvar-aalto"],
    ["2026-10", "architecture-trip-to-argentinauruguay"],
    ["2026-11", "a-journey-through-moroccan-architecture-rabat-casablanca-marrakech"],
    ["2027-0", "architectural-trip-to-brazil"],
    ["2027-2", "architecture-trip-to-japan-tradition-contemporary-copy"],
    ["2027-3", "trip-architecture-south-of-france"],
    ["2027-4", "architecture-trip-to-chicago"],
  ]);

  for (const trip of openTrips) {
    for (const { month, date, year } of departureMonths(trip)) {
      const key = `${year}-${month}`;
      const canonicalSlug = CANONICAL_SLUG_BY_MONTH_KEY.get(key);
      if (canonicalSlug && trip.slug !== canonicalSlug) {
        continue;
      }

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

  const PROPOSED_FALLBACK_GROUPS = [
    ["brazilian-architecture-niemeyer", "brazil", "niemeyer"],
    ["architecture-of-france", "south-france", "france", "paris"],
    ["architecture-of-chicago-wright-mies", "chicago", "usa", "new-york"],
    ["spanish-architecture-catalan-modernism", "andalusia", "barcelona", "spain"],
  ];

  const matchedSlugs = new Set<string>();
  const DEFAULT_PROPOSED_ITEMS = [
    {
      title: "See Our Trips Catalogue",
      subtitle: "Catalogue",
      linkUrl: "/trips",
      imageUrl:
        "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "CO₂ Commitment",
      subtitle: "Sustainability",
      linkUrl: "/about#csr",
      imageUrl:
        "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "Travel CLUB",
      subtitle: "Architecture Trips CLUB",
      linkUrl: "/club",
      imageUrl:
        "https://images.unsplash.com/photo-1541888946425-d0fbb186c5f7?auto=format&fit=crop&w=1200&q=80",
    },
    {
      title: "REVIEWS",
      subtitle: "Testimonials",
      linkUrl: "/about#reviews",
      imageUrl:
        "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80",
    },
  ];

  const proposedResolved: {
    trip: Trip;
    overrideLink?: string;
    overrideImage?: string | null;
    overrideTitle?: string | null;
    overrideSubtitle?: string | null;
  }[] = [];

  const cmsItems = copy.proposedItems || [];

  for (let i = 0; i < 4; i++) {
    const item = cmsItems[i];
    const def = DEFAULT_PROPOSED_ITEMS[i];
    const linkUrl = item?.linkUrl || copy.proposedLinks?.[i] || def.linkUrl;
    const isPlaceholderTitle = !item?.title || item.title.toLowerCase().startsWith("image ");
    const itemTitle = isPlaceholderTitle ? def.title : item.title;
    const itemSubtitle = item?.subtitle || def.subtitle;
    const itemImage = item?.imageUrl || def.imageUrl;

    let matchedTrip: Trip | undefined;

    if (linkUrl && !linkUrl.startsWith("/") && !linkUrl.startsWith("http")) {
      const targetSlug = extractSlug(linkUrl).toLowerCase();
      matchedTrip =
        trips.find((t) => t.slug.toLowerCase() === targetSlug) ??
        trips.find(
          (t) =>
            t.slug.toLowerCase().includes(targetSlug) || targetSlug.includes(t.slug.toLowerCase()),
        ) ??
        trips.find((t) => t.destination.toLowerCase().includes(targetSlug));
    }

    if (!matchedTrip) {
      const fallbackCandidates = PROPOSED_FALLBACK_GROUPS[i] || [];
      const available = (t: Trip) => !matchedSlugs.has(t.slug);
      matchedTrip =
        trips.find((t) => available(t) && fallbackCandidates.some((c) => t.slug === c)) ??
        trips.find(
          (t) =>
            available(t) &&
            fallbackCandidates.some((c) => t.slug.includes(c) || c.includes(t.slug)),
        ) ??
        trips.find(
          (t) =>
            available(t) &&
            fallbackCandidates.some((c) => t.destination.toLowerCase().includes(c.toLowerCase())),
        );
    }

    if (!matchedTrip) {
      matchedTrip =
        trips.find((t) => !matchedSlugs.has(t.slug)) ||
        trips[i % (trips.length || 1)] ||
        ({
          slug: `proposed-${i}`,
          destination: itemTitle,
          country: itemSubtitle,
          image: itemImage,
          dates: "",
          days: "",
          price: "",
        } as Trip);
    }

    if (matchedTrip?.slug) {
      matchedSlugs.add(matchedTrip.slug);
    }

    proposedResolved.push({
      trip: matchedTrip,
      overrideLink: sameSitePath(linkUrl) || undefined,
      overrideImage: itemImage,
      overrideTitle: itemTitle,
      overrideSubtitle: itemSubtitle,
    });
  }

  // Client layout (Nov 2026): Travel Club is the first, big tile; the trips
  // catalogue is the smaller tile on the bottom row. Tiles are identified by
  // role (title/link), so whatever images/links the CMS holds stay with their
  // own tile. Final order: [club (big), CO₂ (small)] / [catalogue (small), reviews (big)].
  const roleOf = (p: (typeof proposedResolved)[number]) => {
    const text = `${p.overrideTitle ?? ""} ${p.overrideSubtitle ?? ""}`.toLowerCase();
    if (/club/.test(text) || /\/club\b/.test(p.overrideLink ?? "")) return "club";
    if (/catalog/.test(text)) return "catalogue";
    return null;
  };
  const clubIdx = proposedResolved.findIndex((p) => roleOf(p) === "club");
  const catalogueIdx = proposedResolved.findIndex((p) => roleOf(p) === "catalogue");
  if (clubIdx >= 0 && catalogueIdx >= 0) {
    const club = proposedResolved[clubIdx];
    proposedResolved[clubIdx] = proposedResolved[0];
    proposedResolved[0] = club;
    const cat = proposedResolved.findIndex((p) => roleOf(p) === "catalogue");
    const tmp = proposedResolved[2];
    proposedResolved[2] = proposedResolved[cat];
    proposedResolved[cat] = tmp;
  }
  const catalogueTile = proposedResolved.find((p) => roleOf(p) === "catalogue");
  // The catalogue tile must open the catalogue, whatever stale link the CMS holds.
  if (catalogueTile && !/trip|catalog/i.test(catalogueTile.overrideLink ?? "")) {
    catalogueTile.overrideLink = "/trips?type=catalog";
  }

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

  const COMPLETED_SLUGS = new Set([
    "architecture-trip-to-dubai-and-abu-dhabi",
    "architecture-trip-andalusia",
    "trip-of-architecture-and-design-milan",
    "venice-art-biennale-architecture-2024",
    "study-trip-to-copenhagen-2023",
    "workshop-for-architectours-in-venice-2023",
    "architecture-trip-to-oslo-norway",
    "architectural-trip-to-seattle-and-vancouver",
    "architecture-trip-to-andalusia-an-architecture-of-the-senses",
    "milan-salone-del-mobile",
    "venice-biennale-architecture-2025",
    "professional-architectural-trip-to-barcelona-uia-congress-special-architectural-tours",
    "hello-world",
    "spanish-architecture-catalan-modernism",
  ]);

  const isPastEntry = (entry: MonthEntry) => {
    if (entry.trip.mapCategoryOverride === "completed") return true;
    if (entry.trip.slug && COMPLETED_SLUGS.has(entry.trip.slug)) return true;
    const s = (entry.trip.status || "").trim().toLowerCase();
    if (
      s === "completed" ||
      s === "complete" ||
      s === "past" ||
      s === "archived" ||
      s === "finalizado" ||
      s === "completado"
    )
      return true;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return entry.date.getTime() < today.getTime();
  };

  // Past departures never sit in the month grid — they live in the
  // "Show past trips" shelf at the end of the calendar.
  const resolveMonthEntries = (year: number, month: number): MonthEntry[] =>
    (entriesByKey.get(`${year}-${month}`) || []).filter((e) => !isPastEntry(e));

  const pastTripsList: Trip[] = [];
  const seenPastSlugs = new Set<string>();

  for (const list of entriesByKey.values()) {
    for (const entry of list) {
      if (isPastEntry(entry) && !seenPastSlugs.has(entry.trip.slug)) {
        seenPastSlugs.add(entry.trip.slug);
        pastTripsList.push(entry.trip);
      }
    }
  }

  for (const t of sourceTrips) {
    if (!t || seenPastSlugs.has(t.slug)) continue;
    const s = (t.status || "").trim().toLowerCase();
    if (
      s === "completed" ||
      s === "past" ||
      s === "archived" ||
      s === "finalizado" ||
      s === "completado" ||
      COMPLETED_SLUGS.has(t.slug) ||
      t.mapCategoryOverride === "completed"
    ) {
      seenPastSlugs.add(t.slug);
      pastTripsList.push(t);
    }
  }

  const buildSectionMonths = (year: number, monthIdxs: number[]) =>
    monthIdxs.map((month) => ({
      name: MONTHS[month],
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
      if (isPastEntry(e) || e.date.getTime() < todayStart.getTime()) continue;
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
    const startLbl = `${MONTHS_LONG[first.month]} ${first.year}`;
    const endLbl = `${MONTHS_LONG[last.month]} ${last.year}`;
    return startLbl === endLbl ? startLbl : `${startLbl} — ${endLbl}`;
  };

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
        className={p === catalogueTile ? "h-full w-full" : sizeClass}
      />
    );
    if (p !== catalogueTile)
      return (
        <div key={idx} className="contents">
          {card}
        </div>
      );
    // Catalogue tile: the card stays one link; the PDF download is a sibling
    // button layered on top (a button cannot live inside a link).
    return (
      <div key={idx} className={"relative overflow-hidden " + sizeClass}>
        {card}
        <div className="absolute top-3 right-3 md:top-4 md:right-4 z-10">
          <PdfLeadButton kind="catalogue" />
        </div>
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
            No scheduled departures at the moment
          </p>
          <p className="mt-2 text-xs md:text-sm tracking-[0.2em] uppercase font-mono text-[var(--ink)]/70">
            <a
              href={copy.contactLinkUrl || "/contact"}
              className="underline hover:text-[var(--coral)] transition-colors"
            >
              {contactUsLabel}
            </a>{" "}
            for information on upcoming trips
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
                Archived & completed architectural departures
              </p>
            </div>
            <span className="text-xs font-mono font-bold uppercase px-3 py-1 bg-black text-white tracking-[0.16em]">
              {pastTripsList.length} past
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
                  />
                  <span className="absolute top-2.5 left-2.5 z-10 bg-black text-white border border-white/80 text-[9px] font-mono font-bold tracking-[0.18em] uppercase px-2 py-0.5 shadow-md">
                    PAST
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
        <div className="border-t border-[var(--ink)] px-6 md:px-10 py-8 md:py-10 flex justify-center bg-[var(--paper)]">
          <CTAButton to="/contact" hash="form">
            Customize Your Trip
          </CTAButton>
        </div>
      </div>

      {/* Brand statement: one centred line per clause instead of a single
          left-aligned paragraph that left the right half of the page empty. */}
      <div className="border-t border-[var(--ink)] bg-[var(--paper)] px-6 md:px-10 py-10 md:py-14">
        <ul className="mx-auto max-w-4xl grid gap-3 md:gap-4 text-center">
          {proposedFooter
            .split(/\s+·\s+/)
            .map((line) => line.trim())
            .filter(Boolean)
            .map((line, i) => (
              <li
                key={i}
                className={
                  i === 0
                    ? "text-xl md:text-3xl font-bold uppercase leading-tight tracking-tight text-[var(--ink)]"
                    : "text-sm md:text-base uppercase tracking-[0.12em] leading-relaxed font-medium text-[var(--ink)]/80 text-balance"
                }
              >
                {line.replace(/[.·]\s*$/, "")}
              </li>
            ))}
        </ul>
      </div>
    </section>
  );
}
