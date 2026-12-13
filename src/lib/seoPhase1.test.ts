import { afterEach, describe, expect, it } from "vitest";
import { parseSeoPages, setSeoOverrides } from "./seoOverrides";
import { buildHead, hreflangLinks, robotsContent, withWebPage } from "./seo";
import { absoluteAssetUrl, isIndexableHost } from "./site";
import { robotsBody } from "@/routes/robots[.]txt";
import { isoDay } from "@/routes/sitemap[.]xml";
import { cacheControlFor } from "@/start";

// SEO Management Phase 1 — Trips site.
afterEach(() => setSeoOverrides({}));

const meta = (head: ReturnType<typeof buildHead>, key: string) =>
  head.meta.find((m) => m.name === key || m.property === key)?.content;

describe("parseSeoPages (GET /public/seo/pages)", () => {
  it("maps the published fields by normalised path and drops invalid values", () => {
    const map = parseSeoPages(
      {
        "/Trips/": {
          title: " Architecture trips ",
          canonical: "https://www.artchitectourstravel.com/trips",
          robotsIndex: true,
          robotsFollow: false,
          ogTitle: "Trips guided by architects",
          ogImage: "/uploads/og.jpg",
          twitterCard: "summary",
          updatedAt: "2026-12-13T08:00:00+00:00",
        },
        "/club": { robotsIndex: false },
        "/bad": { canonical: "/relative", twitterCard: "huge" },
      },
      (u) => `https://api.example${u}`,
    );
    expect(map["/trips"]).toEqual({
      title: "Architecture trips",
      canonical: "https://www.artchitectourstravel.com/trips",
      nofollow: true,
      ogTitle: "Trips guided by architects",
      image: "https://api.example/uploads/og.jpg",
      twitterCard: "summary",
      updatedAt: "2026-12-13T08:00:00+00:00",
    });
    expect(map["/club"]).toEqual({ noindex: true });
    expect(map["/bad"]).toBeUndefined();
  });
});

describe("buildHead with Phase 1 metadata", () => {
  it("canonical override, Open Graph texts and card type; no keywords tag", () => {
    setSeoOverrides(
      parseSeoPages({
        "/trips": {
          title: "Meta title",
          description: "Meta description of the trips page.",
          canonical: "https://www.example.com/trips",
          ogTitle: "Social title",
          ogDescription: "Social description",
          twitterCard: "summary",
        },
      }),
    );
    const head = buildHead({ title: "Trips", path: "/trips" });
    expect(head.links).toEqual([{ rel: "canonical", href: "https://www.example.com/trips" }]);
    expect(meta(head, "og:url")).toBe("https://www.example.com/trips");
    expect(meta(head, "og:title")).toBe("Social title");
    expect(meta(head, "twitter:title")).toBe("Social title");
    expect(meta(head, "og:description")).toBe("Social description");
    expect(meta(head, "description")).toBe("Meta description of the trips page.");
    expect(meta(head, "twitter:card")).toBe("summary");
    expect(meta(head, "keywords")).toBeUndefined();
  });

  it("Open Graph falls back to the meta title / description", () => {
    const head = buildHead({ title: "Trips", description: "Built-in text", path: "/trips" });
    expect(meta(head, "og:title")).toBe("Trips | Artchitectours");
    expect(meta(head, "og:description")).toBe("Built-in text");
    expect(meta(head, "twitter:card")).toBe("summary_large_image");
  });

  it("self-referencing absolute canonical by default", () => {
    const head = buildHead({ title: "Trip", path: "/trips/peru-architecture/" });
    expect(head.links[0].href).toMatch(/^https:\/\/[^/]+\/trips\/peru-architecture$/);
  });

  it("robots content for index / follow combinations", () => {
    expect(robotsContent(false, false)).toBe("index, follow, max-image-preview:large");
    expect(robotsContent(false, true)).toBe("index, nofollow, max-image-preview:large");
    expect(robotsContent(true, false)).toBe("noindex, follow");
    expect(robotsContent(true, true)).toBe("noindex, nofollow");
  });

  it("every indexable page gets one WebPage node", () => {
    const head = buildHead({ title: "About", path: "/about" });
    const ld = JSON.parse(head.scripts[0].children);
    expect(ld["@graph"].filter((n: { "@type": string }) => n["@type"] === "WebPage")).toHaveLength(
      1,
    );
    expect(ld["@graph"][0]["isPartOf"]["@id"]).toMatch(/\/#website$/);
    expect(buildHead({ title: "X", path: "/", overridePath: false }).scripts).toEqual([]);
    const page = { url: "https://x.example/a", name: "A" };
    const once = withWebPage(
      { "@context": "https://schema.org", "@graph": [{ "@type": "WebPage" }] },
      page,
    );
    expect((once as { "@graph": unknown[] })["@graph"]).toHaveLength(1);
  });
});

describe("indexing safeguards", () => {
  it("only the production host may be indexed (never on a non-indexable build)", () => {
    // VITE_SEO_INDEXABLE is off in tests: no host is indexable.
    expect(isIndexableHost("artchitectours-grid-journey.vercel.app")).toBe(false);
    expect(isIndexableHost("www.artchitectourstravel.com")).toBe(false);
  });

  it("robots.txt: disallow-all off production, admin rules + sitemap on production", () => {
    expect(robotsBody(false, "Disallow: /x")).toBe(
      "# Review environment - not for indexing\nUser-agent: *\nDisallow: /\n",
    );
    const prod = robotsBody(true, "Disallow: /private/\nSitemap: https://evil.example/s.xml");
    expect(prod).toContain("Disallow: /_serverFn/\n# Admin → SEO → Robots\nDisallow: /private/");
    expect(prod).not.toContain("evil.example");
    expect(prod.trim().endsWith("/sitemap.xml")).toBe(true);
    expect(robotsBody(true, "User-agent: GPTBot\nDisallow: /")).toContain(
      "\n\n# Admin → SEO → Robots\nUser-agent: GPTBot",
    );
  });

  it("CDN cache only for public pages", () => {
    expect(cacheControlFor("/trips", "")).toMatch(
      /^public, max-age=0, s-maxage=\d+, stale-while-revalidate=600$/,
    );
    expect(cacheControlFor("/book/peru", "")).toBe("private, no-store");
    expect(cacheControlFor("/trips/peru", "?preview=abc")).toBe("private, no-store");
    expect(cacheControlFor("/make-your-own-trip/lyon/book", "")).toBe("private, no-store");
  });
});

describe("URLs", () => {
  it("social images always https", () => {
    expect(absoluteAssetUrl("http://3-111-170-250.sslip.io/uploads/a.jpg")).toBe(
      "https://3-111-170-250.sslip.io/uploads/a.jpg",
    );
    expect(absoluteAssetUrl("http://localhost:8000/uploads/a.jpg")).toBe(
      "http://localhost:8000/uploads/a.jpg",
    );
  });

  it("reciprocal hreflang for EN / ES / FR plus x-default", () => {
    const links = hreflangLinks("/trips/peru/");
    expect(links.map((l) => l.hrefLang)).toEqual(["en", "es", "fr", "x-default"]);
    expect(links.every((l) => l.href.endsWith("/trips/peru"))).toBe(true);
    expect(links[3].href).toBe(links[0].href);
  });

  it("sitemap lastmod is a real date or nothing", () => {
    expect(isoDay("2026-12-13T08:00:00+00:00")).toBe("2026-12-13");
    expect(isoDay("not a date")).toBeUndefined();
    expect(isoDay(null)).toBeUndefined();
  });
});
