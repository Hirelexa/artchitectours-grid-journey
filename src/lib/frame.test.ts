import { describe, expect, it } from "vitest";
import { frameStyle, sanitizeFrame } from "./frame";

describe("sanitizeFrame (client 05/12 #24)", () => {
  it("returns null when the API sent nothing or the default framing", () => {
    expect(sanitizeFrame(undefined)).toBeNull();
    expect(sanitizeFrame(null)).toBeNull();
    expect(sanitizeFrame("cover")).toBeNull();
    expect(sanitizeFrame([])).toBeNull();
    expect(sanitizeFrame({ x: 50, y: 50, zoom: 1, fit: "cover" })).toBeNull();
    expect(sanitizeFrame({})).toBeNull();
  });

  it("clamps numbers and maps unknown fits to cover", () => {
    expect(sanitizeFrame({ x: -20, y: 140, zoom: 9, fit: "stretch" })).toEqual({
      x: 0,
      y: 100,
      zoom: 3,
      fit: "cover",
    });
    expect(sanitizeFrame({ x: "30", y: "70", zoom: "0.5", fit: "contain" })).toEqual({
      x: 30,
      y: 70,
      zoom: 1,
      fit: "contain",
    });
    expect(sanitizeFrame({ x: Number.NaN, y: 20 })).toEqual({ x: 50, y: 20, zoom: 1, fit: "cover" });
  });
});

describe("frameStyle", () => {
  it("leaves the image untouched without a frame", () => {
    expect(frameStyle(undefined)).toBeUndefined();
    expect(frameStyle(null)).toBeUndefined();
  });

  it("positions, zooms around the focal point and fits", () => {
    expect(frameStyle({ x: 20, y: 80, zoom: 1.5, fit: "cover" })).toEqual({
      objectFit: "cover",
      objectPosition: "20% 80%",
      transform: "scale(1.5)",
      transformOrigin: "20% 80%",
      backgroundColor: undefined,
    });
  });

  it("gives contain frames a neutral background and no transform at zoom 1", () => {
    const style = frameStyle({ x: 50, y: 50, zoom: 1, fit: "contain" });
    expect(style?.objectFit).toBe("contain");
    expect(style?.transform).toBeUndefined();
    expect(style?.backgroundColor).toBe("var(--paper)");
  });
});
