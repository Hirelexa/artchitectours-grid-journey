import { useMemo, useState, useRef, useCallback } from "react";
import { frameStyle } from "@/lib/frame";
import { Link } from "@tanstack/react-router";
import { motion, AnimatePresence } from "motion/react";
import { Compass, ArrowRight, ZoomIn, ZoomOut, RotateCcw, Move } from "lucide-react";
import { WorldMap } from "@/components/ui/world-map";
import { useMapHighlight } from "./MapHighlightContext";
import { latLngToMapPercent, snapMapPercentToLandDot, type LatLng } from "@/lib/mapCoordinates";
import type { Trip } from "./TripCard";
import { getTripStatusLabel, isOnRequestPrice, isCatalogueTrip, isFullTrip } from "./TripCard";
import { isPastTrip } from "@/lib/tripTypes";
import { usePalette } from "@/lib/palette";
import { t, tf } from "@/lib/i18n";
import { responsiveImg, SIZES } from "@/lib/images";
import { CATALOG_TRIPS_BY_REGION } from "@/lib/api";

// Headings for the catalog list under the map, keyed by CATALOG_TRIPS_BY_REGION.region
// (site language, 06/12).
const CATALOG_REGION_KEYS: Record<string, string> = {
  "European Architecture": "hm.map.regionEurope",
  "Mediterranean-European Architecture": "hm.map.regionMediterranean",
  America: "hm.map.regionAmerica",
  "Asia and Oceania": "hm.map.regionAsia",
  "Africa and Middle East": "hm.map.regionAfrica",
};
const catalogRegionLabel = (region: string) =>
  CATALOG_REGION_KEYS[region] ? t(CATALOG_REGION_KEYS[region], region) : region;

// Texts the trip data carries in English (Make Your Own Trip pins built in
// lib/api: "Flexible Dates", "Choose your dates", "From €…"), shown in the site
// language. The data itself stays English: it is also used for logic.
function shownMonth(month?: string): string | undefined {
  return month === "Flexible Dates" ? t("hm.map.flexibleDates", "Flexible Dates") : month;
}
function shownDates(dates?: string): string | undefined {
  return dates === "Choose your dates" ? t("hm.map.chooseDates", "Choose your dates") : dates;
}
function shownPrice(price: string): string {
  const m = /^From (.+)$/.exec(price);
  return m ? tf("hm.map.fromPrice", { price: m[1] }) : price;
}
// Card banner / button texts of STATUS_CATEGORY_STYLES in the site language.
const cardBannerLabel = (category: MapTripStatusCategory) =>
  t(`hm.map.banner.${category}`, STATUS_CATEGORY_STYLES[category].cardBannerLabel);
const cardBtnLabel = (category: MapTripStatusCategory) =>
  t(`hm.map.button.${category}`, STATUS_CATEGORY_STYLES[category].cardBtnLabel);

export interface MapLabelsConfig {
  filterZoom?: string;
  all?: string;
  scheduleTrip?: string;
  finish?: string;
  otherTrips?: string;
  customizeBook?: string;
  europe?: string;
  americas?: string;
  asiaMe?: string;
  reset?: string;
  scheduleTripColor?: string;
  finishColor?: string;
  otherTripsColor?: string;
  customizeBookColor?: string;
}

export type MapTripStatusCategory = "open" | "completed" | "catalog" | "customize";

// A Make Your Own Trip pin, regardless of how its category ends up classified —
// its map link must always point at /make-your-own-trip/$slug, never /trips/$slug.
export function isMotMapTrip(trip: Pick<Trip, "slug">): boolean {
  const s = (trip.slug || "").toLowerCase();
  return s.startsWith("mot-") || s.startsWith("make-your-own-trip");
}

export function getTripStatusCategory(trip: Trip): MapTripStatusCategory {
  if (trip.mapCategoryOverride) return trip.mapCategoryOverride;
  // The client's trip types (T11/T16): the backend's tripType decides, so the
  // legend's "Past trips" count matches the homepage past shelf and the /trips
  // "Trip type" filter. Full / Sold out is availability — still an Open trip.
  if (trip.tripType === "past") return "completed";
  if (trip.tripType === "catalogue") return "catalog";
  if (trip.tripType === "open") return "open";

  const cta = (trip.bookingCtaLabel || "").toLowerCase();
  const status = (trip.status || "").toLowerCase();
  const slug = (trip.slug || "").toLowerCase();

  // 1. Customize & Book (Green)
  if (
    cta.includes("customize") ||
    status.includes("customize") ||
    slug.includes("make-your-own") ||
    slug.startsWith("mot")
  ) {
    return "customize";
  }

  // 2. Past (Grey) — no tripType (static fallback data): the shared Past rule.
  if (isPastTrip(trip)) return "completed";

  // 3. Open Trips (Orange) — if status is explicitly "open", show as open (orange dot)
  if (
    status === "open" ||
    status === "active" ||
    status === "upcoming" ||
    status === "full" ||
    status === "sold out"
  ) {
    return "open";
  }

  // 4. Catalog Trips (Blue)
  if (
    status === "dates on request" ||
    status === "catalog" ||
    status === "on request" ||
    (trip.dates && trip.dates.toLowerCase().includes("dates on request")) ||
    !trip.price ||
    trip.price.trim().toLowerCase() === "on request" ||
    isOnRequestPrice(trip.price)
  ) {
    return "catalog";
  }

  return "open";
}

// Map legend labels can be overridden in Admin → Content → Trips page. The old
// wording ("Schedule Trip", "Finished", …) is replaced by the client's tag
// names (Nov 2026) unless the admin has typed something else.
// Old legend wording (EN/ES/FR) is replaced by the client's trip types.
const LEGACY_TAG_LABELS =
  /^(schedule[d]? trips?|open trips?|finish(ed)?|past trips?|other trips?( \/ catalogue)?|viajes? programados?|programar viajes?|finalizados?|terminados?|otros viajes|voyages? programm[ée]s?|programmer (le|un) voyage|voyages? planifi[ée]s?|termin[ée]s?|autres voyages)$/i;
function tagLabel(cmsValue: string | undefined, fallback: string): string {
  const v = (cmsValue || "").trim();
  return !v || LEGACY_TAG_LABELS.test(v) ? fallback : v;
}

export const STATUS_CATEGORY_STYLES: Record<
  MapTripStatusCategory,
  {
    label: string;
    dotClass: string;
    ringClass: string;
    ringActiveClass: string;
    badgeTextClass: string;
    cardBannerBg: string;
    cardBannerLabel: string;
    cardBtnLabel: string;
  }
> = {
  open: {
    label: "Open Trips",
    dotClass: "bg-[var(--coral)]",
    ringClass: "bg-[var(--coral)]/25 group-hover:w-8 group-hover:h-8 group-hover:bg-[var(--coral)]/45",
    ringActiveClass: "w-10 h-10 bg-[var(--coral)]/45 animate-ping",
    badgeTextClass: "text-[var(--coral)]",
    cardBannerBg: "bg-[var(--coral)]",
    cardBannerLabel: "OPEN TRIP",
    cardBtnLabel: "BOOK TRIP",
  },
  completed: {
    label: "Past Trips",
    dotClass: "bg-[var(--tag-past)]",
    ringClass: "bg-[var(--tag-past)]/20 group-hover:w-7 group-hover:h-7 group-hover:bg-[var(--tag-past)]/35",
    ringActiveClass: "w-10 h-10 bg-[var(--tag-past)]/40 animate-ping",
    badgeTextClass: "text-[var(--tag-past)]",
    cardBannerBg: "bg-[var(--tag-past)]",
    cardBannerLabel: "PAST TRIP",
    cardBtnLabel: "VIEW TRIP",
  },
  catalog: {
    label: "Other Trips / Catalogue",
    dotClass: "bg-[var(--tag-catalogue)]",
    ringClass: "bg-[var(--tag-catalogue)]/25 group-hover:w-8 group-hover:h-8 group-hover:bg-[var(--tag-catalogue)]/45",
    ringActiveClass: "w-10 h-10 bg-[var(--tag-catalogue)]/45 animate-ping",
    badgeTextClass: "text-[var(--tag-catalogue)]",
    cardBannerBg: "bg-[var(--tag-catalogue)]",
    cardBannerLabel: "CATALOGUE",
    cardBtnLabel: "ENQUIRE",
  },
  customize: {
    label: "Customize & Book",
    dotClass: "bg-[var(--tag-customize)]",
    ringClass: "bg-[var(--tag-customize)]/25 group-hover:w-8 group-hover:h-8 group-hover:bg-[var(--tag-customize)]/45",
    ringActiveClass: "w-10 h-10 bg-[var(--tag-customize)]/45 animate-ping",
    badgeTextClass: "text-[var(--tag-customize)]",
    cardBannerBg: "bg-[var(--tag-customize)]",
    cardBannerLabel: "CUSTOMIZE & BOOK",
    cardBtnLabel: "CUSTOMIZE & BOOK",
  },
};

type TripWithCoords = Trip & {
  coords: LatLng;
  percent: { x: number; y: number };
  regionGroup: "europe" | "americas" | "asia-me" | "other";
  statusCategory: MapTripStatusCategory;
};

type FilterType =
  "all" | "open" | "completed" | "catalog" | "customize" | "europe" | "americas" | "asia-me";

// Which pin keeps the exact location when several trips share one spot.
const STATUS_PLACEMENT_ORDER: Record<MapTripStatusCategory, number> = {
  open: 0,
  customize: 1,
  catalog: 2,
  completed: 3,
};

// Distance between map percents, in y%-units: the map is 198 × 100, so one x% is 1.98× wider.
function mapPercentDistance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot((a.x - b.x) * 1.98, a.y - b.y);
}

// Positions for `count` pins sharing `base`: base itself, then the nearest land dots that are
// at least ~2 dots from every other pin. Unlike a fixed-radius fan, this keeps the pins in the
// same country (a ±1.6% fan put two Helsinki pins in Stockholm and St Petersburg).
function nearestFreeLandDots(base: { x: number; y: number }, count: number) {
  const MIN_GAP = 1.7;
  const candidates = new Map<string, { x: number; y: number }>();
  for (let i = -8; i <= 8; i++) {
    for (let j = -6; j <= 6; j++) {
      const dot = snapMapPercentToLandDot(base.x + i * 0.2525, base.y + j * 0.866);
      candidates.set(`${dot.x.toFixed(2)},${dot.y.toFixed(2)}`, dot);
    }
  }
  const byDistance = [...candidates.values()].sort(
    (a, b) => mapPercentDistance(a, base) - mapPercentDistance(b, base),
  );
  const spots = [base];
  for (const dot of byDistance) {
    if (spots.length >= count) break;
    if (spots.every((s) => mapPercentDistance(s, dot) >= MIN_GAP)) spots.push(dot);
  }
  // Very crowded spot: stack any remaining pins on the base rather than drop them.
  while (spots.length < count) spots.push(base);
  return spots;
}

/**
 * The trips that get a pin, with their legend category: every trip with a
 * location, minus a Make Your Own Trip that duplicates a standard trip's pin.
 * The legend counts (e.g. "Past trips (n)") count exactly these.
 */
export function mapPinTrips(trips: Trip[]): (Trip & { statusCategory: MapTripStatusCategory })[] {
  const cleanSlug = (t: Trip) => t.slug.toLowerCase().replace(/^(mot-|make-your-own-trip-)/, "");
  const withCategory = trips.map((t) => ({ ...t, statusCategory: getTripStatusCategory(t) }));
  // Prevent duplicate "customize" (green) pins from overlapping standard tour pins
  const standardSlugs = new Set(
    withCategory.filter((t) => t.statusCategory !== "customize").map(cleanSlug),
  );
  return withCategory.filter(
    (t) =>
      t.lat != null &&
      t.lng != null &&
      !(t.statusCategory === "customize" && standardSlugs.has(cleanSlug(t))),
  );
}

function categorizeRegion(trip: Trip): "europe" | "americas" | "asia-me" | "other" {
  const continent = (trip.continent ?? "").toLowerCase();
  if (continent.includes("europe")) return "europe";
  if (continent.includes("america")) return "americas";
  if (
    continent.includes("asia") ||
    continent.includes("middle east") ||
    continent.includes("africa") ||
    continent.includes("oceania")
  ) {
    return "asia-me";
  }
  return "other";
}

export function MapSection({
  trips,
  labels,
  topMarquee,
  topAnimation,
  topLink,
  bottomMarquee,
  bottomAnimation,
  bottomLink,
}: {
  trips: Trip[];
  labels?: MapLabelsConfig;
  topMarquee?: string;
  topAnimation?: string;
  topLink?: string;
  bottomMarquee?: string;
  bottomAnimation?: string;
  bottomLink?: string;
}) {
  const { hovered, setHovered } = useMapHighlight();
  const [selectedFilter, setSelectedFilter] = useState<FilterType>("all");

  // Admin-set map colours only apply to the classic palette; the softer
  // palettes (client comments 27/10 #2.1) use their own tokens.
  const palette = usePalette();
  const cmsColors = palette === "classic";
  const openColor = (cmsColors && labels?.scheduleTripColor) || "var(--tag-open)";
  const completedColor = (cmsColors && labels?.finishColor) || "var(--tag-past)";
  const catalogColor = (cmsColors && labels?.otherTripsColor) || "var(--tag-catalogue)";
  const customizeColor = (cmsColors && labels?.customizeBookColor) || "var(--tag-customize)";

  const categoryColors: Record<MapTripStatusCategory, string> = {
    open: openColor,
    completed: completedColor,
    catalog: catalogColor,
    customize: customizeColor,
  };

  // Zoom & Pan state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const hasDraggedRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const isTopDisabled =
    topMarquee === "" || topMarquee === "disabled" || topAnimation === "disabled";
  const isTopPaused = topAnimation === "paused";
  const effectiveTop = (!isTopDisabled && (topMarquee || t("marquee.map"))) || null;

  const isBottomDisabled =
    bottomMarquee === "" || bottomMarquee === "disabled" || bottomAnimation === "disabled";
  const isBottomPaused = bottomAnimation === "paused";
  const effectiveBottom = (!isBottomDisabled && (bottomMarquee || t("marquee.mapFoot"))) || null;

  const plottedTrips = useMemo<TripWithCoords[]>(() => {
    const withPercent = mapPinTrips(trips).map((t) => {
      const coords: LatLng = { lat: t.lat as number, lng: t.lng as number };
      const percent = latLngToMapPercent(coords.lat, coords.lng);
      const regionGroup = categorizeRegion(t);
      return {
        ...t,
        coords,
        percent,
        regionGroup,
      };
    });

    const groups = new Map<string, TripWithCoords[]>();
    for (const t of withPercent) {
      const key = `${t.percent.x.toFixed(2)},${t.percent.y.toFixed(2)}`;
      const group = groups.get(key);
      if (group) group.push(t);
      else groups.set(key, [t]);
    }
    for (const group of groups.values()) {
      if (group.length < 2) continue;
      // Open trips keep the exact spot; the rest take the nearest free land dots.
      group.sort(
        (a, b) =>
          STATUS_PLACEMENT_ORDER[a.statusCategory] - STATUS_PLACEMENT_ORDER[b.statusCategory],
      );
      const spots = nearestFreeLandDots(group[0].percent, group.length);
      group.forEach((t, i) => {
        t.percent = spots[i];
      });
    }
    return withPercent;
  }, [trips]);

  // Counts for filter tabs
  const openCount = useMemo(
    () => plottedTrips.filter((t) => t.statusCategory === "open").length,
    [plottedTrips],
  );
  const completedCount = useMemo(
    () => plottedTrips.filter((t) => t.statusCategory === "completed").length,
    [plottedTrips],
  );
  const catalogCount = useMemo(
    () => plottedTrips.filter((t) => t.statusCategory === "catalog").length,
    [plottedTrips],
  );
  const customizeCount = useMemo(
    () => plottedTrips.filter((t) => t.statusCategory === "customize").length,
    [plottedTrips],
  );
  const europeCount = useMemo(
    () => plottedTrips.filter((t) => t.regionGroup === "europe").length,
    [plottedTrips],
  );
  const americasCount = useMemo(
    () => plottedTrips.filter((t) => t.regionGroup === "americas").length,
    [plottedTrips],
  );
  const asiaCount = useMemo(
    () => plottedTrips.filter((t) => t.regionGroup === "asia-me").length,
    [plottedTrips],
  );

  const isTripMatching = (t: TripWithCoords) => {
    if (selectedFilter === "all") return true;
    if (selectedFilter === "open") return t.statusCategory === "open";
    if (selectedFilter === "completed") return t.statusCategory === "completed";
    if (selectedFilter === "catalog") return t.statusCategory === "catalog";
    if (selectedFilter === "customize") return t.statusCategory === "customize";
    if (selectedFilter === "europe") return t.regionGroup === "europe";
    if (selectedFilter === "americas") return t.regionGroup === "americas";
    if (selectedFilter === "asia-me") return t.regionGroup === "asia-me";
    return true;
  };

  // Trips outside the selected filter are disabled: no preview card, no link.
  const active = hovered ? plottedTrips.find((t) => t.slug === hovered && isTripMatching(t)) : null;

  // Catalog trips grouped by region (in CATALOG_TRIPS_BY_REGION order) for the list under the map.
  const catalogByRegion = useMemo(() => {
    const bySlug = new Map(
      plottedTrips.filter((t) => t.statusCategory === "catalog").map((t) => [t.slug, t]),
    );
    const groups = CATALOG_TRIPS_BY_REGION.map((g) => ({
      region: catalogRegionLabel(g.region),
      trips: g.slugs.flatMap((s) => {
        const t = bySlug.get(s);
        if (t) bySlug.delete(s);
        return t ? [t] : [];
      }),
    }));
    // Any other catalog-classified trip (e.g. "dates on request") still gets listed.
    if (bySlug.size)
      groups.push({ region: t("hm.map.regionOther", "Other"), trips: [...bySlug.values()] });
    return groups.filter((g) => g.trips.length > 0);
  }, [plottedTrips]);

  const clampPan = useCallback((x: number, y: number, currentZoom: number) => {
    if (currentZoom <= 1) return { x: 0, y: 0 };
    const maxX = (currentZoom - 1) * 380;
    const maxY = (currentZoom - 1) * 220;
    return {
      x: Math.min(maxX, Math.max(-maxX, x)),
      y: Math.min(maxY, Math.max(-maxY, y)),
    };
  }, []);

  const handleZoomIn = () => {
    setZoom((prev) => {
      const next = Math.min(4, +(prev + 0.5).toFixed(1));
      setPan((currentPan) => clampPan(currentPan.x, currentPan.y, next));
      return next;
    });
  };

  const handleZoomOut = () => {
    setZoom((prev) => {
      const next = Math.max(1, +(prev - 0.5).toFixed(1));
      if (next === 1) {
        setPan({ x: 0, y: 0 });
      } else {
        setPan((currentPan) => clampPan(currentPan.x, currentPan.y, next));
      }
      return next;
    });
  };

  const handleResetZoom = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setSelectedFilter("all");
  };

  const handleFilterClick = (filter: FilterType) => {
    setSelectedFilter(filter);
    if (filter === "all") {
      setZoom(1);
      setPan({ x: 0, y: 0 });
    } else if (
      filter === "open" ||
      filter === "completed" ||
      filter === "catalog" ||
      filter === "customize"
    ) {
      setZoom(1.2);
    } else if (filter === "europe") {
      setZoom(1.8);
      setPan({ x: -50, y: 90 });
    } else if (filter === "americas") {
      setZoom(1.65);
      setPan({ x: 190, y: 30 });
    } else if (filter === "asia-me") {
      setZoom(1.7);
      setPan({ x: -210, y: 45 });
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest("a, button, [role='button']")) return;
    setIsDragging(true);
    hasDraggedRef.current = false;
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const deltaX = e.clientX - dragStartRef.current.x;
    const deltaY = e.clientY - dragStartRef.current.y;
    if (Math.abs(deltaX) > 4 || Math.abs(deltaY) > 4) {
      hasDraggedRef.current = true;
    }
    const rawX = dragStartRef.current.panX + deltaX;
    const rawY = dragStartRef.current.panY + deltaY;
    setPan(clampPan(rawX, rawY, zoom));
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      setIsDragging(true);
      hasDraggedRef.current = false;
      dragStartRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        panX: pan.x,
        panY: pan.y,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!isDragging || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const deltaX = touch.clientX - dragStartRef.current.x;
    const deltaY = touch.clientY - dragStartRef.current.y;
    if (Math.abs(deltaX) > 4 || Math.abs(deltaY) > 4) {
      hasDraggedRef.current = true;
    }
    const rawX = dragStartRef.current.panX + deltaX;
    const rawY = dragStartRef.current.panY + deltaY;
    setPan(clampPan(rawX, rawY, zoom));
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("a, button, [role='button']")) return;
    if (zoom < 3) {
      setZoom((z) => Math.min(3.5, +(z + 0.8).toFixed(1)));
    } else {
      setZoom(1);
      setPan({ x: 0, y: 0 });
    }
  };

  const pinScaleFactor = 1 / Math.pow(zoom, 0.45);

  return (
    <section className="border-t border-[var(--ink)] bg-[var(--paper)]">
      {/* Top marquee header */}
      {effectiveTop &&
        (topLink ? (
          <a href={topLink} className="block no-underline">
            <div className="bg-[var(--paper)] text-[var(--ink)] border-b border-[var(--ink)] h-[48px] md:h-[56px] flex items-center overflow-hidden cursor-pointer hover:opacity-95">
              <div
                className="marquee-track pl-3 md:pl-4 uppercase font-extrabold text-[15px] md:text-[21px] tracking-[-0.02em] leading-none"
                style={
                  isTopPaused ? { animation: "none", animationPlayState: "paused" } : undefined
                }
              >
                <span>{effectiveTop} · </span>
                <span aria-hidden>{effectiveTop} · </span>
              </div>
            </div>
          </a>
        ) : (
          <div className="bg-[var(--paper)] text-[var(--ink)] border-b border-[var(--ink)] h-[48px] md:h-[56px] flex items-center overflow-hidden">
            <div
              className="marquee-track pl-3 md:pl-4 uppercase font-extrabold text-[15px] md:text-[21px] tracking-[-0.02em] leading-none"
              style={isTopPaused ? { animation: "none", animationPlayState: "paused" } : undefined}
            >
              <span>{effectiveTop} · </span>
              <span aria-hidden>{effectiveTop} · </span>
            </div>
          </div>
        ))}

      {/* Interactive Toolbar for exploration, status filtering & Region Zooming */}
      <div className="border-b border-[var(--ink)] bg-[var(--paper)] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs md:text-sm">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-extrabold uppercase tracking-wider text-xs md:text-[13px] text-[var(--ink)] mr-1 flex items-center gap-1.5">
            <Compass className="w-4 h-4 text-[var(--coral)]" />
            <span>{labels?.filterZoom || t("hm.map.filterZoom", "Filter / Zoom:")}</span>
          </span>

          <button
            onClick={() => handleFilterClick("all")}
            className={`px-3 py-1.5 text-xs md:text-[13px] font-extrabold uppercase tracking-wider transition-all border rounded-sm ${
              selectedFilter === "all"
                ? "bg-[var(--ink)] text-white border-[var(--ink)] shadow-sm"
                : "bg-white text-[var(--ink)] border-[var(--ink)]/30 hover:border-[var(--ink)]"
            }`}
          >
            {labels?.all || t("hm.map.all", "All")} ({plottedTrips.length})
          </button>

          <button
            onClick={() => handleFilterClick("open")}
            style={
              selectedFilter === "open"
                ? { backgroundColor: openColor, borderColor: openColor, color: "#ffffff" }
                : { backgroundColor: "#ffffff", borderColor: `${openColor}80`, color: openColor }
            }
            className="px-3 py-1.5 text-xs md:text-[13px] font-extrabold uppercase tracking-wider transition-all border rounded-sm flex items-center gap-1.5 shadow-sm"
          >
            <span
              className="w-2.5 h-2.5 rounded-full animate-pulse"
              style={{ backgroundColor: openColor }}
            />
            {tagLabel(labels?.scheduleTrip, t("map.open"))} ({openCount})
          </button>

          <button
            onClick={() => handleFilterClick("completed")}
            style={
              selectedFilter === "completed"
                ? { backgroundColor: completedColor, borderColor: completedColor, color: "#ffffff" }
                : {
                    backgroundColor: "#ffffff",
                    borderColor: `${completedColor}80`,
                    color: completedColor,
                  }
            }
            className="px-3 py-1.5 text-xs md:text-[13px] font-extrabold uppercase tracking-wider transition-all border rounded-sm flex items-center gap-1.5 shadow-sm"
          >
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: completedColor }}
            />
            {tagLabel(labels?.finish, t("map.past"))} ({completedCount})
          </button>

          <button
            onClick={() => handleFilterClick("catalog")}
            style={
              selectedFilter === "catalog"
                ? { backgroundColor: catalogColor, borderColor: catalogColor, color: "#ffffff" }
                : {
                    backgroundColor: "#ffffff",
                    borderColor: `${catalogColor}80`,
                    color: catalogColor,
                  }
            }
            className="px-3 py-1.5 text-xs md:text-[13px] font-extrabold uppercase tracking-wider transition-all border rounded-sm flex items-center gap-1.5 shadow-sm"
          >
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: catalogColor }} />
            {tagLabel(labels?.otherTrips, t("map.catalogue"))} ({catalogCount})
          </button>

          <button
            onClick={() => handleFilterClick("customize")}
            style={
              selectedFilter === "customize"
                ? { backgroundColor: customizeColor, borderColor: customizeColor, color: "#ffffff" }
                : {
                    backgroundColor: "#ffffff",
                    borderColor: `${customizeColor}80`,
                    color: customizeColor,
                  }
            }
            className="px-3 py-1.5 text-xs md:text-[13px] font-extrabold uppercase tracking-wider transition-all border rounded-sm flex items-center gap-1.5 shadow-sm"
          >
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: customizeColor }}
            />
            {labels?.customizeBook || t("map.customize")} ({customizeCount})
          </button>

          <div className="h-5 w-[1px] bg-[var(--ink)]/20 mx-1 hidden md:block" />

          <button
            onClick={() => handleFilterClick("europe")}
            className={`px-3 py-1.5 text-xs md:text-[13px] font-extrabold uppercase tracking-wider transition-all border rounded-sm ${
              selectedFilter === "europe"
                ? "bg-[var(--ink)] text-white border-[var(--ink)] shadow-sm"
                : "bg-white text-[var(--ink)] border-[var(--ink)]/30 hover:border-[var(--ink)]"
            }`}
          >
            {t("hm.map.europe", "Europe")} ({europeCount})
          </button>

          <button
            onClick={() => handleFilterClick("americas")}
            className={`px-3 py-1.5 text-xs md:text-[13px] font-extrabold uppercase tracking-wider transition-all border rounded-sm ${
              selectedFilter === "americas"
                ? "bg-[var(--ink)] text-white border-[var(--ink)] shadow-sm"
                : "bg-white text-[var(--ink)] border-[var(--ink)]/30 hover:border-[var(--ink)]"
            }`}
          >
            {t("hm.map.americas", "Americas")} ({americasCount})
          </button>

          <button
            onClick={() => handleFilterClick("asia-me")}
            className={`px-3 py-1.5 text-xs md:text-[13px] font-extrabold uppercase tracking-wider transition-all border rounded-sm ${
              selectedFilter === "asia-me"
                ? "bg-[var(--ink)] text-white border-[var(--ink)] shadow-sm"
                : "bg-white text-[var(--ink)] border-[var(--ink)]/30 hover:border-[var(--ink)]"
            }`}
          >
            {t("hm.map.asiaMe", "Asia & ME")} ({asiaCount})
          </button>
        </div>
      </div>

      {/* World Map interactive zoomable viewport container */}
      <div
        ref={containerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleMouseUp}
        onDoubleClick={handleDoubleClick}
        className={`relative w-full border-b border-[var(--ink)] bg-[#faf8f5] overflow-hidden select-none ${
          zoom > 1 ? (isDragging ? "cursor-grabbing" : "cursor-grab") : "cursor-default"
        }`}
      >
        {/* Transformable Canvas Layer for Zoom & Pan */}
        <div
          style={{
            transform: `scale(${zoom}) translate(${pan.x / zoom}px, ${pan.y / zoom}px)`,
            transformOrigin: "center center",
            transition: isDragging ? "none" : "transform 0.35s cubic-bezier(0.16, 1, 0.3, 1)",
          }}
          className="w-full relative will-change-transform"
        >
          <WorldMap
            dots={[]}
            dotColor="#1f1f23"
            dotRadius={0.34}
            lineColor="#f05d3b"
            className="border-none pointer-events-none"
          >
            {/* Overlay all status-colored trip pins */}
            <div className="absolute inset-0 pointer-events-auto">
              {plottedTrips.map((trip) => {
                const isMatch = isTripMatching(trip);
                const isActive = hovered === trip.slug;
                const style = STATUS_CATEGORY_STYLES[trip.statusCategory];
                const pinColor = categoryColors[trip.statusCategory] || openColor;

                return (
                  <div
                    key={trip.slug}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 transition-opacity duration-300 ${
                      isMatch ? "opacity-100 z-20" : "opacity-30 z-10 pointer-events-none"
                    } ${isActive ? "z-40" : ""}`}
                    style={{
                      left: `${trip.percent.x}%`,
                      top: `${trip.percent.y}%`,
                    }}
                  >
                    <div
                      style={{
                        transform: `scale(${pinScaleFactor})`,
                        transformOrigin: "center center",
                        transition: isDragging ? "none" : "transform 0.3s ease-out",
                      }}
                    >
                      {/* Clicking the pin navigates directly to the trip or customizer page */}
                      {trip.statusCategory === "customize" || isMotMapTrip(trip) ? (
                        <Link
                          to="/make-your-own-trip/$slug"
                          params={{
                            slug: trip.slug
                              .replace(/^mot-/, "")
                              .replace(/^make-your-own-trip\//, ""),
                          }}
                          tabIndex={isMatch ? undefined : -1}
                          aria-disabled={!isMatch || undefined}
                          onClick={(e) => {
                            if (!isMatch || hasDraggedRef.current) {
                              e.preventDefault();
                              e.stopPropagation();
                            }
                          }}
                          onMouseEnter={() => setHovered(trip.slug)}
                          onMouseLeave={() => setHovered(null)}
                          onFocus={() => setHovered(trip.slug)}
                          onBlur={() => setHovered(null)}
                          aria-label={tf("hm.map.pinMotAria", {
                            name: trip.destination,
                            status: getTripStatusLabel(trip),
                          })}
                          title={tf("hm.map.pinMotTitle", { name: trip.destination })}
                          className="group relative flex items-center justify-center cursor-pointer outline-none p-3 select-none"
                        >
                          {/* Animated Pulsing Radar Rings */}
                          <span
                            className={`absolute rounded-full transition-all duration-300 pointer-events-none ${
                              isActive
                                ? "w-10 h-10 animate-ping"
                                : "w-6 h-6 group-hover:w-8 group-hover:h-8"
                            }`}
                            style={{
                              backgroundColor: pinColor,
                              opacity: isActive ? 0.45 : 0.25,
                            }}
                          />

                          {/* Central Status Pin Dot */}
                          <span
                            className={`relative rounded-full transition-all duration-200 block shadow-md ${
                              isActive
                                ? "w-4.5 h-4.5 ring-3 ring-[var(--ink)] scale-125 z-30"
                                : "w-3.5 h-3.5 group-hover:scale-125 ring-2 ring-white"
                            }`}
                            style={{ backgroundColor: pinColor }}
                          />

                          {/* Quick destination badge on hover or active */}
                          <span
                            className={`absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 bg-[var(--ink)] text-white text-[10px] font-extrabold uppercase tracking-wider rounded shadow-md pointer-events-none transition-all duration-150 z-30 flex items-center gap-1 ${
                              // The hover preview card already names the trip; the
                              // badge only labels pins that have no card (filtered
                              // out), so the two never overlap (client 27/10 #2.1).
                              isMatch
                                ? "hidden"
                                : "opacity-0 group-hover:opacity-100 group-hover:scale-100 scale-95"
                            }`}
                          >
                            <span>{trip.destination}</span>
                            <span style={{ color: pinColor }} className="text-[9px]">
                              →
                            </span>
                          </span>
                        </Link>
                      ) : (
                        <Link
                          to="/trips/$slug"
                          params={{ slug: trip.slug }}
                          tabIndex={isMatch ? undefined : -1}
                          aria-disabled={!isMatch || undefined}
                          onClick={(e) => {
                            if (!isMatch || hasDraggedRef.current) {
                              e.preventDefault();
                              e.stopPropagation();
                            }
                          }}
                          onMouseEnter={() => setHovered(trip.slug)}
                          onMouseLeave={() => setHovered(null)}
                          onFocus={() => setHovered(trip.slug)}
                          onBlur={() => setHovered(null)}
                          aria-label={tf("hm.map.pinAria", {
                            name: trip.destination,
                            status: getTripStatusLabel(trip),
                            month: String(shownMonth(trip.month)),
                          })}
                          title={tf("hm.map.pinTitle", { name: trip.destination })}
                          className="group relative flex items-center justify-center cursor-pointer outline-none p-3 select-none"
                        >
                          {/* Animated Pulsing Radar Rings */}
                          <span
                            className={`absolute rounded-full transition-all duration-300 pointer-events-none ${
                              isActive
                                ? "w-10 h-10 animate-ping"
                                : "w-6 h-6 group-hover:w-8 group-hover:h-8"
                            }`}
                            style={{
                              backgroundColor: pinColor,
                              opacity: isActive ? 0.45 : 0.25,
                            }}
                          />

                          {/* Central Status Pin Dot */}
                          <span
                            className={`relative rounded-full transition-all duration-200 block shadow-md ${
                              isActive
                                ? "w-4.5 h-4.5 ring-3 ring-[var(--ink)] scale-125 z-30"
                                : "w-3.5 h-3.5 group-hover:scale-125 ring-2 ring-white"
                            }`}
                            style={{ backgroundColor: pinColor }}
                          />

                          {/* Quick destination badge on hover or active */}
                          <span
                            className={`absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 bg-[var(--ink)] text-white text-[10px] font-extrabold uppercase tracking-wider rounded shadow-md pointer-events-none transition-all duration-150 z-30 flex items-center gap-1 ${
                              // The hover preview card already names the trip; the
                              // badge only labels pins that have no card (filtered
                              // out), so the two never overlap (client 27/10 #2.1).
                              isMatch
                                ? "hidden"
                                : "opacity-0 group-hover:opacity-100 group-hover:scale-100 scale-95"
                            }`}
                          >
                            <span>{trip.destination}</span>
                            <span style={{ color: pinColor }} className="text-[9px]">
                              →
                            </span>
                          </span>
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </WorldMap>
        </div>

        {/* Hover Preview Card (Rendered at root container level for fixed crisp size) */}
        <AnimatePresence>
          {active &&
            (() => {
              const style = STATUS_CATEGORY_STYLES[active.statusCategory];
              const isCompleted = active.statusCategory === "completed";

              const width = containerRef.current?.clientWidth || 800;
              const height = containerRef.current?.clientHeight || 500;
              const pinX = (active.percent.x / 100) * width;
              const pinY = (active.percent.y / 100) * height;
              const centerX = width / 2;
              const centerY = height / 2;
              const screenX = centerX + (pinX - centerX) * zoom + pan.x;
              const screenY = centerY + (pinY - centerY) * zoom + pan.y;

              const cardWidth = 270;
              const cardHeight = 310;
              let left = screenX + 16;
              if (left + cardWidth > width - 16) {
                left = screenX - cardWidth - 16;
              }
              left = Math.max(16, Math.min(left, width - cardWidth - 16));
              let top = screenY - 60;
              if (top + cardHeight > height - 16) {
                top = height - cardHeight - 16;
              }
              top = Math.max(16, top);

              return (
                <motion.div
                  key={active.slug}
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.96 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  className="absolute z-50 w-64 sm:w-72 border border-[var(--ink)] bg-[var(--paper)] shadow-[8px_8px_0_0_var(--ink)] pointer-events-auto cursor-pointer"
                  style={{
                    left: `${left}px`,
                    top: `${top}px`,
                  }}
                  onMouseEnter={() => setHovered(active.slug)}
                  onMouseLeave={() => setHovered(null)}
                >
                  {active.statusCategory === "customize" || isMotMapTrip(active) ? (
                    <Link
                      to="/make-your-own-trip/$slug"
                      params={{
                        slug: active.slug.replace(/^mot-/, "").replace(/^make-your-own-trip\//, ""),
                      }}
                      className="block group outline-none"
                    >
                      <div
                        className="flex items-center justify-between px-3 py-1.5 text-[10px] tracking-[0.22em] uppercase font-extrabold text-white"
                        style={{
                          backgroundColor: categoryColors[active.statusCategory] || openColor,
                        }}
                      >
                        <span>{cardBannerLabel(active.statusCategory)}</span>
                        <div className="flex items-center gap-1">
                          <span>{shownMonth(active.month)}</span>
                          <ArrowRight className="w-3 h-3 ml-1 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </div>

                      <div className="aspect-[16/10] overflow-hidden border-b border-[var(--ink)] bg-neutral-100 relative">
                        <img
                          src={active.image}
                          alt={active.destination}
                          width={400}
                          height={250}
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src =
                              "https://images.unsplash.com/photo-1580655653885-65763b2597d0?auto=format&fit=crop&w=1200&q=80";
                          }}
                          className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                            isCompleted ? "grayscale filter contrast-125" : ""
                          }`}
                          style={frameStyle(active.heroImageFrame)}
                        />
                        {isCompleted && (
                          <span className="absolute top-2 left-2 z-20 bg-black text-white text-[10px] font-extrabold uppercase px-2 py-0.5 tracking-wider shadow-md">
                            {t("hm.map.banner.completed", "PAST TRIP")}
                          </span>
                        )}
                      </div>

                      <div className="p-3 bg-[var(--paper)]">
                        <div className="text-[13px] sm:text-sm uppercase font-extrabold tracking-[0.04em] text-[var(--ink)] leading-snug group-hover:text-[var(--coral)] transition-colors">
                          {active.destination}
                        </div>
                        <div className="text-[10px] tracking-[0.18em] uppercase text-[var(--muted-foreground)] mt-1 font-bold">
                          {shownDates(active.dates)}
                        </div>

                        <div className="mt-2.5 pt-2 border-t border-[var(--ink)]/15 flex items-center justify-between">
                          {active.price && active.price !== "On request" ? (
                            <div className="text-[11px] font-extrabold text-[var(--coral)]">
                              <span>
                                {t("hm.map.price", "PRICE:")} {shownPrice(active.price)}
                              </span>
                            </div>
                          ) : (
                            <div className="text-[10px] font-bold uppercase text-[var(--muted-foreground)]">
                              {t("label.priceOnRequest")}
                            </div>
                          )}

                          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[var(--ink)] text-white text-[10px] font-extrabold uppercase tracking-wider group-hover:bg-[var(--coral)] transition-colors shadow-sm">
                            <span>{cardBtnLabel(active.statusCategory)}</span>
                            <ArrowRight className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  ) : (
                    <Link
                      to="/trips/$slug"
                      params={{ slug: active.slug }}
                      className="block group outline-none"
                    >
                      <div
                        className="flex items-center justify-between px-3 py-1.5 text-[10px] tracking-[0.22em] uppercase font-extrabold text-white"
                        style={{
                          backgroundColor: categoryColors[active.statusCategory] || openColor,
                        }}
                      >
                        <span>{cardBannerLabel(active.statusCategory)}</span>
                        <div className="flex items-center gap-1">
                          <span>{shownMonth(active.month)}</span>
                          <ArrowRight className="w-3 h-3 ml-1 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </div>

                      <div className="aspect-[16/10] overflow-hidden border-b border-[var(--ink)] bg-neutral-100 relative">
                        <img
                          {...responsiveImg(active.image, "320px", 480)}
                          alt={active.destination}
                          width={400}
                          height={250}
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src =
                              "https://images.unsplash.com/photo-1580655653885-65763b2597d0?auto=format&fit=crop&w=1200&q=80";
                          }}
                          className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                            isCompleted ? "grayscale filter contrast-125" : ""
                          }`}
                          style={frameStyle(active.heroImageFrame)}
                        />
                        {isCompleted && (
                          <span className="absolute top-2 left-2 z-20 bg-black text-white text-[10px] font-extrabold uppercase px-2 py-0.5 tracking-wider shadow-md">
                            {t("hm.map.banner.completed", "PAST TRIP")}
                          </span>
                        )}
                        {/* A Full trip is still an Open trip, with its Full marker. */}
                        {active.statusCategory === "open" && isFullTrip(active) && (
                          <span className="absolute top-2 left-2 z-20 bg-amber-700 text-white text-[10px] font-extrabold uppercase px-2 py-0.5 tracking-wider shadow-md">
                            {t("tag.full")}
                          </span>
                        )}
                      </div>

                      <div className="p-3 bg-[var(--paper)]">
                        <div className="text-[13px] sm:text-sm uppercase font-extrabold tracking-[0.04em] text-[var(--ink)] leading-snug group-hover:text-[var(--coral-ink)] transition-colors">
                          {active.destination}
                        </div>
                        <div className="text-[10px] tracking-[0.18em] uppercase text-[var(--muted-foreground)] mt-1 font-bold">
                          {shownDates(active.dates)}
                        </div>

                        <div className="mt-2.5 pt-2 border-t border-[var(--ink)]/15 flex items-center justify-between">
                          {/* Catalogue trips: no price line at all (#1.3). */}
                          {isCatalogueTrip(active) ? (
                            <span />
                          ) : active.price && active.price !== "On request" ? (
                            <div className="text-[11px] font-extrabold text-[var(--coral-ink)]">
                              <span>
                                {t("hm.map.price", "PRICE:")} {shownPrice(active.price)}
                              </span>
                            </div>
                          ) : (
                            <div className="text-[10px] font-bold uppercase text-[var(--muted-foreground)]">
                              {t("label.priceOnRequest")}
                            </div>
                          )}

                          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[var(--ink)] text-white text-[10px] font-extrabold uppercase tracking-wider group-hover:bg-[var(--coral)] transition-colors shadow-sm">
                            <span>{cardBtnLabel(active.statusCategory)}</span>
                            <ArrowRight className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  )}
                </motion.div>
              );
            })()}
        </AnimatePresence>

        {/* Floating Zoom & Pan Controls Widget */}
        <div className="absolute bottom-3 right-3 flex items-center gap-1.5 z-30 bg-white/95 backdrop-blur-sm border border-[var(--ink)] p-1 shadow-[3px_3px_0_0_var(--ink)]">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= 1}
            title={t("hm.map.zoomOut", "Zoom Out")}
            className="p-1.5 text-[var(--ink)] hover:bg-[var(--paper)] active:bg-neutral-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          <span className="text-[10px] font-extrabold px-1.5 text-[var(--ink)] min-w-[38px] text-center select-none font-mono">
            {Math.round(zoom * 100)}%
          </span>

          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= 4}
            title={t("hm.map.zoomIn", "Zoom In")}
            className="p-1.5 text-[var(--ink)] hover:bg-[var(--paper)] active:bg-neutral-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          {zoom > 1 && (
            <button
              type="button"
              onClick={handleResetZoom}
              title={t("hm.map.resetView", "Reset View (100%)")}
              className="p-1.5 text-[var(--coral-ink)] hover:bg-[var(--coral)]/10 active:bg-[var(--coral)]/20 transition-colors ml-0.5 border-l border-[var(--ink)]/20 pl-2"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Dynamic Pan Navigation Hint when Zoomed */}
        {zoom > 1 && (
          <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm border border-[var(--ink)] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)] flex items-center gap-1.5 pointer-events-none select-none z-30">
            <Move className="w-3 h-3 text-[var(--coral-ink)] animate-pulse" />
            <span>{t("hm.map.dragHint", "Click & Drag to Pan Map")}</span>
          </div>
        )}
      </div>

      {/* Catalog Trips by region — shown while the Catalog Trips filter is active */}
      {selectedFilter === "catalog" && catalogByRegion.length > 0 && (
        <div className="border-b border-[var(--ink)] bg-white px-4 md:px-8 py-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
          {catalogByRegion.map((group) => (
            <div key={group.region}>
              <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600 border-b border-blue-600/30 pb-1.5 mb-2">
                {group.region} ({group.trips.length})
              </h3>
              <ul className="space-y-1">
                {group.trips.map((trip) => (
                  <li key={trip.slug}>
                    <Link
                      to="/trips/$slug"
                      params={{ slug: trip.slug }}
                      onMouseEnter={() => setHovered(trip.slug)}
                      onMouseLeave={() => setHovered(null)}
                      onFocus={() => setHovered(trip.slug)}
                      onBlur={() => setHovered(null)}
                      className="flex items-start gap-2 text-sm text-[var(--ink)] hover:text-blue-600 hover:underline underline-offset-2"
                    >
                      <span
                        className="mt-1.5 w-2 h-2 rounded-full bg-blue-600 shrink-0"
                        aria-hidden
                      />
                      <span>{trip.destination}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {/* Bottom marquee footer */}
      {effectiveBottom &&
        (bottomLink ? (
          <a href={bottomLink} className="block no-underline">
            <div className="bg-[var(--paper)] text-[var(--ink)] h-[48px] md:h-[56px] flex items-center overflow-hidden cursor-pointer hover:opacity-95">
              <div
                className="marquee-track pl-3 md:pl-4 uppercase font-extrabold text-[15px] md:text-[21px] tracking-[-0.02em] leading-none"
                style={
                  isBottomPaused ? { animation: "none", animationPlayState: "paused" } : undefined
                }
              >
                <span>{effectiveBottom} </span>
                <span aria-hidden>{effectiveBottom} </span>
              </div>
            </div>
          </a>
        ) : (
          <div className="bg-[var(--paper)] text-[var(--ink)] h-[48px] md:h-[56px] flex items-center overflow-hidden">
            <div
              className="marquee-track pl-3 md:pl-4 uppercase font-extrabold text-[15px] md:text-[21px] tracking-[-0.02em] leading-none"
              style={
                isBottomPaused ? { animation: "none", animationPlayState: "paused" } : undefined
              }
            >
              <span>{effectiveBottom} </span>
              <span aria-hidden>{effectiveBottom} </span>
            </div>
          </div>
        ))}
    </section>
  );
}
