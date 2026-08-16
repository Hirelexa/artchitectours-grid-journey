import { createFileRoute } from "@tanstack/react-router";
import hero from "@/assets/hero-architecture.jpg";
import { PageFrame } from "@/components/site/PageFrame";
import { MapSection } from "@/components/site/MapSection";
import { CalendarGrid } from "@/components/site/CalendarGrid";
import { MapHighlightProvider } from "@/components/site/MapHighlightContext";
import { fetchTrips, fetchCmsPage, getCmsSection } from "@/lib/api";
import { usePageZoom } from "@/lib/usePageZoom";
import { canonicalLink } from "@/lib/seo";

const HERO_FALLBACK_TITLE =
  "EXPLORE THE CLASSICS AND THE NEWEST IN ARCHITECTURE FROM ALL OVER THE WORLD.";

export const Route = createFileRoute("/")({
  loader: async () => {
    const [trips, cmsPage] = await Promise.all([fetchTrips(), fetchCmsPage("home")]);
    return { trips, cmsPage };
  },
  head: ({ match }) => ({
    meta: [
      { title: "Artchitectours — Travel : Live the Architecture" },
      {
        name: "description",
        content:
          "Travel agency expert in architectural trips. Curated by architects.",
      },
      { property: "og:title", content: "Artchitectours" },
      {
        property: "og:description",
        content: "Travel : Live the Architecture",
      },
    ],
    links: [canonicalLink(match.pathname)],
  }),
  component: Index,
});

function Index() {
  const { trips, cmsPage } = Route.useLoaderData();
  usePageZoom();
  const heroSection = getCmsSection(cmsPage, "hero");
  const heroTitle = heroSection?.title || HERO_FALLBACK_TITLE;
  const heroImage = heroSection?.imageUrl || hero;
  const mapMarqueeTop = getCmsSection(cmsPage, "map_marquee_top");
  const mapMarqueeBottom = getCmsSection(cmsPage, "map_marquee_bottom");
  const scheduled = getCmsSection(cmsPage, "scheduled_packages");
  const proposed = getCmsSection(cmsPage, "proposed_trips");
  return (
    <PageFrame navCollapsible={false}>
      <section className="relative w-full flex-1 min-h-[560px] sm:min-h-[640px] lg:min-h-[720px] overflow-hidden border-b border-[var(--ink)]">
        <img
          src={heroImage}
          alt="Architectural building"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/15 to-black/50" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center text-white uppercase leading-[1.1] tracking-[-0.02em] font-extrabold px-6 max-w-4xl drop-shadow-[0_2px_18px_rgba(0,0,0,0.65)]">
            <h1 className="m-0 text-[24px] sm:text-[32px] md:text-[42px] lg:text-[50px] font-extrabold tracking-tight">
              {heroTitle}
            </h1>
          </div>
        </div>
      </section>
      <MapHighlightProvider>
        <MapSection trips={trips} topMarquee={mapMarqueeTop?.title ?? undefined} bottomMarquee={mapMarqueeBottom?.title ?? undefined} />
        <CalendarGrid
          trips={trips}
          copy={{
            scheduledMarquee: scheduled?.body ?? undefined,
            scheduledHeading: scheduled?.title ?? undefined,
            scheduledSubtitle: scheduled?.subtitle ?? undefined,
            proposedHeading: proposed?.title ?? undefined,
            proposedSubtitle: proposed?.subtitle ?? undefined,
            proposedFooter: proposed?.body ?? undefined,
            proposedLinks: proposed?.items?.map((i) => i.linkUrl ?? undefined),
            proposedItems: proposed?.items,
          }}
        />
      </MapHighlightProvider>
    </PageFrame>
  );
}