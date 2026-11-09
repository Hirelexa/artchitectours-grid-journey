import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { CatalogBudgetDialog } from "@/components/site/CatalogBudgetDialog";
import type { Trip, HotelItem } from "@/components/site/TripCard";

type TabKey = "program" | "highlights" | "hotels" | "price" | "addons";

const TABS: { key: TabKey; label: string }[] = [
  { key: "program", label: "PROGRAM" },
  { key: "highlights", label: "HIGHLIGHTS" },
  { key: "hotels", label: "HOTELS" },
  { key: "price", label: "PRICE / TERMS" },
  { key: "addons", label: "ADD ONS" },
];

const COLLAPSED_PX = 56;

function hotelTitle(h: HotelItem | string): string {
  return typeof h === "string" ? h : h.title;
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
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !onActiveDay || count === 0) return;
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
        onActiveDay(active);
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    target.addEventListener("scroll", onScroll, { passive: true });
    measure();
    return () => {
      target.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [containerRef, count, onActiveDay]);
}

function ProgramPanel({
  programDays,
  onDayHover,
  onActiveDay,
  activeDay,
  dayImageFor,
}: {
  programDays: NonNullable<Trip["program"]>;
  onDayHover: (images: string[] | undefined) => void;
  onActiveDay?: (index: number) => void;
  activeDay?: number;
  dayImageFor?: (index: number) => string | undefined;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  useActiveDayOnScroll(containerRef, programDays.length, onActiveDay);
  if (programDays.length === 0) {
    return (
      <div className="text-sm font-mono text-[var(--ink)]/80 uppercase tracking-wider font-semibold">
        The day-by-day programme for this trip is available on request.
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
          dayItem.body || dayItem.title || "No body content for this day.",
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
            <span className="bg-[var(--coral)] text-[var(--ink)] font-mono font-bold text-xs md:text-sm px-3.5 py-1.5 rounded-full uppercase tracking-wider">
              {cleanRawMarkup(dayItem.date) || `Day ${index + 1}`}
            </span>
            <div className="pt-1 w-full">
              {cleanTitle && (
                <div className="font-mono text-sm md:text-base font-extrabold uppercase tracking-wide mb-2 text-[var(--ink)]">
                  {cleanTitle}
                </div>
              )}
              {/* Mobile: the hero image is off-screen while reading, so each
                  day shows its photo inline. */}
              {inlineImage && (
                <img
                  {...responsiveImg(inlineImage, SIZES.card, 640)}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="lg:hidden w-full aspect-[16/10] object-cover border border-[var(--ink)]/30 mb-3"
                />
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
        Highlights for this trip are available on request.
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
}: {
  hotels: NonNullable<Trip["hotels"]>;
  destination?: string;
}) {
  if (hotels.length === 0) {
    return (
      <div className="text-sm font-mono text-[var(--ink)]/80 uppercase tracking-wider font-semibold">
        Hotel details are confirmed on request.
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
                <div className="text-xs md:text-sm text-[var(--ink)] font-medium">
                  📍 {cleanRawMarkup(item.location)}
                </div>
              )}
              {item?.rating && (
                <div className="text-xs md:text-sm text-[var(--ink)] font-medium">
                  {cleanRawMarkup(item.rating)}
                </div>
              )}
              {item?.price && (
                <div className="text-xs md:text-sm font-bold text-[var(--coral-ink)]">
                  {cleanRawMarkup(item.price)}
                </div>
              )}
            </div>
          </div>
        );
      })}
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
  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs md:text-sm uppercase tracking-wider font-extrabold text-[var(--ink)] mb-1.5">
          Price
        </div>
        <div className="text-2xl md:text-3xl font-black text-[var(--coral-ink)]">
          {cleanRawMarkup(trip.price || "On request")}
        </div>
      </div>

      {departures.length > 0 && (
        <div>
          <div className="text-xs md:text-sm uppercase tracking-wider font-extrabold text-[var(--ink)] mb-2">
            Available departures
          </div>
          <div className="space-y-2">
            {departures.map((d) => {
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
                  <span>{cleanRawMarkup(d.date)}</span>
                  <span className="text-xs font-semibold">
                    {isFull ? "Full" : `${d.availableSlots} spots`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {(trip.included?.length ?? 0) > 0 && (
        <div>
          <div className="text-xs md:text-sm uppercase tracking-wider font-extrabold text-[var(--ink)] mb-2">
            Included
          </div>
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
          <div className="text-xs md:text-sm uppercase tracking-wider font-extrabold text-[var(--ink)] mb-2">
            Not included
          </div>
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

      {(trip.bookingConditions?.length ?? 0) > 0 && (
        <div>
          <div className="text-xs md:text-sm uppercase tracking-wider font-extrabold text-[var(--ink)] mb-2">
            Booking conditions
          </div>
          <ul className="space-y-1.5">
            {trip.bookingConditions!.map((item, i) => (
              <li
                key={i}
                className="text-sm md:text-base leading-relaxed text-[var(--ink)] font-medium"
              >
                {cleanRawMarkup(item)}
              </li>
            ))}
          </ul>
        </div>
      )}

      {(trip.cancellation?.length ?? 0) > 0 && (
        <div>
          <div className="text-xs md:text-sm uppercase tracking-wider font-extrabold text-[var(--ink)] mb-2">
            Cancellation
          </div>
          <ul className="space-y-1.5">
            {trip.cancellation!.map((item, i) => (
              <li
                key={i}
                className="text-sm md:text-base leading-relaxed text-[var(--ink)] font-medium"
              >
                {cleanRawMarkup(item)}
              </li>
            ))}
          </ul>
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
          No optional add-ons for this trip.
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
  // Hovering a day with its own photos (real per-day images from the trip's
  // WordPress content) swaps the hero image; leaving it reverts to the
  // trip's default cover image.
  const [hoveredDayImages, setHoveredDayImages] = useState<string[] | undefined>(undefined);
  // Catalog trips: "Get My Budget" opens the enquiry popup instead of the booking engine.
  const [budgetOpen, setBudgetOpen] = useState(false);
  // Photo slideshow: cover + the gallery photos uploaded in the admin
  // ("Photos" in the trip wizard). It auto-advances, and while the visitor
  // scrolls the itinerary it follows the day being read.
  const [slideIndex, setSlideIndex] = useState(0);
  const [activeDay, setActiveDay] = useState<number | undefined>(undefined);
  const pausedUntil = useRef(0);
  const slides = Array.from(
    new Set([trip?.image, ...(trip?.gallery ?? [])].filter((u): u is string => Boolean(u))),
  );
  const slideCount = slides.length;

  useEffect(() => {
    if (slideCount < 2) return;
    const id = window.setInterval(() => {
      if (Date.now() < pausedUntil.current) return;
      setSlideIndex((i) => (i + 1) % slideCount);
    }, 5000);
    return () => window.clearInterval(id);
  }, [slideCount]);

  if (isLoading) {
    return (
      <div className="p-10 flex flex-col items-center justify-center min-h-[500px] border-2 border-[var(--ink)] font-mono bg-[var(--paper)]">
        <div className="animate-spin w-8 h-8 border-4 border-[var(--ink)] border-t-transparent rounded-full mb-4" />
        <span className="text-xs uppercase tracking-[0.2em] font-bold">Loading trip details…</span>
      </div>
    );
  }

  if (isError || !trip) {
    return (
      <div className="p-10 flex flex-col items-center justify-center min-h-[500px] border-2 border-[var(--ink)] font-mono bg-[#FFF5F5]">
        <div className="text-sm font-bold uppercase tracking-[0.15em] text-red-600 mb-2">
          {error ?? "Failed to fetch dynamic trip details from backend API"}
        </div>
        <p className="text-xs text-black/70 mb-4 max-w-md text-center">
          Please verify backend service API availability.
        </p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="bg-[var(--ink)] text-[var(--paper)] px-4 py-2 text-xs font-bold uppercase tracking-widest border border-[var(--ink)] hover:bg-neutral-800 transition-colors"
          >
            Retry API Request
          </button>
        )}
      </div>
    );
  }

  const safeTrip = trip;
  const programDays = trip.program ?? [];
  const highlights = trip.highlights ?? [];
  const hotels = trip.hotels ?? [];
  const addons = trip.addons ?? [];
  const departures = trip.departures ?? [];

  // Photo shown for itinerary day `i`: the day's own photos (WordPress
  // imports) or, failing that, the gallery photo in the same position — the
  // gallery is uploaded in itinerary order, so photos follow the trip.
  const dayImageFor = (i: number): string | undefined =>
    programDays[i]?.images?.[0] ?? (slideCount > 1 ? slides[i % slideCount] : undefined);

  const handleActiveDay = (i: number) => {
    setActiveDay(i);
    const own = programDays[i]?.images?.[0];
    if (!own && slideCount > 1) setSlideIndex(i % slideCount);
    pausedUntil.current = Date.now() + 8000;
  };

  const goSlide = (delta: number) => {
    if (slideCount < 2) return;
    pausedUntil.current = Date.now() + 10000;
    setHoveredDayImages(undefined);
    setActiveDay(undefined);
    setSlideIndex((i) => (i + delta + slideCount) % slideCount);
  };

  const activeDayOwnImage =
    activeDay !== undefined ? programDays[activeDay]?.images?.[0] : undefined;
  const heroImage =
    hoveredDayImages?.[0] ?? activeDayOwnImage ?? slides[slideIndex % Math.max(slideCount, 1)];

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
          <HotelsPanel hotels={hotels} destination={safeTrip.destination || safeTrip.country} />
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
        <div className="lg:w-1/2 shrink-0 h-72 lg:h-full overflow-hidden bg-neutral-900 border-b-2 lg:border-b-0 lg:border-r-2 border-[var(--ink)] relative">
          {heroImage ? (
            slides.includes(heroImage) ? (
              // Cross-fading slide stack; only the current and next slide load eagerly.
              slides.map((src, i) => {
                const current = src === heroImage;
                const near = i === slideIndex || i === (slideIndex + 1) % slideCount;
                return (
                  <img
                    key={src}
                    {...responsiveImg(src, SIZES.half, 1200)}
                    alt={i === 0 ? trip.destination : ""}
                    width={1200}
                    height={900}
                    fetchPriority={i === 0 ? "high" : undefined}
                    loading={i === 0 || near ? "eager" : "lazy"}
                    decoding="async"
                    className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700 ${
                      current ? "opacity-100" : "opacity-0"
                    }`}
                  />
                );
              })
            ) : (
              <img
                {...responsiveImg(heroImage, SIZES.half, 1200)}
                alt={trip.destination}
                width={1200}
                height={900}
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
            )
          ) : (
            <div aria-hidden className="w-full h-full" />
          )}
          {activeDay !== undefined && programDays[activeDay] && activeTab === "program" && (
            <span className="absolute top-3 left-3 bg-[var(--ink)]/80 text-[var(--paper)] font-mono text-[10px] md:text-xs uppercase tracking-widest px-2.5 py-1 rounded-full max-w-[80%] truncate">
              {cleanRawMarkup(programDays[activeDay].date) || `Day ${activeDay + 1}`}
              {programDays[activeDay].title
                ? ` · ${cleanRawMarkup(programDays[activeDay].title)}`
                : ""}
            </span>
          )}
          {slideCount > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous photo"
                onClick={() => goSlide(-1)}
                className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-full border border-[var(--ink)] bg-[var(--paper)]/90 hover:bg-[var(--coral)] transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Next photo"
                onClick={() => goSlide(1)}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-full border border-[var(--ink)] bg-[var(--paper)]/90 hover:bg-[var(--coral)] transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <div className="absolute bottom-5 left-4 flex gap-1.5" aria-hidden>
                {slides.map((src, i) => (
                  <span
                    key={src}
                    className={`h-1.5 rounded-full transition-all ${
                      src === heroImage || (i === slideIndex && !slides.includes(heroImage ?? ""))
                        ? "w-6 bg-[var(--coral)]"
                        : "w-2.5 bg-white/70"
                    }`}
                  />
                ))}
              </div>
            </>
          )}
          <button
            onClick={() => handleProceedToBudget(departures[0]?.date)}
            className="absolute bottom-4 right-4 bg-[var(--coral)] hover:opacity-90 text-[var(--ink)] font-mono font-extrabold text-sm md:text-base uppercase px-6 py-2.5 rounded-full border border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)] transition-transform active:translate-y-0.5 tracking-wide cursor-pointer"
          >
            • {(trip.bookingCtaLabel ?? "GET MY BUDGET").toUpperCase()} •
          </button>
        </div>

        {/* RIGHT (DESKTOP): horizontal accordion — one panel expands at a time, the
            other 4 collapse to a fixed-width vertical-label column. */}
        <div className="hidden lg:flex flex-1 flex-row overflow-hidden">
          {TABS.map((tab) => {
            const expanded = activeTab === tab.key;
            return (
              <div
                key={tab.key}
                className="h-full flex flex-row overflow-hidden border-r border-[var(--ink)]/20 last:border-r-0 shrink-0"
                style={{
                  flex: expanded ? "1 1 0%" : `0 0 ${COLLAPSED_PX}px`,
                  transition: "flex 350ms ease-in-out",
                }}
              >
                {/* Content area: grows to fill when expanded, shrinks to 0 when collapsed */}
                <div
                  // Scrollable panel must be reachable by keyboard (WCAG 2.1.1).
                  tabIndex={expanded ? 0 : -1}
                  data-scroll-root={expanded ? "" : undefined}
                  role={expanded ? "region" : undefined}
                  aria-label={expanded ? tab.label : undefined}
                  className={`h-full overflow-y-auto focus-visible:outline-2 focus-visible:outline-[var(--ink)] ${expanded ? "border-r border-[var(--ink)]/20" : ""}`}
                  style={{
                    flex: expanded ? "1 1 0%" : "0 0 0px",
                    transition: "flex 350ms ease-in-out",
                  }}
                >
                  {expanded && (
                    <div className="p-6 md:p-8 space-y-6 min-w-[240px]">
                      {renderPanelContent(tab.key)}
                    </div>
                  )}
                </div>

                {/* Vertical Label Area */}
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setActiveTab(expanded ? null : tab.key)}
                  className="h-full shrink-0 flex items-center justify-center group cursor-pointer"
                  style={{ width: `${COLLAPSED_PX}px` }}
                >
                  <span
                    className={`font-mono font-extrabold text-xs md:text-sm tracking-[0.14em] uppercase whitespace-nowrap rounded-2xl px-2 py-3 transition-colors ${
                      expanded ? "" : "bg-[var(--paleblue)] group-hover:opacity-80"
                    }`}
                    style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
                  >
                    {tab.label} ·
                  </span>
                </button>
              </div>
            );
          })}
        </div>

        {/* RIGHT (MOBILE): vertical accordion — panels stack vertically and expand naturally */}
        <div className="flex lg:hidden flex-col w-full divide-y divide-[var(--ink)] border-t border-[var(--ink)]/20 lg:border-t-0">
          {TABS.map((tab) => {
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
                  <span>{tab.label}</span>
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
