import { beforeAll, describe, expect, it } from "vitest";
import { findStaticTrip, toTrip, toTripDetail, tripDuration } from "./api";

// The first map-pin computation builds the dotted world map (several seconds).
beforeAll(() => {
  toTrip(listItem());
}, 60_000);

/**
 * Client feedback 05/12 #22/#23 (contract C6): the static trip copies only
 * apply to their own slug, and the API's values always win.
 */

// Minimal public list item, shaped like GET /public/tours (live data 05/12).
function listItem(overrides: Record<string, unknown> = {}) {
  return {
    slug: "contemporary-architecture-london-olympics",
    title: "Contemporary Architecture: London Olympics",
    city: "London",
    country: "United Kingdom",
    continent: "Europe",
    lat: 51.5,
    lng: -0.12,
    heroImage: "https://example.com/london.jpg",
    gallery: [],
    meta: [],
    relatedSlugs: [],
    departures: [],
    duration: "4h",
    duration_days: 0,
    tripType: "catalogue" as const,
    ...overrides,
  } as Parameters<typeof toTrip>[0];
}

describe("findStaticTrip: exact slugs only", () => {
  it("no longer matches unrelated trips by keyword or prefix", () => {
    expect(findStaticTrip("contemporary-architecture-london-olympics")).toBeUndefined();
    expect(findStaticTrip("architecture-trip-to-oslo-norway")).toBeUndefined();
    expect(findStaticTrip("helsinki-something-else")).toBeUndefined();
    expect(findStaticTrip("casablanca")).toBeUndefined();
    expect(findStaticTrip("milan-salone-del-mobile-2026-copy")).toBeUndefined();
    expect(findStaticTrip("chinese-architecture")).toBeUndefined();
    expect(findStaticTrip("")).toBeUndefined();
  });

  it("still finds exact slugs, /trips/ prefixes and the reviewed aliases", () => {
    expect(findStaticTrip("architecture-trip-to-chicago")?.slug).toBe("architecture-trip-to-chicago");
    expect(findStaticTrip("/trips/oslo/")?.slug).toBe("oslo");
    expect(findStaticTrip("Architecture-Trip-To-Japan-2")?.slug).toBe("architecture-trip-to-japan-2");
    expect(findStaticTrip("inhotim")?.slug).toBe("architectural-trip-to-brazil");
    expect(findStaticTrip("niemeyer")?.slug).toBe("brazilian-architecture-niemeyer");
  });
});

describe("tripDuration", () => {
  it("prefers duration_days, then the departure span", () => {
    expect(tripDuration({ duration_days: 6 }, "12 days")).toBe("6 days");
    expect(tripDuration({ duration_days: 1 })).toBe("1 day");
    expect(tripDuration({ departureDate: "2027-05-08", returnDate: "2027-05-15" }, "3 days")).toBe(
      "8 days",
    );
  });

  it("skips hours placeholders and empty values, then takes the next candidate", () => {
    expect(tripDuration({ duration_days: 0 }, "4h", "", "6 days")).toBe("6 days");
    expect(tripDuration({}, " 8 hours ", "5 days")).toBe("5 days");
    expect(tripDuration({}, "4h")).toBeUndefined();
    expect(tripDuration({})).toBeUndefined();
  });
});

describe("toTrip / toTripDetail use the API's country and duration", () => {
  it("London contemporary architecture is United Kingdom, never Japan / 12 days", () => {
    const trip = toTrip(listItem());
    expect(trip.country).toBe("United Kingdom");
    expect(trip.duration).toBeUndefined(); // "4h" + 0 days: nothing reliable on the card
    expect(trip.program).toEqual([]);
  });

  it("the API's duration_days wins (backend fallback to the itinerary length)", () => {
    expect(toTrip(listItem({ duration_days: 6 })).duration).toBe("6 days");
  });

  it("Oslo uses its own data, not the static 'oslo' copy (5 days)", () => {
    const oslo = toTrip(
      listItem({
        slug: "architecture-trip-to-oslo-norway",
        title: "Architecture trip to Oslo",
        city: "Oslo, Norway",
        country: "Oslo, Norway",
        duration_days: null,
      }),
    );
    expect(oslo.duration).toBeUndefined();
    expect(oslo.country).toBe("Oslo, Norway");
  });

  it("the detail page counts the programme days when duration_days is missing", () => {
    const detail = toTripDetail({
      ...listItem(),
      description: [],
      program: Array.from({ length: 6 }, (_, i) => ({ date: "", title: `Day ${i + 1}`, body: "" })),
      highlights: [],
      hotels: [],
      transport: [],
      bookingConditions: [],
      cancellation: [],
      included: [],
      notIncluded: [],
      addons: [],
    } as unknown as Parameters<typeof toTripDetail>[0]);
    expect(detail.duration).toBe("6 days");
    expect(detail.country).toBe("United Kingdom");
  });

  it("an exact static match only fills what the API left empty", () => {
    const chicago = toTrip(
      listItem({
        slug: "architecture-trip-to-chicago",
        title: "Chicago",
        country: "",
        city: "Chicago",
        duration: "4h",
        duration_days: null,
        tripType: "open",
      }),
    );
    expect(chicago.country).toBe("USA"); // API country empty -> static copy
    expect(chicago.duration).toBe("8 days"); // "4h" skipped -> static copy (exact slug)
    const fromApi = toTrip(
      listItem({ slug: "architecture-trip-to-chicago", country: "United States", duration_days: 7 }),
    );
    // The curated country of the exact static copy wins over messy admin
    // values ("Chicago, Illinois, Ee. Uu."); the API duration wins.
    expect(fromApi.country).toBe("USA");
    expect(fromApi.duration).toBe("7 days");
  });
});

describe("prices and framing pass through (contracts C1/C2)", () => {
  it("keeps originalPrice / clubPrice / heroImageFrame from the API", () => {
    const trip = toTrip(
      listItem({
        tripType: "open",
        price: "€ 2,400",
        originalPrice: "€ 2,650",
        clubPrice: "€ 2,300",
        priceDisplay: "all",
        heroImageFrame: { x: 30, y: 70, zoom: 1.4, fit: "cover" },
      }),
    );
    expect(trip.price).toBe("€ 2,400");
    expect(trip.originalPrice).toBe("€ 2,650");
    expect(trip.clubPrice).toBe("€ 2,300");
    expect(trip.priceDisplay).toBe("all");
    expect(trip.heroImageFrame).toEqual({ x: 30, y: 70, zoom: 1.4, fit: "cover" });
  });

  it("without the new fields nothing changes", () => {
    const trip = toTrip(listItem({ tripType: "open", price: "€ 2,400" }));
    expect(trip.clubPrice).toBeUndefined();
    expect(trip.heroImageFrame).toBeNull();
  });

  it("catalogue trips never carry a club price", () => {
    const trip = toTrip(listItem({ clubPrice: "€ 2,300" }));
    expect(trip.clubPrice).toBeUndefined();
    expect(trip.price).toBe("");
  });
});
