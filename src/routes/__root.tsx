import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { resolvePalette, usePalette } from "@/lib/palette";
import { fetchCmsPage, fetchLicenceNumber, fetchSeoOverrides, getCmsSection } from "@/lib/api";
import { footerContent } from "@/lib/footerContent";
import { parseMainMenu } from "@/lib/siteMenu";
import { parseHeaderMarquee } from "@/components/site/HeaderMarquee";
import { setSeoOverrides, type SeoOverrideMap } from "@/lib/seoOverrides";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { subscribeRealtime } from "../lib/realtime";
import {
  buildHead,
  graphJsonLd,
  hreflangLinks,
  hreflangLinksFor,
  organizationJsonLd,
  websiteJsonLd,
} from "../lib/seo";
import { loadAnalytics, onConsentChange, trackPageView } from "../lib/analytics";
import { ConsentBanner } from "../components/site/ConsentBanner";
import { cmsLang, getSiteLang, t } from "../lib/i18n";

const DEFAULT_TITLE = t("pg.site.title", "Architecture Trips Guided by Architects | Artchitectours");
const DEFAULT_DESCRIPTION = t(
  "pg.site.description",
  "Architecture trips curated and guided by architects: scheduled group departures and tailor-made itineraries to the world's key buildings, studios and cities.",
);

const TRIP_RELATED_EVENTS = new Set([
  "trip.created",
  "trip.updated",
  "trip.deleted",
  "booking.created",
  "booking.updated",
  "payment.completed",
  "invoice.created",
  "destination.created",
  "destination.updated",
  "destination.deleted",
  "review.created",
  "review.updated",
  "review.deleted",
  "availability.updated",
  "mot.updated",
  "mot_trip.updated",
  "mot_booking.created",
]);

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">
          {t("pg.notFound.title", "Page not found")}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("pg.notFound.text", "The page you're looking for doesn't exist or has been moved.")}
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {t("pg.notFound.goHome", "Go home")}
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {t("pg.error.title", "This page didn't load")}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("pg.error.text", "Something went wrong on our end. You can try refreshing or head back home.")}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {t("pg.error.retry", "Try again")}
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            {t("pg.notFound.goHome", "Go home")}
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Colour palette (client comments 27/10 #2.1): Admin → Content → Global
  // Header → Colour palette, or ?palette=… to preview. Read once per visit.
  loaderDeps: ({ search }) => ({ palette: (search as { palette?: string }).palette }),
  staleTime: Infinity,
  // Also, server-side so the first HTML already has them (client 05/12):
  //  - the main menu of Admin → Content → Global Header, in this site's
  //    language (#9 — it used to be fetched in the browser, so the built-in
  //    menu flashed first);
  //  - the Admin → SEO overrides (#16), installed for buildHead() in head().
  loader: async ({ deps }) => {
    const lang = cmsLang();
    const [page, langPage, seo, footerPage, licenceNumber] = await Promise.all([
      fetchCmsPage("global-header", "ENG").catch(() => undefined),
      lang === "ENG"
        ? Promise.resolve(undefined)
        : fetchCmsPage("global-header", lang).catch(() => undefined),
      fetchSeoOverrides(lang).catch((): SeoOverrideMap => ({})),
      // QA 12/12 batch 2 #6: the footer is edited in Admin → Content → Global
      // footer and rendered with the first HTML (it was fetched in the browser).
      fetchCmsPage("global-footer", lang).catch(() => undefined),
      // #7: the licence number, one setting for footer, legal note and terms.
      fetchLicenceNumber().catch(() => null),
    ]);
    const menu = parseMainMenu(
      getCmsSection(lang === "ENG" ? page : langPage, "main_menu")?.items,
    );
    const theme = getCmsSection(page, "theme");
    let mirrored: unknown;
    try {
      mirrored = theme?.mediaJson ? JSON.parse(theme.mediaJson)?.palette : undefined;
    } catch {
      mirrored = undefined;
    }
    const preview = (deps as { palette?: string }).palette;
    // QA 12/12 #6: the top ticker's settings (Global Header → Header Marquee)
    // with the first HTML, like the menu — HeaderMarquee used to fetch them in
    // the browser on every page and hid the text a few seconds after load.
    const headerMarquee = parseHeaderMarquee(
      getCmsSection(page, "marquee"),
      lang === "ENG" ? undefined : getCmsSection(langPage, "marquee"),
      lang === "ENG",
    );
    return {
      palette: resolvePalette(preview, mirrored || theme?.title),
      menu,
      seo: seo ?? {},
      headerMarquee,
      // Built here, on the server: the footer email reaches the page only as
      // parts (anti-spam, client 02/12 §1.5).
      footer: footerContent(footerPage),
      licenceNumber,
    };
  },
  head: ({ matches, loaderData }) => {
    // Runs before every child route's head() (server render and hydration),
    // so their buildHead() calls see the Admin → SEO overrides.
    setSeoOverrides((loaderData as { seo?: SeoOverrideMap } | undefined)?.seo);
    // A 404 (unknown URL or a loader that threw notFound) must never be indexed.
    const isNotFound = matches.some(
      (m) => m.status === "notFound" || (m as { globalNotFound?: boolean }).globalNotFound,
    );
    // Site-wide defaults. Child routes override title/meta by name/property
    // (TanStack keeps the deepest match); <link> tags are concatenated, so the
    // canonical is NOT emitted here — every indexable route sets its own.
    const seo = buildHead({
      title: isNotFound
        ? t("pg.notFound.metaTitle", "Page not found | Artchitectours")
        : DEFAULT_TITLE,
      rawTitle: true,
      noindex: isNotFound,
      description: DEFAULT_DESCRIPTION,
      path: "/",
      // Site-wide defaults only; each route's own head applies its override.
      overridePath: false,
      jsonLd: graphJsonLd([organizationJsonLd(), websiteJsonLd()]),
    });
    // Same page on the English / Spanish / French deployments (client 25/11 #2.17).
    const leaf = matches[matches.length - 1] as
      { pathname?: string; loaderData?: { hreflang?: Record<string, string> } } | undefined;
    const leafPath = leaf?.pathname;
    // SEO Phase 2: a landing page has its own path per language (and only its
    // published languages); every other page has the same path everywhere.
    const ownPaths = leaf?.loaderData?.hreflang;
    const alternates = isNotFound
      ? []
      : ownPaths
        ? hreflangLinksFor(ownPaths)
        : hreflangLinks(leafPath || "/");
    return {
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { name: "author", content: "Artchitectours" },
        ...seo.meta.filter((m) => m.property !== "og:url"),
      ],
      links: [
        { rel: "stylesheet", href: appCss },
        { rel: "icon", href: "/favicon.ico", sizes: "any" },
        { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32x32.png" },
        { rel: "icon", type: "image/png", sizes: "16x16", href: "/favicon-16x16.png" },
        { rel: "icon", type: "image/png", sizes: "192x192", href: "/favicon-192x192.png" },
        { rel: "icon", type: "image/png", sizes: "512x512", href: "/favicon-512x512.png" },
        { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
        {
          rel: "stylesheet",
          href: "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;500;600;700;800&display=swap",
        },
        ...alternates,
      ],
      scripts: seo.scripts,
    };
  },
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  const palette = usePalette();
  return (
    <html lang={getSiteLang()} data-palette={palette} suppressHydrationWarning>
      <head suppressHydrationWarning>
        <HeadContent />
      </head>
      <body suppressHydrationWarning>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();

  // Trips/bookings/payments are edited live from the WeTravel admin. Re-run the
  // current route's loader(s) the moment a relevant event arrives, so the page
  // updates in place instead of waiting for the next navigation/refresh.
  useEffect(() => {
    return subscribeRealtime(({ event_type }) => {
      if (TRIP_RELATED_EVENTS.has(event_type)) {
        router.invalidate();
      }
    });
  }, [router]);

  // SEO-21: GA4 loads only after consent and is configured with
  // send_page_view:false, so exactly one page_view is sent per navigation
  // (initial load included).
  useEffect(() => {
    const send = () => trackPageView(window.location.pathname, window.location.search);
    loadAnalytics();
    send();
    const offConsent = onConsentChange((state) => {
      if (state === "granted") send();
    });
    const offRouter = router.subscribe("onResolved", send);
    return () => {
      offConsent();
      offRouter();
    };
  }, [router]);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      <ConsentBanner />
    </QueryClientProvider>
  );
}
