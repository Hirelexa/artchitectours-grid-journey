import { useState, useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { SlidersHorizontal, Search, RotateCcw, X } from "lucide-react";
import { PageFrame } from "@/components/site/PageFrame";
import { MapSection } from "@/components/site/MapSection";
import { MapHighlightProvider } from "@/components/site/MapHighlightContext";
import { TripCard, type Trip } from "@/components/site/TripCard";
import {
  fetchTrips,
  fetchDestinations,
  fetchMapTrips,
  fetchCmsPage,
  getCmsSection,
  isCatalogTrip,
} from "@/lib/api";
import { groupTripsByRegion, normalizeContinent } from "@/lib/regions";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { usePageZoom } from "@/lib/usePageZoom";
import { searchTrips } from "@/lib/tripSearch";
import { breadcrumbJsonLd, buildHead, graphJsonLd, itemListJsonLd } from "@/lib/seo";

type TripsSearch = { region?: string; type?: string; q?: string };

// Crawlers never see /trips?region=…: the server 301s it to /destinations/<region>
// (src/lib/redirects.ts), so this page is the single full catalogue.
export const Route = createFileRoute("/trips/")({
  staleTime: 0,
  loader: async () => {
    const [trips, destinations, mapTrips, tripsCms] = await Promise.all([
      fetchTrips(),
      fetchDestinations(),
      fetchMapTrips(),
      fetchCmsPage("trips").catch(() => null),
    ]);
    return { trips, destinations, mapTrips, tripsCms };
  },
  validateSearch: (search: Record<string, unknown>): TripsSearch => ({
    region: typeof search.region === "string" ? search.region : undefined,
    type:
      typeof search.type === "string" && ["open", "catalog", "completed"].includes(search.type)
        ? search.type
        : undefined,
    q: typeof search.q === "string" ? search.q : undefined,
  }),
  head: ({ loaderData }) =>
    buildHead({
      title: "Architecture Trips Worldwide Guided by Architects",
      description:
        "All Artchitectours architecture trips: scheduled group departures and proposed itineraries in Europe, the Americas, Asia and the Middle East, curated and guided by architects.",
      path: "/trips",
      jsonLd: graphJsonLd([
        breadcrumbJsonLd([{ name: "Trips", path: "/trips" }]),
        itemListJsonLd(
          "Architecture trips",
          (loaderData?.trips ?? []).map((t) => ({ name: t.destination, path: `/trips/${t.slug}` })),
        ),
      ]),
    }),
  component: TripsIndex,
});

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

const COMPLETED_IMAGE_RE = /completed|complited|coperend/i;

function isCompletedTrip(trip: {
  slug?: string;
  status?: string | null;
  image?: string | null;
  mapCategoryOverride?: string | null;
}): boolean {
  if (trip.mapCategoryOverride === "catalog") return false;
  if (trip.slug && COMPLETED_SLUGS.has(trip.slug)) return true;
  const s = (trip.status || "").trim().toLowerCase();
  if (s === "completed" || s === "complete" || s === "past" || s === "archived") return true;
  if (trip.mapCategoryOverride === "completed") return true;
  if (trip.image && COMPLETED_IMAGE_RE.test(trip.image)) return true;
  if (trip.slug && trip.slug.toLowerCase().includes("completed")) return true;
  return false;
}

function titleCase(s: string): string {
  return s.replace(/(^|\s)(\S)/g, (_, sp: string, c: string) => sp + c.toUpperCase());
}

function parsePriceNumber(priceStr?: string | null): number {
  if (!priceStr) return 0;
  const clean = priceStr.replace(/[^0-9.]/g, "");
  const num = parseFloat(clean);
  return Number.isNaN(num) ? 0 : num;
}

function TripsIndex() {
  usePageZoom();
  const { trips: allTrips, destinations, mapTrips, tripsCms } = Route.useLoaderData();
  const mapLabelsSec = getCmsSection(tripsCms, "map_labels");
  const mapMarqueeTop = getCmsSection(tripsCms, "map_marquee_top");
  const mapMarqueeBottom = getCmsSection(tripsCms, "map_marquee_bottom");

  const customMapLabels = useMemo(() => {
    let parsed: Record<string, string> = {};
    if (mapLabelsSec?.body) {
      try {
        parsed = JSON.parse(mapLabelsSec.body);
      } catch {
        // Not JSON
      }
    }
    let colorsParsed: Record<string, string> = {};
    if (mapLabelsSec?.mediaJson) {
      try {
        colorsParsed = JSON.parse(mapLabelsSec.mediaJson);
      } catch {
        // Not JSON
      }
    }
    return {
      filterZoom: mapLabelsSec?.title || parsed.filterZoom,
      scheduleTrip: mapLabelsSec?.subtitle || parsed.scheduleTrip,
      all: parsed.all,
      finish: parsed.finish,
      otherTrips: parsed.otherTrips,
      customizeBook: parsed.customizeBook,
      reset: parsed.reset,
      europe: parsed.europe,
      americas: parsed.americas,
      asiaMe: parsed.asiaMe,
      scheduleTripColor:
        colorsParsed.scheduleTrip ||
        colorsParsed.open ||
        parsed.scheduleTripColor ||
        parsed.openColor,
      finishColor:
        colorsParsed.finish ||
        colorsParsed.completed ||
        parsed.finishColor ||
        parsed.completedColor,
      otherTripsColor:
        colorsParsed.otherTrips ||
        colorsParsed.catalog ||
        parsed.otherTripsColor ||
        parsed.catalogColor,
      customizeBookColor:
        colorsParsed.customizeBook ||
        colorsParsed.customize ||
        parsed.customizeBookColor ||
        parsed.customizeColor,
    };
  }, [mapLabelsSec]);
  const { region: regionSlug, type: typeParam, q: queryParam } = Route.useSearch();

  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState(queryParam ?? "");
  const [selectedOrder, setSelectedOrder] = useState<string>("default");
  const [selectedDate, setSelectedDate] = useState<string>("all");
  const [selectedType, setSelectedType] = useState<string>(typeParam ?? "all");

  // City / country searcher: trips that go there, or similar trips when the
  // destination is not in our catalogue (see lib/tripSearch).
  const search = useMemo(() => searchTrips(allTrips, searchQuery), [allTrips, searchQuery]);
  const searchMatchSlugs = useMemo(
    () => new Set(search.matches.map((t) => t.slug)),
    [search.matches],
  );
  const [selectedContinent, setSelectedContinent] = useState<string>("all");

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (searchQuery.trim() !== "") count++;
    if (selectedOrder !== "default") count++;
    if (selectedDate !== "all") count++;
    if (selectedType !== "all") count++;
    if (selectedContinent !== "all") count++;
    return count;
  }, [searchQuery, selectedOrder, selectedDate, selectedType, selectedContinent]);

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedOrder("default");
    setSelectedDate("all");
    setSelectedType("all");
    setSelectedContinent("all");
  };

  const filteredTrips = useMemo(() => {
    return allTrips
      .filter((t) => {
        // 1. URL search region filter
        if (regionSlug) {
          if (!isCatalogTrip(t)) return false;
        }

        // 2. Trip Type filter
        if (selectedType === "open") {
          if (isCatalogTrip(t) || isCompletedTrip(t)) return false;
        } else if (selectedType === "catalog") {
          if (!isCatalogTrip(t)) return false;
        } else if (selectedType === "completed") {
          if (!isCompletedTrip(t)) return false;
        } else if (selectedType === "all" && !regionSlug && activeFilterCount === 0) {
          // By default (when no filters applied), hide completed trips
          if (isCompletedTrip(t)) return false;
        }

        // 3. Continent filter
        if (selectedContinent !== "all") {
          const norm = normalizeContinent(t.continent);
          if (selectedContinent === "europe" && !norm.toLowerCase().includes("europe"))
            return false;
          if (selectedContinent === "america" && norm.toLowerCase() !== "america") return false;
          if (selectedContinent === "asia" && !norm.toLowerCase().includes("asia")) return false;
          if (selectedContinent === "africa" && !norm.toLowerCase().includes("africa"))
            return false;
        }

        // 4. Date / Month filter
        if (selectedDate !== "all") {
          const dText = `${t.month || ""} ${t.dates || ""} ${t.departureDate || ""}`.toLowerCase();
          if (!dText.includes(selectedDate.toLowerCase())) return false;
        }

        // 5. City / country searcher
        if (searchQuery.trim() !== "" && !searchMatchSlugs.has(t.slug)) return false;

        return true;
      })
      .sort((a, b) => {
        if (selectedOrder === "name-asc") {
          return a.destination.localeCompare(b.destination);
        }
        if (selectedOrder === "name-desc") {
          return b.destination.localeCompare(a.destination);
        }
        if (selectedOrder === "price-asc") {
          return parsePriceNumber(a.price) - parsePriceNumber(b.price);
        }
        if (selectedOrder === "price-desc") {
          return parsePriceNumber(b.price) - parsePriceNumber(a.price);
        }
        return 0;
      });
  }, [
    allTrips,
    regionSlug,
    selectedType,
    selectedContinent,
    selectedDate,
    searchQuery,
    searchMatchSlugs,
    selectedOrder,
    activeFilterCount,
  ]);

  const regions = useMemo(() => {
    return groupTripsByRegion(filteredTrips, destinations);
  }, [filteredTrips, destinations]);

  const activeRegion = regions.find((r) => r.slug === regionSlug);
  const regionsToShow = activeRegion ? [activeRegion] : regions;
  const headingCount = filteredTrips.length;

  return (
    <PageFrame>
      {/* Destination searcher — first thing on the trips page. Enter jumps to the results. */}
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          document.getElementById("destinations")?.scrollIntoView({ behavior: "smooth" });
        }}
        className="pl-16 pr-6 md:pl-16 md:pr-10 py-5 md:py-6 border-b border-[var(--ink)] bg-[var(--paleblue)]/40"
      >
        <label
          htmlFor="trip-search"
          className="block text-xs md:text-sm font-extrabold uppercase tracking-[0.16em] text-[var(--ink)] mb-2"
        >
          Where do you want to go?
        </label>
        <div className="relative max-w-3xl">
          <Search
            aria-hidden
            className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--ink)]/60 pointer-events-none"
          />
          <input
            id="trip-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search a city or a country — e.g. Kyoto, Lisbon, Chicago"
            autoComplete="off"
            className="w-full bg-white border-2 border-[var(--ink)] pl-11 pr-11 py-3.5 text-sm md:text-base font-medium focus:outline-none focus:ring-2 focus:ring-[var(--coral)]"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[var(--ink)]/60 hover:text-[var(--ink)]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        {searchQuery.trim() !== "" && (
          <p className="mt-2 text-xs md:text-sm font-bold uppercase tracking-[0.12em] text-[var(--ink)]/80">
            {search.matches.length > 0
              ? `${search.matches.length} ${search.matches.length === 1 ? "trip goes" : "trips go"} to ${titleCase(search.place?.matchedName ?? searchQuery.trim())}`
              : search.place
                ? `No trip to ${titleCase(search.place.matchedName)} yet — we suggest similar trips`
                : "No matching trip — we suggest similar trips"}{" "}
            <a href="#destinations" className="underline underline-offset-4 whitespace-nowrap">
              See results ↓
            </a>
          </p>
        )}
      </form>

      <MapHighlightProvider>
        <MapSection
          trips={mapTrips || []}
          labels={customMapLabels}
          topMarquee={mapMarqueeTop?.title !== undefined ? mapMarqueeTop.title : undefined}
          topAnimation={mapMarqueeTop?.subtitle ?? undefined}
          topLink={mapMarqueeTop?.imageUrl ?? undefined}
          bottomMarquee={mapMarqueeBottom?.title !== undefined ? mapMarqueeBottom.title : undefined}
          bottomAnimation={mapMarqueeBottom?.subtitle ?? undefined}
          bottomLink={mapMarqueeBottom?.imageUrl ?? undefined}
        />
      </MapHighlightProvider>

      <section id="destinations">
        {/* Top Header Row */}
        <div className="px-6 md:px-10 py-6 md:py-8 border-b border-[var(--ink)] flex items-center justify-between flex-wrap gap-4 bg-[var(--paper)]">
          <div>
            <Breadcrumbs items={[{ name: "Trips" }]} className="mb-3" />
            <h1 className="text-3xl md:text-5xl font-bold uppercase leading-[0.95]">
              {activeRegion ? activeRegion.name : "Architecture trips"}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-xs md:text-sm font-extrabold tracking-[0.2em] uppercase text-[var(--ink)]">
              {headingCount} {headingCount === 1 ? "trip" : "trips"}
            </span>

            <button
              type="button"
              onClick={() => setShowFilters((prev) => !prev)}
              className={`flex items-center gap-2 px-4 py-2 text-xs md:text-sm font-bold uppercase tracking-wider transition-all border border-[var(--ink)] rounded-sm ${
                showFilters || activeFilterCount > 0
                  ? "bg-[var(--ink)] text-white"
                  : "bg-white text-[var(--ink)] hover:bg-neutral-100"
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="bg-[var(--coral)] text-[var(--ink)] text-[10px] w-5 h-5 rounded-full flex items-center justify-center font-extrabold">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Collapsible Filters Drawer */}
        {showFilters && (
          <div className="border-b border-[var(--ink)] bg-[#f8f6f0] p-6 md:p-8 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Filter 2: Order / Sort */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--ink)]">
                  Order
                </label>
                <select
                  value={selectedOrder}
                  onChange={(e) => setSelectedOrder(e.target.value)}
                  className="w-full bg-white border border-[var(--ink)] px-3 py-2 text-xs md:text-sm font-medium focus:outline-none focus:ring-1 focus:ring-[var(--ink)]"
                >
                  <option value="default">Default Order</option>
                  <option value="name-asc">Name (A-Z)</option>
                  <option value="name-desc">Name (Z-A)</option>
                  <option value="price-asc">Price (Low to High)</option>
                  <option value="price-desc">Price (High to Low)</option>
                </select>
              </div>

              {/* Filter 3: Trip Type */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--ink)]">
                  Trip Type
                </label>
                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="w-full bg-white border border-[var(--ink)] px-3 py-2 text-xs md:text-sm font-medium focus:outline-none focus:ring-1 focus:ring-[var(--ink)]"
                >
                  <option value="all">All Types</option>
                  <option value="open">Open trips (with dates)</option>
                  <option value="catalog">Catalogue / other trips</option>
                  <option value="completed">Past trips</option>
                </select>
              </div>

              {/* Filter 4: Continent */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--ink)]">
                  Continent
                </label>
                <select
                  value={selectedContinent}
                  onChange={(e) => setSelectedContinent(e.target.value)}
                  className="w-full bg-white border border-[var(--ink)] px-3 py-2 text-xs md:text-sm font-medium focus:outline-none focus:ring-1 focus:ring-[var(--ink)]"
                >
                  <option value="all">All Continents</option>
                  <option value="europe">Europe</option>
                  <option value="america">America</option>
                  <option value="asia">Asia & Oceania</option>
                  <option value="africa">Africa & Middle East</option>
                </select>
              </div>

              {/* Filter 5: Date */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--ink)]">
                  Date
                </label>
                <select
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full bg-white border border-[var(--ink)] px-3 py-2 text-xs md:text-sm font-medium focus:outline-none focus:ring-1 focus:ring-[var(--ink)]"
                >
                  <option value="all">All Dates</option>
                  {[0, 1].map((n) => {
                    const y = String(new Date().getFullYear() + n);
                    return (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    );
                  })}
                  <option value="spring">Spring</option>
                  <option value="summer">Summer</option>
                  <option value="autumn">Autumn</option>
                  <option value="winter">Winter</option>
                </select>
              </div>
            </div>

            {activeFilterCount > 0 && (
              <div className="flex items-center justify-between pt-2 border-t border-[var(--ink)]/20">
                <span className="text-xs text-neutral-600 font-medium">
                  Showing {headingCount} matching trips
                </span>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--coral-ink)] hover:underline"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Clear Filters</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Trips Display */}
        {filteredTrips.length === 0 && searchQuery.trim() !== "" && search.matches.length === 0 ? (
          <div className="border-b border-[var(--ink)]">
            <div className="px-6 md:px-10 py-8 md:py-10 bg-[var(--paper)]">
              <p className="text-xl md:text-3xl font-bold uppercase leading-tight tracking-tight max-w-3xl">
                {search.place
                  ? `We don't have a trip to ${titleCase(search.place.matchedName)} in our catalogue yet`
                  : `No trip matches “${searchQuery.trim()}”`}
              </p>
              <p className="mt-3 text-sm md:text-base text-[var(--ink)]/80 max-w-3xl">
                {search.suggestionBasis === "country"
                  ? `These trips also go to ${search.place?.country}:`
                  : search.suggestionBasis === "region" && search.place
                    ? `You may like these similar trips in ${search.place.region.replace(/ Architecture$/, "")}:`
                    : "You may like these trips:"}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link to="/contact" hash="form" className="btn-coral btn-coral-hover">
                  Ask for a tailor-made trip
                  {search.place ? ` to ${titleCase(search.place.matchedName)}` : ""}{" "}
                  <span aria-hidden>→</span>
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-[var(--ink)]">
              {search.suggestions.map((t) => (
                <div
                  key={t.slug}
                  className="border-b border-r border-[var(--ink)] flex flex-col h-full"
                >
                  <TripCard trip={t} />
                </div>
              ))}
            </div>
          </div>
        ) : filteredTrips.length === 0 ? (
          <div className="px-6 py-16 text-center space-y-4">
            <p className="text-lg font-bold text-neutral-700 uppercase tracking-wide">
              No trips found matching your selected filters
            </p>
            <button
              onClick={clearFilters}
              className="bg-[var(--ink)] text-white font-bold px-6 py-3 text-xs tracking-[0.2em] uppercase hover:bg-[#f05d3b] transition-colors"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          regionsToShow.map((region, i) => {
            const trips = region.trips;
            if (!trips.length) return null;
            return (
              <div key={region.slug} id={region.slug} className="scroll-mt-[52px]">
                {!activeRegion && (
                  <div className="flex items-center gap-4 md:gap-6 px-6 md:px-10 py-6 md:py-8 border-b border-t-4 border-t-[var(--coral)] border-[var(--ink)] bg-[oklch(0.97_0.008_235)]">
                    <span
                      aria-hidden
                      className="text-3xl md:text-5xl font-bold text-[var(--coral-ink)] leading-none shrink-0"
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <h2 className="flex-1 min-w-0 text-2xl md:text-4xl font-bold uppercase leading-[0.95] tracking-tight">
                      <Link
                        to="/destinations/$region"
                        params={{ region: region.slug }}
                        className="hover:underline underline-offset-4"
                      >
                        {region.name}
                      </Link>
                    </h2>
                    <span className="shrink-0 text-[11px] tracking-[0.22em] uppercase border border-[var(--ink)] bg-[var(--paper)] px-3 py-1.5 font-bold">
                      {trips.length} {trips.length === 1 ? "trip" : "trips"}
                    </span>
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
                  {trips.map((t) => (
                    <div
                      key={t.slug}
                      className="border-b border-r border-[var(--ink)] flex flex-col h-full"
                    >
                      <TripCard trip={t} />
                    </div>
                  ))}
                </div>
              </div>
            );
          })
        )}

        {activeRegion && (
          <div className="px-6 md:px-10 py-10 flex justify-center border-t border-[var(--ink)]">
            <Link
              to="/trips"
              className="bg-[var(--ink)] text-white font-bold px-6 py-3 text-[11px] tracking-[0.22em] uppercase hover:bg-[oklch(0.25_0_0)] transition-colors"
            >
              View all destinations
            </Link>
          </div>
        )}
      </section>
    </PageFrame>
  );
}
