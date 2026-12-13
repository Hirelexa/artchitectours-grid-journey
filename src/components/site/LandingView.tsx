import { Link } from "@tanstack/react-router";
import { PageFrame } from "@/components/site/PageFrame";
import { TripCard, type Trip } from "@/components/site/TripCard";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { sanitizeRichHtml } from "@/lib/richText";
import type { Crumb } from "@/lib/seo";
import type { LandingPage } from "@/lib/landing";
import { t, tf } from "@/lib/i18n";
import { unitWord } from "@/lib/localize";

const KICKER = "text-xs md:text-sm font-bold tracking-[0.14em] uppercase text-[var(--ink)]";

/**
 * City / country landing page (SEO Phase 2, Admin → SEO → Landing Pages): same
 * frame, breadcrumb, heading and trip grid as the region hubs.
 */
export function LandingView({
  page,
  trips,
  crumbs,
  cities = [],
}: {
  page: LandingPage;
  trips: Trip[];
  crumbs: Crumb[];
  /** Country page: the published city pages of the country. */
  cities?: Array<{ path: string; name: string }>;
}) {
  const place = page.city?.name || page.breadcrumbLabel;
  const intro = sanitizeRichHtml(page.intro);
  // The current page is the last crumb (plain text, no link).
  const visibleCrumbs = crumbs.map((c, i) => (i === crumbs.length - 1 ? { name: c.name } : c));
  return (
    <PageFrame marquee="coral" marqueeMessage={place.toUpperCase()}>
      <section className="px-6 md:px-10 py-10 border-b border-[var(--ink)]">
        <Breadcrumbs items={visibleCrumbs} />
        <h1 className="text-3xl md:text-5xl font-bold uppercase leading-[0.95] mt-4">{page.h1}</h1>
        {page.heroImage && (
          <img
            src={page.heroImage}
            alt={page.heroAlt ?? ""}
            className="mt-6 w-full max-h-[460px] object-cover border border-[var(--ink)]"
            loading="eager"
            fetchPriority="high"
            decoding="async"
          />
        )}
        {intro && (
          <div
            className="rich-text mt-6 text-sm md:text-base leading-relaxed max-w-3xl text-[var(--ink)] font-medium"
            dangerouslySetInnerHTML={{ __html: intro }}
          />
        )}
        <p className={`${KICKER} mt-4`}>
          {trips.length} {unitWord(trips.length, "trip")}
        </p>
      </section>

      {cities.length > 0 && (
        <section className="px-6 md:px-10 py-8 border-b border-[var(--ink)]">
          <h2 className="text-xl md:text-2xl font-bold uppercase">
            {t("pg.landing.cities", "Cities")}
          </h2>
          <ul className="mt-4 flex flex-wrap gap-3">
            {cities.map((c) => (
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
      )}

      {trips.length > 0 ? (
        <section
          aria-label={tf("pg.landing.tripsLabel", { place })}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
        >
          {trips.map((trip) => (
            <div
              key={trip.slug}
              className="border-b border-r border-[var(--ink)] flex flex-col h-full"
            >
              <TripCard trip={trip} />
            </div>
          ))}
        </section>
      ) : (
        <section className="px-6 md:px-10 py-8">
          <p className="text-sm md:text-base max-w-2xl">
            {t(
              "pg.landing.noTrips",
              "No trips are scheduled here at the moment. Browse all our trips or ask us for a tailor-made itinerary.",
            )}
          </p>
        </section>
      )}

      <section className="px-6 md:px-10 py-8 border-t border-[var(--ink)]">
        <p>
          <Link to="/trips" className="underline font-bold text-sm uppercase tracking-[0.14em]">
            {t("pg.regionPage.browseAll", "Browse all trips")}
          </Link>
        </p>
      </section>
    </PageFrame>
  );
}
