import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { PageFrame } from "@/components/site/PageFrame";
import { TripCard, type Trip } from "@/components/site/TripCard";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { sanitizeRichHtml } from "@/lib/richText";
import type { Crumb } from "@/lib/seo";
import {
  blocksToRender,
  videoEmbedUrl,
  type LandingBlock,
  type LandingBlockItem,
  type LandingPage,
} from "@/lib/landing";
import { formatDateDMY } from "@/lib/dates";
import { t, tf } from "@/lib/i18n";
import { unitWord } from "@/lib/localize";

const KICKER = "text-xs md:text-sm font-bold tracking-[0.14em] uppercase text-[var(--ink)]";
const SECTION = "px-6 md:px-10 py-8 md:py-10 border-b border-[var(--ink)]";
const H2 = "text-xl md:text-3xl font-bold uppercase leading-[0.95]";
const H3 = "text-lg md:text-2xl font-bold uppercase leading-[0.95]";
const RICH = "rich-text mt-4 text-sm md:text-base leading-relaxed max-w-3xl text-[var(--ink)]";

/** The block's heading at its level (H2 / H3); item titles one level below. */
function Heading({ block, children }: { block: LandingBlock; children: ReactNode }) {
  return block.headingLevel === 3 ? (
    <h3 className={H3}>{children}</h3>
  ) : (
    <h2 className={H2}>{children}</h2>
  );
}

function ItemTitle({ block, children }: { block: LandingBlock; children: ReactNode }) {
  const cls = "text-base md:text-lg font-bold uppercase leading-tight";
  return block.headingLevel === 3 ? (
    <h4 className={cls}>{children}</h4>
  ) : (
    <h3 className={cls}>{children}</h3>
  );
}

function Rich({ html, className = RICH }: { html?: string; className?: string }) {
  const clean = sanitizeRichHtml(html);
  // Safe: sanitizeRichHtml() keeps an allow-list of tags and safe links only.
  return clean ? <div className={className} dangerouslySetInnerHTML={{ __html: clean }} /> : null;
}

function Img({ src, alt, className }: { src?: string; alt?: string | null; className: string }) {
  return src ? (
    <img src={src} alt={alt ?? ""} className={className} loading="lazy" decoding="async" />
  ) : null;
}

function ItemsGrid({ block, profile = false }: { block: LandingBlock; profile?: boolean }) {
  const cols =
    block.layout === "wide"
      ? "grid-cols-1"
      : block.layout === "split"
        ? "grid-cols-1 md:grid-cols-2"
        : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";
  return (
    <ul className={`mt-6 grid ${cols} gap-6`}>
      {block.items.map((it: LandingBlockItem, i) => (
        <li key={i} className="border border-[var(--ink)] flex flex-col">
          <Img
            src={it.image}
            alt={it.imageAlt}
            className={
              profile ? "w-full aspect-square object-cover" : "w-full aspect-[4/3] object-cover"
            }
          />
          <div className="p-4 flex flex-col gap-2">
            {it.title && <ItemTitle block={block}>{it.title}</ItemTitle>}
            {it.subtitle && <p className={KICKER}>{it.subtitle}</p>}
            <Rich html={it.body} className="rich-text text-sm leading-relaxed" />
            {it.link && (
              <a href={it.link} className="underline font-bold text-sm uppercase tracking-[0.14em]">
                {t("pg.landing.more", "More")}
              </a>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

function BlockView({
  block,
  page,
  crumbs,
  trips,
  cities,
}: {
  block: LandingBlock;
  page: LandingPage;
  crumbs: Crumb[];
  trips: Trip[];
  cities: Array<{ path: string; name: string }>;
}) {
  const place = page.city?.name || page.breadcrumbLabel;
  switch (block.type) {
    case "breadcrumbs":
      return (
        <div className="px-6 md:px-10 pt-8">
          <Breadcrumbs
            items={crumbs.map((c, i) => (i === crumbs.length - 1 ? { name: c.name } : c))}
          />
        </div>
      );
    case "hero":
      return page.heroImage ? (
        <div className="px-6 md:px-10 pt-6">
          <img
            src={page.heroImage}
            alt={page.heroAlt ?? ""}
            className="w-full max-h-[460px] object-cover border border-[var(--ink)]"
            loading="eager"
            fetchPriority="high"
            decoding="async"
          />
          {block.subtitle && <p className={`${KICKER} mt-3`}>{block.subtitle}</p>}
        </div>
      ) : null;
    case "intro":
      return (
        <section className={SECTION}>
          <h1 className="text-3xl md:text-5xl font-bold uppercase leading-[0.95]">{page.h1}</h1>
          <Rich html={page.intro} className={`${RICH} font-medium`} />
          <p className={`${KICKER} mt-4`}>
            {trips.length} {unitWord(trips.length, "trip")}
          </p>
        </section>
      );
    case "rich_text":
      return (
        <section className={SECTION}>
          <div
            className={
              block.layout === "split" && block.image ? "grid md:grid-cols-2 gap-8 items-start" : ""
            }
          >
            <div>
              {block.title && <Heading block={block}>{block.title}</Heading>}
              <Rich html={block.body} />
            </div>
            <Img
              src={block.image}
              alt={block.imageAlt}
              className={`w-full object-cover border border-[var(--ink)] ${block.layout === "split" ? "" : "mt-6 max-h-[420px]"}`}
            />
          </div>
        </section>
      );
    case "landmarks":
    case "experts":
      return (
        <section className={SECTION}>
          {block.title && <Heading block={block}>{block.title}</Heading>}
          <Rich html={block.body} />
          <ItemsGrid block={block} profile={block.type === "experts"} />
        </section>
      );
    case "gallery":
      return (
        <section className={SECTION}>
          {block.title && <Heading block={block}>{block.title}</Heading>}
          <ul className="mt-6 grid grid-cols-2 md:grid-cols-3 gap-3">
            {block.items.map((it, i) => (
              <li key={i}>
                <figure>
                  <Img
                    src={it.image}
                    alt={it.imageAlt}
                    className="w-full aspect-[4/3] object-cover"
                  />
                  {it.title && <figcaption className="text-xs mt-1">{it.title}</figcaption>}
                </figure>
              </li>
            ))}
          </ul>
        </section>
      );
    case "video": {
      const src = videoEmbedUrl(block.videoUrl);
      return src ? (
        <section className={SECTION}>
          {block.title && <Heading block={block}>{block.title}</Heading>}
          <div className="mt-6 aspect-video w-full max-w-4xl border border-[var(--ink)]">
            <iframe
              src={src}
              title={block.title || t("pg.landing.video", "Video")}
              className="w-full h-full"
              loading="lazy"
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
          <Rich html={block.body} />
        </section>
      ) : null;
    }
    case "faq":
      return (
        <section className={SECTION}>
          <Heading block={block}>
            {block.title || t("pg.landing.faq", "Frequently asked questions")}
          </Heading>
          <div className="mt-4 max-w-3xl divide-y divide-[var(--ink)] border-y border-[var(--ink)]">
            {block.items.map((it, i) => (
              <details key={i} className="py-3" open={i === 0}>
                <summary className="cursor-pointer font-bold">{it.title}</summary>
                <Rich html={it.body} className="rich-text mt-2 text-sm leading-relaxed" />
              </details>
            ))}
          </div>
        </section>
      );
    case "enquiry_cta":
      return (
        <section className={`${SECTION} bg-[var(--paleblue)]`}>
          <Heading block={block}>
            {block.title || t("pg.landing.ctaTitle", "Plan your architecture trip")}
          </Heading>
          <Rich html={block.body} />
          <a
            href={block.ctaUrl || "/make-your-own-trip"}
            className="inline-block mt-6 border border-[var(--ink)] bg-[var(--ink)] text-white px-6 py-3 text-xs md:text-sm font-bold uppercase tracking-[0.14em]"
          >
            {block.ctaLabel || t("pg.landing.ctaLabel", "Make your own trip")}
          </a>
        </section>
      );
    case "featured_tours": {
      const bySlug = new Map(trips.map((trip) => [trip.slug, trip]));
      const shown = block.slugs.length
        ? block.slugs.map((s) => bySlug.get(s)).filter((x): x is Trip => Boolean(x))
        : trips;
      if (!shown.length) {
        return (
          <section className={SECTION}>
            <p className="text-sm md:text-base max-w-2xl">
              {t(
                "pg.landing.noTrips",
                "No trips are scheduled here at the moment. Browse all our trips or ask us for a tailor-made itinerary.",
              )}
            </p>
          </section>
        );
      }
      return (
        <section
          aria-label={tf("pg.landing.tripsLabel", { place })}
          className="border-b border-[var(--ink)]"
        >
          <div className="px-6 md:px-10 pt-8 pb-4">
            <Heading block={block}>
              {block.title || tf("pg.landing.tripsHeading", { place })}
            </Heading>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-[var(--ink)]">
            {shown.map((trip) => (
              <div
                key={trip.slug}
                className="border-b border-r border-[var(--ink)] flex flex-col h-full"
              >
                <TripCard trip={trip} />
              </div>
            ))}
          </div>
        </section>
      );
    }
    case "upcoming_trips":
      return block.departures.length ? (
        <section className={SECTION}>
          <Heading block={block}>
            {block.title || t("pg.landing.upcoming", "Upcoming departures")}
          </Heading>
          <ul className="mt-4 divide-y divide-[var(--ink)] border-y border-[var(--ink)] max-w-4xl">
            {block.departures.map((d) => (
              <li
                key={`${d.tripSlug}-${d.date}`}
                className="py-3 flex flex-wrap items-baseline gap-x-6 gap-y-1"
              >
                <span className="font-bold tabular-nums">
                  {formatDateDMY(d.date)}
                  {d.returnDate ? ` – ${formatDateDMY(d.returnDate)}` : ""}
                </span>
                <Link to={`/trips/${d.tripSlug}` as never} className="underline font-bold">
                  {d.tripTitle}
                </Link>
                {d.availableSlots != null && (
                  <span className={KICKER}>
                    {tf("pg.landing.placesLeft", { n: d.availableSlots })}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : null;
    case "related_destinations": {
      const list = block.pages.length
        ? block.pages
        : cities.map((c) => ({ ...c, image: null, imageAlt: null }));
      return list.length ? (
        <section className={SECTION}>
          <Heading block={block}>
            {block.title ||
              (page.pageType === "country"
                ? t("pg.landing.cities", "Cities")
                : t("pg.landing.nearby", "Nearby destinations"))}
          </Heading>
          <ul className="mt-4 flex flex-wrap gap-3">
            {list.map((c) => (
              <li key={c.path}>
                <Link
                  to={c.path as never}
                  className="inline-block border border-[var(--ink)] px-4 py-2 text-xs md:text-sm font-bold uppercase tracking-[0.14em] hover:bg-[var(--paleblue)]"
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null;
    }
    case "testimonials":
      return block.reviews.length ? (
        <section className={SECTION}>
          <Heading block={block}>
            {block.title || t("pg.landing.testimonials", "What travellers say")}
          </Heading>
          <ul className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            {block.reviews.map((r, i) => (
              <li key={i} className="border border-[var(--ink)] p-5">
                <blockquote className="text-sm md:text-base leading-relaxed">“{r.body}”</blockquote>
                {(r.author || r.context) && (
                  <p className={`${KICKER} mt-3`}>
                    {[r.author, r.context].filter(Boolean).join(" · ")}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : null;
    default:
      return null; // a block type this site does not show (e.g. Tours-only)
  }
}

/**
 * City / country landing page (SEO Phases 2–3, Admin → SEO → Landing Pages):
 * the page's blocks in their order, in the region hubs' frame and style.
 */
export function LandingView({
  page,
  trips,
  crumbs,
  cities = [],
  preview = false,
}: {
  page: LandingPage;
  /** The trips this page shows (mapping), in order. */
  trips: Trip[];
  crumbs: Crumb[];
  /** Country page on an older API: the published city pages of the country. */
  cities?: Array<{ path: string; name: string }>;
  /** SEO Phase 5: a draft shown through a signed preview link. */
  preview?: boolean;
}) {
  const place = page.city?.name || page.breadcrumbLabel;
  return (
    <PageFrame marquee="coral" marqueeMessage={place.toUpperCase()}>
      {preview && (
        <div
          role="status"
          className="px-6 md:px-10 py-3 bg-[var(--ink)] text-white text-xs md:text-sm font-bold uppercase tracking-[0.14em]"
        >
          {t("pg.landing.previewBanner", "Preview — this version is not public and is not indexed")}
        </div>
      )}
      {blocksToRender(page).map((block) => (
        <BlockView
          key={block.id}
          block={block}
          page={page}
          crumbs={crumbs}
          trips={trips}
          cities={cities}
        />
      ))}
      <section className="px-6 md:px-10 py-8">
        <p>
          <Link to="/trips" className="underline font-bold text-sm uppercase tracking-[0.14em]">
            {t("pg.regionPage.browseAll", "Browse all trips")}
          </Link>
        </p>
      </section>
    </PageFrame>
  );
}
