import { describe, expect, it } from "vitest";
import { blocksToRender, faqNodes, parseLandingPage, videoEmbedUrl } from "./landing";

// SEO Management Phase 3 — landing page blocks (Trips site).
const BASE = {
  id: "lp1",
  page_type: "city",
  path: "/destinations/peru/lima",
  locale: "en",
  country: "Peru",
  h1: "Architecture trips to Lima",
  intro: "<p>Lima</p>",
  schema_types: ["WebPage", "FAQPage"],
  trip_slugs: ["peru-a", "peru-b"],
};

describe("landing page blocks", () => {
  it("parses the API blocks in order with their texts and data", () => {
    const page = parseLandingPage(
      {
        ...BASE,
        blocks: [
          { id: "b", type: "breadcrumbs", heading_level: 2, layout: "default" },
          {
            id: "q",
            type: "faq",
            heading_level: 3,
            layout: "default",
            title: "FAQ",
            items: [{ title: "When?", body: "<p>In May</p>" }, "junk"],
          },
          { id: "f", type: "featured_tours", slugs: ["peru-b"] },
          {
            id: "u",
            type: "upcoming_trips",
            departures: [
              { trip_slug: "peru-a", trip_title: "Peru", date: "2027-05-01", available_slots: 4 },
            ],
          },
          { id: "g", type: "gallery", items: [{ image: "/uploads/a.jpg", image_alt: "Plaza" }] },
          { type: "" },
        ],
      },
      (u) => `https://cdn.test${u}`,
    )!;
    expect(page.blocks!.map((b) => b.type)).toEqual([
      "breadcrumbs",
      "faq",
      "featured_tours",
      "upcoming_trips",
      "gallery",
    ]);
    const [, faq, featured, upcoming, gallery] = page.blocks!;
    expect(faq.headingLevel).toBe(3);
    expect(faq.items).toEqual([{ title: "When?", body: "<p>In May</p>", imageAlt: null }]);
    expect(featured.slugs).toEqual(["peru-b"]);
    expect(upcoming.departures[0]).toMatchObject({
      tripSlug: "peru-a",
      availableSlots: 4,
      returnDate: null,
    });
    expect(gallery.items[0]).toMatchObject({
      image: "https://cdn.test/uploads/a.jpg",
      imageAlt: "Plaza",
    });
  });

  it("an older API without blocks keeps the Phase 2 layout", () => {
    const page = parseLandingPage(BASE)!;
    expect(page.blocks).toBeNull();
    const blocks = blocksToRender(page);
    expect(blocks.map((b) => b.type)).toEqual([
      "breadcrumbs",
      "intro",
      "hero",
      "related_destinations",
      "featured_tours",
    ]);
    expect(blocks[4].slugs).toEqual(["peru-a", "peru-b"]);
  });

  it("FAQPage only when chosen in Admin and only for answered questions", () => {
    const page = parseLandingPage({
      ...BASE,
      blocks: [
        {
          id: "q",
          type: "faq",
          items: [{ title: "When?", body: "<p>In <b>May</b></p>" }, { title: "No answer" }],
        },
      ],
    })!;
    const [node] = faqNodes(page);
    expect(node.mainEntity).toEqual([
      { "@type": "Question", name: "When?", acceptedAnswer: { "@type": "Answer", text: "In May" } },
    ]);
    expect(faqNodes({ ...page, schemaTypes: ["WebPage"] })).toEqual([]);
  });

  it("embeds YouTube and Vimeo only", () => {
    expect(videoEmbedUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    );
    expect(videoEmbedUrl("https://youtu.be/dQw4w9WgXcQ")).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    );
    expect(videoEmbedUrl("https://vimeo.com/123456")).toBe("https://player.vimeo.com/video/123456");
    expect(videoEmbedUrl("https://evil.example/video")).toBeNull();
    expect(videoEmbedUrl(undefined)).toBeNull();
  });
});

// SEO Phases 4–6 — cache refresh after a publish.
import { applySeoVersion, clearSeoCaches, registerSeoCache, resetSeoVersion } from "./seoCache";

describe("SEO content version", () => {
  it("drops the registered caches only when the version changes", () => {
    resetSeoVersion();
    let cleared = 0;
    registerSeoCache(() => {
      cleared += 1;
    });
    registerSeoCache(() => {
      throw new Error("a failing cache never blocks the others");
    });
    expect(applySeoVersion(5)).toBe(false); // first value: nothing to compare with
    expect(applySeoVersion(5)).toBe(false);
    expect(applySeoVersion(6)).toBe(true);
    expect(cleared).toBe(1);
    clearSeoCaches();
    expect(cleared).toBe(2);
  });
});
