import { describe, expect, it } from "vitest";
import { buildRedirectTable, matchSeoRedirect } from "./seoRedirects";
import { landingCrumbs, landingJsonLd, landingTrips, parseLandingPage } from "./landing";
import { hreflangLinksFor } from "./seo";

describe("Admin → SEO redirects (Phase 2)", () => {
  const rules = [
    { source: "/Old-Trip/", target: "/trips/peru", code: 301, locale: null },
    { source: "/promo", target: "/trips", code: 302, locale: null },
    {
      source: "/destinations/spain/barcelona",
      target: "/destinations/espana/barcelona",
      code: 301,
      locale: "es",
    },
    {
      source: "/destinations/spain/barcelona",
      target: "/destinations/spain/bcn",
      code: 301,
      locale: null,
    },
    { source: "/", target: "/trips", code: 301, locale: null }, // never the home page
    { source: "/loop", target: "/loop/", code: 301, locale: null }, // never to itself
    { source: "/bad", target: "javascript:alert(1)", code: 301, locale: null },
  ];

  it("matches normalised paths and keeps the query string", () => {
    const table = buildRedirectTable(rules, "en");
    expect(matchSeoRedirect(table, "/old-trip", "?utm=x")).toEqual({
      location: "/trips/peru?utm=x",
      status: 301,
    });
    expect(matchSeoRedirect(table, "/promo")).toEqual({ location: "/trips", status: 302 });
    expect(matchSeoRedirect(table, "/")).toBeNull();
    expect(matchSeoRedirect(table, "/loop")).toBeNull();
    expect(matchSeoRedirect(table, "/bad")).toBeNull();
  });

  it("applies this language's rule before the all-language one", () => {
    expect(
      matchSeoRedirect(buildRedirectTable(rules, "es"), "/destinations/spain/barcelona")?.location,
    ).toBe("/destinations/espana/barcelona");
    expect(
      matchSeoRedirect(buildRedirectTable(rules, "fr"), "/destinations/spain/barcelona")?.location,
    ).toBe("/destinations/spain/bcn");
  });

  it("an empty or missing list redirects nothing", () => {
    expect(matchSeoRedirect(buildRedirectTable(null, "en"), "/old-trip")).toBeNull();
    expect(matchSeoRedirect(null, "/old-trip")).toBeNull();
  });
});

const RAW = {
  id: "lp1",
  page_type: "city",
  path: "/destinations/spain/barcelona",
  locale: "en",
  country: "Spain",
  country_slug: "spain",
  city_slug: "barcelona",
  city: { id: "d1", slug: "barcelona", name: "Barcelona" },
  h1: "Architecture trips to Barcelona",
  intro: "<p>Gaudí &amp; Cerdà</p>",
  breadcrumb_label: "Barcelona",
  hero_image: "/uploads/bcn.jpg",
  hero_alt: "Barcelona waterfront",
  schema_types: ["WebPage", "BreadcrumbList", "TouristDestination", "ItemList"],
  alternates: { en: "/destinations/spain/barcelona", es: "/destinations/espana/barcelona", de: 3 },
  trip_slugs: ["bcn-modernisme", "gone", "girona"],
  updated_at: "2026-12-13T10:00:00+00:00",
};

describe("landing pages (Phase 2)", () => {
  it("parses the API payload and rejects unusable ones", () => {
    const page = parseLandingPage(RAW, (u) => `https://cdn.test${u}`)!;
    expect(page.heroImage).toBe("https://cdn.test/uploads/bcn.jpg");
    expect(page.alternates).toEqual({
      en: "/destinations/spain/barcelona",
      es: "/destinations/espana/barcelona",
    });
    expect(parseLandingPage({ ...RAW, h1: "" })).toBeNull();
    expect(parseLandingPage({ ...RAW, path: "/trips/x" })).toBeNull();
    expect(parseLandingPage(null)).toBeNull();
  });

  it("shows the linked trips this site lists, in the API's order", () => {
    const page = parseLandingPage(RAW)!;
    const trips = [
      { slug: "girona", city: "Girona", country: "Spain" },
      { slug: "bcn-modernisme", city: "Barcelona", country: "Spain" },
      { slug: "paris", city: "Paris", country: "France" },
    ];
    expect(landingTrips(page, trips).map((t) => t.slug)).toEqual(["bcn-modernisme", "girona"]);
    // Older API without the list: by city name, accents ignored.
    const byName = landingTrips(
      { ...page, tripSlugs: [], city: { slug: null, name: "barcelona" } },
      [
        { slug: "a", city: "Barcélona", country: "Spain" },
        { slug: "b", city: "Girona", country: "Spain" },
      ],
    );
    expect(byName.map((t) => t.slug)).toEqual(["a"]);
  });

  it("breadcrumbs go through the country page when it is published", () => {
    const page = parseLandingPage(RAW)!;
    expect(
      landingCrumbs(page, "Destinations", { path: "/destinations/spain", name: "Spain" }),
    ).toEqual([
      { name: "Destinations", path: "/destinations" },
      { name: "Spain", path: "/destinations/spain" },
      { name: "Barcelona", path: "/destinations/spain/barcelona" },
    ]);
    expect(landingCrumbs(page, "Destinations")).toHaveLength(2);
  });

  it("TouristDestination only for city pages that selected it", () => {
    const page = parseLandingPage(RAW)!;
    const [node] = landingJsonLd(page, "https://x.test/destinations/spain/barcelona");
    expect(node["@type"]).toBe("TouristDestination");
    expect(node.containedInPlace).toEqual({ "@type": "Country", name: "Spain" });
    expect(landingJsonLd({ ...page, schemaTypes: ["WebPage"] }, "u")).toEqual([]);
  });

  it("hreflang lists only the published languages, x-default = English", () => {
    const links = hreflangLinksFor({
      en: "/destinations/spain/barcelona",
      es: "/destinations/espana/barcelona",
    });
    expect(links.map((l) => l.hrefLang)).toEqual(["en", "es", "x-default"]);
    expect(links[1].href.endsWith("/destinations/espana/barcelona")).toBe(true);
    expect(hreflangLinksFor({ es: "/x" }).map((l) => l.hrefLang)).toEqual(["es"]);
  });
});
