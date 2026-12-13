import { describe, expect, it } from "vitest";
import { marqueeMode, parseHeaderMarquee } from "./HeaderMarquee";
import { marqueeCopy, marqueeDurationSeconds } from "./MarqueeTrack";
import type { CmsSection } from "@/lib/api";

const section = (title: string | null, subtitle: string | null, imageUrl = ""): CmsSection => ({
  sectionKey: "marquee",
  title,
  subtitle,
  imageUrl,
  items: [],
});

// QA 12/12 #6 — the top ticker.
describe("marqueeMode", () => {
  it.each([
    ["disabled", "disabled"],
    ["desactivado", "disabled"],
    ["désactivé", "disabled"],
    ["dÃ©sactivÃ©", "disabled"], // the live French record, stored garbled
    ["paused", "paused"],
    ["En pause", "paused"],
    ["animated", "animated"],
    ["animado", "animated"],
  ])("%s → %s", (value, mode) => {
    expect(marqueeMode(value)).toBe(mode);
  });

  it("is null for empty or unknown values (the English setting then applies)", () => {
    expect(marqueeMode("")).toBeNull();
    expect(marqueeMode(null)).toBeNull();
    expect(marqueeMode("lorem")).toBeNull();
  });
});

describe("parseHeaderMarquee (root loader)", () => {
  it("takes the mode from the English record, the text from the site's own", () => {
    const en = section("ARCHITECTURAL TRIPS · CURATED BY ARCHITECTS", "animated", "/trips");
    const es = section("VIAJES DE ARQUITECTURA", "lorem", "");
    expect(parseHeaderMarquee(en, es, false)).toEqual({
      text: "VIAJES DE ARQUITECTURA",
      mode: "animated",
      link: "/trips",
    });
    expect(parseHeaderMarquee(en, undefined, true)?.text).toBe(
      "ARCHITECTURAL TRIPS · CURATED BY ARCHITECTS",
    );
  });

  it("keeps the admin's 'Disabled' / blank text (the live setting since 28/10)", () => {
    const parsed = parseHeaderMarquee(section("", "disabled"), section("", "desactivado"), false);
    expect(parsed).toEqual({ text: "", mode: "disabled", link: "" });
  });

  it("no text written for the language → null (built-in text)", () => {
    expect(parseHeaderMarquee(section("EN TEXT", "animated"), undefined, false)?.text).toBeNull();
  });

  it("is null when the CMS could not be read", () => {
    expect(parseHeaderMarquee(undefined, undefined, true)).toBeNull();
  });
});

describe("marqueeCopy — a seamless loop", () => {
  it("drops the text's own leading / trailing dots and ends every repeat with the separator", () => {
    const copy = marqueeCopy("· TRIPS DESIGNED BY ARCHITECTS ·", 10);
    expect(copy).toBe("TRIPS DESIGNED BY ARCHITECTS\u00a0·\u00a0");
  });

  it("repeats short texts so one copy is wider than a wide screen", () => {
    const copy = marqueeCopy("BOOK NOW", 280);
    expect(copy.length).toBeGreaterThanOrEqual(280);
    expect(copy.startsWith("BOOK NOW\u00a0·\u00a0BOOK NOW")).toBe(true);
  });

  it("keeps the same speed for any length", () => {
    const short = marqueeCopy("A".repeat(150), 1);
    const long = marqueeCopy("A".repeat(600), 1);
    expect(marqueeDurationSeconds(long) / marqueeDurationSeconds(short)).toBeCloseTo(
      long.length / short.length,
      1,
    );
  });

  it("is empty for empty text", () => {
    expect(marqueeCopy(" · ")).toBe("");
  });
});
