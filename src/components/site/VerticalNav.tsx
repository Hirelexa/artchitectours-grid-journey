import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { CLUB_JOIN_ID, isPassportLink } from "@/lib/clubPassport";
import { findActiveSection, isNavActive, type NavItem, type NavSubItem } from "@/lib/siteMenu";
import { t } from "@/lib/i18n";

export type { NavItem, NavSubItem } from "@/lib/siteMenu";

const COLLAPSE_KEY = "nav-collapsed";
/** Submenu offset used until the tab labels have been measured (SSR, first paint). */
const SUBMENU_FALLBACK_TOP = 290;

export const DEFAULT_NAV: NavItem[] = [
  {
    label: t("pg.nav.trips", "TRIPS ·"),
    to: "/trips",
    sub: [
      { label: t("pg.nav.nextDepartures", "Next Departures"), to: "/trips/next-departures" },
      { label: t("pg.nav.destinations", "Destinations"), to: "/destinations" },
      { label: t("pg.nav.makeYourOwnTrip", "Make Your Own Trip"), to: "/make-your-own-trip" },
    ],
  },
  {
    label: t("pg.nav.club", "CLUB ·"),
    to: "/club",
    sub: [
      { label: t("pg.nav.clubHome", "Architecture Trips CLUB"), to: "/club" },
      { label: t("pg.nav.privileges", "Member Privileges"), to: "/club", hash: "privileges" },
    ],
  },
  {
    label: t("pg.nav.services", "TRAVEL SERVICES ·"),
    to: "/services",
    sub: [
      {
        label: t("pg.nav.groupTrips", "Group Trips"),
        to: "/services",
        search: { service: "group-trips" },
      },
      {
        label: t("pg.nav.customItineraries", "Custom Itineraries"),
        to: "/services",
        search: { service: "custom-itineraries" },
      },
      {
        label: t("pg.nav.corporate", "Corporate Journeys"),
        to: "/services",
        search: { service: "corporate" },
      },
    ],
  },
  {
    label: t("pg.nav.about", "ABOUT US ·"),
    to: "/about",
    sub: [
      { label: t("about.company", "Company / Agency"), to: "/about", hash: "company" },
      { label: t("about.clients", "Clients"), to: "/about", hash: "clients" },
      { label: t("about.reviews", "Reviews"), to: "/about", hash: "reviews" },
      { label: t("about.conditions", "Booking Conditions"), to: "/about", hash: "conditions" },
      { label: t("about.csr", "CSR"), to: "/about", hash: "csr" },
    ],
  },
  {
    label: t("pg.nav.contact", "CONTACT ·"),
    to: "/contact",
    sub: [
      { label: t("pg.nav.newsletter", "Subscribe Newsletter"), to: "/contact", hash: "newsletter" },
    ],
  },
];

/**
 * Client 02/12 §1.3: there is no separate passport registration — the Passport
 * comes with the Architecture Trips Club membership. A menu entry (they come
 * from Admin → Content → Global Header) that points at a passport page or the
 * old WordPress passport form always opens the Club membership form instead.
 */
function toClubForm<T extends { to: string; hash?: string; external?: boolean }>(entry: T): T {
  const target = entry.hash ? `${entry.to}#${entry.hash}` : entry.to;
  return isPassportLink(target)
    ? { ...entry, to: "/club", hash: CLUB_JOIN_ID, search: undefined, external: false }
    : entry;
}

/**
 * One menu link: the router's <Link> (path / search / hash split by
 * lib/siteMenu), or a plain <a> for an absolute URL typed in the admin.
 */
function MenuLink({
  entry,
  className,
  style,
  children,
  linkRef,
  ariaCurrent,
}: {
  entry: Pick<NavSubItem, "to" | "hash" | "search" | "external">;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
  linkRef?: Ref<HTMLAnchorElement>;
  ariaCurrent?: boolean;
}) {
  if (entry.external) {
    return (
      <a ref={linkRef} href={entry.to} className={className} style={style}>
        {children}
      </a>
    );
  }
  return (
    <Link
      ref={linkRef}
      to={entry.to}
      hash={entry.hash}
      search={entry.search}
      className={className}
      style={style}
      aria-current={ariaCurrent ? "page" : undefined}
    >
      {children}
    </Link>
  );
}

export function guardPassportNav(items: NavItem[]): NavItem[] {
  return items.map((it) => ({
    ...toClubForm(it),
    sub: it.sub?.map((s) => toClubForm(s)),
  }));
}

export function VerticalNav({
  items: rawItems = DEFAULT_NAV,
  className = "",
  collapsible = true,
}: {
  items?: NavItem[];
  className?: string;
  collapsible?: boolean;
}) {
  const items = guardPassportNav(rawItems);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // Always start expanded so server and first client render match; the
  // persisted preference is applied client-only, after hydration.
  const [collapsed, setCollapsed] = useState(false);

  // Client feedback 05/12 #10: an open submenu must never cover another tab.
  // The tabs are vertical labels of different lengths (and longer in some
  // languages), so the lowest label edge is measured and every submenu opens
  // just below it, still lined up under its own tab (same fix as the tours
  // site). 290px until measured.
  const labelRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const [submenuTop, setSubmenuTop] = useState<number | null>(null);
  const labelsKey = items.map((it) => it.label).join("|");
  useEffect(() => {
    const links = labelRefs.current
      .slice(0, items.length)
      .filter((el): el is HTMLAnchorElement => !!el);
    if (links.length === 0) return;
    const measure = () => {
      const bottom = Math.max(...links.map((el) => el.offsetTop + el.offsetHeight));
      if (bottom > 0) setSubmenuTop(bottom + 8);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    links.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [labelsKey]);

  useEffect(() => {
    if (!collapsible) return;
    setCollapsed(window.localStorage.getItem(COLLAPSE_KEY) === "1");
  }, [collapsible]);

  function toggle() {
    setCollapsed((c) => {
      const next = !c;
      window.localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
      return next;
    });
  }

  return (
    <nav
      aria-label={t("pg.a11y.primaryNav", "Primary")}
      className={
        "hidden md:flex shrink-0 border-l border-[var(--ink)] self-start sticky top-0 h-[133.334vh] z-30 " +
        className
      }
    >
      {collapsible && (
        <button
          type="button"
          onClick={toggle}
          aria-label={
            collapsed
              ? t("pg.a11y.expandNav", "Expand navigation")
              : t("pg.a11y.collapseNav", "Collapse navigation")
          }
          aria-expanded={!collapsed}
          className="flex w-[40px] md:w-[48px] shrink-0 items-center justify-center border-r border-[var(--ink)] bg-[var(--paper)] hover:bg-[#FF5A4E]/10 transition-colors z-10 cursor-pointer group"
        >
          <ChevronRight
            className={
              "w-8 h-8 md:w-9 md:h-9 text-[var(--coral-ink)] stroke-[3.5] transition-transform duration-300 " +
              (collapsed ? "rotate-180" : "")
            }
          />
        </button>
      )}

      <div
        className={
          collapsible
            ? "flex shrink-0 transition-[max-width] duration-300 ease-out " +
              (collapsed ? "overflow-hidden" : "overflow-visible")
            : "flex shrink-0 overflow-visible"
        }
        style={collapsible ? { maxWidth: collapsed ? 0 : items.length * 80 + 40 } : undefined}
      >
        {/* Keys by position: the admin may use the same URL or label twice. */}
        {items.map((it, index) => {
          const active = isNavActive(it, pathname);
          return (
            <div
              key={index}
              className="nav-item-col group relative flex w-[56px] md:w-[72px] shrink-0 flex-col items-center justify-start border-l border-[var(--ink)] first:border-l-0 bg-[var(--paper)] hover:bg-[oklch(0.97_0.008_235)] transition-colors px-1 pt-10 pb-6"
            >
              <MenuLink
                entry={it}
                linkRef={(el) => {
                  labelRefs.current[index] = el;
                }}
                ariaCurrent={active}
                className={
                  "relative flex items-center justify-center px-1 py-3 rounded-[14px] transition-colors outline-none group-hover:bg-[var(--paleblue)] group-focus-within:bg-[var(--paleblue)] " +
                  (active ? "bg-[var(--paleblue)]" : "")
                }
                style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
              >
                <span className="nav-item-label text-[18px] md:text-[22px] leading-none tracking-[-0.02em] uppercase font-extrabold whitespace-nowrap">
                  {it.label}
                </span>
              </MenuLink>

              {it.sub && it.sub.length > 0 && (
                <div
                  className="pointer-events-none absolute right-0 z-40 pr-2 flex flex-col items-end gap-2 opacity-0 transition-opacity duration-200 ease-out group-hover:opacity-100 group-focus-within:opacity-100 group-hover:pointer-events-auto group-focus-within:pointer-events-auto"
                  style={{ top: submenuTop ?? SUBMENU_FALLBACK_TOP }}
                >
                  {it.sub.map((s, subIndex) => (
                    <MenuLink
                      key={subIndex}
                      entry={s}
                      className="nav-sub-label w-max whitespace-nowrap rounded-xl bg-[var(--coral)] px-5 py-3 text-right text-[13px] md:text-sm font-extrabold uppercase leading-tight text-[var(--ink)] border border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[3px_3px_0_0_var(--ink)]"
                    >
                      {s.label}
                    </MenuLink>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
}

export function MobileNav({ items: rawItems = DEFAULT_NAV }: { items?: NavItem[] }) {
  const items = guardPassportNav(rawItems);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // Client feedback 05/12 #10: the sub-pages of the section the visitor is in
  // (e.g. TRIPS -> Next departures / Destinations / Make your own trip) are a
  // horizontally scrollable row under the grid; phones have no hover menu.
  const sectionIndex = findActiveSection(items, pathname);
  const section = sectionIndex >= 0 ? items[sectionIndex] : undefined;
  const subItems = section?.sub ?? [];
  return (
    // SEO-15: 2x2 grid so every primary section is visible at 320-390 px
    // (the previous horizontal scroller cut the fourth item off-screen).
    // Every cell draws its own bottom line (the last row's line is the menu's
    // bottom edge), so a 3rd row is separated too. The language switcher
    // (client 25/11 #2.17) is the last cell: beside the last item when the
    // count is odd, a full-width row otherwise.
    <nav
      aria-label={t("pg.a11y.primaryNavMobile", "Primary mobile")}
      className="md:hidden grid grid-cols-2 bg-[var(--paper)]"
    >
      {items.map((it, index) => {
        const active = index === sectionIndex;
        return (
          <MenuLink
            key={index}
            entry={it}
            ariaCurrent={isNavActive(it, pathname)}
            className={
              "flex items-center justify-center px-3 py-3 text-[11px] tracking-[0.16em] uppercase text-center border-[var(--ink)] border-b [&:nth-child(odd)]:border-r " +
              (active ? "bg-[var(--paleblue)] font-semibold" : "")
            }
          >
            {it.label}
          </MenuLink>
        );
      })}
      <LanguageSwitcher
        variant="mobile"
        className={"border-b border-[var(--ink)] " + (items.length % 2 === 0 ? "col-span-2" : "")}
      />
      {subItems.length > 0 && (
        <div
          aria-label={section?.label}
          className="col-span-2 flex gap-2 overflow-x-auto px-3 py-2 border-b border-[var(--ink)] bg-[var(--paleblue)]/40 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {subItems.map((s, subIndex) => {
            const current =
              !s.external && !s.hash && !s.search && s.to !== "/" && pathname === s.to;
            return (
              <MenuLink
                key={subIndex}
                entry={s}
                ariaCurrent={current}
                className={
                  "shrink-0 whitespace-nowrap rounded-full border border-[var(--ink)] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] " +
                  (current
                    ? "bg-[var(--ink)] text-[var(--paper)]"
                    : "bg-[var(--coral)] text-[var(--ink)]")
                }
              >
                {s.label}
              </MenuLink>
            );
          })}
        </div>
      )}
    </nav>
  );
}
