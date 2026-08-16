import { createFileRoute, Link } from "@tanstack/react-router";
import { PageFrame } from "@/components/site/PageFrame";
import { TripCard } from "@/components/site/TripCard";
import { fetchTrips, fetchDestinations } from "@/lib/api";
import { groupTripsByRegion } from "@/lib/regions";
import { usePageZoom } from "@/lib/usePageZoom";
import { canonicalLink, humanizeSlug } from "@/lib/seo";

type TripsSearch = { region?: string };

export const Route = createFileRoute("/trips/")({
  // Trip content is edited live from the CRM, so cached loader data must not be
  // reused across visits — otherwise edits don't show up until a hard refresh.
  staleTime: 0,
  loader: async () => {
    const [trips, destinations] = await Promise.all([fetchTrips(), fetchDestinations()]);
    return { trips, destinations };
  },
  validateSearch: (search: Record<string, unknown>): TripsSearch => ({
    region: typeof search.region === "string" ? search.region : undefined,
  }),
  head: ({ match }) => {
    const region = match.search.region;
    const regionName = region ? humanizeSlug(region) : undefined;
    const title = regionName ? `${regionName} Architecture Trips — Artchitectours` : "Trips — Artchitectours";
    const description = regionName
      ? `Architectural trips curated by architects in ${regionName}.`
      : "Architectural trips curated by architects across the world.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
      // Canonicalizes every ?region= filter view back to the base listing — the region views
      // aren't yet separately indexable pages (see the migration audit's site-architecture
      // recommendation to give each region a real path, e.g. /trips/region/europe).
      links: [canonicalLink(match.pathname)],
    };
  },
  component: TripsIndex,
});

function TripsIndex() {
  usePageZoom();
  const { trips: allTrips, destinations } = Route.useLoaderData();
  const { region: regionSlug } = Route.useSearch();
  const regions = groupTripsByRegion(allTrips, destinations);
  const activeRegion = regions.find((r) => r.slug === regionSlug);
  const regionsToShow = activeRegion ? [activeRegion] : regions;

  const headingCount = activeRegion ? activeRegion.trips.length : allTrips.length;

  return (
    <PageFrame>
      <section id="destinations">
        <div className="px-6 md:px-10 py-8 border-b border-[var(--ink)] flex items-end justify-between flex-wrap gap-4">
          <h1 className="text-3xl md:text-5xl font-bold uppercase leading-[0.95]">
            {activeRegion ? activeRegion.name : "All Destinations"}
          </h1>
          <span className="text-[11px] tracking-[0.22em] uppercase">
            {headingCount} {headingCount === 1 ? "trip" : "trips"}{activeRegion ? "" : " / 2026"}
          </span>
        </div>
        {regionsToShow.map((region, i) => {
          const trips = region.trips;
          if (!trips.length) return null;
          return (
            <div key={region.slug} id={region.slug} className="scroll-mt-[52px]">
              {!activeRegion && (
                <div className="flex items-center gap-4 md:gap-6 px-6 md:px-10 py-6 md:py-8 border-b border-t-4 border-t-[var(--coral)] border-[var(--ink)] bg-[oklch(0.97_0.008_235)]">
                  <span aria-hidden className="text-3xl md:text-5xl font-bold text-[var(--coral)] leading-none shrink-0">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h2 className="flex-1 min-w-0 text-2xl md:text-4xl font-bold uppercase leading-[0.95] tracking-tight">
                    {region.name}
                  </h2>
                  <span className="shrink-0 text-[11px] tracking-[0.22em] uppercase border border-[var(--ink)] bg-[var(--paper)] px-3 py-1.5">
                    {trips.length} {trips.length === 1 ? "trip" : "trips"}
                  </span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
                {trips.map((t) => (
                  <div key={t.slug} className="border-b border-r border-[var(--ink)]">
                    <TripCard trip={t} />
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        {activeRegion && (
          <div className="px-6 md:px-10 py-10 flex justify-center border-t border-[var(--ink)]">
            <Link
              to="/trips"
              className="bg-[var(--ink)] text-white font-bold px-6 py-3 text-[11px] tracking-[0.22em] uppercase hover:bg-[oklch(0.25_0_0)] transition-colors"
            >
              View all destinations
            </Link>
          </div>
        )}
      </section>
    </PageFrame>
  );
}
