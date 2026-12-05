/**
 * Main menu of the Trips website (client feedback 05/12 #9/#10, contract C3).
 *
 * Admin → Content → Global Header → Main menu: CMS page `global-header`,
 * section `main_menu`, one item per tab — `title` = label, `link_url` = URL,
 * `sort_order`, `body` = JSON list of sub-items `[{label, to, hash?, search?}]`.
 * The admin types URLs freely ("/club#privileges", "/services?service=…",
 * "https://…"), so every link is split here into path / search / hash for the
 * router, and absolute links are flagged to be rendered as plain <a>.
 */

export type NavSubItem = {
  label: string;
  to: string;
  hash?: string;
  search?: Record<string, string>;
  /** Absolute http(s) URL: rendered as <a href={to}>. */
  external?: boolean;
};

export type NavItem = {
  label: string;
  to: string;
  hash?: string;
  search?: Record<string, string>;
  external?: boolean;
  sub?: NavSubItem[];
};

export type MenuCmsItem = {
  title?: string | null;
  linkUrl?: string | null;
  body?: string | null;
  sortOrder?: number | null;
};

type LinkParts = Pick<NavSubItem, "to" | "hash" | "search" | "external">;

function toSearchRecord(value: unknown): Record<string, string> | undefined {
  if (!value) return undefined;
  let entries: [string, string][] = [];
  if (typeof value === "string") {
    entries = [...new URLSearchParams(value.replace(/^\?/, "")).entries()];
  } else if (typeof value === "object" && !Array.isArray(value)) {
    entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined && v !== null && v !== "")
      .map(([k, v]) => [k, String(v)]);
  }
  const filtered = entries.filter(([k]) => k);
  return filtered.length ? Object.fromEntries(filtered) : undefined;
}

/**
 * "/services?service=group-trips#x" → { to: "/services", search: {service:…}, hash: "x" }.
 * Explicit `hash` / `search` fields (sub-item JSON) win over the ones in the URL.
 */
export function splitMenuLink(raw: unknown, hash?: unknown, search?: unknown): LinkParts {
  const value = typeof raw === "string" ? raw.trim() : "";
  const explicitHash =
    typeof hash === "string" && hash.trim() ? hash.trim().replace(/^#/, "") : undefined;
  const explicitSearch = toSearchRecord(search);
  if (/^(https?:)?\/\//i.test(value) || /^(mailto|tel):/i.test(value)) {
    return { to: value, external: true };
  }
  if (!value) {
    return { to: "/", hash: explicitHash, search: explicitSearch };
  }
  let rest = value;
  let urlHash: string | undefined;
  const hashAt = rest.indexOf("#");
  if (hashAt >= 0) {
    urlHash = rest.slice(hashAt + 1) || undefined;
    rest = rest.slice(0, hashAt);
  }
  let urlSearch: Record<string, string> | undefined;
  const queryAt = rest.indexOf("?");
  if (queryAt >= 0) {
    urlSearch = toSearchRecord(rest.slice(queryAt + 1));
    rest = rest.slice(0, queryAt);
  }
  let to = rest.trim();
  // "#newsletter" alone = an anchor on the current page's section root; the
  // admin field also accepts "contact" without the leading slash.
  if (!to) to = "/";
  else if (!to.startsWith("/")) to = `/${to}`;
  return {
    to,
    hash: explicitHash ?? urlHash,
    search: explicitSearch ?? urlSearch,
  };
}

function parseSubItems(body: string | null | undefined): NavSubItem[] | undefined {
  if (!body || !body.trim().startsWith("[")) return undefined;
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return undefined;
  }
  if (!Array.isArray(parsed)) return undefined;
  const subs: NavSubItem[] = [];
  for (const entry of parsed) {
    if (!entry || typeof entry !== "object") continue;
    const e = entry as Record<string, unknown>;
    const label = typeof e.label === "string" ? e.label.trim() : "";
    if (!label) continue;
    subs.push({ label, ...splitMenuLink(e.to, e.hash, e.search) });
  }
  return subs.length ? subs : undefined;
}

/**
 * CMS `main_menu` items → nav items, in the admin's order (sort_order), without
 * entries whose label is empty. Returns null when nothing usable is left (the
 * site then keeps its built-in menu).
 */
export function parseMainMenu(items: MenuCmsItem[] | null | undefined): NavItem[] | null {
  if (!items || items.length === 0) return null;
  const ordered = items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const sa = typeof a.item.sortOrder === "number" ? a.item.sortOrder : Number.MAX_SAFE_INTEGER;
      const sb = typeof b.item.sortOrder === "number" ? b.item.sortOrder : Number.MAX_SAFE_INTEGER;
      return sa - sb || a.index - b.index;
    });
  const nav: NavItem[] = [];
  for (const { item } of ordered) {
    const label = (item.title ?? "").trim();
    if (!label) continue;
    const link = splitMenuLink(item.linkUrl || "/");
    nav.push({ label, ...link, sub: parseSubItems(item.body) });
  }
  return nav.length ? nav : null;
}

/** True when `pathname` is inside the section of `item` (not for external links). */
export function isNavActive(item: Pick<NavItem, "to" | "external">, pathname: string): boolean {
  if (item.external || !item.to) return false;
  if (item.to === "/") return pathname === "/";
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

/**
 * Index of the menu section the visitor is in: the tab itself, else the tab
 * one of whose sub-items is the current page (e.g. /destinations → TRIPS).
 * -1 when none (home page, legal note…).
 */
export function findActiveSection(items: NavItem[], pathname: string): number {
  const direct = items.findIndex((it) => isNavActive(it, pathname));
  if (direct >= 0) return direct;
  return items.findIndex((it) =>
    (it.sub ?? []).some((s) => s.to !== "/" && isNavActive(s, pathname)),
  );
}
