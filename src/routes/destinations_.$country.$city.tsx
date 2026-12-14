import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { PageFrame } from "@/components/site/PageFrame";
import { LandingView } from "@/components/site/LandingView";
import { fetchLandingPage, fetchLandingPages, fetchLandingPreview, fetchTrips } from "@/lib/api";
import {
  faqNodes,
  landingCrumbs,
  landingJsonLd,
  landingPlainIntro,
  landingTrips,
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
import { t } from "@/lib/i18n";

/**
 * City landing page (SEO Management Phase 2): /destinations/<country>/<city>,
 * created and published in Admin → SEO → City Landing Pages. The trips are the
 * ones linked to the city in Admin → Destinations. Unpublished = 404.
 */
export const Route = createFileRoute("/destinations_/$country/$city")({
  staleTime: 0,
  // SEO Phase 5: ?preview=<signed token> from Admin → SEO shows a draft (noindex).
  validateSearch: (search: Record<string, unknown>): { preview?: string } =>
    typeof search.preview === "string" && search.preview ? { preview: search.preview } : {},
  loaderDeps: ({ search }) => ({ preview: search.preview }),
  loader: async ({ params, deps }) => {
    const path = `/destinations/${params.country}/${params.city}`.toLowerCase();
    const [lookup, trips, pages] = await Promise.all([
      deps.preview
        ? fetchLandingPreview(deps.preview).then((page) => ({ page, redirect: null }))
        : fetchLandingPage(path),
      fetchTrips().catch(() => []),
      fetchLandingPages(),
    ]);
    // Language switcher on a page whose slugs differ in this language.
    if (lookup.redirect) throw redirect({ href: lookup.redirect, statusCode: 301 });
    const page = lookup.page;
    if (!page || page.pageType !== "city") throw notFound();
    const countryPage = pages.find((p) => p.pageType === "country" && p.country === page.country);
    return {
      page,
      trips: landingTrips(page, trips),
      country: countryPage ? { path: countryPage.path, name: countryPage.breadcrumbLabel } : null,
      // Root head: hreflang links to this page's own path in each published language.
      hreflang: page.alternates,
      preview: Boolean(deps.preview),
    };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return privateHead(t("pg.regionPage.notFound", "Destination not found"));
    const { page, trips, country } = loaderData;
    if (loaderData.preview) return privateHead(`${t("tp.preview", "Preview")} – ${page.h1}`);
    const crumbs = landingCrumbs(page, t("nav.destinations", "Destinations"), country);
    const image = absoluteAssetUrl(page.heroImage) ?? undefined;
    const nodes = [
      ...(page.schemaTypes.includes("BreadcrumbList") ? [breadcrumbJsonLd(crumbs)] : []),
      ...(page.schemaTypes.includes("ItemList") && trips.length
        ? [
            itemListJsonLd(
              page.h1,
              trips.map((trip) => ({ name: trip.destination, path: `/trips/${trip.slug}` })),
            ),
          ]
        : []),
      ...landingJsonLd(page, canonicalUrl(page.path), image),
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
  },
  component: CityLandingPage,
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

function CityLandingPage() {
  const { page, trips, country, preview } = Route.useLoaderData();
  return (
    <LandingView
      preview={preview}
      page={page}
      trips={trips}
      crumbs={landingCrumbs(page, t("nav.destinations", "Destinations"), country)}
    />
  );
}
