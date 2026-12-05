/**
 * Redirects managed from the admin (client feedback 05/12 #11–#13, contract C4).
 *
 * Whenever a custom page slug or a trip slug changes, the backend stores
 * old → new in the CMS page `url-redirects`, section `redirects`, items
 * `{ title: "/old/path", link_url: "/new/path" }` (readable publicly through
 * `GET /cms/pages/url-redirects?lang=ENG`). The request middleware
 * (src/start.ts) answers an exact path match with a 301.
 *
 * The list is fetched server-side and kept in memory for 5 minutes; any
 * failure (page not created yet → 404, API down, timeout) simply means "no
 * dynamic redirects" — the site keeps working.
 */
import { WE_TRAVEL_API_ROOT_URL } from "./apiBase";

export type CmsRedirectMap = ReadonlyMap<string, string>;

const TTL_MS = 5 * 60_000;
/** After a failure, try again sooner than the TTL but not on every request. */
const FAILURE_TTL_MS = 60_000;
const FETCH_TIMEOUT_MS = 2_500;

/** Lookup key: decoded, lower case, single slashes, no trailing slash, no query. */
export function normaliseRedirectPath(path: string | null | undefined): string {
  let p = (path || "").trim();
  const abs = p.match(/^https?:\/\/[^/]+(\/[^?#]*)?/i);
  if (abs) p = abs[1] || "/";
  p = p.split(/[?#]/)[0];
  try {
    p = decodeURIComponent(p);
  } catch {
    /* keep raw */
  }
  p = p.toLowerCase().replace(/\/{2,}/g, "/");
  if (!p.startsWith("/")) p = `/${p}`;
  return p.length > 1 ? p.replace(/\/+$/, "") || "/" : p;
}

function isValidTarget(target: string): boolean {
  return target.startsWith("/") || /^https?:\/\//i.test(target);
}

type RawPage = {
  sections?: Array<{
    section_key?: string;
    items?: Array<{ title?: string | null; link_url?: string | null }> | null;
  }> | null;
};

/** CMS `url-redirects` page → normalised old path → target. */
export function parseCmsRedirects(page: RawPage | null | undefined): Map<string, string> {
  const map = new Map<string, string>();
  const section = page?.sections?.find((s) => s?.section_key === "redirects");
  for (const item of section?.items ?? []) {
    const from = (item?.title ?? "").trim();
    const to = (item?.link_url ?? "").trim();
    if (!from || !to || !from.startsWith("/") || !isValidTarget(to)) continue;
    const key = normaliseRedirectPath(from);
    // Never a redirect to itself (would loop).
    if (key === "/" || key === normaliseRedirectPath(to)) continue;
    map.set(key, to);
  }
  return map;
}

/**
 * 301 target for `pathname` (+ the original query string when the target has
 * none), or null.
 */
export function matchCmsRedirect(
  map: CmsRedirectMap,
  pathname: string,
  search = "",
): string | null {
  if (map.size === 0) return null;
  const target = map.get(normaliseRedirectPath(pathname));
  if (!target) return null;
  return search && !target.includes("?") ? `${target}${search}` : target;
}

/** Paths never worth a lookup: server functions, build assets, files. */
export function skipsCmsRedirects(pathname: string): boolean {
  return pathname.startsWith("/_") || /\.[a-z0-9]{2,5}$/i.test(pathname);
}

let cache: { map: Map<string, string>; expires: number } | null = null;
let inflight: Promise<Map<string, string>> | null = null;

async function fetchRedirects(): Promise<Map<string, string>> {
  const controller = typeof AbortController !== "undefined" ? new AbortController() : undefined;
  const timer = controller ? setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS) : undefined;
  try {
    const res = await fetch(`${WE_TRAVEL_API_ROOT_URL}/cms/pages/url-redirects?lang=ENG`, {
      headers: { Accept: "application/json" },
      signal: controller?.signal,
    });
    if (!res.ok) throw new Error(`url-redirects: HTTP ${res.status}`);
    const map = parseCmsRedirects((await res.json()) as RawPage);
    cache = { map, expires: Date.now() + TTL_MS };
    return map;
  } catch {
    // Keep the last good list if there is one; otherwise none for a minute.
    const map = cache?.map ?? new Map<string, string>();
    cache = { map, expires: Date.now() + FAILURE_TTL_MS };
    return map;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * The current redirect list (memory cache, never throws). Once a list is
 * known, an expired cache is served while it refreshes, so only the very first
 * request of a server instance waits for the API.
 */
export async function getCmsRedirects(): Promise<CmsRedirectMap> {
  if (cache && cache.expires > Date.now()) return cache.map;
  if (!inflight) {
    inflight = fetchRedirects().finally(() => {
      inflight = null;
    });
  }
  return cache ? cache.map : inflight;
}

/** Test hook. */
export function resetCmsRedirectCache(): void {
  cache = null;
  inflight = null;
}
