/**
 * SEO Management Phase 5 — fresh SEO data right after a publish.
 *
 * The server keeps Admin → SEO data in memory (metadata, landing pages,
 * redirects) for a few minutes. The backend counts every public SEO change
 * per site (`GET /public/seo/version?site=trips`); at most every 15 seconds
 * the request middleware (src/start.ts) asks for it and, when it changed,
 * drops every registered cache, so the next page render reads the new data.
 * Pages already in the CDN follow within VITE_CDN_CACHE_SECONDS (60 s).
 * Any failure just keeps the caches (their own TTLs still apply).
 */
import { WE_TRAVEL_API_BASE_URL } from "./apiBase";

const CHECK_EVERY_MS = 15_000;
const TIMEOUT_MS = 1_500;
const clearers = new Set<() => void>();
let lastCheck = 0;
let version: number | null = null;
let inflight: Promise<void> | null = null;

/** A module's SEO cache, dropped when the content version changes. */
export function registerSeoCache(clear: () => void): void {
  clearers.add(clear);
}

export function clearSeoCaches(): void {
  for (const clear of clearers) {
    try {
      clear();
    } catch {
      /* one failing cache never blocks the others */
    }
  }
}

/** Compare the stored version with a new one; true when the caches were dropped. */
export function applySeoVersion(next: number): boolean {
  const changed = version !== null && next !== version;
  version = next;
  if (changed) clearSeoCaches();
  return changed;
}

async function check(): Promise<void> {
  const controller = typeof AbortController !== "undefined" ? new AbortController() : undefined;
  const timer = controller ? setTimeout(() => controller.abort(), TIMEOUT_MS) : undefined;
  try {
    const res = await fetch(`${WE_TRAVEL_API_BASE_URL}/seo/version?site=trips`, {
      headers: { Accept: "application/json" },
      signal: controller?.signal,
    });
    if (res.ok) applySeoVersion(Number(((await res.json()) as { version?: number }).version) || 0);
  } catch {
    /* keep the caches */
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** Throttled: at most one version request per 15 s per server instance. */
export async function ensureFreshSeo(now = Date.now()): Promise<void> {
  if (now - lastCheck < CHECK_EVERY_MS) return inflight ?? undefined;
  lastCheck = now;
  inflight = check().finally(() => {
    inflight = null;
  });
  return inflight;
}

/** Test hook. */
export function resetSeoVersion(): void {
  version = null;
  lastCheck = 0;
  inflight = null;
}
