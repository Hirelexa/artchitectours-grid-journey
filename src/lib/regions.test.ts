import { describe, expect, it } from "vitest";
import { groupTripsByRegion, regionGroup } from "./regions";
import type { Destination } from "./api";
import type { Trip } from "@/components/site/TripCard";

const trip = (slug: string, continent: string, city: string): Trip => ({
  slug,
  destination: slug,
  city,
  country: city,
  continent,
  image: "",
  month: "",
  dates: "",
  price: "",
});

const dest = (name: string, continent: string, isFeatured = false): Destination => ({
  slug: name.toLowerCase(),
  name,
  country: name,
  continent,
  image: "",
  description: "",
  isFeatured,
});

const TRIPS = [
  trip("barcelona-trip", "Mediterranean-European Architecture", "Barcelona"),
  trip("venice-trip", "Mediterranean-European Architecture", "Venice"),
  trip("chicago-trip", "America", "Chicago architecture"),
  trip("tokyo-trip", "Asia and Oceania", "Tokyo"),
];

describe("featured Trips destinations (client 23/11 §8.2)", () => {
  it("keeps the current order when no destination is featured", () => {
    const regions = groupTripsByRegion(TRIPS, [
      dest("Venice", "Mediterranean-European Architecture"),
    ]);
    expect(regions.map((r) => r.name)).toEqual([
      "America",
      "Asia and Oceania",
      "Mediterranean-European Architecture",
    ]);
    expect(regions[2].trips.map((t) => t.slug)).toEqual(["barcelona-trip", "venice-trip"]);
  });

  it("puts featured destinations (and their region) first", () => {
    const regions = groupTripsByRegion(TRIPS, [
      dest("Venice", "Mediterranean-European Architecture", true),
      dest("Tokyo", "Asia and Oceania"),
    ]);
    expect(regions.map((r) => r.name)).toEqual([
      "Mediterranean-European Architecture",
      "America",
      "Asia and Oceania",
    ]);
    expect(regions[0].trips.map((t) => t.slug)).toEqual(["venice-trip", "barcelona-trip"]);
  });

  it("keeps a visitor's sort order when asked to", () => {
    const regions = groupTripsByRegion(
      TRIPS,
      [dest("Venice", "Mediterranean-European Architecture", true)],
      { featuredFirst: false },
    );
    expect(regions[0].name).toBe("America");
    expect(regions[2].trips.map((t) => t.slug)).toEqual(["barcelona-trip", "venice-trip"]);
  });
});

describe("normalizeContinent — ES/FR payloads (06/12)", () => {
  it("maps the translated continents to the same region keys", async () => {
    const { normalizeContinent } = await import("./regions");
    const cases: Array<[string, string]> = [
      ["Arquitectura Europea", "European Architecture"],
      ["Architecture européenne", "European Architecture"],
      ["Arquitectura mediterránea-europea", "Mediterranean-European Architecture"],
      ["Architecture méditerranéenne-européenne", "Mediterranean-European Architecture"],
      ["América", "America"],
      ["Amérique", "America"],
      ["Sudamerica", "America"],
      ["Amérique du Sud", "America"],
      ["Asia y Oceanía", "Asia and Oceania"],
      ["Asie et Océanie", "Asia and Oceania"],
      ["África y Medio Oriente", "Africa and Middle East"],
      ["Afrique et Moyen-Orient", "Africa and Middle East"],
      ["European Architecture", "European Architecture"],
      ["Atlantis", "Atlantis"],
    ];
    for (const [raw, key] of cases) expect(normalizeContinent(raw)).toBe(key);
  });
});

// QA 12/12 #5 — the map's region filters, the same in every language.
describe("regionGroup", () => {
  // The continent labels the live API sends on the three sites (12/12/2026).
  const LIVE: [string, string, string, string][] = [
    ["European Architecture", "Arquitectura Europea", "Architecture européenne", "europe"],
    [
      "Mediterranean-European Architecture",
      "Arquitectura mediterránea-europea",
      "Architecture méditerranéenne-européenne",
      "europe",
    ],
    ["America", "América", "Amérique", "americas"],
    ["South America", "Sudamerica", "Amérique du Sud", "americas"],
    ["Asia and Oceania", "Asia y Oceanía", "Asie et Océanie", "asia-me"],
    ["Africa and Middle East", "África y Medio Oriente", "Afrique et Moyen-Orient", "asia-me"],
    ["", "", "", "other"],
  ];

  it.each(LIVE)("%s / %s / %s → %s", (en, es, fr, group) => {
    for (const continent of [en, es, fr]) {
      expect(regionGroup({ continent })).toBe(group);
    }
  });

  it("uses the API's untranslated regionCode first", () => {
    expect(regionGroup({ continent: "Amérique", regionCode: "americas" })).toBe("americas");
    expect(regionGroup({ continent: "Europe", regionCode: "asia-me" })).toBe("asia-me");
    // An unknown code falls back to the continent.
    expect(regionGroup({ continent: "América", regionCode: "mars" })).toBe("americas");
  });

  it("counts the same trips per region in English, Spanish and French", () => {
    const count = (labels: string[]) => {
      const out: Record<string, number> = {};
      for (const continent of labels) {
        const g = regionGroup({ continent });
        out[g] = (out[g] ?? 0) + 1;
      }
      return out;
    };
    const en = LIVE.map((r) => r[0]);
    expect(count(LIVE.map((r) => r[1]))).toEqual(count(en));
    expect(count(LIVE.map((r) => r[2]))).toEqual(count(en));
  });
});
