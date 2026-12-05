import { afterEach, describe, expect, it } from "vitest";
import {
  getSeoOverride,
  normaliseSeoPath,
  parseSeoOverrides,
  setSeoOverrides,
} from "./seoOverrides";
import { buildHead, privateHead } from "./seo";

const page = {
  sections: [
    {
      sectionKey: "path:/trips/",
      title: "  Architecture trips 2027  ",
      subtitle: "All our trips",
      body: "architecture, trips",
      imageUrl: "/uploads/share.jpg",
      mediaJson: null,
    },
    { sectionKey: "path:/club", title: "", subtitle: null, body: null, imageUrl: "", mediaJson: '{"noindex":true}' },
    { sectionKey: "path:/about", title: "", subtitle: "", body: "", imageUrl: "", mediaJson: '{"noindex":false}' },
    { sectionKey: "hero", title: "Not an SEO section" },
    { sectionKey: "path:/Pages/Mi%20P%C3%A1gina?x=1", title: "Custom" },
  ],
};

afterEach(() => setSeoOverrides({}));

describe("normaliseSeoPath", () => {
  it("drops query, hash and trailing slash, decodes and lower-cases", () => {
    expect(normaliseSeoPath("/trips/?a=1#x")).toBe("/trips");
    expect(normaliseSeoPath("/")).toBe("/");
    expect(normaliseSeoPath("")).toBe("/");
    expect(normaliseSeoPath("trips")).toBe("/trips");
    expect(normaliseSeoPath("/Pages/Mi%20P%C3%A1gina")).toBe("/pages/mi página");
    expect(normaliseSeoPath("https://example.com/club/")).toBe("/club");
  });
});

describe("parseSeoOverrides", () => {
  it("keeps only path: sections with at least one value", () => {
    const map = parseSeoOverrides(page, (u) => `https://api.example${u}`);
    expect(Object.keys(map).sort()).toEqual(["/club", "/pages/mi página", "/trips"]);
    expect(map["/trips"]).toEqual({
      title: "Architecture trips 2027",
      description: "All our trips",
      image: "https://api.example/uploads/share.jpg",
      keywords: "architecture, trips",
    });
    expect(map["/club"]).toEqual({ noindex: true });
  });

  it("tolerates a missing page", () => {
    expect(parseSeoOverrides(undefined)).toEqual({});
    expect(parseSeoOverrides({ sections: null })).toEqual({});
  });
});

describe("buildHead with Admin → SEO overrides", () => {
  it("is unchanged when no override exists", () => {
    const head = buildHead({ title: "Trips", description: "Built-in", path: "/trips" });
    expect(head.meta[0]).toEqual({ title: "Trips | Artchitectours" });
    expect(head.meta.find((m) => m.name === "keywords")).toBeUndefined();
  });

  it("applies title as-is, description, image, keywords by normalised path", () => {
    setSeoOverrides(parseSeoOverrides(page));
    expect(getSeoOverride("/trips?region=europe")?.title).toBe("Architecture trips 2027");
    const head = buildHead({ title: "Trips", description: "Built-in", path: "/trips/" });
    expect(head.meta[0]).toEqual({ title: "Architecture trips 2027" });
    expect(head.meta).toContainEqual({ name: "description", content: "All our trips" });
    expect(head.meta).toContainEqual({ name: "keywords", content: "architecture, trips" });
    expect(head.meta).toContainEqual({ property: "og:title", content: "Architecture trips 2027" });
    expect(head.meta.find((m) => m.property === "og:image")?.content).toMatch(/\/uploads\/share\.jpg$/);
  });

  it("noindex override removes the canonical", () => {
    setSeoOverrides(parseSeoOverrides(page));
    const head = buildHead({ title: "Club", path: "/club" });
    expect(head.meta).toContainEqual({ name: "robots", content: "noindex, nofollow" });
    expect(head.links).toEqual([]);
  });

  it("never applies to private pages or when disabled", () => {
    setSeoOverrides({ "/": { title: "Home override" } });
    expect(privateHead("Log in").meta[0]).toEqual({ title: "Log in | Artchitectours" });
    expect(buildHead({ title: "X", path: "/", overridePath: false }).meta[0]).toEqual({
      title: "X | Artchitectours",
    });
    expect(buildHead({ title: "X", path: "/", overridePath: "/club" }).meta[0]).toEqual({
      title: "X | Artchitectours",
    });
  });
});
