import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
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

import { sanitizeAndFormatParagraphs, cleanRawMarkup } from "@/lib/sanitizeProgramText";

function ProgramPanel({
  programDays,
  onDayHover,
}: {
  programDays: NonNullable<Trip["program"]>;
  onDayHover: (images: string[] | undefined) => void;
}) {
  if (programDays.length === 0) {
    return (
      <div className="text-xs font-mono text-[var(--ink)]/60 uppercase tracking-wider">
        No itinerary program days returned from API.
      </div>
    );
  }
  return (
    <>
      {programDays.map((dayItem, index) => {
        const hasImages = (dayItem.images?.length ?? 0) > 0;
        const cleanTitle = cleanRawMarkup(dayItem.title || "");
        const paragraphs = sanitizeAndFormatParagraphs(
          dayItem.body || dayItem.title || "No body content for this day."
        );

        return (
          <div
            key={index}
            onMouseEnter={() => hasImages && onDayHover(dayItem.images)}
            onMouseLeave={() => hasImages && onDayHover(undefined)}
            className={`flex flex-col items-start space-y-2 -mx-2 px-2 py-2 rounded-lg transition-colors ${hasImages ? "cursor-pointer hover:bg-[var(--paleblue)]/40" : ""
              }`}
          >
            <span className="bg-[var(--coral)] text-[var(--paper)] font-mono font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wider">
              {cleanRawMarkup(dayItem.date) || `Day ${index + 1}`}
              {hasImages && <span className="ml-1.5 opacity-70">📷</span>}
            </span>
            <div className="pt-1 w-full">
              {cleanTitle && (
                <div className="font-mono text-xs font-bold uppercase tracking-wide mb-1.5 text-[var(--ink)]">
                  {cleanTitle}
                </div>
              )}
              <div className="space-y-2">
                {paragraphs.map((para, pIdx) => (
                  <p
                    key={pIdx}
                    className="font-mono text-xs md:text-[13px] leading-relaxed text-[var(--ink)]/90 tracking-wide"
                  >
                    {para}
                  </p>
                ))}
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}

function HighlightsPanel({ highlights }: { highlights: string[] }) {
  if (highlights.length === 0) {
    return (
      <div className="text-xs font-mono text-[var(--ink)]/60 uppercase tracking-wider">
        No highlights returned from API.
      </div>
    );
  }
  return (
    <ul className="space-y-3">
      {highlights.map((h, i) => (
        <li key={i} className="flex items-start gap-2 text-xs md:text-[13px] leading-relaxed">
          <span className="text-[var(--coral)] font-bold shrink-0">·</span>
          <span>{cleanRawMarkup(h)}</span>
        </li>
      ))}
    </ul>
  );
}

function HotelsPanel({ hotels }: { hotels: NonNullable<Trip["hotels"]> }) {
  if (hotels.length === 0) {
    return (
      <div className="text-xs font-mono text-[var(--ink)]/60 uppercase tracking-wider">
        No hotel details returned from API.
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {hotels.map((h, i) => {
        const item = typeof h === "string" ? null : h;
        const title = cleanRawMarkup(hotelTitle(h));
        return (
          <div key={i} className="flex items-start gap-3 border-b border-[var(--ink)]/15 pb-3">
            {item?.image && (
              <img
                src={item.image}
                alt={title}
                className="w-16 h-16 object-cover shrink-0 border border-[var(--ink)]/20"
              />
            )}
            <div className="flex-1 space-y-1">
              <div className="font-bold text-xs uppercase tracking-wide">{title}</div>
              {item?.location && (
                <div className="text-[11px] text-[var(--ink)]/70">📍 {cleanRawMarkup(item.location)}</div>
              )}
              {item?.rating && <div className="text-[11px] text-[var(--ink)]/70">{cleanRawMarkup(item.rating)}</div>}
              {item?.price && (
                <div className="text-[11px] font-bold text-[var(--coral)]">{cleanRawMarkup(item.price)}</div>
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
        <div className="text-[11px] uppercase tracking-widest text-[var(--ink)]/60 mb-1">Price</div>
        <div className="text-2xl font-black text-[var(--coral)]">{cleanRawMarkup(trip.price || "On request")}</div>
      </div>

      {departures.length > 0 && (
        <div>
          <div className="text-[11px] uppercase tracking-widest text-[var(--ink)]/60 mb-2">Available departures</div>
          <div className="space-y-1.5">
            {departures.map((d) => (
              <button
                key={d.tourId}
                onClick={() => onProceedToBudget(d.date)}
                className="w-full flex items-center justify-between text-left px-3 py-2 text-xs font-bold uppercase border border-[var(--ink)]/20 hover:border-[var(--ink)] hover:bg-[var(--coral)] hover:text-[var(--paper)] transition-colors"
              >
                <span>{cleanRawMarkup(d.date)}</span>
                <span className="text-[10px] font-normal">{d.availableSlots} spots</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {(trip.included?.length ?? 0) > 0 && (
        <div>
          <div className="text-[11px] uppercase tracking-widest text-[var(--ink)]/60 mb-2">Included</div>
          <ul className="space-y-1">
            {trip.included!.map((item, i) => (
              <li key={i} className="text-xs leading-relaxed">+ {cleanRawMarkup(item)}</li>
            ))}
          </ul>
        </div>
      )}

      {(trip.notIncluded?.length ?? 0) > 0 && (
        <div>
          <div className="text-[11px] uppercase tracking-widest text-[var(--ink)]/60 mb-2">Not included</div>
          <ul className="space-y-1">
            {trip.notIncluded!.map((item, i) => (
              <li key={i} className="text-xs leading-relaxed">− {cleanRawMarkup(item)}</li>
            ))}
          </ul>
        </div>
      )}

      {(trip.bookingConditions?.length ?? 0) > 0 && (
        <div>
          <div className="text-[11px] uppercase tracking-widest text-[var(--ink)]/60 mb-2">Booking conditions</div>
          <ul className="space-y-1">
            {trip.bookingConditions!.map((item, i) => (
              <li key={i} className="text-xs leading-relaxed">{cleanRawMarkup(item)}</li>
            ))}
          </ul>
        </div>
      )}

      {(trip.cancellation?.length ?? 0) > 0 && (
        <div>
          <div className="text-[11px] uppercase tracking-widest text-[var(--ink)]/60 mb-2">Cancellation</div>
          <ul className="space-y-1">
            {trip.cancellation!.map((item, i) => (
              <li key={i} className="text-xs leading-relaxed">{cleanRawMarkup(item)}</li>
            ))}
          </ul>
        </div>
      )}

      <button
        onClick={() => onProceedToBudget(departures[0]?.date)}
        className="bg-[var(--coral)] hover:opacity-90 text-[var(--paper)] font-mono font-bold text-xs md:text-sm uppercase px-6 py-2.5 rounded-full border border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)] transition-transform active:translate-y-0.5 tracking-wide cursor-pointer"
      >
        • GET MY BUDGET •
      </button>
    </div>
  );
}

function AddOnsPanel({ addons }: { addons: string[] }) {
  if (addons.length === 0) {
    return (
      <div className="text-xs font-mono text-[var(--ink)]/60 uppercase tracking-wider">
        No add-ons returned from API.
      </div>
    );
  }
  return (
    <ul className="space-y-3">
      {addons.map((a, i) => (
        <li key={i} className="flex items-start gap-2 text-xs md:text-[13px] leading-relaxed">
          <span className="text-[var(--coral)] font-bold shrink-0">·</span>
          <span>{cleanRawMarkup(a)}</span>
        </li>
      ))}
    </ul>
  );
}

interface TripGridDetailProps {
  trip?: Trip | null;
  isLoading?: boolean;
  isError?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

export function TripGridDetail({
  trip,
  isLoading = false,
  isError = false,
  error = null,
  onRetry,
}: TripGridDetailProps) {
  const navigate = useNavigate();
  // No panel is pre-opened — every tab, including Program, only expands
  // once clicked. Clicking the open tab again collapses it.
  const [activeTab, setActiveTab] = useState<TabKey | null>("program");
  // Hovering a day with its own photos (real per-day images from the trip's
  // WordPress content) swaps the hero image; leaving it reverts to the
  // trip's default cover image.
  const [hoveredDayImages, setHoveredDayImages] = useState<string[] | undefined>(undefined);

  if (isLoading) {
    return (
      <div className="p-10 flex flex-col items-center justify-center min-h-[500px] border-2 border-[var(--ink)] font-mono bg-[var(--paper)]">
        <div className="animate-spin w-8 h-8 border-4 border-[var(--ink)] border-t-transparent rounded-full mb-4" />
        <span className="text-xs uppercase tracking-[0.2em] font-bold">Fetching dynamic tour data from API...</span>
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

  const handleProceedToBudget = (date?: string) => {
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
        return <ProgramPanel programDays={programDays} onDayHover={setHoveredDayImages} />;
      case "highlights":
        return <HighlightsPanel highlights={highlights} />;
      case "hotels":
        return <HotelsPanel hotels={hotels} />;
      case "price":
        return <PriceTermsPanel trip={safeTrip} departures={departures} onProceedToBudget={handleProceedToBudget} />;
      case "addons":
        return <AddOnsPanel addons={addons} />;
    }
  }

  return (
    <div className="w-full font-mono bg-[var(--paper)] text-[var(--ink)]">
      <h1 className="px-1 pb-3 text-2xl md:text-4xl font-bold uppercase tracking-tight">
        {trip.destination} Architectural Trip
      </h1>
      <div className="flex flex-col lg:flex-row border-2 border-[var(--ink)] lg:h-[680px]">
        {/* LEFT: hero image — swaps to the hovered day's own photo (when the
            trip has real per-day images) and reverts on mouse-leave; falls
            back to the trip's default cover image otherwise. */}
        <div className="lg:w-1/2 shrink-0 h-72 lg:h-full overflow-hidden bg-neutral-900 border-b-2 lg:border-b-0 lg:border-r-2 border-[var(--ink)] relative">
          {trip.image || hoveredDayImages?.[0] ? (
            <img
              src={hoveredDayImages?.[0] || trip.image}
              alt={trip.destination}
              className="w-full h-full object-cover object-center transition-opacity duration-200"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-white text-xs uppercase p-4 text-center">
              No hero image returned from API
            </div>
          )}
          {hoveredDayImages && hoveredDayImages.length > 0 && (
            <span className="absolute bottom-3 left-3 bg-[var(--ink)]/80 text-[var(--paper)] font-mono text-[10px] uppercase tracking-widest px-2.5 py-1 rounded-full">
              Day photo
            </span>
          )}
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
                  className={`h-full overflow-y-auto ${expanded ? "border-r border-[var(--ink)]/20" : ""}`}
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
                  onClick={() => setActiveTab(expanded ? null : tab.key)}
                  className="h-full shrink-0 flex items-center justify-center group cursor-pointer"
                  style={{ width: `${COLLAPSED_PX}px` }}
                >
                  <span
                    className={`font-mono font-extrabold text-[11px] md:text-xs tracking-[0.12em] uppercase whitespace-nowrap rounded-2xl px-2 py-3 transition-colors ${expanded ? "" : "bg-[var(--paleblue)] group-hover:opacity-80"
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
                  onClick={() => setActiveTab(expanded ? null : tab.key)}
                  className={`w-full flex items-center justify-between px-5 py-4 text-left font-mono font-extrabold text-xs tracking-[0.15em] uppercase transition-colors duration-150 cursor-pointer ${
                    expanded ? "bg-[var(--paleblue)] text-[var(--ink)]" : "bg-[var(--paper)] text-[var(--ink)]/80 hover:bg-[var(--paleblue)]/40"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="text-[14px] font-mono leading-none font-bold shrink-0 ml-4">
                    {expanded ? "[-]" : "[+]"}
                  </span>
                </button>

                {/* Tab Content Panel */}
                {expanded && (
                  <div className="p-5 bg-[var(--paper)] border-t border-[var(--ink)]/10 space-y-6 animate-in fade-in slide-in-from-top-2 duration-200">
                    {renderPanelContent(tab.key)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
