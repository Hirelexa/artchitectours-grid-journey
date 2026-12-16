/**
 * SEO Management Phase 2 — Admin → SEO → URL Redirects
 * (`GET /public/seo/redirects?site=trips`, backend table seo_redirects).
 *
 * Every redirect of the Trips site is managed there: the ones typed by the
 * team, the trip / page slug changes (also still mirrored in the CMS page
 * `url-redirects`, lib/cmsRedirects.ts) and the landing-page slug changes. A
 * rule has a language (`locale`, null = every language); this deployment
 * applies the rules of its own language and the all-language ones, the
 * language rule first. Chains are collapsed and loops refused by the backend.
 *
 * Fetched server-side and kept for 5 minutes; a failing API means "use the
 * CMS list" (the middleware falls back to it).
 */
import { WE_TRAVEL_API_BASE_URL } from "./apiBase";
import { normaliseRedirectPath } from "./cmsRedirects";
import { registerSeoCache } from "./seoCache";

export type SeoRedirectRule = {
  source: string;
  target: string;
  code: number;
  locale: string | null;
};

export type SeoRedirectTable = {
  /** path → rule, for this language (language rules win). */
  rules: ReadonlyMap<string, { target: string; code: 301 | 302 }>;
};

const TTL_MS = 5 * 60_000;
const FAILURE_TTL_MS = 60_000;
const FETCH_TIMEOUT_MS = 2_500;

function isValidTarget(target: string): boolean {
  return target.startsWith("/") || /^https?:\/\//i.test(target);
}

/** API rules → lookup table for `locale` (en | es | fr). */
export function buildRedirectTable(
  rules: ReadonlyArray<Partial<SeoRedirectRule>> | null | undefined,
  locale: string,
): SeoRedirectTable {
  const map = new Map<string, { target: string; code: 301 | 302 }>();
  const ordered = [...(rules ?? [])].sort(
    // all-language rules first, so a rule for this language overwrites them
    (a, b) => Number(Boolean(a?.locale)) - Number(Boolean(b?.locale)),
  );
  for (const rule of ordered) {
    const source = (rule?.source ?? "").trim();
    const target = (rule?.target ?? "").trim();
    if (!source.startsWith("/") || !target || !isValidTarget(target)) continue;
    if (rule.locale && rule.locale.toLowerCase() !== locale) continue;
    const key = normaliseRedirectPath(source);
    if (key === "/" || key === normaliseRedirectPath(target)) continue;
    map.set(key, { target, code: rule.code === 302 ? 302 : 301 });
  }
  return { rules: map };
}

/** {location, status} for `pathname` (+ its query when the target has none), or null. */
export function matchSeoRedirect(
  table: SeoRedirectTable | null,
  pathname: string,
  search = "",
): { location: string; status: 301 | 302 } | null {
  if (!table || table.rules.size === 0) return null;
  const hit = table.rules.get(normaliseRedirectPath(pathname));
  if (!hit) return null;
  const location = search && !hit.target.includes("?") ? `${hit.target}${search}` : hit.target;
  return { location, status: hit.code };
}

let cache: { table: SeoRedirectTable | null; expires: number } | null = null;
let inflight: Promise<SeoRedirectTable | null> | null = null;

async function fetchTable(locale: string): Promise<SeoRedirectTable | null> {
  const controller = typeof AbortController !== "undefined" ? new AbortController() : undefined;
  const timer = controller ? setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS) : undefined;
  try {
    const res = await fetch(`${WE_TRAVEL_API_BASE_URL}/seo/redirects?site=trips`, {
      headers: { Accept: "application/json" },
      signal: controller?.signal,
    });
    if (!res.ok) throw new Error(`seo/redirects: HTTP ${res.status}`);
    const body = (await res.json()) as { items?: SeoRedirectRule[] };
    const table = buildRedirectTable(body.items, locale);
    cache = { table, expires: Date.now() + TTL_MS };
    return table;
  } catch {
    // Keep the last good table; null = not available (use the CMS list).
    const table = cache?.table ?? null;
    cache = { table, expires: Date.now() + FAILURE_TTL_MS };
    return table;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** The redirect table of this deployment's language; null when the API is unavailable. */
export async function getSeoRedirects(locale: string): Promise<SeoRedirectTable | null> {
  if (cache && cache.expires > Date.now()) return cache.table;
  if (!inflight) {
    inflight = fetchTable(locale).finally(() => {
      inflight = null;
    });
  }
  return cache ? cache.table : inflight;
}

/**
 * This deployment's language (VITE_SITE_LANG, as lib/i18n getSiteLang) without
 * pulling the label dictionaries into the request middleware.
 */
export function deploymentLocale(): "en" | "es" | "fr" {
  let raw = "";
  try {
    raw = String(import.meta.env?.VITE_SITE_LANG ?? "");
  } catch {
    /* not a Vite context */
  }
  if (!raw && typeof process !== "undefined") raw = String(process.env?.VITE_SITE_LANG ?? "");
  const clean = raw.toLowerCase().trim();
  if (clean === "es" || clean === "spa" || clean === "spanish") return "es";
  if (clean === "fr" || clean === "fra" || clean === "french") return "fr";
  return "en";
}

/** Test hook. */
export function resetSeoRedirectCache(): void {
  cache = null;
  inflight = null;
}
registerSeoCache(resetSeoRedirectCache);
