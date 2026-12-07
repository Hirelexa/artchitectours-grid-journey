import { createFileRoute, Link } from "@tanstack/react-router";
import { PageFrame } from "@/components/site/PageFrame";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { fetchTrips, fetchDestinations, isCatalogTrip } from "@/lib/api";
import { groupTripsByRegion } from "@/lib/regions";
import { breadcrumbJsonLd, buildHead, graphJsonLd, itemListJsonLd } from "@/lib/seo";
import barcelona from "@/assets/trip-barcelona.jpg";
import chicago from "@/assets/trip-chicago.jpg";
import tokyo from "@/assets/trip-tokyo.jpg";
import marrakech from "@/assets/trip-marrakech.jpg";
import { responsiveImg, SIZES } from "@/lib/images";
import { t, tf } from "@/lib/i18n";
import { unitWord } from "@/lib/localize";

export const Route = createFileRoute("/destinations")({
  // Trip/destination content is edited live from the CRM, so cached loader
  // data must not be reused — otherwise live-sync updates never show up
  // (see the identical comment on routes/trips.index.tsx).
  staleTime: 0,
  loader: async () => {
    const [trips, destinations] = await Promise.all([fetchTrips(), fetchDestinations()]);
    return { trips, destinations };
  },
  head: ({ loaderData }) => {
    const regions = loaderData
      ? groupTripsByRegion(loaderData.trips, loaderData.destinations).filter((r) => r.trips.length)
      : [];
    return buildHead({
      title: t("pg.dest.metaTitle", "Architecture Trip Destinations by Region"),
      description: t(
        "pg.dest.metaDescription",
        "Architecture trips by region, curated and guided by architects: Europe, the Mediterranean, the Americas, Asia and Oceania, Africa and the Middle East.",
      ),
      path: "/destinations",
      jsonLd: graphJsonLd([
        breadcrumbJsonLd([{ name: t("nav.destinations", "Destinations"), path: "/destinations" }]),
        itemListJsonLd(
          t("pg.dest.listName", "Architecture trip regions"),
          regions.map((r) => ({ name: regionLabel(r), path: `/destinations/${r.slug}` })),
        ),
      ]),
    });
  },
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

const M = t(
  "pg.dest.marquee",
  "DESTINATIONS · DESTINATIONS · DESTINATIONS · DESTINATIONS · DESTINATIONS",
);
const KICKER = "text-xs md:text-sm font-bold tracking-[0.14em] uppercase text-[var(--ink)]";

/** A region's name in the site language; the API's region name stays the key
 *  (slug, sorting). Same keys on /trips. */
function regionLabel(region: { slug: string; name: string }): string {
  return t(`pg.region.${region.slug}`, region.name);
}

function DestinationsPage() {
  const { trips, destinations } = Route.useLoaderData();
  const catalogTrips = trips.filter(isCatalogTrip);
  const regions = groupTripsByRegion(catalogTrips, destinations);

  return (
    <PageFrame marquee="coral" marqueeMessage={M}>
      <section className="px-6 md:px-10 py-10 border-b border-[var(--ink)]">
        <Breadcrumbs
          items={[
            { name: t("nav.trips", "Trips"), path: "/trips" },
            { name: t("nav.destinations", "Destinations") },
          ]}
        />
        <h1 className="text-3xl md:text-5xl font-bold uppercase leading-[0.95] mt-2">
          {t("pg.dest.heading", "Architecture trips by region")}
        </h1>
        <p className="mt-3 text-sm md:text-base leading-relaxed max-w-2xl text-[var(--ink)] font-medium">
          {t(
            "pg.dest.intro",
            "Architecture doesn't sit still. Pick a region below to jump straight into the departures, landmarks and studios curated there.",
          )}
        </p>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 border-b border-[var(--ink)]">
        {regions.map((region, i) => {
          const count = region.trips.length;
          if (!count) return null;
          return (
            <Link
              key={region.slug}
              to="/destinations/$region"
              params={{ region: region.slug }}
              className={
                "group relative flex aspect-[4/3] sm:aspect-[16/10] overflow-hidden border-b border-[var(--ink)] " +
                (i % 2 === 0 ? "sm:border-r" : "")
              }
            >
              <img
                {...responsiveImg(
                  region.image || REGION_IMAGES[region.slug] || FALLBACK_REGION_IMAGE,
                  "(min-width: 640px) 50vw, 100vw",
                )}
                alt={regionLabel(region)}
                loading="lazy"
                width={800}
                height={500}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-[var(--ink)] opacity-0 transition-opacity duration-500 group-hover:opacity-15" />
              <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

              <div className="relative flex flex-1 flex-col justify-between p-6 md:p-8">
                <span className="inline-block w-fit bg-[var(--paper)] text-[var(--ink)] border border-[var(--ink)] px-3 py-1.5 text-xs md:text-sm tracking-[0.14em] uppercase font-bold">
                  {count} {unitWord(count, "trip")}
                </span>
                <h2 className="text-white text-3xl md:text-5xl font-bold uppercase leading-[0.9] drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)] transition-transform duration-400 ease-out group-hover:-translate-y-14 md:group-hover:-translate-y-16">
                  {regionLabel(region)}
                </h2>
              </div>

              <div className="absolute bottom-0 left-0 right-0 h-14 md:h-16 bg-[var(--coral)] text-[var(--ink)] flex items-center justify-between px-6 md:px-8 translate-y-full transition-transform duration-400 ease-out group-hover:translate-y-0">
                <span className="text-xs md:text-sm tracking-[0.14em] uppercase font-bold">
                  {t("pg.dest.viewTrips", "View trips")}
                </span>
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
          {tf("pg.dest.summary", { trips: catalogTrips.length, regions: regions.length })}
        </span>
        <Link
          to="/trips"
          className="bg-[var(--ink)] text-white font-bold px-5 py-2.5 text-xs md:text-sm tracking-[0.14em] uppercase hover:bg-[oklch(0.25_0_0)] transition-colors"
        >
          {t("pg.dest.browseAll", "Browse full list →")}
        </Link>
      </section>
    </PageFrame>
  );
}
