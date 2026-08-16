import { createFileRoute, Link } from "@tanstack/react-router";
import { PageFrame } from "@/components/site/PageFrame";
import { fetchTrips, fetchDestinations } from "@/lib/api";
import { groupTripsByRegion } from "@/lib/regions";
import barcelona from "@/assets/trip-barcelona.jpg";
import chicago from "@/assets/trip-chicago.jpg";
import tokyo from "@/assets/trip-tokyo.jpg";
import marrakech from "@/assets/trip-marrakech.jpg";
import { canonicalLink } from "@/lib/seo";

export const Route = createFileRoute("/destinations")({
  // Trip/destination content is edited live from the CRM, so cached loader
  // data must not be reused — otherwise live-sync updates never show up
  // (see the identical comment on routes/trips.index.tsx).
  staleTime: 0,
  loader: async () => {
    const [trips, destinations] = await Promise.all([fetchTrips(), fetchDestinations()]);
    return { trips, destinations };
  },
  head: ({ match }) => ({
    meta: [
      { title: "Destinations — Artchitectours" },
      {
        name: "description",
        content: "Explore architectural trips by region — Europe, the Americas, Asia and the Middle East.",
      },
      { property: "og:title", content: "Destinations — Artchitectours" },
      { property: "og:description", content: "Explore architectural trips by region." },
    ],
    links: [canonicalLink(match.pathname)],
  }),
  component: DestinationsPage,
});

const REGION_IMAGES: Record<string, string> = {
  "european-architecture": barcelona,
  "mediterranean-european-architecture": barcelona,
  america: chicago,
  "asia-and-oceania": tokyo,
  "africa-and-middle-east": marrakech,
};
const FALLBACK_REGION_IMAGE = barcelona;

const M = "DESTINATIONS · DESTINATIONS · DESTINATIONS · DESTINATIONS · DESTINATIONS";
const KICKER = "text-[11px] tracking-[0.22em] uppercase";

function DestinationsPage() {
  const { trips, destinations } = Route.useLoaderData();
  const regions = groupTripsByRegion(trips, destinations);

  return (
    <PageFrame marquee="coral" marqueeMessage={M}>
      <section className="px-6 md:px-10 py-10 border-b border-[var(--ink)]">
        <div className={KICKER}>Trips / Destinations</div>
        <h1 className="text-3xl md:text-5xl font-bold uppercase leading-[0.95] mt-2">
          Explore by region
        </h1>
        <p className="mt-3 text-sm md:text-[15px] leading-relaxed max-w-2xl">
          Architecture doesn't sit still. Pick a region below to jump straight into the departures,
          landmarks and studios curated there.
        </p>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 border-b border-[var(--ink)]">
        {regions.map((region, i) => {
          const count = region.trips.length;
          if (!count) return null;
          return (
            <Link
              key={region.slug}
              to="/trips"
              search={{ region: region.slug }}
              className={
                "group relative flex aspect-[4/3] sm:aspect-[16/10] overflow-hidden border-b border-[var(--ink)] " +
                (i % 2 === 0 ? "sm:border-r" : "")
              }
            >
              <img
                src={region.image || REGION_IMAGES[region.slug] || FALLBACK_REGION_IMAGE}
                alt={region.name}
                loading="lazy"
                width={800}
                height={500}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-[var(--ink)] opacity-0 transition-opacity duration-500 group-hover:opacity-15" />
              <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

              <div className="relative flex flex-1 flex-col justify-between p-6 md:p-8">
                <span className="inline-block w-fit bg-[var(--paper)] text-[var(--ink)] border border-[var(--ink)] px-3 py-1 text-[10px] tracking-[0.22em] uppercase">
                  {count} {count === 1 ? "trip" : "trips"}
                </span>
                <h2 className="text-white text-3xl md:text-5xl font-bold uppercase leading-[0.9] drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)] transition-transform duration-400 ease-out group-hover:-translate-y-14 md:group-hover:-translate-y-16">
                  {region.name}
                </h2>
              </div>

              <div className="absolute bottom-0 left-0 right-0 h-14 md:h-16 bg-[var(--coral)] text-[var(--paper)] flex items-center justify-between px-6 md:px-8 translate-y-full transition-transform duration-400 ease-out group-hover:translate-y-0">
                <span className="text-[11px] tracking-[0.22em] uppercase font-bold">View trips</span>
                <span
                  aria-hidden
                  className="text-lg transition-transform duration-300 ease-out group-hover:translate-x-1"
                >
                  →
                </span>
              </div>
            </Link>
          );
        })}
      </section>

      <section className="px-6 md:px-10 py-8 flex items-center justify-between flex-wrap gap-4">
        <span className={KICKER}>
          {trips.length} trips across {regions.length} regions
        </span>
        <Link
          to="/trips"
          hash="destinations"
          className="bg-[var(--ink)] text-white font-bold px-4 py-2 text-[11px] tracking-[0.22em] uppercase hover:bg-[oklch(0.25_0_0)] transition-colors"
        >
          Browse full list →
        </Link>
      </section>
    </PageFrame>
  );
}
