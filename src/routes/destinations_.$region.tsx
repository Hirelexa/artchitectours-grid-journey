import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { PageFrame } from "@/components/site/PageFrame";
import { TripCard, type Trip } from "@/components/site/TripCard";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { LandingView } from "@/components/site/LandingView";
import {
  fetchTrips,
  fetchDestinations,
  fetchLandingPage,
  fetchLandingPages,
  fetchLandingPreview,
} from "@/lib/api";
import { groupTripsByRegion } from "@/lib/regions";
import {
  landingCrumbs,
  landingJsonLd,
  landingPlainIntro,
  landingTrips,
  faqNodes,
  type LandingPage,
} from "@/lib/landing";
import {
  breadcrumbJsonLd,
  buildHead,
  canonicalUrl,
  clampText,
  graphJsonLd,
  itemListJsonLd,
  privateHead,
} from "@/lib/seo";
import { absoluteAssetUrl } from "@/lib/site";
import { t, tf } from "@/lib/i18n";
import { unitWord } from "@/lib/localize";

/**
 * Region hub (SEO-06 / SEO-16 / SEO-17): one crawlable, server-rendered page per
 * region with links to every trip in it. Replaces the old category pages of
 * artchitectourstravel.com (/european-architecture/, /american-architecture/…)
 * and the former /trips?region= filter, which now 301s here.
 *
 * SEO Phase 2: a slug that is not a region is looked up as a country landing
 * page (Admin → SEO → Country Landing Pages, /destinations/<country>); the
 * backend refuses country slugs that are region slugs.
 */
const REGION_COPY: Record<string, { h1: string; title: string; intro: string }> = {
  "european-architecture": {
    h1: "European architecture trips",
    title: "European Architecture Trips Guided by Architects",
    intro:
      "Architecture trips through Central and Northern Europe, designed and guided by architects: masters of modernism, contemporary practices and the cities that shaped them.",
  },
  "mediterranean-european-architecture": {
    h1: "Mediterranean architecture trips",
    title: "Mediterranean Architecture Trips Guided by Architects",
    intro:
      "Architecture trips around the Mediterranean and Southern Europe, designed and guided by architects: historic centres, modernism and contemporary landmarks.",
  },
  america: {
    h1: "Architecture trips in the Americas",
    title: "Architecture Trips in the Americas Guided by Architects",
    intro:
      "Architecture trips across North, Central and South America, designed and guided by architects: from skyscraper cities to Latin American modernism.",
  },
  "asia-and-oceania": {
    h1: "Architecture trips in Asia and Oceania",
    title: "Architecture Trips in Asia and Oceania Guided by Architects",
    intro:
      "Architecture trips in Asia and Oceania, designed and guided by architects: traditional building cultures alongside contemporary architecture.",
  },
  "africa-and-middle-east": {
    h1: "Architecture trips in Africa and the Middle East",
    title: "Architecture Trips in Africa and the Middle East",
    intro:
      "Architecture trips in Africa and the Middle East, designed and guided by architects: historic medinas, new cities and contemporary landmarks.",
  },
};

/** The region's copy in the site language (keys pg.regionPage.<slug>.*). */
function copyFor(slug: string, name: string) {
  const copy = REGION_COPY[slug];
  if (copy) {
    return {
      h1: t(`pg.regionPage.${slug}.h1`, copy.h1),
      title: t(`pg.regionPage.${slug}.title`, copy.title),
      intro: t(`pg.regionPage.${slug}.intro`, copy.intro),
    };
  }
  return {
    h1: tf("pg.regionPage.other.h1", { name }),
    title: tf("pg.regionPage.other.title", { name }),
    intro: tf("pg.regionPage.other.intro", { name }),
  };
}

/** A region's name in the site language; the API's region name stays the key
 *  (slug, filters). Same keys on /trips and /destinations. */
function regionLabel(region: { slug: string; name: string }): string {
  return t(`pg.region.${region.slug}`, region.name);
}

export const Route = createFileRoute("/destinations_/$region")({
  staleTime: 0,
  // SEO Phase 5: ?preview=<signed token> shows a draft country page (noindex).
  validateSearch: (search: Record<string, unknown>): { preview?: string } =>
    typeof search.preview === "string" && search.preview ? { preview: search.preview } : {},
  loaderDeps: ({ search }) => ({ preview: search.preview }),
  loader: async ({ params, deps }) => {
    const [trips, destinations] = await Promise.all([fetchTrips(), fetchDestinations()]);
    const regions = groupTripsByRegion(trips, destinations).filter((r) => r.trips.length > 0);
    const region = regions.find((r) => r.slug === params.region);
    if (!region || deps.preview) {
      const lookup = deps.preview
        ? { page: await fetchLandingPreview(deps.preview), redirect: null }
        : await fetchLandingPage(`/destinations/${params.region}`.toLowerCase());
      if (lookup.redirect) throw redirect({ href: lookup.redirect, statusCode: 301 });
      const page = lookup.page;
      if (!page || page.pageType !== "country") throw notFound();
      const cities = (await fetchLandingPages())
        .filter((p) => p.pageType === "city" && p.country === page.country)
        .map((p) => ({ path: p.path, name: p.breadcrumbLabel }))
        .sort((a, b) => a.name.localeCompare(b.name));
      const landing: CountryLanding = { page, trips: landingTrips(page, trips), cities };
      return {
        region: null,
        others: [] as Array<{ slug: string; name: string; count: number }>,
        landing,
        hreflang: page.alternates,
        preview: Boolean(deps.preview),
      };
    }
    return {
      region,
      others: regions
        .filter((r) => r.slug !== region.slug)
        .map((r) => ({ slug: r.slug, name: r.name, count: r.trips.length })),
      landing: null as CountryLanding | null,
      preview: false,
    };
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) return privateHead(t("pg.regionPage.notFound", "Destination not found"));
    if (loaderData.landing && loaderData.preview) {
      return privateHead(`${t("tp.preview", "Preview")} – ${loaderData.landing.page.h1}`);
    }
    if (loaderData.landing) return countryHead(loaderData.landing);
    const { region } = loaderData;
    if (!region) return privateHead(t("pg.regionPage.notFound", "Destination not found"));
    const copy = copyFor(region.slug, regionLabel(region));
    const path = `/destinations/${params.region}`;
    return buildHead({
      title: copy.title,
      description: `${copy.intro} ${tf("pg.regionPage.metaCount", { n: region.trips.length })}`,
      path,
      image: region.image,
      jsonLd: graphJsonLd([
        breadcrumbJsonLd([
          { name: t("nav.destinations", "Destinations"), path: "/destinations" },
          { name: regionLabel(region), path },
        ]),
        itemListJsonLd(
          copy.h1,
          region.trips.map((t) => ({ name: t.destination, path: `/trips/${t.slug}` })),
        ),
      ]),
    });
  },
  component: RegionPage,
  notFoundComponent: () => (
    <PageFrame>
      <div className="p-10">
        <h1 className="text-2xl font-bold uppercase">
          {t("pg.regionPage.notFound", "Destination not found")}
        </h1>
        <p className="mt-3">
          <Link to="/destinations" className="underline font-bold">
            {t("pg.regionPage.seeAll", "See all destinations")}
          </Link>
        </p>
      </div>
    </PageFrame>
  ),
});

const KICKER = "text-xs md:text-sm font-bold tracking-[0.14em] uppercase text-[var(--ink)]";

type CountryLanding = {
  page: LandingPage;
  trips: Trip[];
  cities: Array<{ path: string; name: string }>;
};

function countryHead({ page, trips, cities }: CountryLanding) {
  const crumbs = landingCrumbs(page, t("nav.destinations", "Destinations"));
  const nodes = [
    ...(page.schemaTypes.includes("BreadcrumbList") ? [breadcrumbJsonLd(crumbs)] : []),
    ...(page.schemaTypes.includes("ItemList") && (cities.length || trips.length)
      ? [
          itemListJsonLd(
            page.h1,
            cities.length
              ? cities.map((c) => ({ name: c.name, path: c.path }))
              : trips.map((trip) => ({ name: trip.destination, path: `/trips/${trip.slug}` })),
          ),
        ]
      : []),
    ...landingJsonLd(page, canonicalUrl(page.path), absoluteAssetUrl(page.heroImage) ?? undefined),
    ...faqNodes(page),
  ];
  return buildHead({
    title: page.h1,
    description: clampText(landingPlainIntro(page)),
    path: page.path,
    image: page.heroImage,
    imageAlt: page.heroAlt ?? undefined,
    jsonLd: nodes.length ? graphJsonLd(nodes) : undefined,
  });
}

function RegionPage() {
  const { region, others, landing, preview } = Route.useLoaderData();
  if (landing) {
    return (
      <LandingView
        preview={preview}
        page={landing.page}
        trips={landing.trips}
        cities={landing.cities}
        crumbs={landingCrumbs(landing.page, t("nav.destinations", "Destinations"))}
      />
    );
  }
  if (!region) return null;
  const name = regionLabel(region);
  const copy = copyFor(region.slug, name);
  const count = region.trips.length;

  return (
    <PageFrame
      marquee="coral"
      marqueeMessage={tf("pg.regionPage.marquee", { region: name.toUpperCase() })}
    >
      <section className="px-6 md:px-10 py-10 border-b border-[var(--ink)]">
        <Breadcrumbs
          items={[{ name: t("nav.destinations", "Destinations"), path: "/destinations" }, { name }]}
        />
        <h1 className="text-3xl md:text-5xl font-bold uppercase leading-[0.95] mt-4">{copy.h1}</h1>
        <p className="mt-3 text-sm md:text-base leading-relaxed max-w-2xl text-[var(--ink)] font-medium">
          {copy.intro}
        </p>
        <p className={`${KICKER} mt-4`}>
          {count} {unitWord(count, "trip")}
        </p>
      </section>

      <section
        aria-label={tf("pg.regionPage.tripsLabel", { region: name })}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
      >
        {region.trips.map((t) => (
          <div key={t.slug} className="border-b border-r border-[var(--ink)] flex flex-col h-full">
            <TripCard trip={t} />
          </div>
        ))}
      </section>

      {others.length > 0 && (
        <section className="px-6 md:px-10 py-8 border-t border-[var(--ink)]">
          <h2 className="text-xl md:text-2xl font-bold uppercase">
            {t("pg.regionPage.otherRegions", "Other regions")}
          </h2>
          <ul className="mt-4 flex flex-wrap gap-3">
            {others.map((o) => (
              <li key={o.slug}>
                <Link
                  to="/destinations/$region"
                  params={{ region: o.slug }}
                  className="inline-block border border-[var(--ink)] px-4 py-2 text-xs md:text-sm font-bold uppercase tracking-[0.14em] hover:bg-[var(--paleblue)]"
                >
                  {regionLabel(o)} ({o.count})
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6">
            <Link to="/trips" className="underline font-bold text-sm uppercase tracking-[0.14em]">
              {t("pg.regionPage.browseAll", "Browse all trips")}
            </Link>
          </p>
        </section>
      )}
    </PageFrame>
  );
}
