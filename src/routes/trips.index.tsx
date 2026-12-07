import { useState, useMemo, useRef } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { SlidersHorizontal, Search, RotateCcw, X } from "lucide-react";
import { PageFrame } from "@/components/site/PageFrame";
import { MapSection } from "@/components/site/MapSection";
import { MapHighlightProvider } from "@/components/site/MapHighlightContext";
import {
  TripCard,
  showsPrice,
  tripKind,
  tripKindLabel,
  type Trip,
  type TripKind,
} from "@/components/site/TripCard";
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
import { searchTrips, suggest, type SearchSuggestion } from "@/lib/tripSearch";
import { t, tf } from "@/lib/i18n";
import { unitWord } from "@/lib/localize";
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
      title: t("pg.trips.metaTitle", "Architecture Trips Worldwide Guided by Architects"),
      description: t(
        "pg.trips.metaDescription",
        "All Artchitectours architecture trips: scheduled group departures and proposed itineraries in Europe, the Americas, Asia and the Middle East, curated and guided by architects.",
      ),
      path: "/trips",
      jsonLd: graphJsonLd([
        breadcrumbJsonLd([{ name: t("nav.trips", "Trips"), path: "/trips" }]),
        itemListJsonLd(
          t("pg.trips.heading", "Architecture trips"),
          (loaderData?.trips ?? []).map((t) => ({ name: t.destination, path: `/trips/${t.slug}` })),
        ),
      ]),
    }),
  component: TripsIndex,
});

// "Trip type" filter values (?type=) → the client's trip types. `tripKind`
// reads the backend's tripType (shared Past rule in lib/tripTypes as the
// fallback), so the Past count here matches the map legend and the homepage.
const TYPE_FILTER_KIND: Record<string, TripKind> = {
  open: "open",
  catalog: "catalogue",
  completed: "past",
};

/** Readable region for "Similar trips in …" (catalogue region keys are internal names). */
function regionName(region: string): string {
  const names: Record<string, string> = {
    "European Architecture": t("pg.trips.inRegion.europe", "Europe"),
    "Mediterranean-European Architecture": t(
      "pg.trips.inRegion.mediterranean",
      "Mediterranean Europe",
    ),
    America: t("pg.trips.inRegion.america", "the Americas"),
    "Asia and Oceania": t("pg.trips.inRegion.asia", "Asia & Oceania"),
    "Africa and Middle East": t("pg.trips.inRegion.africa", "Africa & the Middle East"),
  };
  return names[region] ?? region.replace(/ Architecture$/, "");
}

/** A region's name in the site language; the API's region name stays the key
 *  (slug, filters, sorting). Same keys on /destinations. */
function regionLabel(region: { slug: string; name: string }): string {
  return t(`pg.region.${region.slug}`, region.name);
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

// Price for sorting, or null when the trip shows no price (catalogue trips never
// do, #1.3) — those always go last, whatever the direction.
function sortPrice(trip: Trip): number | null {
  return showsPrice(trip) ? parsePriceNumber(trip.price) : null;
}

function comparePrice(a: Trip, b: Trip, dir: 1 | -1): number {
  const pa = sortPrice(a);
  const pb = sortPrice(b);
  if (pa === null && pb === null) return 0;
  if (pa === null) return 1;
  if (pb === null) return -1;
  return (pa - pb) * dir;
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

        // 2. Trip Type filter — Open / Catalogue / Past (client 02/11 #16)
        const kind = tripKind(t);
        if (TYPE_FILTER_KIND[selectedType]) {
          if (kind !== TYPE_FILTER_KIND[selectedType]) return false;
        } else if (selectedType === "all" && !regionSlug && activeFilterCount === 0) {
          // By default (when no filters applied), hide past trips
          if (kind === "past") return false;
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
          return comparePrice(a, b, 1);
        }
        if (selectedOrder === "price-desc") {
          return comparePrice(a, b, -1);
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
    // Featured destinations first (Admin switch, client 23/11 §8.2) unless the
    // visitor picked a sort order.
    return groupTripsByRegion(filteredTrips, destinations, {
      featuredFirst: selectedOrder === "default",
    });
  }, [filteredTrips, destinations, selectedOrder]);

  const activeRegion = regions.find((r) => r.slug === regionSlug);
  const regionsToShow = activeRegion ? [activeRegion] : regions;
  const headingCount = filteredTrips.length;

  return (
    <PageFrame>
      {/* Destination searcher (client 02/11 #5) — first thing on the trips page:
          suggestions while typing, Enter jumps to the results. */}
      <TripSearchBox
        trips={allTrips}
        query={searchQuery}
        onQuery={setSearchQuery}
        summary={
          searchQuery.trim() !== ""
            ? search.matches.length > 0
              ? search.matches.length === 1
                ? tf("search.match", {
                    place: titleCase(search.place?.matchedName ?? searchQuery.trim()),
                  })
                : tf("search.matches", {
                    count: search.matches.length,
                    place: titleCase(search.place?.matchedName ?? searchQuery.trim()),
                  })
              : search.place
                ? tf("search.noTripYet", { place: titleCase(search.place.matchedName) })
                : tf("search.noMatch", { query: searchQuery.trim() })
            : ""
        }
      />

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
            <Breadcrumbs items={[{ name: t("nav.trips", "Trips") }]} className="mb-3" />
            <h1 className="text-3xl md:text-5xl font-bold uppercase leading-[0.95]">
              {activeRegion
                ? regionLabel(activeRegion)
                : t("pg.trips.heading", "Architecture trips")}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-xs md:text-sm font-extrabold tracking-[0.2em] uppercase text-[var(--ink)]">
              {headingCount} {unitWord(headingCount, "trip")}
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
              <span>{t("pg.trips.filters", "Filters")}</span>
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
                  {t("pg.trips.order", "Order")}
                </label>
                <select
                  value={selectedOrder}
                  onChange={(e) => setSelectedOrder(e.target.value)}
                  className="w-full bg-white border border-[var(--ink)] px-3 py-2 text-xs md:text-sm font-medium focus:outline-none focus:ring-1 focus:ring-[var(--ink)]"
                >
                  <option value="default">{t("pg.trips.orderDefault", "Default Order")}</option>
                  <option value="name-asc">{t("pg.trips.orderNameAsc", "Name (A-Z)")}</option>
                  <option value="name-desc">{t("pg.trips.orderNameDesc", "Name (Z-A)")}</option>
                  <option value="price-asc">
                    {t("pg.trips.orderPriceAsc", "Price (Low to High)")}
                  </option>
                  <option value="price-desc">
                    {t("pg.trips.orderPriceDesc", "Price (High to Low)")}
                  </option>
                </select>
              </div>

              {/* Filter 3: Trip Type */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--ink)]">
                  {t("pg.trips.tripType", "Trip Type")}
                </label>
                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="w-full bg-white border border-[var(--ink)] px-3 py-2 text-xs md:text-sm font-medium focus:outline-none focus:ring-1 focus:ring-[var(--ink)]"
                >
                  <option value="all">{t("pg.trips.allTypes", "All Types")}</option>
                  <option value="open">{tripKindLabel("open")}</option>
                  <option value="catalog">{tripKindLabel("catalogue")}</option>
                  <option value="completed">{tripKindLabel("past")}</option>
                </select>
              </div>

              {/* Filter 4: Continent */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--ink)]">
                  {t("pg.trips.continent", "Continent")}
                </label>
                <select
                  value={selectedContinent}
                  onChange={(e) => setSelectedContinent(e.target.value)}
                  className="w-full bg-white border border-[var(--ink)] px-3 py-2 text-xs md:text-sm font-medium focus:outline-none focus:ring-1 focus:ring-[var(--ink)]"
                >
                  <option value="all">{t("pg.trips.allContinents", "All Continents")}</option>
                  <option value="europe">{t("pg.trips.continentEurope", "Europe")}</option>
                  <option value="america">{t("pg.trips.continentAmerica", "America")}</option>
                  <option value="asia">{t("pg.trips.continentAsia", "Asia & Oceania")}</option>
                  <option value="africa">
                    {t("pg.trips.continentAfrica", "Africa & Middle East")}
                  </option>
                </select>
              </div>

              {/* Filter 5: Date */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--ink)]">
                  {t("pg.trips.date", "Date")}
                </label>
                <select
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full bg-white border border-[var(--ink)] px-3 py-2 text-xs md:text-sm font-medium focus:outline-none focus:ring-1 focus:ring-[var(--ink)]"
                >
                  <option value="all">{t("pg.trips.allDates", "All Dates")}</option>
                  {[0, 1].map((n) => {
                    const y = String(new Date().getFullYear() + n);
                    return (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    );
                  })}
                  <option value="spring">{t("pg.trips.spring", "Spring")}</option>
                  <option value="summer">{t("pg.trips.summer", "Summer")}</option>
                  <option value="autumn">{t("pg.trips.autumn", "Autumn")}</option>
                  <option value="winter">{t("pg.trips.winter", "Winter")}</option>
                </select>
              </div>
            </div>

            {activeFilterCount > 0 && (
              <div className="flex items-center justify-between pt-2 border-t border-[var(--ink)]/20">
                <span className="text-xs text-neutral-600 font-medium">
                  {tf("pg.trips.showing", { n: headingCount })}
                </span>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--coral-ink)] hover:underline"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t("pg.trips.clearFilters", "Clear Filters")}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Trips Display */}
        {filteredTrips.length === 0 && searchQuery.trim() !== "" && search.matches.length === 0 ? (
          <div className="border-b border-[var(--ink)]">
            <div className="px-6 md:px-10 py-8 md:py-10 bg-[var(--paper)]">
              <p className="text-xl md:text-3xl font-bold uppercase leading-tight tracking-tight max-w-3xl text-balance">
                {search.place
                  ? tf("search.noTripYet", { place: titleCase(search.place.matchedName) })
                  : tf("search.noMatch", { query: searchQuery.trim() })}
              </p>
              <p className="mt-3 text-sm md:text-base text-[var(--ink)]/80 max-w-3xl">
                {search.suggestionBasis === "country"
                  ? tf("search.sameCountry", { country: search.place?.country ?? "" })
                  : search.suggestionBasis === "region" && search.place
                    ? tf("search.sameRegion", { region: regionName(search.place.region) })
                    : t("search.featured")}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link to="/contact" hash="form" className="btn-coral btn-coral-hover">
                  {search.place
                    ? tf("search.customizeTo", { place: titleCase(search.place.matchedName) })
                    : t("cta.customizeTrip")}{" "}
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
              {t("pg.trips.noResults", "No trips found matching your selected filters")}
            </p>
            <button
              onClick={clearFilters}
              className="bg-[var(--ink)] text-white font-bold px-6 py-3 text-xs tracking-[0.2em] uppercase hover:bg-[var(--coral)] transition-colors"
            >
              {t("pg.trips.clearFilters", "Clear Filters")}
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
                        {regionLabel(region)}
                      </Link>
                    </h2>
                    <span className="shrink-0 text-[11px] tracking-[0.22em] uppercase border border-[var(--ink)] bg-[var(--paper)] px-3 py-1.5 font-bold">
                      {trips.length} {unitWord(trips.length, "trip")}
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
              {t("pg.trips.viewAllDestinations", "View all destinations")}
            </Link>
          </div>
        )}
      </section>
    </PageFrame>
  );
}

/** Search box with an accessible autocomplete list (ARIA combobox pattern). */
function TripSearchBox({
  trips,
  query,
  onQuery,
  summary,
}: {
  trips: Trip[];
  query: string;
  onQuery: (q: string) => void;
  summary: string;
}) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const items = useMemo(() => suggest(trips, query), [trips, query]);
  const showList = open && items.length > 0;

  const choose = (item: SearchSuggestion) => {
    setOpen(false);
    setActive(-1);
    if (item.type === "trip") {
      navigate({ to: "/trips/$slug", params: { slug: item.trip.slug } });
      return;
    }
    onQuery(item.isCity ? item.label.split(",")[0] : item.country);
    window.setTimeout(
      () => document.getElementById("destinations")?.scrollIntoView({ behavior: "smooth" }),
      50,
    );
  };

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (showList && active >= 0) {
          choose(items[active]);
          return;
        }
        setOpen(false);
        document.getElementById("destinations")?.scrollIntoView({ behavior: "smooth" });
      }}
      className="px-6 md:px-10 py-5 md:py-6 border-b border-[var(--ink)] bg-[var(--paleblue)]/40"
    >
      <label
        htmlFor="trip-search"
        className="block text-xs md:text-sm font-extrabold uppercase tracking-[0.16em] text-[var(--ink)] mb-2"
      >
        {t("search.label")}
      </label>
      <div className="relative max-w-3xl">
        <Search
          aria-hidden
          className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--ink)]/60 pointer-events-none"
        />
        <input
          ref={inputRef}
          id="trip-search"
          type="search"
          role="combobox"
          aria-expanded={showList}
          aria-controls="trip-search-list"
          aria-autocomplete="list"
          aria-activedescendant={showList && active >= 0 ? `trip-search-opt-${active}` : undefined}
          value={query}
          onChange={(e) => {
            onQuery(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (!items.length) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
              setActive((i) => (i + 1) % items.length);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((i) => (i <= 0 ? items.length - 1 : i - 1));
            } else if (e.key === "Escape") {
              setOpen(false);
              setActive(-1);
            }
          }}
          placeholder={t("search.placeholder")}
          autoComplete="off"
          className="w-full bg-white border-2 border-[var(--ink)] pl-11 pr-11 py-3.5 text-sm md:text-base font-medium focus:outline-none focus:ring-2 focus:ring-[var(--coral)]"
        />
        {query && (
          <button
            type="button"
            aria-label={t("search.clear")}
            onClick={() => {
              onQuery("");
              inputRef.current?.focus();
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[var(--ink)]/60 hover:text-[var(--ink)]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        {showList && (
          <ul
            id="trip-search-list"
            role="listbox"
            aria-label={t("search.suggestions")}
            className="absolute z-30 left-0 right-0 top-full mt-1 bg-[var(--paper)] border-2 border-[var(--ink)] shadow-[4px_4px_0_0_var(--ink)] max-h-[60vh] overflow-y-auto"
          >
            {items.map((item, i) => (
              <li
                key={item.type === "trip" ? `t-${item.trip.slug}` : `p-${item.label}`}
                id={`trip-search-opt-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(item);
                }}
                onMouseEnter={() => setActive(i)}
                className={`flex items-center justify-between gap-3 px-4 py-2.5 cursor-pointer border-b border-[var(--ink)]/15 last:border-b-0 ${
                  i === active ? "bg-[var(--paleblue)]" : ""
                }`}
              >
                {item.type === "place" ? (
                  <>
                    <span className="text-sm md:text-base font-bold">{item.label}</span>
                    <span className="shrink-0 text-[11px] font-mono font-bold uppercase tracking-[0.12em] text-[var(--ink)]/70">
                      {item.count > 0 ? `${item.count} ${t("search.trips")}` : t("search.places")}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="min-w-0 truncate text-sm md:text-base font-bold">
                      {item.trip.destination}
                    </span>
                    <span className="shrink-0 text-[11px] font-mono font-bold uppercase tracking-[0.12em] text-[var(--coral-ink)]">
                      {tripKindLabel(tripKind(item.trip))}
                    </span>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      {summary && (
        <p className="mt-2 text-xs md:text-sm font-bold uppercase tracking-[0.12em] text-[var(--ink)]/80">
          {summary}{" "}
          <a href="#destinations" className="underline underline-offset-4 whitespace-nowrap">
            {t("search.seeResults")} ↓
          </a>
        </p>
      )}
    </form>
  );
}
