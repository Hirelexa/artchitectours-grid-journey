import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { CalendarDays } from "lucide-react";
import { responsiveImg, SIZES } from "@/lib/images";
import { getSiteLang, t, tf } from "@/lib/i18n";
import { localizeCountry } from "@/lib/localize";
import { formatDateDMY } from "@/lib/dates";
import { isBookingClosed } from "@/lib/bookingWindow";
import { isPastTrip } from "@/lib/tripTypes";
import { frameStyle, type ImageFrame } from "@/lib/frame";

export type HotelItem = {
  image?: string | null;
  title: string;
  location?: string | null;
  price?: string | null;
  rating?: "3*" | "4*" | "5*" | string | null;
};

export type TransportOption = {
  mode: "FLIGHTS" | "TRAIN" | "CAR" | string;
  departureCity: string;
  price?: string | null;
};

export type PaymentPlanItem = {
  name: string;
  dueDate: string;
  amount: number;
};

export type PaymentPlan = {
  depositAmount: number;
  numberOfPayments: number;
  allowPartialPayment?: boolean;
  enableAutoBilling?: boolean;
  autoAdjustLateBookings?: boolean;
  schedule: PaymentPlanItem[];
};

export type TripPackage = {
  id: string;
  name: string;
  price: number;
  /** Real (full) price when a reduced price is published (client 05/12 #2). */
  originalPrice?: number | null;
  currency?: string;
  type?: string | null;
  min_pax?: number | null;
  max_pax?: number | null;
  description?: string | null;
  depositAmount?: number | null;
  installmentCount?: number | null;
  paymentPlan?: PaymentPlan | null;
};

export type TripAddon = {
  id: string;
  name: string;
  price: number;
  currency?: string;
  description?: string | null;
  depositAmount?: number | null;
  installmentCount?: number | null;
  limit?: number | null;
  paymentPlan?: PaymentPlan | null;
};

export type Trip = {
  slug: string;
  /** Last change in the admin (ISO 8601), for the sitemap. */
  updatedAt?: string;
  destination: string;
  /** Name of the trip's destination record (Admin → Destinations). */
  city?: string;
  country: string;
  continent?: string;
  image: string;
  month: string;
  dates: string;
  departureDate?: string;
  returnDate?: string;
  price: string;
  status?: "Open" | "Sold out" | "Completed" | "Past" | "Full";
  duration?: string;
  participants?: string;
  highlightsTag?: string;
  intro?: string;
  program?: { date: string; title: string; body: string; images?: string[] }[];
  highlights?: string[];
  hotels?: (HotelItem | string)[];
  transport?: TransportOption[];
  bookingConditions?: string[];
  cancellation?: string[];
  included?: string[];
  notIncluded?: string[];
  addons?: string[];
  packages?: TripPackage[];
  addonsDetailed?: TripAddon[];
  gallery?: string[];
  /** Gallery photos with the admin's caption / alt text and linked itinerary day (0-based). */
  galleryItems?: GalleryItem[];
  /** "About this trip" as sanitized HTML (keeps bold, italic, lists, links). */
  introHtml?: string;
  /** "Add custom paragraph" blocks from the admin trip wizard (content may be HTML). */
  customParagraphs?: { title: string; content: string; contentHtml?: string }[];
  /** Client trip type (Nov 2026): Open (dated) · Past (dates passed, automatic) · Catalogue (no dates). */
  tripType?: TripKind;
  /** Per-trip admin switch (off by default): show the "arrange your own hotel" note. */
  allowOwnAccommodation?: boolean;
  /** Itinerary places from the backend list payload (searcher only). */
  searchText?: string;
  /** An admin-uploaded programme PDF exists (served via the email-gated download). */
  hasProgramPdf?: boolean;
  lat?: number | null;
  lng?: number | null;
  map?: { x: number; y: number };
  departures?: {
    tourId: string;
    date: string;
    returnDate?: string;
    availableSlots: number;
    /** Last day online booking is open (QA 12/12 #4, lib/bookingWindow). */
    bookingClosesOn?: string;
  }[];
  /** Untranslated map region: europe | americas | asia-me | other (QA 12/12 #5). */
  regionCode?: string;
  // Rough next-occurrence estimate for trips with no real scheduled departure yet --
  // see crud._estimated_next_date on the backend. Never a real bookable date.
  estimatedNextDate?: string | null;
  /**
   * Next departure ("YYYY-MM-DD", strictly after today in Europe/Madrid) and its
   * return day — sent by `/public/tours?upcoming=true` and recomputed by
   * lib/nextDepartures (client feedback 02/12 §1.4). Unset on other listings.
   */
  nextDepartureDate?: string | null;
  nextReturnDate?: string | null;
  // "Book Now" vs "Book This Tour" -- sourced from the WordPress import's real
  // checkout-widget presence, see crud.trip_to_public_list_item. Falls back to
  // the generic CTA copy below when unset (non-WordPress catalog trips).
  bookingCtaLabel?: string | null;
  // Forces the world-map pin colour/category. Make Your Own Trip pins set this to
  // "catalog" so they render as blue dots; routing still uses the slug (see
  // MapSection.isMotMapTrip), so the pin still links to the MYO page.
  mapCategoryOverride?: "open" | "completed" | "catalog" | "customize";
  originalPrice?: string | null;
  /** Club members' price, shown as an extra line (client 05/12 #2/#4). */
  clubPrice?: string | null;
  /** Admin "Published price": real | reduced | club | all. */
  priceDisplay?: string | null;
  /** Framing of the cover photo (client 05/12 #24); null = default. */
  heroImageFrame?: ImageFrame | null;
  discountCode?: string | null;
  discountInfo?: string | null;
  /** Lead time + cancellation table (the trip's own or Site settings defaults, #2.15). */
  bookingLeadDays?: number | null;
  /** Deposit bookings: balance due this many days before departure (QA 12/12 #4). */
  balanceDueDays?: number | null;
  /** Deposit per traveller charged for packages without their own (API fallback). */
  defaultDepositPerTraveler?: number | null;
  cancellationTerms?: { period: string; charge: string }[];
  cancellationNote?: string | null;
  /** Shown through a signed admin preview link (unpublished trip). */
  isPreview?: boolean;
};

export type TripKind = "open" | "past" | "catalogue";

export type GalleryItem = {
  url: string;
  caption?: string | null;
  alt?: string | null;
  /** 0-based itinerary day the photo illustrates, or null. */
  day?: number | null;
  /** Admin "Adjust framing" (client 05/12 #24). */
  frame?: ImageFrame | null;
};

/**
 * The client's three trip types. The backend sends `tripType` (computed from
 * the admin's "Trip type" + the departure dates); payloads without it fall
 * back to the catalogue flag and the shared Past rule (lib/tripTypes).
 */
export function tripKind(
  trip: Pick<Trip, "status"> &
    Partial<
      Pick<
        Trip,
        "mapCategoryOverride" | "tripType" | "slug" | "departures" | "departureDate" | "returnDate"
      >
    >,
): TripKind {
  if (trip.tripType === "open" || trip.tripType === "past" || trip.tripType === "catalogue")
    return trip.tripType;
  if (trip.mapCategoryOverride === "catalog") return "catalogue";
  return isPastTrip(trip) ? "past" : "open";
}

/** Tag shown on cards, trip pages, the calendar and search results. */
export function tripKindLabel(kind: TripKind): string {
  return kind === "catalogue"
    ? t("tag.catalogue")
    : kind === "past"
      ? t("tag.past")
      : t("tag.open");
}

// `toTrip()` (lib/api.ts) already swaps the backend's English "On request"
// placeholder for a localized phrase on the ES/FR sites ("Bajo petición" /
// "Sur demande") before a Trip ever reaches this component — so matching only
// the literal English string here missed every localized trip and let a bare
// "Open" tag through instead of "On Request". Match any of the known phrases.
const ON_REQUEST_PRICE_RE = /^(on request|a?\s?bajo\s?petici[oó]n|sur demande)$/i;
export function isOnRequestPrice(price?: string | null): boolean {
  return !price || ON_REQUEST_PRICE_RE.test(price.trim());
}

/**
 * Catalogue trips never show a price — no price line at all, not even "On
 * request" (client decision, platform tests 25/11 #1.3).
 */
export function isCatalogueTrip(
  trip: Pick<Trip, "status"> & Partial<Pick<Trip, "mapCategoryOverride" | "tripType" | "slug">>,
): boolean {
  if (trip.tripType) return trip.tripType === "catalogue";
  const slug = (trip.slug || "").toLowerCase();
  // Make Your Own Trip map pins reuse the blue "catalog" pin but have prices.
  if (slug.startsWith("mot-") || slug.startsWith("make-your-own-trip")) return false;
  return tripKind(trip) === "catalogue";
}

/** True when a real price may be shown for this trip. */
export function showsPrice(
  trip: Pick<Trip, "status" | "price"> & Partial<Pick<Trip, "mapCategoryOverride" | "tripType" | "slug">>,
): boolean {
  return !isCatalogueTrip(trip) && !isOnRequestPrice(trip.price);
}

// Client tags (Nov 2026): every trip is an Open trip (dated), a Past trip or a
// Catalogue trip. "Full" is availability, shown as an extra marker on cards.
export function getTripStatusLabel(
  trip: Pick<Trip, "status" | "price"> & Partial<Pick<Trip, "mapCategoryOverride" | "tripType">>,
): string {
  return tripKindLabel(tripKind(trip));
}

function priceDigits(value?: string | null): string {
  return (value || "").replace(/[^\d]/g, "");
}

/**
 * Client 05/12 #2/#4 (contract C1): the real price struck through when a
 * reduced price is published, and the Club members' price as an extra line.
 * Both only when the backend sends them and they differ from the price shown.
 */
export function priceExtras(
  trip: Pick<Trip, "price"> & Partial<Pick<Trip, "originalPrice" | "clubPrice">>,
): { original?: string; club?: string } {
  const current = priceDigits(trip.price);
  const original = trip.originalPrice?.trim();
  const club = trip.clubPrice?.trim();
  return {
    original: original && priceDigits(original) && priceDigits(original) !== current ? original : undefined,
    club: club && priceDigits(club) ? club : undefined,
  };
}

/** "Club: € 2,400" (or the localized label). */
export function clubPriceLabel(price: string): string {
  return tf("price.club", { price });
}

/** Dates text for display: the English "Dates on request" placeholder in the
 *  site language; any other text unchanged (06/12 translation pass). */
export function displayDates(dates: string): string {
  return dates.trim() === "Dates on request" ? t("label.datesOnRequest", dates) : dates;
}

/**
 * An itinerary day label imported in English ("Day 3") in the site language
 * ("Día 3" / "Jour 3"); any other label, and every label on the English site,
 * is shown as typed (06/12 translation pass).
 */
export function localizeDayLabel(label: string): string {
  if (getSiteLang() === "en") return label;
  const m = label.match(/^\s*day\s+(\d+)\s*$/i);
  return m ? tf("trip.day", { n: m[1] }) : label;
}

// Transport mode (stored as FLIGHTS / TRAIN / CAR) → [label key, English label].
const TRANSPORT_LABEL: Record<string, [string, string]> = {
  FLIGHTS: ["tp.transport.flights", "Flights"],
  FLIGHT: ["tp.transport.flight", "Flight"],
  TRAIN: ["tp.transport.train", "Train"],
  CAR: ["tp.transport.car", "Car"],
};

/** Display label of a transport mode, or undefined for a mode typed freely. */
export function transportModeLabel(mode: string): string | undefined {
  const entry = TRANSPORT_LABEL[String(mode).toUpperCase()];
  return entry ? t(entry[0], entry[1]) : undefined;
}

export function isFullTrip(trip: Pick<Trip, "status">): boolean {
  const s = (trip.status || "").trim().toLowerCase();
  return s === "full" || s === "sold out";
}

// DD/MM/YYYY (client request).
function formatShortDate(iso: string) {
  return formatDateDMY(iso) || iso;
}

function DatePickerButton({ trip }: { trip: Trip }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, [open]);

  // The homepage calendar and CRM intentionally show past-dated departures too
  // (so an admin's month assignment stays visible even once it's elapsed), but
  // a customer must never be able to book an already-departed date — filter to
  // future-only right here, at the point of booking.
  const now = Date.now();
  const departures = (trip.departures ?? []).filter((d) => {
    const t = new Date(d.date).getTime();
    return !Number.isNaN(t) && t >= now;
  });
  if (departures.length === 0) return null;

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        aria-label={t("tp.card.pickDate", "Pick a departure date")}
        aria-expanded={open}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        className="flex items-center justify-center w-6 h-6 rounded-full bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--coral)] hover:text-[var(--ink)] transition-colors"
      >
        <CalendarDays size={13} strokeWidth={2} />
      </button>

      {open && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute right-0 top-full mt-2 z-20 w-60 bg-[var(--paper)] text-[var(--ink)] border border-[var(--ink)] shadow-[4px_4px_0_0_var(--ink)] normal-case tracking-normal"
        >
          <div className="px-3.5 py-2.5 border-b border-[var(--ink)] text-xs tracking-[0.14em] uppercase font-bold">
            {t("tp.card.selectDate", "Select a date")}
          </div>
          <div className="max-h-52 overflow-y-auto">
            {departures.map((d) =>
              // QA 12/12 #4: past its online booking deadline — listed, not bookable.
              isBookingClosed(d, trip.bookingLeadDays) ? (
                <div
                  key={d.tourId ?? d.date}
                  className="flex items-center justify-between px-3.5 py-2.5 text-xs md:text-sm border-b border-[var(--ink)]/20 last:border-b-0 text-[var(--ink)]/55"
                >
                  <span className="font-bold">{formatShortDate(d.date)}</span>
                  <span className="text-xs uppercase tracking-[0.1em] font-medium">
                    {t("tp.departureClosed", "Online booking closed")}
                  </span>
                </div>
              ) : (
                <Link
                  key={d.tourId}
                  to="/book/$slug"
                  params={{ slug: trip.slug }}
                  search={{ date: d.date, tourId: d.tourId }}
                  className="flex items-center justify-between px-3.5 py-2.5 text-xs md:text-sm border-b border-[var(--ink)]/20 last:border-b-0 hover:bg-[var(--paleblue)] transition-colors"
                >
                  <span className="font-bold">{formatShortDate(d.date)}</span>
                  <span className="text-xs uppercase tracking-[0.1em] text-[var(--ink)]/75 font-medium">
                    {tf(d.availableSlots === 1 ? "tp.card.leftOne" : "tp.card.left", {
                      n: d.availableSlots,
                    })}
                  </span>
                </Link>
              ),
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function CardPriceBadge({ trip }: { trip: Trip }) {
  const { original, club } = priceExtras(trip);
  return (
    <span className="absolute top-3 right-3 flex flex-col items-end text-right bg-[var(--coral)] text-[var(--ink)] border border-[var(--ink)] px-2.5 py-1 text-xs md:text-sm tracking-[0.14em] uppercase font-bold">
      {original && (
        <s className="text-[10px] md:text-xs font-semibold tracking-normal opacity-75">
          <span className="sr-only">{t("price.was")} </span>
          {original}
        </s>
      )}
      <span>{trip.price}</span>
      {club && (
        <span className="text-[10px] md:text-[11px] font-bold tracking-normal normal-case">
          {clubPriceLabel(club)}
        </span>
      )}
    </span>
  );
}

export function TripCard({ trip }: { trip: Trip }) {
  const [hovering, setHovering] = useState(false);
  const [frame, setFrame] = useState(0);
  const slides = [trip.image, ...(trip.gallery ?? [])].filter(Boolean);
  const kind = tripKind(trip);

  useEffect(() => {
    if (!hovering || slides.length < 2) return;
    const id = setInterval(() => setFrame((f) => (f + 1) % slides.length), 1200);
    return () => clearInterval(id);
  }, [hovering, slides.length]);

  useEffect(() => {
    if (!hovering) setFrame(0);
  }, [hovering]);

  // SEO-02 / SEO-14: the whole card is clickable through ONE real <a href>
  // (the title link, stretched over the card with ::after), so crawlers and
  // keyboard users get a proper link instead of a click handler on a <div>.
  // The departure-date picker sits above that overlay (z-10).
  return (
    <article
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      className="group relative flex flex-col h-full border border-[var(--ink)] bg-[var(--paper)] transition-transform duration-300 hover:-translate-y-1 focus-within:ring-2 focus-within:ring-[var(--ink)]"
    >
      <div className="flex items-center justify-between bg-[var(--ink)] text-[var(--paper)] px-3.5 py-2.5 text-xs md:text-sm tracking-[0.14em] uppercase font-bold">
        <span>{localizeCountry(trip.country)}</span>
        <div className="relative z-10 flex items-center gap-2">
          <span
            className={`px-3 py-1 text-xs md:text-[13px] font-extrabold uppercase tracking-wider rounded-sm ${
              kind === "catalogue"
                ? "bg-[var(--tag-catalogue)] text-white"
                : kind === "past"
                  ? "bg-[var(--tag-past)] text-white border border-white/60 font-mono font-bold"
                  : "bg-[var(--coral)] text-[var(--ink)]"
            }`}
          >
            {tripKindLabel(kind)}
          </span>
          {kind === "open" && isFullTrip(trip) && (
            <span className="px-2 py-1 text-[11px] font-mono font-bold uppercase tracking-wider rounded-sm bg-amber-700 text-white">
              {t("tag.full")}
            </span>
          )}
          {/* Unchanged behaviour: the date picker only appears on non-"Open" statuses. */}
          {kind === "open" && (trip.status ?? "Open") !== "Open" && (
            <DatePickerButton trip={trip} />
          )}
        </div>
      </div>
      <div className="relative aspect-[4/5] overflow-hidden border-b border-[var(--ink)]">
        {/* Only the cover is requested until the visitor hovers; the hover
            slideshow used to download every gallery photo of every card. */}
        {(hovering ? slides : slides.slice(0, 1)).map((src, i) => (
          <img
            key={src + i}
            {...responsiveImg(src, SIZES.card)}
            alt={i === 0 ? trip.destination : ""}
            loading="lazy"
            decoding="async"
            width={800}
            height={1000}
            className={
              "absolute inset-0 w-full h-full object-cover transition-opacity duration-500 group-hover:scale-105 " +
              (i === frame ? "opacity-100" : "opacity-0")
            }
            // Admin framing of the cover photo (client 05/12 #24).
            style={i === 0 ? frameStyle(trip.heroImageFrame) : undefined}
          />
        ))}
        {showsPrice(trip) && <CardPriceBadge trip={trip} />}
      </div>
      <div className="p-4 flex flex-col gap-1 flex-1">
        <h3 className="text-xl md:text-2xl uppercase font-bold tracking-[0.05em]">
          <Link
            to="/trips/$slug"
            params={{ slug: trip.slug }}
            className="outline-none after:absolute after:inset-0 after:content-['']"
          >
            {trip.destination}
          </Link>
        </h3>
        <span className="text-xs md:text-sm tracking-[0.12em] uppercase text-[var(--ink)]/80 font-semibold">
          {[kind === "catalogue" ? "" : trip.dates && displayDates(trip.dates), trip.duration]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </div>
      <div
        aria-hidden
        className="flex items-center justify-between bg-[var(--ink)] text-[var(--paper)] px-3.5 py-2.5 text-xs md:text-sm tracking-[0.14em] uppercase mt-auto font-bold"
      >
        <span>{t("tp.card.viewTrip", "View trip")}</span>
        <span>→</span>
      </div>
    </article>
  );
}
