import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { PageFrame } from "@/components/site/PageFrame";
import { fetchTrip, fetchTrips } from "@/lib/api";
import { TripGridDetail } from "@/components/site/TripGridDetail";

import { cleanRawMarkup } from "@/lib/sanitizeProgramText";
import { canonicalLink } from "@/lib/seo";

export const Route = createFileRoute("/trips/$slug")({
  // Trip content is edited live from the CRM, so cached loader data must not be
  // reused across visits — otherwise edits don't show up until a hard refresh.
  staleTime: 0,
  loader: async ({ params }) => {
    const trip = await fetchTrip(params.slug);
    if (!trip) throw notFound();
    const otherTrips = await fetchTrips({ exclude: params.slug, limit: 4 });
    return { trip, otherTrips };
  },
  head: ({ loaderData, match }) => {
    if (!loaderData) {
      return { meta: [{ title: "Trip not found — Artchitectours" }, { name: "robots", content: "noindex" }] };
    }
    const { trip } = loaderData;
    const cleanDestination = cleanRawMarkup(trip.destination);
    const cleanDates = cleanRawMarkup(trip.dates);
    // Always fall back to the templated sentence below when trip.intro is missing, so every
    // trip page gets a real, unique meta description instead of silently inheriting the root's
    // generic one (confirmed missing on at least one live trip page during the SEO audit).
    const metaDesc = cleanRawMarkup(
      trip.intro
        ? `${cleanDestination} Architectural Journey: ${trip.intro.slice(0, 150)}...`
        : `Architect-led travel to ${cleanDestination}. ${cleanDates}. Private access, studio visits, and landmark architecture.`
    );

    return {
      meta: [
        { title: `${cleanDestination} Architectural Trip — Artchitectours` },
        { name: "description", content: metaDesc },
        { property: "og:title", content: `${cleanDestination} Architectural Trip — Artchitectours` },
        { property: "og:description", content: metaDesc },
      ],
      links: [canonicalLink(match.pathname)],
    };
  },
  component: TripDetail,
  notFoundComponent: () => (
    <PageFrame><div className="p-10 uppercase tracking-[0.22em] font-mono">Trip not found</div></PageFrame>
  ),
  errorComponent: () => (
    <PageFrame><div className="p-10 uppercase tracking-[0.22em] font-mono">Something went wrong fetching trip data</div></PageFrame>
  ),
});

function TripDetail() {
  const { trip, otherTrips } = Route.useLoaderData();

  const marqueeLine =
    `${trip.destination.toUpperCase()} · ${trip.dates.toUpperCase()} · ` +
    `${trip.participants ? trip.participants.toUpperCase() + " PARTICIPANTS" : "LIMITED GROUP"} · ` +
    `${(trip.highlightsTag ?? "ARCHITECT-LED HIGHLIGHTS").toUpperCase()}`;

  return (
    <PageFrame>
      {/* Red scrolling marquee strip */}
      <div className="bg-[var(--coral)] text-[var(--paper)] border-b border-[var(--ink)] overflow-hidden h-[36px] md:h-[42px] flex items-center">
        <div className="marquee-fast text-[12px] md:text-[13px] tracking-[0.22em] uppercase font-bold px-3">
          <span>{marqueeLine} · {marqueeLine} · </span>
          <span aria-hidden>{marqueeLine} · {marqueeLine} · </span>
        </div>
      </div>

      {/* Main 3-Column Reference UI Layout */}
      <div className="p-4 md:p-8 bg-[var(--paper)] border-b border-[var(--ink)]">
        {/* key={trip.slug} forces a remount when navigating between trips —
            TripGridDetail seeds selectedDeparture/selectedReturn/selectedStar
            etc. from `trip` via useState only once at mount, so without a
            remount it keeps showing the previous trip's selected date. */}
        <TripGridDetail key={trip.slug} trip={trip} />
      </div>

      {/* More departures section */}
      <section className="border-t border-[var(--ink)]">
        <div className="px-6 md:px-10 py-8 border-b border-[var(--ink)]">
          <h2 className="text-2xl md:text-4xl font-bold uppercase font-mono">More departures</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
          {otherTrips.map((t) => (
            <Link
              key={t.slug}
              to="/trips/$slug"
              params={{ slug: t.slug }}
              className="group block border-b border-r border-[var(--ink)]"
            >
              <div className="aspect-[4/5] overflow-hidden border-b border-[var(--ink)]">
                <img
                  src={t.image}
                  alt={t.destination}
                  loading="lazy"
                  width={500}
                  height={600}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="px-3 py-2 flex items-center justify-between text-[11px] tracking-[0.22em] uppercase font-mono">
                <span className="font-bold">{t.destination}</span>
                <span>{t.status ?? t.month}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </PageFrame>
  );
}