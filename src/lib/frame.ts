/**
 * Trip photo framing (client feedback 05/12 #24, contract C2).
 *
 * In the admin trip wizard each photo can be re-framed: a focal point (x / y in
 * percent), a zoom (1–3) and Fill ("cover") or Fit ("contain"). The backend
 * passes it through as `galleryItems[].frame` and, for the cover photo,
 * `heroImageFrame`. Missing = the default framing (centre, no zoom, cover), so
 * a payload without the field renders exactly as before.
 *
 * Only CSS changes: the image URL (responsiveImg / fixImageUrl) is untouched.
 */
import type { CSSProperties } from "react";

export type ImageFrame = {
  /** Focal point, 0–100 (% from the left). */
  x: number;
  /** Focal point, 0–100 (% from the top). */
  y: number;
  /** 1 = no zoom, up to 3. */
  zoom: number;
  fit: "cover" | "contain";
};

export const DEFAULT_FRAME: ImageFrame = { x: 50, y: 50, zoom: 1, fit: "cover" };

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === "string" && value.trim() ? Number(value) : value;
  if (typeof n !== "number" || !Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/**
 * Normalise whatever the API sent. Returns null for anything that is not a
 * frame object, or for the default framing (nothing to apply).
 */
export function sanitizeFrame(raw: unknown): ImageFrame | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const frame: ImageFrame = {
    x: clampNumber(r.x, 0, 100, DEFAULT_FRAME.x),
    y: clampNumber(r.y, 0, 100, DEFAULT_FRAME.y),
    zoom: clampNumber(r.zoom, 1, 3, DEFAULT_FRAME.zoom),
    fit: r.fit === "contain" ? "contain" : "cover",
  };
  const isDefault =
    frame.x === DEFAULT_FRAME.x &&
    frame.y === DEFAULT_FRAME.y &&
    frame.zoom === DEFAULT_FRAME.zoom &&
    frame.fit === DEFAULT_FRAME.fit;
  return isDefault ? null : frame;
}

/**
 * Inline style for an <img> that fills a fixed frame (absolute inset-0 /
 * w-full h-full). `undefined` for no frame, so the element keeps its classes
 * (object-cover, object-center…) exactly as today.
 *
 * The zoom uses `transform`; Tailwind 4's hover `scale-*` utilities use the
 * separate `scale` property, so both still combine.
 */
export function frameStyle(frame?: ImageFrame | null): CSSProperties | undefined {
  if (!frame) return undefined;
  const position = `${frame.x}% ${frame.y}%`;
  return {
    objectFit: frame.fit,
    objectPosition: position,
    transform: frame.zoom > 1 ? `scale(${frame.zoom})` : undefined,
    transformOrigin: position,
    // A "Fit" photo leaves bands around it: paint them in the paper colour
    // instead of the frame's dark/grey placeholder background.
    backgroundColor: frame.fit === "contain" ? "var(--paper)" : undefined,
  };
}
