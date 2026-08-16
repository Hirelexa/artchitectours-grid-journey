import { createFileRoute, Link } from "@tanstack/react-router";
import { PageFrame } from "@/components/site/PageFrame";
import { fetchTrips } from "@/lib/api";
import { canonicalLink } from "@/lib/seo";

export const Route = createFileRoute("/trips/next-departures")({
  loader: async () => {
    const allOpen = await fetchTrips({ status: "Open" });
    return allOpen.filter(
      (t) => t.price && t.price.trim() !== "" && !t.price.toLowerCase().includes("on request")
    );
  },
  head: ({ match }) => ({
    meta: [
      { title: "Next Departures — Artchitectours" },
      { name: "description", content: "Upcoming architectural trip departures. Book your next journey." },
      { property: "og:title", content: "Next Departures — Artchitectours" },
      { property: "og:description", content: "Upcoming architectural trip departures." },
    ],
    links: [canonicalLink(match.pathname)],
  }),
  component: NextDepartures,
});

const M = "NEXT DEPARTURES · NEXT DEPARTURES · NEXT DEPARTURES · NEXT DEPARTURES · NEXT DEPARTURES";

const BADGE_TOPS = ["22%", "58%", "38%", "66%"];

function NextDepartures() {
  const open = Route.useLoaderData();

  return (
    <PageFrame marquee="coral" marqueeMessage={M}>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-10 px-6 md:px-10 py-8 md:py-10">
        {open.map((t, i) => {
          const side = i % 2 === 0 ? "right" : "left";
          const top = BADGE_TOPS[i % BADGE_TOPS.length];
          return (
            <Link
              key={t.slug}
              to="/trips/$slug"
              params={{ slug: t.slug }}
              className="group flex flex-col"
            >
              <div className="bg-[var(--ink)] text-[var(--paper)] px-3 py-3 text-sm md:text-base font-bold uppercase tracking-wide text-center">
                {t.destination}
              </div>
              <div className="relative aspect-[3/5]">
                <div className="absolute inset-0 overflow-hidden">
                  <img
                    src={t.image}
                    alt={t.destination}
                    loading="lazy"
                    width={500}
                    height={833}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <span
                  className={
                    "absolute -translate-y-1/2 z-10 whitespace-nowrap rounded-full bg-[var(--coral)] text-[var(--paper)] border border-[var(--ink)] px-4 py-2 text-sm md:text-base font-bold shadow-sm " +
                    (side === "right"
                      ? "right-0 translate-x-3 md:translate-x-5"
                      : "left-0 -translate-x-3 md:-translate-x-5")
                  }
                  style={{ top }}
                >
                  {`price ${t.price}`}
                </span>
              </div>
              <div className="bg-[var(--ink)] text-[var(--paper)] px-3 py-3 text-sm md:text-base font-bold uppercase tracking-wide text-center">
                {t.dates}
              </div>
            </Link>
          );
        })}
      </section>
    </PageFrame>
  );
}