import { ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { getSiteLang, t, tf } from "@/lib/i18n";
import { localizeDuration, unitWord } from "@/lib/localize";
import { localizeTermText } from "@/lib/bookingTerms";
import {
  clubPriceLabel,
  isCatalogueTrip,
  localizeDayLabel,
  priceExtras,
  showsPrice,
  transportModeLabel,
  tripKind,
} from "@/components/site/TripCard";
import { frameStyle, type ImageFrame } from "@/lib/frame";
import { formatDateDMY } from "@/lib/dates";
import { isBookingClosed } from "@/lib/bookingWindow";
import { Link, useNavigate } from "@tanstack/react-router";
import { CatalogBudgetDialog } from "@/components/site/CatalogBudgetDialog";
import type { Trip, HotelItem, GalleryItem } from "@/components/site/TripCard";

type TabKey = "program" | "highlights" | "hotels" | "price" | "addons";

const TABS: { key: TabKey; labelKey: string }[] = [
  { key: "program", labelKey: "trip.tabProgram" },
  { key: "highlights", labelKey: "trip.tabHighlights" },
  { key: "hotels", labelKey: "trip.tabHotels" },
  { key: "price", labelKey: "trip.tabPrice" },
  { key: "addons", labelKey: "trip.tabAddons" },
];

function hotelTitle(h: HotelItem | string): string {
  return typeof h === "string" ? h : h.title;
}

// Booking-button labels the backend / WordPress import sends in English.
const CTA_LABEL_KEYS: Record<string, string> = {
  "book now": "cta.bookNow",
  "book this trip": "tp.cta.bookThisTrip",
  "book this tour": "tp.cta.bookThisTrip",
  "get my budget": "tp.cta.getBudget",
  "customize & book": "map.customize",
};

/** The trip's booking-button label in the site language (shown as typed on the English site). */
function bookingCtaText(label: string): string {
  const key = CTA_LABEL_KEYS[label.trim().toLowerCase()];
  return key && getSiteLang() !== "en" ? t(key, label) : label;
}

// ---- Each tab owns its own dedicated content component ----

import {
  sanitizeAndFormatParagraphs,
  cleanRawMarkup,
  cleanPriceZeros,
} from "@/lib/sanitizeProgramText";
import { responsiveImg, SIZES } from "@/lib/images";

/**
 * Reports which itinerary day the visitor is reading while scrolling — inside
 * the desktop panel (its own scroll box, marked data-scroll-root) or the page
 * on mobile. The "reading line" sits at 35% of the visible area.
 */
function useActiveDayOnScroll(
  containerRef: React.RefObject<HTMLDivElement | null>,
  count: number,
  onActiveDay?: (index: number) => void,
) {
  // The callback changes on every render of the parent; keep the latest one in
  // a ref so the scroll listener is attached once and only fires on a real
  // change of day (re-subscribing used to re-fire it and reset the slideshow).
  const callbackRef = useRef(onActiveDay);
  callbackRef.current = onActiveDay;
  const enabled = Boolean(onActiveDay);
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !enabled || count === 0) return;
    const root = container.closest<HTMLElement>("[data-scroll-root]");
    const target: HTMLElement | Window = root ?? window;
    let frame = 0;
    let last = -1;
    const measure = () => {
      frame = 0;
      if (container.offsetParent === null) return; // panel not displayed
      const top = root ? root.getBoundingClientRect().top : 0;
      const height = root ? root.clientHeight : window.innerHeight;
      const line = top + height * 0.35;
      const days = container.querySelectorAll<HTMLElement>("[data-day-index]");
      let active = 0;
      days.forEach((el, i) => {
        if (el.getBoundingClientRect().top <= line) active = i;
      });
      if (active !== last) {
        last = active;
        callbackRef.current?.(active);
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    target.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    measure();
    return () => {
      target.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [containerRef, count, enabled]);
}

/**
 * Reports whether the itinerary is on screen (any part of it visible in the
 * viewport — inside the desktop panel or the page). A hidden copy (the
 * desktop panel on mobile, a collapsed accordion) is never "on screen".
 */
function useItineraryInView(
  containerRef: React.RefObject<HTMLDivElement | null>,
  count: number,
  onInView?: (id: string, inView: boolean) => void,
) {
  const id = useId();
  const callbackRef = useRef(onInView);
  callbackRef.current = onInView;
  const enabled = Boolean(onInView);
  useEffect(() => {
    const el = containerRef.current;
    if (!el || !enabled || count === 0 || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (entry) callbackRef.current?.(id, entry.isIntersecting);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      callbackRef.current?.(id, false);
    };
  }, [containerRef, count, enabled, id]);
}

function ProgramPanel({
  programDays,
  onDayHover,
  onActiveDay,
  onInView,
  activeDay,
  dayImageFor,
}: {
  programDays: NonNullable<Trip["program"]>;
  onDayHover: (images: string[] | undefined) => void;
  onActiveDay?: (index: number) => void;
  onInView?: (id: string, inView: boolean) => void;
  activeDay?: number;
  dayImageFor?: (index: number) => Slide | undefined;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  useActiveDayOnScroll(containerRef, programDays.length, onActiveDay);
  useItineraryInView(containerRef, programDays.length, onInView);
  if (programDays.length === 0) {
    return (
      <div className="text-sm font-mono text-[var(--ink)]/80 uppercase tracking-wider font-semibold">
        {t("trip.programmeSoon")}
      </div>
    );
  }
  return (
    <div ref={containerRef} className="space-y-6">
      {programDays.map((dayItem, index) => {
        const hasImages = (dayItem.images?.length ?? 0) > 0;
        const inlineImage = dayImageFor?.(index);
        const cleanTitle = cleanRawMarkup(dayItem.title || "");
        const paragraphs = sanitizeAndFormatParagraphs(
          dayItem.body || dayItem.title || t("tp.noDayContent", "No body content for this day."),
        );

        return (
          <div
            key={index}
            data-day-index={index}
            onMouseEnter={() => hasImages && onDayHover(dayItem.images)}
            onMouseLeave={() => hasImages && onDayHover(undefined)}
            className={`flex flex-col items-start space-y-2.5 -mx-2 px-2.5 py-2.5 rounded-lg transition-colors border-l-4 ${
              activeDay === index
                ? "border-[var(--coral)] bg-[var(--paleblue)]/30"
                : "border-transparent"
            } ${hasImages ? "cursor-pointer hover:bg-[var(--paleblue)]/40" : ""}`}
          >
            {/* Mobile / tablet: the photo panel is off-screen while reading,
                so each day shows its own photo inline, above the day. */}
            {inlineImage && (
              <div className="lg:hidden w-full aspect-[16/10] overflow-hidden border border-[var(--ink)]/30">
                <img
                  {...responsiveImg(inlineImage.url, SIZES.card, 640)}
                  alt={inlineImage.alt || ""}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                  style={frameStyle(inlineImage.frame)}
                />
              </div>
            )}
            <span className="bg-[var(--coral)] text-[var(--ink)] font-mono font-bold text-xs md:text-sm px-3.5 py-1.5 rounded-full uppercase tracking-wider">
              {localizeDayLabel(cleanRawMarkup(dayItem.date)) || tf("trip.day", { n: index + 1 })}
            </span>
            <div className="pt-1 w-full">
              {cleanTitle && (
                <div className="font-mono text-sm md:text-base font-extrabold uppercase tracking-wide mb-2 text-[var(--ink)]">
                  {cleanTitle}
                </div>
              )}
              <div className="space-y-2.5">
                {paragraphs.map((para, pIdx) => (
                  <p
                    key={pIdx}
                    className="font-mono text-sm md:text-base leading-relaxed text-[var(--ink)] tracking-wide font-normal"
                  >
                    {para}
                  </p>
                ))}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export type DetailedItem = { text: string; image?: string | null };

/** One photo of the trip slideshow (with the admin's framing, client 05/12 #24). */
export type Slide = {
  url: string;
  caption?: string | null;
  alt?: string | null;
  frame?: ImageFrame | null;
};

/**
 * Slideshow photos, in the admin's order: cover first, then every gallery
 * photo uploaded in the trip wizard ("Photos"), then any per-day photos from
 * imported programmes. Duplicates are dropped.
 */
export function buildSlides(trip: Trip): { slides: Slide[]; dayPhoto: (i: number) => number } {
  const slides: Slide[] = [];
  const indexOf = new Map<string, number>();
  const add = (sl: Slide | undefined | null) => {
    if (!sl?.url) return -1;
    const existing = indexOf.get(sl.url);
    if (existing !== undefined) {
      // Keep the richer caption/alt when a photo comes twice (cover = 1st gallery photo).
      const cur = slides[existing];
      slides[existing] = {
        ...cur,
        caption: cur.caption || sl.caption,
        alt: cur.alt || sl.alt,
        frame: cur.frame ?? sl.frame,
      };
      return existing;
    }
    indexOf.set(sl.url, slides.length);
    slides.push(sl);
    return slides.length - 1;
  };
  add({ url: trip.image, alt: trip.destination, frame: trip.heroImageFrame });
  const items: GalleryItem[] = trip.galleryItems?.length
    ? trip.galleryItems
    : (trip.gallery ?? []).map((url) => ({ url, caption: null, alt: null, day: null }));
  const linked = new Map<number, number>();
  for (const g of items) {
    const idx = add({ url: g.url, caption: g.caption, alt: g.alt, frame: g.frame });
    if (idx >= 0 && typeof g.day === "number" && !linked.has(g.day)) linked.set(g.day, idx);
  }
  const program = trip.program ?? [];
  program.forEach((d, i) => {
    const idx = add(d.images?.[0] ? { url: d.images[0], alt: d.title } : null);
    if (idx >= 0 && !linked.has(i)) linked.set(i, idx);
  });
  // Photo for itinerary day i: the photo the admin linked to that day, else the
  // day's own imported photo, else the gallery photo in the same position.
  const dayPhoto = (i: number) =>
    linked.get(i) ?? (slides.length > 1 ? i % slides.length : slides.length ? 0 : -1);
  return { slides, dayPhoto };
}

function HighlightsPanel({
  highlights,
  detailed,
  onHover,
}: {
  highlights: string[];
  detailed?: DetailedItem[];
  onHover?: (images: string[] | undefined) => void;
}) {
  // When the caller supplies per-item images (e.g. Make Your Own Trip),
  // hovering a highlight swaps the hero image, matching the itinerary panel.
  if (detailed && detailed.length > 0) {
    return (
      <ul className="space-y-3.5">
        {detailed.map((h, i) => {
          const hasImg = !!h.image;
          return (
            <li
              key={i}
              onMouseEnter={() => hasImg && onHover?.([h.image as string])}
              onMouseLeave={() => hasImg && onHover?.(undefined)}
              className={`flex items-start gap-2.5 text-sm md:text-base leading-relaxed font-medium text-[var(--ink)] -mx-2 px-2.5 py-2 rounded-lg transition-colors ${
                hasImg ? "cursor-pointer hover:bg-[var(--paleblue)]/40" : ""
              }`}
            >
              <span className="text-[var(--coral)] font-bold shrink-0 text-base">·</span>
              <span>{cleanRawMarkup(h.text)}</span>
            </li>
          );
        })}
      </ul>
    );
  }
  if (highlights.length === 0) {
    return (
      <div className="text-sm font-mono text-[var(--ink)]/80 uppercase tracking-wider font-semibold">
        {t("tp.highlightsOnRequest", "Highlights for this trip are available on request.")}
      </div>
    );
  }
  return (
    <ul className="space-y-3.5">
      {highlights.map((h, i) => (
        <li
          key={i}
          className="flex items-start gap-2.5 text-sm md:text-base leading-relaxed font-medium text-[var(--ink)]"
        >
          <span className="text-[var(--coral-ink)] font-bold shrink-0 text-base">·</span>
          <span>{cleanRawMarkup(h)}</span>
        </li>
      ))}
    </ul>
  );
}

function HotelsPanel({
  hotels,
  destination,
  note,
  hidePrices = false,
}: {
  hotels: NonNullable<Trip["hotels"]>;
  destination?: string;
  /** Optional "arrange your own hotel" note (per-trip admin switch, never on Open trips). */
  note?: string;
  /** Catalogue trips never show prices. */
  hidePrices?: boolean;
}) {
  const noteBlock = note ? (
    <p className="text-xs md:text-sm leading-relaxed text-[var(--ink)]/80 border-t border-[var(--ink)]/20 pt-3">
      {note}
    </p>
  ) : null;
  if (hotels.length === 0) {
    return (
      <div className="space-y-4">
        <div className="text-sm font-mono text-[var(--ink)]/80 uppercase tracking-wider font-semibold">
          {t("trip.hotelsOnRequest")}
        </div>
        {noteBlock}
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {hotels.map((h, i) => {
        const item = typeof h === "string" ? null : h;
        const title = cleanRawMarkup(hotelTitle(h));
        return (
          <div key={i} className="flex items-start gap-3.5 border-b border-[var(--ink)]/20 pb-3.5">
            {item?.image && (
              <img
                {...responsiveImg(item.image, SIZES.thumb, 480)}
                loading="lazy"
                alt={title}
                className="w-18 h-18 object-cover shrink-0 border border-[var(--ink)]/30"
              />
            )}
            <div className="flex-1 space-y-1.5">
              <div className="font-extrabold text-sm md:text-base uppercase tracking-wide text-[var(--ink)]">
                {title}
              </div>
              {item?.location && (
                <div className="text-xs md:text-sm text-[var(--ink)] font-medium flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {cleanRawMarkup(item.location)}
                </div>
              )}
              {item?.rating && (
                <div className="text-xs md:text-sm text-[var(--ink)] font-medium">
                  {cleanRawMarkup(item.rating)}
                </div>
              )}
              {item?.price && !hidePrices && (
                <div className="text-xs md:text-sm font-bold text-[var(--coral-ink)]">
                  {/* Often a stay ("3 nights") rather than an amount. */}
                  {localizeDuration(cleanRawMarkup(item.price))}
                </div>
              )}
            </div>
          </div>
        );
      })}
      {noteBlock}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-xs md:text-sm uppercase tracking-wider font-extrabold text-[var(--ink)] mb-2">
      {children}
    </div>
  );
}

/**
 * Price of the trip page panel: the real price struck through when a reduced
 * price is published, and the Club members' price (client 05/12 #2/#4).
 */
function PanelPrice({ trip }: { trip: Trip }) {
  const { original, club } = priceExtras(trip);
  return (
    <div>
      {original && (
        <s className="block text-base md:text-lg font-bold text-[var(--ink)]/60">
          <span className="sr-only">{t("price.was")} </span>
          {cleanRawMarkup(original)}
        </s>
      )}
      <div className="text-2xl md:text-3xl font-black text-[var(--coral-ink)]">
        {cleanRawMarkup(trip.price)}
      </div>
      {club && (
        <div className="mt-1 text-sm md:text-base font-extrabold text-[var(--ink)]">
          {clubPriceLabel(cleanRawMarkup(club))}
        </div>
      )}
    </div>
  );
}

function PriceTermsPanel({
  trip,
  departures,
  onProceedToBudget,
}: {
  trip: Trip;
  departures: NonNullable<Trip["departures"]>;
  onProceedToBudget: (date?: string) => void;
}) {
  // Catalogue trips: no price, no deposit, no dates — the conditions and an
  // enquiry button instead (client decision 25/11, #1.3).
  const catalogue = isCatalogueTrip(trip);
  // Make Your Own Trip pages reuse this panel; their single "transportation"
  // text is not a departure-city option, so the block is for trips only.
  const isMot = (trip.bookingCtaLabel || "").toLowerCase().includes("customize");
  const transport = isMot ? [] : (trip.transport ?? []).filter((tr) => tr && tr.mode && tr.departureCity);
  const cancellationLines = trip.cancellation ?? [];
  const cancellationTerms = (trip.cancellationTerms ?? []).filter((r) => r && (r.period || r.charge));
  return (
    <div className="space-y-6">
      {catalogue ? (
        <div data-testid="catalogue-enquiry">
          <SectionTitle>{t("tp.tailorMade", "Tailor-made trip")}</SectionTitle>
          <p className="text-sm md:text-base leading-relaxed text-[var(--ink)] font-medium mb-3">
            {t(
              "tp.tailorMadeText",
              "This trip is organised on request for your group and dates. Ask us for a tailor-made programme and budget.",
            )}
          </p>
          <button
            type="button"
            onClick={() => onProceedToBudget()}
            className="bg-[var(--coral)] hover:opacity-90 text-[var(--ink)] font-mono font-extrabold text-sm uppercase px-5 py-2 rounded-full border border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)] cursor-pointer"
          >
            {bookingCtaText(trip.bookingCtaLabel || "Get my budget").toUpperCase()}
          </button>
        </div>
      ) : (
        <div>
          <div className="text-xs md:text-sm uppercase tracking-wider font-extrabold text-[var(--ink)] mb-1.5">
            {t("tp.fact.price", "Price")}
          </div>
          {showsPrice(trip) ? (
            <PanelPrice trip={trip} />
          ) : (
            <div className="text-2xl md:text-3xl font-black text-[var(--coral-ink)]">
              {t("tp.onRequest", "On request")}
            </div>
          )}
          {trip.bookingLeadDays ? (
            <p className="mt-1.5 text-xs md:text-sm text-[var(--ink)]/80 font-medium">
              {tf("tp.bookingsClose", {
                n: trip.bookingLeadDays,
                days: unitWord(trip.bookingLeadDays, "day"),
              })}
            </p>
          ) : null}
        </div>
      )}

      {!catalogue && departures.length > 0 && (
        <div>
          <SectionTitle>{t("tp.availableDepartures", "Available departures")}</SectionTitle>
          <div className="space-y-2">
            {departures.map((d) => {
              // QA 12/12 #4: past its booking deadline (departure − lead days,
              // lib/bookingWindow — the API's rule) a departure is no longer
              // offered as bookable: no spots count, a contact link instead.
              if (isBookingClosed(d, trip.bookingLeadDays)) {
                return (
                  <div
                    key={d.tourId ?? d.date}
                    data-testid="departure-closed"
                    className="w-full flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3.5 py-2.5 text-sm font-bold uppercase border border-neutral-300 bg-neutral-100 text-[var(--ink)]/70"
                  >
                    <span>{formatDateDMY(d.date) || cleanRawMarkup(d.date)}</span>
                    <span className="text-xs font-semibold normal-case">
                      {t("tp.departureClosed", "Online booking closed")}
                      {" – "}
                      <Link
                        to="/contact"
                        hash="form"
                        className="underline decoration-2 underline-offset-2 text-[var(--coral-ink)] hover:text-[var(--ink)]"
                      >
                        {t("tp.departureClosedCta", "contact us")}
                      </Link>
                    </span>
                  </div>
                );
              }
              const isFull = (d.availableSlots ?? 0) <= 0;
              return (
                <button
                  key={d.tourId}
                  disabled={isFull}
                  onClick={() => !isFull && onProceedToBudget(d.date)}
                  className={`w-full flex items-center justify-between text-left px-3.5 py-2.5 text-sm font-bold uppercase border transition-colors ${
                    isFull
                      ? "border-neutral-300 bg-neutral-100 text-neutral-400 cursor-not-allowed"
                      : "border-[var(--ink)]/30 hover:border-[var(--ink)] hover:bg-[var(--coral)] hover:text-[var(--ink)] cursor-pointer"
                  }`}
                >
                  <span>{formatDateDMY(d.date) || cleanRawMarkup(d.date)}</span>
                  <span className="text-xs font-semibold">
                    {isFull
                      ? t("tag.full", "Full")
                      : tf("tp.spotsCount", {
                          n: d.availableSlots,
                          spots: unitWord(d.availableSlots, "spot"),
                        })}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {(trip.included?.length ?? 0) > 0 && (
        <div>
          <SectionTitle>{t("section.included", "Included")}</SectionTitle>
          <ul className="space-y-1.5">
            {trip.included!.map((item, i) => (
              <li
                key={i}
                className="text-sm md:text-base leading-relaxed text-[var(--ink)] font-medium"
              >
                + {cleanRawMarkup(item)}
              </li>
            ))}
          </ul>
        </div>
      )}

      {(trip.notIncluded?.length ?? 0) > 0 && (
        <div>
          <SectionTitle>{t("tp.notIncluded", "Not included")}</SectionTitle>
          <ul className="space-y-1.5">
            {trip.notIncluded!.map((item, i) => (
              <li
                key={i}
                className="text-sm md:text-base leading-relaxed text-[var(--ink)] font-medium"
              >
                − {cleanRawMarkup(item)}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Trip-level transport options (admin wizard → Trip page → Transport, #2.16). */}
      {transport.length > 0 && (
        <div data-testid="trip-transport">
          <SectionTitle>{t("tp.transport", "Transport")}</SectionTitle>
          <ul className="space-y-1.5">
            {transport.map((tr, i) => (
              <li
                key={i}
                className="flex flex-wrap items-baseline gap-x-2 text-sm md:text-base leading-relaxed text-[var(--ink)] font-medium"
              >
                <span className="font-extrabold uppercase tracking-wide">
                  {transportModeLabel(tr.mode) ?? cleanRawMarkup(tr.mode)}
                </span>
                <span>{tf("tp.transport.from", { city: cleanRawMarkup(tr.departureCity) })}</span>
                {!catalogue && tr.price ? (
                  <span className="font-bold text-[var(--coral-ink)]">· {cleanRawMarkup(tr.price)}</span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      )}

      {(trip.bookingConditions?.length ?? 0) > 0 && (
        <div>
          <SectionTitle>{t("tp.bookingConditions", "Booking conditions")}</SectionTitle>
          <ul className="space-y-1.5">
            {trip.bookingConditions!.map((item, i) => (
              <li
                key={i}
                className="text-sm md:text-base leading-relaxed text-[var(--ink)] font-medium"
              >
                {localizeTermText(cleanRawMarkup(item))}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* The trip's own cancellation lines, else its policy / the Booking
          defaults (Admin → Site settings) as a table (#2.15). Periods, charges
          and the note typed in English are shown in the site language. */}
      {(cancellationLines.length > 0 || cancellationTerms.length > 0) && (
        <div data-testid="trip-cancellation">
          <SectionTitle>{t("tp.cancellation", "Cancellation")}</SectionTitle>
          {cancellationLines.length > 0 ? (
            <ul className="space-y-1.5">
              {cancellationLines.map((item, i) => (
                <li
                  key={i}
                  className="text-sm md:text-base leading-relaxed text-[var(--ink)] font-medium"
                >
                  {localizeTermText(cleanRawMarkup(item))}
                </li>
              ))}
            </ul>
          ) : (
            <table className="w-full text-sm md:text-base text-[var(--ink)] border-collapse">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider">
                  <th className="py-1.5 pr-3 font-extrabold border-b border-[var(--ink)]/30">
                    {t("tp.cancellationBefore", "Cancellation before departure")}
                  </th>
                  <th className="py-1.5 font-extrabold border-b border-[var(--ink)]/30 text-right">
                    {t("tp.charge", "Charge")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {cancellationTerms.map((row, i) => (
                  <tr key={i} className="border-b border-[var(--ink)]/10">
                    <td className="py-1.5 pr-3 font-medium">
                      {localizeTermText(cleanRawMarkup(row.period))}
                    </td>
                    <td className="py-1.5 text-right font-bold">
                      {localizeTermText(cleanRawMarkup(row.charge))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {cancellationLines.length === 0 && trip.cancellationNote ? (
            <p className="mt-2 text-xs md:text-sm leading-relaxed text-[var(--ink)]/80">
              {localizeTermText(cleanRawMarkup(trip.cancellationNote))}
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}

function cleanAddonText(text: string): string {
  const cleaned = cleanPriceZeros(cleanRawMarkup(text));
  if (!cleaned) return "";

  const colonPos = cleaned.indexOf(":");
  if (colonPos !== -1) {
    const beforeColon = cleaned.substring(0, colonPos).trim();
    const afterColon = cleaned.substring(colonPos + 1).trim();

    const wordsBefore = beforeColon.toLowerCase().replace(/[^a-z0-9]/g, "");
    const wordsAfter = afterColon.toLowerCase().replace(/[^a-z0-9]/g, "");

    if (
      wordsBefore &&
      wordsAfter &&
      (wordsBefore.includes(wordsAfter) ||
        wordsAfter.includes(wordsBefore) ||
        wordsBefore === wordsAfter)
    ) {
      return cleanPriceZeros(beforeColon);
    }

    const cleanedAfter = afterColon.replace(/^(?:optional|opcional|optionnel)[:\s-]*/gi, "").trim();
    const normCleanedAfter = cleanedAfter.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (
      wordsBefore &&
      normCleanedAfter &&
      (wordsBefore.includes(normCleanedAfter) || normCleanedAfter.includes(wordsBefore))
    ) {
      return cleanPriceZeros(beforeColon);
    }
  }

  const colonMatch = cleaned.match(/^(.*?):\s*(€?\s*\d+(?:\.\d+)?)\s*$/i);
  if (colonMatch) {
    const mainPart = colonMatch[1].trim();
    const suffixPriceStr = colonMatch[2].trim();
    const suffixNum = suffixPriceStr.replace(/\D/g, "");
    if (suffixNum) {
      const euroMatch = mainPart.match(/€\s*(\d+(?:\.\d+)?)/i);
      const mainNum = euroMatch ? euroMatch[1].replace(/\D/g, "") : "";
      if (
        (mainNum && (mainNum.startsWith(suffixNum) || suffixNum.startsWith(mainNum))) ||
        mainPart.includes(suffixPriceStr) ||
        (mainNum && mainNum === suffixNum)
      ) {
        return cleanPriceZeros(mainPart);
      }
    }
  }
  return cleanPriceZeros(cleaned.replace(/;+\s*$/, ""));
}

function AddOnsPanel({
  addons,
  detailed,
  onHover,
}: {
  addons: string[];
  detailed?: DetailedItem[];
  onHover?: (images: string[] | undefined) => void;
}) {
  const useDetailed = detailed && detailed.length > 0;
  return (
    <div className="space-y-4">
      {useDetailed ? (
        <ul className="space-y-3.5">
          {detailed!.map((a, i) => {
            const hasImg = !!a.image;
            return (
              <li
                key={i}
                onMouseEnter={() => hasImg && onHover?.([a.image as string])}
                onMouseLeave={() => hasImg && onHover?.(undefined)}
                className={`flex items-start gap-2.5 text-sm md:text-base leading-relaxed font-medium text-[var(--ink)] -mx-2 px-2.5 py-2 rounded-lg transition-colors ${
                  hasImg ? "cursor-pointer hover:bg-[var(--paleblue)]/40" : ""
                }`}
              >
                <span className="text-[var(--coral-ink)] font-bold shrink-0 text-base">·</span>
                <span>{cleanAddonText(a.text)}</span>
              </li>
            );
          })}
        </ul>
      ) : addons.length === 0 ? (
        <div className="text-sm font-mono text-[var(--ink)]/80 uppercase tracking-wider font-semibold">
          {t("tp.noAddons", "No optional add-ons for this trip.")}
        </div>
      ) : (
        <ul className="space-y-3.5">
          {addons.map((a, i) => (
            <li
              key={i}
              className="flex items-start gap-2.5 text-sm md:text-base leading-relaxed font-medium text-[var(--ink)]"
            >
              <span className="text-[var(--coral-ink)] font-bold shrink-0 text-base">·</span>
              <span>{cleanAddonText(a)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface TripGridDetailProps {
  trip?: Trip | null;
  isLoading?: boolean;
  isError?: boolean;
  error?: string | null;
  onRetry?: () => void;
  /** Override the "GET MY BUDGET" / departure CTA target (e.g. the Make Your
   *  Own Trip flow uses this to route to its own wizard instead of /book). */
  onProceedToBudget?: (date?: string) => void;
  /** Optional per-item images for the HIGHLIGHTS / ADD ONS tabs — when present,
   *  hovering an item swaps the hero image (same behaviour as the itinerary). */
  highlightsDetailed?: DetailedItem[];
  addonsDetailed?: DetailedItem[];
}

export function TripGridDetail({
  trip,
  isLoading = false,
  isError = false,
  error = null,
  onRetry,
  onProceedToBudget,
  highlightsDetailed,
  addonsDetailed,
}: TripGridDetailProps) {
  const navigate = useNavigate();
  // No panel is pre-opened — every tab, including Program, only expands
  // once clicked. Clicking the open tab again collapses it.
  const [activeTab, setActiveTab] = useState<TabKey | null>("program");
  // Highlights / add-ons can carry their own photo: hovering one shows it.
  const [hoveredDayImages, setHoveredDayImages] = useState<string[] | undefined>(undefined);
  // Catalog trips: "Get My Budget" opens the enquiry popup instead of the booking engine.
  const [budgetOpen, setBudgetOpen] = useState(false);
  // Photo slideshow (client 02/11 #1 + #9, T9): cover + every gallery photo
  // uploaded in Admin -> trip wizard -> Photos. While the itinerary is on
  // screen the photo is scroll-linked: it always shows the photo of the day
  // being read (cross-fade) and does not auto-advance. Auto-advance only runs
  // while the itinerary is out of view. Arrows / swipe / keyboard always work.
  const [slideIndex, setSlideIndex] = useState(0);
  const [activeDay, setActiveDay] = useState<number | undefined>(undefined);
  const pausedUntil = useRef(0);
  const [hoverPaused, setHoverPaused] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const { slides, dayPhoto } = useMemo(
    () => (trip ? buildSlides(trip) : { slides: [] as Slide[], dayPhoto: (_i: number) => -1 }),
    [trip],
  );
  const slideCount = slides.length;
  // Itinerary copies on screen (desktop panel / mobile accordion).
  const visibleItineraries = useRef(new Set<string>());
  const [itineraryInView, setItineraryInView] = useState(false);
  const handleItineraryInView = useCallback((id: string, inView: boolean) => {
    if (inView) visibleItineraries.current.add(id);
    else visibleItineraries.current.delete(id);
    setItineraryInView(visibleItineraries.current.size > 0);
  }, []);

  // Scroll-linked mode: the photo matches the day being read.
  useEffect(() => {
    if (!itineraryInView || activeDay === undefined) return;
    const idx = dayPhoto(activeDay);
    if (idx >= 0) setSlideIndex(idx);
  }, [itineraryInView, activeDay, dayPhoto]);

  useEffect(() => {
    if (slideCount < 2 || hoverPaused || itineraryInView) return;
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const id = window.setInterval(() => {
      if (Date.now() < pausedUntil.current) return;
      setSlideIndex((i) => (i + 1) % slideCount);
    }, 5000);
    return () => window.clearInterval(id);
  }, [slideCount, hoverPaused, itineraryInView]);

  if (isLoading) {
    return (
      <div className="p-10 flex flex-col items-center justify-center min-h-[500px] border-2 border-[var(--ink)] font-mono bg-[var(--paper)]">
        <div className="animate-spin w-8 h-8 border-4 border-[var(--ink)] border-t-transparent rounded-full mb-4" />
        <span className="text-xs uppercase tracking-[0.2em] font-bold">{t("trip.loading")}</span>
      </div>
    );
  }

  if (isError || !trip) {
    // Never show technical messages to visitors (client 27/10): log them instead.
    if (error && typeof console !== "undefined") console.warn("[trip] load failed:", error);
    return (
      <div className="p-10 flex flex-col items-center justify-center min-h-[500px] border-2 border-[var(--ink)] font-mono bg-[var(--paper)]">
        <div className="text-sm font-bold uppercase tracking-[0.15em] text-[var(--ink)] mb-2 text-center">
          {t("trip.loadError")}
        </div>
        <p className="text-xs text-[var(--ink)]/75 mb-4 max-w-md text-center">
          {t("trip.loadErrorHelp")}
        </p>
        <div className="flex flex-wrap gap-3 justify-center">
          {onRetry && (
            <button
              onClick={onRetry}
              className="bg-[var(--ink)] text-[var(--paper)] px-4 py-2 text-xs font-bold uppercase tracking-widest border border-[var(--ink)] hover:opacity-90 transition-opacity"
            >
              {t("trip.retry")}
            </button>
          )}
          <a
            href="/contact"
            className="px-4 py-2 text-xs font-bold uppercase tracking-widest border border-[var(--ink)] hover:bg-[var(--paleblue)] transition-colors"
          >
            {t("nav.contact", "Contact")}
          </a>
        </div>
      </div>
    );
  }

  const safeTrip = trip;
  const programDays = trip.program ?? [];
  const highlights = trip.highlights ?? [];
  const hotels = trip.hotels ?? [];
  const addons = trip.addons ?? [];
  // Client 27/10 #2.4: a tab with nothing in it is not shown at all (no
  // "no data" lines). Program and Price / Terms are always there.
  const showHotelNote = Boolean(trip.allowOwnAccommodation) && tripKind(trip) !== "open";
  const visibleTabs = TABS.filter((tab) => {
    if (tab.key === "highlights")
      return highlights.length > 0 || (highlightsDetailed?.length ?? 0) > 0;
    if (tab.key === "hotels") return hotels.length > 0 || showHotelNote;
    if (tab.key === "addons") return addons.length > 0 || (addonsDetailed?.length ?? 0) > 0;
    return true;
  });
  const departures = trip.departures ?? [];
  // QA 12/12 #4: the main button books the first departure still open online;
  // when every dated departure is past its booking deadline it becomes "Contact us".
  const firstOpenDeparture = departures.find((d) => !isBookingClosed(d, trip.bookingLeadDays));
  const allDeparturesClosed =
    tripKind(trip) === "open" && departures.length > 0 && !firstOpenDeparture;

  const dayImageFor = (i: number): Slide | undefined => {
    const idx = dayPhoto(i);
    return slideCount > 1 && idx >= 0 ? slides[idx] : undefined;
  };

  // The photo follows the day through the scroll-linked effect above.
  const handleActiveDay = (i: number) => setActiveDay(i);

  const goSlide = (delta: number) => {
    if (slideCount < 2) return;
    pausedUntil.current = Date.now() + 10000;
    setHoveredDayImages(undefined);
    setActiveDay(undefined);
    setSlideIndex((i) => (i + delta + slideCount) % slideCount);
  };

  const hoveredUrl = hoveredDayImages?.[0];
  const hoveredIndex = hoveredUrl ? slides.findIndex((sl) => sl.url === hoveredUrl) : -1;
  const shownIndex = hoveredIndex >= 0 ? hoveredIndex : slideIndex % Math.max(slideCount, 1);
  const extraImage = hoveredUrl && hoveredIndex < 0 ? hoveredUrl : undefined;
  const shown = slides[shownIndex];

  const handleProceedToBudget = (date?: string) => {
    if (trip.mapCategoryOverride === "catalog") {
      setBudgetOpen(true);
      return;
    }
    if (onProceedToBudget) {
      onProceedToBudget(date);
      return;
    }
    navigate({
      to: "/book/$slug",
      params: { slug: trip.slug },
      search: {
        date: date || undefined,
        tourId: departures.find((d) => d.date === date)?.tourId,
      },
    });
  };

  function renderPanelContent(key: TabKey) {
    switch (key) {
      case "program":
        return (
          <ProgramPanel
            programDays={programDays}
            onDayHover={setHoveredDayImages}
            onActiveDay={handleActiveDay}
            onInView={handleItineraryInView}
            activeDay={activeDay}
            dayImageFor={dayImageFor}
          />
        );
      case "highlights":
        return (
          <HighlightsPanel
            highlights={highlights}
            detailed={highlightsDetailed}
            onHover={setHoveredDayImages}
          />
        );
      case "hotels":
        return (
          <HotelsPanel
            hotels={hotels}
            hidePrices={isCatalogueTrip(safeTrip)}
            destination={safeTrip.destination || safeTrip.country}
            // Programmed (Open) trips never offer "arrange your own hotel"
            // (client 02/11 #3); other trips show it only when the admin
            // switches it on for that trip.
            note={
              safeTrip.allowOwnAccommodation && tripKind(safeTrip) !== "open"
                ? t("trip.accommodationNote")
                : undefined
            }
          />
        );
      case "price":
        return (
          <PriceTermsPanel
            trip={safeTrip}
            departures={departures}
            onProceedToBudget={handleProceedToBudget}
          />
        );
      case "addons":
        return (
          <AddOnsPanel addons={addons} detailed={addonsDetailed} onHover={setHoveredDayImages} />
        );
    }
  }

  return (
    <div className="w-full font-mono bg-[var(--paper)] text-[var(--ink)]">
      {trip.mapCategoryOverride === "catalog" && (
        <CatalogBudgetDialog
          open={budgetOpen}
          onOpenChange={setBudgetOpen}
          tripName={trip.destination}
          tripSlug={trip.slug}
        />
      )}
      <div className="flex flex-col lg:flex-row border-2 border-[var(--ink)] lg:h-[680px]">
        {/* LEFT: hero image — swaps to the hovered day's own photo (when the
            trip has real per-day images) and reverts on mouse-leave; falls
            back to the trip's default cover image otherwise. */}
        <div
          className="lg:w-[46%] xl:w-[42%] shrink-0 h-72 sm:h-96 lg:h-full overflow-hidden bg-neutral-900 border-b-2 lg:border-b-0 lg:border-r-2 border-[var(--ink)] relative focus-visible:outline-2 focus-visible:outline-[var(--coral)]"
          role="region"
          aria-roledescription={t("tp.carousel", "carousel")}
          aria-label={trip.destination}
          tabIndex={slideCount > 1 ? 0 : undefined}
          onMouseEnter={() => setHoverPaused(true)}
          onMouseLeave={() => setHoverPaused(false)}
          onKeyDown={(e) => {
            if (e.target !== e.currentTarget) return;
            if (e.key === "ArrowLeft") goSlide(-1);
            if (e.key === "ArrowRight") goSlide(1);
          }}
          onTouchStart={(e) => {
            const pt = e.touches[0];
            touchStart.current = { x: pt.clientX, y: pt.clientY };
          }}
          onTouchEnd={(e) => {
            const start = touchStart.current;
            touchStart.current = null;
            if (!start) return;
            const pt = e.changedTouches[0];
            const dx = pt.clientX - start.x;
            if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(pt.clientY - start.y)) {
              goSlide(dx < 0 ? 1 : -1);
            }
          }}
        >
          {slideCount > 0 ? (
            // Cross-fading slide stack; the current and next photos load eagerly.
            slides.map((sl, i) => {
              const current = !extraImage && i === shownIndex;
              const near = i === shownIndex || i === (shownIndex + 1) % slideCount;
              return (
                <img
                  key={sl.url}
                  {...responsiveImg(sl.url, SIZES.half, 1200)}
                  alt={current ? sl.alt || sl.caption || (i === 0 ? trip.destination : "") : ""}
                  aria-hidden={current ? undefined : true}
                  width={1200}
                  height={900}
                  fetchPriority={i === 0 ? "high" : undefined}
                  loading={i === 0 || near ? "eager" : "lazy"}
                  decoding="async"
                  data-slide={i}
                  data-current={current ? "true" : undefined}
                  className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700 ease-in-out ${
                    current ? "opacity-100" : "opacity-0"
                  }`}
                  style={frameStyle(sl.frame)}
                />
              );
            })
          ) : (
            <div aria-hidden className="w-full h-full" />
          )}
          {extraImage && (
            <img
              {...responsiveImg(extraImage, SIZES.half, 1200)}
              alt=""
              width={1200}
              height={900}
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
          )}
          {itineraryInView && activeDay !== undefined && programDays[activeDay] && (
            <span
              data-active-day={activeDay}
              className="absolute top-3 left-3 bg-[var(--ink)]/80 text-[var(--paper)] font-mono text-[10px] md:text-xs uppercase tracking-widest px-2.5 py-1 rounded-full max-w-[60%] truncate"
            >
              {localizeDayLabel(cleanRawMarkup(programDays[activeDay].date)) ||
                tf("trip.day", { n: activeDay + 1 })}
              {programDays[activeDay].title
                ? ` · ${cleanRawMarkup(programDays[activeDay].title)}`
                : ""}
            </span>
          )}
          {shown?.caption && !extraImage && (
            <p className="absolute left-4 right-4 bottom-16 md:bottom-[4.5rem] text-white text-xs md:text-sm font-semibold drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] pointer-events-none">
              {shown.caption}
            </p>
          )}
          {slideCount > 1 && (
            <>
              <button
                type="button"
                aria-label={t("trip.prevPhoto")}
                onClick={() => goSlide(-1)}
                className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full border border-[var(--ink)] bg-[var(--paper)]/90 hover:bg-[var(--coral)] transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label={t("trip.nextPhoto")}
                onClick={() => goSlide(1)}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full border border-[var(--ink)] bg-[var(--paper)]/90 hover:bg-[var(--coral)] transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <span
                className="absolute top-3 right-3 bg-[var(--ink)]/80 text-[var(--paper)] font-mono text-[10px] md:text-xs uppercase tracking-widest px-2.5 py-1 rounded-full"
                aria-live="polite"
              >
                {tf("trip.photo", { n: shownIndex + 1, total: slideCount })}
              </span>
              <div
                className="absolute bottom-5 left-4 flex flex-wrap gap-1.5 max-w-[45%]"
                aria-hidden
              >
                {slides.map((sl, i) => (
                  <span
                    key={sl.url}
                    className={`h-1.5 rounded-full transition-all ${
                      i === shownIndex && !extraImage
                        ? "w-6 bg-[var(--coral)]"
                        : "w-2.5 bg-white/70"
                    }`}
                  />
                ))}
              </div>
            </>
          )}
          <button
            onClick={() =>
              allDeparturesClosed
                ? navigate({ to: "/contact", hash: "form" })
                : handleProceedToBudget((firstOpenDeparture ?? departures[0])?.date)
            }
            className="absolute bottom-4 right-4 bg-[var(--coral)] hover:opacity-90 text-[var(--ink)] font-mono font-extrabold text-sm md:text-base uppercase px-6 py-2.5 rounded-full border border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)] transition-transform active:translate-y-0.5 tracking-wide cursor-pointer"
          >
            •{" "}
            {allDeparturesClosed
              ? t("tp.contactUs", "Contact us").toUpperCase()
              : bookingCtaText(trip.bookingCtaLabel ?? "GET MY BUDGET").toUpperCase()}{" "}
            •
          </button>
        </div>

        {/* RIGHT (DESKTOP): tab row + one full-width panel (client 02/11 #17).
            The former vertical-label accordion left the itinerary text ~270px
            wide next to five label columns; the panel now uses the whole
            column, with the photo kept beside it for the scroll-linked images. */}
        <div className="hidden lg:flex flex-1 min-w-0 flex-col overflow-hidden">
          <div
            role="tablist"
            aria-label={trip.destination}
            className="flex flex-wrap gap-2 px-6 xl:px-8 pt-5 pb-4 border-b border-[var(--ink)]/20"
          >
            {visibleTabs.map((tab) => {
              const selected = (activeTab ?? "program") === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  id={`trip-tab-${tab.key}`}
                  aria-selected={selected}
                  aria-controls="trip-desktop-panel"
                  onClick={() => setActiveTab(tab.key)}
                  className={`font-mono font-extrabold text-xs xl:text-sm tracking-[0.14em] uppercase rounded-2xl px-3.5 py-2 transition-colors cursor-pointer ${
                    selected
                      ? "bg-[var(--ink)] text-[var(--paper)]"
                      : "bg-[var(--paleblue)] text-[var(--ink)] hover:opacity-80"
                  }`}
                >
                  {t(tab.labelKey)}
                </button>
              );
            })}
          </div>
          <div
            id="trip-desktop-panel"
            role="tabpanel"
            aria-labelledby={`trip-tab-${activeTab ?? "program"}`}
            // Scrollable panel must be reachable by keyboard (WCAG 2.1.1).
            tabIndex={0}
            data-scroll-root=""
            className="flex-1 overflow-y-auto px-6 xl:px-10 py-6 xl:py-8 space-y-6 focus-visible:outline-2 focus-visible:outline-[var(--ink)]"
          >
            {renderPanelContent(activeTab ?? "program")}
          </div>
        </div>

        {/* RIGHT (MOBILE): vertical accordion — panels stack vertically and expand naturally */}
        <div className="flex lg:hidden flex-col w-full divide-y divide-[var(--ink)] border-t border-[var(--ink)]/20 lg:border-t-0">
          {visibleTabs.map((tab) => {
            const expanded = activeTab === tab.key;
            return (
              <div key={tab.key} className="flex flex-col">
                {/* Tab Header Button */}
                <button
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={`trip-panel-${tab.key}`}
                  onClick={() => setActiveTab(expanded ? null : tab.key)}
                  className={`w-full flex items-center justify-between px-5 py-4 text-left font-mono font-extrabold text-sm md:text-base tracking-[0.15em] uppercase transition-colors duration-150 cursor-pointer ${
                    expanded
                      ? "bg-[var(--paleblue)] text-[var(--ink)]"
                      : "bg-[var(--paper)] text-[var(--ink)]/80 hover:bg-[var(--paleblue)]/40"
                  }`}
                >
                  <span>{t(tab.labelKey)}</span>
                  <span
                    aria-hidden
                    className="text-[14px] font-mono leading-none font-bold shrink-0 ml-4"
                  >
                    {expanded ? "[-]" : "[+]"}
                  </span>
                </button>

                {/* Tab Content Panel — always rendered (hidden while collapsed) so the
                    full programme, hotels and conditions are in the server HTML. */}
                <div
                  id={`trip-panel-${tab.key}`}
                  hidden={!expanded}
                  className="p-5 bg-[var(--paper)] border-t border-[var(--ink)]/10 space-y-6 animate-in fade-in slide-in-from-top-2 duration-200"
                >
                  {renderPanelContent(tab.key)}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
