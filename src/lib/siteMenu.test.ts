import { describe, expect, it } from "vitest";
import { findActiveSection, isNavActive, parseMainMenu, splitMenuLink } from "./siteMenu";

describe("splitMenuLink (client 05/12 #9/#10)", () => {
  it("splits query and hash out of admin URLs", () => {
    expect(splitMenuLink("/club#privileges")).toEqual({
      to: "/club",
      hash: "privileges",
      search: undefined,
    });
    expect(splitMenuLink("/services?service=group-trips")).toEqual({
      to: "/services",
      hash: undefined,
      search: { service: "group-trips" },
    });
    expect(splitMenuLink("/a?x=1&y=2#top")).toEqual({
      to: "/a",
      hash: "top",
      search: { x: "1", y: "2" },
    });
    expect(splitMenuLink("contact")).toEqual({ to: "/contact", hash: undefined, search: undefined });
  });

  it("explicit hash/search fields win and absolute links are external", () => {
    expect(splitMenuLink("/about#x", "#company", { service: "corporate" })).toEqual({
      to: "/about",
      hash: "company",
      search: { service: "corporate" },
    });
    expect(splitMenuLink("https://artchitectours.com/blog")).toEqual({
      to: "https://artchitectours.com/blog",
      external: true,
    });
  });
});

describe("parseMainMenu", () => {
  const live = [
    {
      title: "CONTACT",
      linkUrl: "/contact",
      sortOrder: 60,
      body: '[{"label":"SUBSCRIBE NEWSLETTER","to":"/contact#newsletter"}]',
    },
    {
      title: "trips",
      linkUrl: "/trips",
      sortOrder: 20,
      body: '[{"label":"Next Departures","to":"/trips/next-departures"},{"label":"","to":"/x"}]',
    },
    {
      title: "Club",
      linkUrl: "/club",
      sortOrder: 30,
      body: '[{"label":" Architecture Trips CLUB","to":"/club"},{"label":"Member Privileges","to":"/club#privileges"}]',
    },
    { title: "  ", linkUrl: "/hidden", sortOrder: 10, body: null },
    { title: "Blog", linkUrl: "https://example.com/blog", sortOrder: 70, body: "not json" },
    { title: "Club", linkUrl: "/club", sortOrder: 80, body: null },
  ];

  it("sorts by sort_order, skips empty labels, splits links, allows duplicates", () => {
    const nav = parseMainMenu(live)!;
    expect(nav.map((n) => n.label)).toEqual(["trips", "Club", "CONTACT", "Blog", "Club"]);
    expect(nav[0].sub).toEqual([
      { label: "Next Departures", to: "/trips/next-departures", hash: undefined, search: undefined },
    ]);
    expect(nav[1].sub?.[0].label).toBe("Architecture Trips CLUB");
    expect(nav[1].sub?.[1]).toMatchObject({ to: "/club", hash: "privileges" });
    expect(nav[2].sub?.[0]).toMatchObject({ to: "/contact", hash: "newsletter" });
    expect(nav[3]).toMatchObject({ to: "https://example.com/blog", external: true, sub: undefined });
  });

  it("returns null when nothing is usable", () => {
    expect(parseMainMenu(undefined)).toBeNull();
    expect(parseMainMenu([])).toBeNull();
    expect(parseMainMenu([{ title: "", linkUrl: "/x" }])).toBeNull();
  });
});

describe("active section", () => {
  const nav = parseMainMenu([
    { title: "Trips", linkUrl: "/trips", sortOrder: 1, body: '[{"label":"Destinations","to":"/destinations"}]' },
    { title: "Club", linkUrl: "/club", sortOrder: 2 },
  ])!;

  it("matches the tab, its sub pages and nothing else", () => {
    expect(isNavActive(nav[0], "/trips/next-departures")).toBe(true);
    expect(isNavActive(nav[0], "/trips-foo")).toBe(false);
    expect(findActiveSection(nav, "/club")).toBe(1);
    expect(findActiveSection(nav, "/destinations/europe")).toBe(0);
    expect(findActiveSection(nav, "/")).toBe(-1);
  });
});
