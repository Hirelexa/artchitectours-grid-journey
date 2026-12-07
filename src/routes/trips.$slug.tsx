import { useEffect, useState } from "react";
import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { track } from "@/lib/analytics";
import { PageFrame } from "@/components/site/PageFrame";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { fetchTrip, fetchTripPreview, fetchTrips, isCatalogTrip } from "@/lib/api";
import { TripGridDetail } from "@/components/site/TripGridDetail";
import { PdfLeadButton, PdfLeadDialog } from "@/components/site/PdfLeadDialog";
import {
  displayDates,
  getTripStatusLabel,
  isCatalogueTrip,
  showsPrice,
  tripKind,
  type Trip,
} from "@/components/site/TripCard";
import { getSiteLang, t, tf } from "@/lib/i18n";
import { localizeCountry } from "@/lib/localize";
import {
  htmlTextLength,
  linkProgrammeDownload,
  plainTextToHtml,
  PROGRAMME_LINK_ATTR,
  sanitizeRichHtml,
} from "@/lib/richText";
import { normalizeContinent, slugify } from "@/lib/regions";
import {
  breadcrumbJsonLd,
  buildHead,
  clampText,
  graphJsonLd,
  privateHead,
  tripJsonLd,
  type Crumb,
} from "@/lib/seo";

import { cleanRawMarkup } from "@/lib/sanitizeProgramText";
import { responsiveImg, SIZES } from "@/lib/images";
import { frameStyle } from "@/lib/frame";

// Fixed "More departures" set, shown identically on every trip page.
const MORE_DEPARTURES_SLUGS = [
  "architecture-trip-to-helsinki-alvar-aalto",
  "trip-architecture-south-of-france",
  "architecture-trip-to-argentinauruguay",
  "a-journey-through-moroccan-architecture-rabat-casablanca-marrakech",
  "architectural-trip-to-brazil",
];

// Imported WordPress intros start with call-to-action fragments that make poor
// meta descriptions ("Click to download the updated programme…").
const NOISE =
  /(click (here )?to download[^.]*\.?|download the (updated )?programme[^.]*\.?|join us on this journey guided by architects)/gi;

function tripName(trip: Trip): string {
  return cleanRawMarkup(trip.destination).replace(/\s+/g, " ").trim();
}

const TRIP_WORDS = /\b(trip|tour|journey|workshop|biennale|activities|salone)\b/i;
// Spanish / French trip names ("Viaje arquitectónico…", "Voyage…") state it too.
const TRIP_WORDS_LOCAL =
  /\b(trip|tour|journey|workshop|biennale|activities|salone|viajes?|bienal|taller|voyages?|circuit|atelier)\b/i;

/** Title that states the intent once ("… Architecture Trip") without repeating it. */
function tripTitle(trip: Trip): string {
  const name = tripName(trip);
  return (getSiteLang() === "en" ? TRIP_WORDS : TRIP_WORDS_LOCAL).test(name)
    ? name
    : `${name} – ${t("tp.seo.titleSuffix", "Architecture Trip")}`;
}

function hasRealDates(trip: Trip): boolean {
  return Boolean(trip.dates && !/on request|petici[oó]n|sur demande/i.test(trip.dates));
}

// Catalogue trips never expose a date or a price (platform tests 25/11 #1.3),
// also not through text imported from WordPress ("December 28, 2024 – January
// 5, 2025", "2.200€"): sentences carrying one are dropped from the meta
// description; with nothing left, a neutral summary is used.
const MONTH_WORDS =
  "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre";
const DATE_LIKE = new RegExp(
  `\\b(?:\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?(?:${MONTH_WORDS})\\b|(?:${MONTH_WORDS})\\s+\\d{1,2}(?:st|nd|rd|th)?\\b|(?:${MONTH_WORDS})\\s+(?:19|20)\\d{2}\\b|\\d{1,2}[/.-]\\d{1,2}[/.-]\\d{2,4}|\\b(?:19|20)\\d{2}-\\d{2}-\\d{2})`,
  "i",
);
const PRICE_LIKE = /([€$£]\s?\d|\d[\d.,\s]*\s?(€|\$|£|\b(EUR|USD|GBP)\b)|\b(price|precio|prix)\b)/i;

function stripDatesAndPrices(text: string): string {
  return text
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => !DATE_LIKE.test(sentence) && !PRICE_LIKE.test(sentence))
    .join(" ")
    .trim();
}

function tripDescription(trip: Trip): string | undefined {
  const catalogue = isCatalogueTrip(trip);
  const facts = [
    t("tp.seo.lead", "Architecture trip guided by architects"),
    !catalogue && hasRealDates(trip) ? cleanRawMarkup(trip.dates) : null,
    trip.duration ? cleanRawMarkup(trip.duration) : null,
  ]
    .filter(Boolean)
    .join(" · ");
  let intro = cleanRawMarkup(trip.intro ?? "")
    .replace(NOISE, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (catalogue) {
    intro = stripDatesAndPrices(intro);
    if (intro.length < 40) {
      intro = tf("tp.seo.catalogueIntro", {
        place: localizeCountry(cleanRawMarkup(trip.country || trip.destination)),
      });
    }
  }
  return clampText(intro ? `${facts}. ${intro}` : `${facts}.`);
}

function regionOf(trip: Trip): Crumb | null {
  const name = normalizeContinent(trip.continent);
  if (!trip.continent || name === "Other") return null;
  // The region key is English (also on ES/FR payloads, see normalizeContinent);
  // the label is shown in the site language, the path keeps the English slug.
  const slug = slugify(name);
  return { name: t(`pg.region.${slug}`, name), path: `/destinations/${slug}` };
}

function crumbsFor(trip: Trip): Crumb[] {
  const region = regionOf(trip);
  return [
    { name: t("nav.trips", "Trips"), path: "/trips" },
    ...(region ? [region] : []),
    { name: tripName(trip), path: `/trips/${trip.slug}` },
  ];
}

export const Route = createFileRoute("/trips/$slug")({
  // ?preview=<signed token> from the admin's "Open preview ↗" shows a draft /
  // unpublished trip (platform tests 25/11 #1.5); never indexed.
  validateSearch: (search: Record<string, unknown>): { preview?: string } =>
    typeof search.preview === "string" && search.preview ? { preview: search.preview } : {},
  loaderDeps: ({ search }) => ({ preview: search.preview }),
  // Trip content is edited live from the CRM, so cached loader data must not be
  // reused across visits — otherwise edits don't show up until a hard refresh.
  staleTime: 0,
  loader: async ({ params, deps }) => {
    const trip = deps.preview
      ? await fetchTripPreview(params.slug, deps.preview)
      : await fetchTrip(params.slug);
    if (!trip) throw notFound();
    const otherTrips = await fetchTrips({ slugs: MORE_DEPARTURES_SLUGS });
    return {
      trip,
      otherTrips: otherTrips.filter((t) => t.slug !== params.slug).slice(0, 4),
    };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return privateHead(t("tp.notFound", "Trip not found"));
    const { trip } = loaderData;
    // Admin preview of an unpublished trip: noindex, no canonical/JSON-LD.
    if (trip.isPreview) return privateHead(`${t("tp.preview", "Preview")} – ${tripTitle(trip)}`);
    const path = `/trips/${trip.slug}`;
    const description = tripDescription(trip);
    return buildHead({
      title: tripTitle(trip),
      description,
      path,
      image: trip.image,
      imageAlt: tripName(trip),
      jsonLd: graphJsonLd([
        breadcrumbJsonLd(crumbsFor(trip)),
        tripJsonLd({
          path,
          name: tripName(trip),
          description,
          image: trip.image,
          itinerary: (trip.program ?? [])
            .map((d) => cleanRawMarkup(d.title))
            .filter(Boolean)
            .slice(0, 30),
        }),
      ]),
    });
  },
  component: TripDetail,
  notFoundComponent: () => (
    <PageFrame>
      <div className="p-10">
        <h1 className="text-2xl md:text-4xl font-bold uppercase">
          {t("tp.notFound", "Trip not found")}
        </h1>
        <p className="mt-4 text-sm md:text-base">
          {t("tp.notFound.text", "This trip is no longer published.")}{" "}
          <Link to="/trips" className="underline font-bold">
            {t("tp.notFound.browse", "Browse all architecture trips")}
          </Link>{" "}
          {t("tp.notFound.orSee", "or see the")}{" "}
          <Link to="/trips/next-departures" className="underline font-bold">
            {t("tp.notFound.next", "next departures")}
          </Link>
          .
        </p>
      </div>
    </PageFrame>
  ),
  errorComponent: () => (
    <PageFrame>
      <div className="p-10">
        <h1 className="text-2xl font-bold uppercase">
          {t("tp.loadError.title", "This trip could not be loaded")}
        </h1>
        <p className="mt-4 text-sm md:text-base">
          {t("tp.loadError.text", "Please try again in a moment, or")}{" "}
          <Link to="/trips" className="underline font-bold">
            {t("tp.loadError.browse", "browse all trips")}
          </Link>
          .
        </p>
      </div>
    </PageFrame>
  ),
});

function TripDetail() {
  const { trip, otherTrips } = Route.useLoaderData();
  const region = regionOf(trip);

  // SEO-21: identifiers only (slug/status), never personal data.
  useEffect(() => {
    track("view_trip", { trip_slug: trip.slug, trip_status: trip.status });
  }, [trip.slug, trip.status]);
  const name = tripName(trip);

  const now = Date.now();
  const validDepartures = (trip.departures ?? []).filter((d) => {
    const t = new Date(d.date).getTime();
    return !Number.isNaN(t) && t >= now;
  });
  const totalSlots = validDepartures.reduce((sum, d) => sum + (d.availableSlots || 0), 0);

  const slotsOrParticipants =
    totalSlots > 0
      ? tf(totalSlots === 1 ? "tp.marquee.spot" : "tp.marquee.spots", { n: totalSlots })
      : trip.participants
        ? tf("tp.marquee.participants", { n: trip.participants.toUpperCase() })
        : t("tp.marquee.limitedGroup", "LIMITED GROUP");

  const marqueeLine = [
    trip.destination.toUpperCase(),
    trip.dates ? displayDates(trip.dates).toUpperCase() : null,
    slotsOrParticipants,
    (trip.highlightsTag ?? t("tp.marquee.highlights", "ARCHITECT-LED HIGHLIGHTS")).toUpperCase(),
  ]
    .filter(Boolean)
    .join(" · ");
  // Programmed (Open, dated) trips offer the programme as an email-gated download.
  const kind = tripKind(trip);
  const isProgrammed = kind === "open" && !isCatalogTrip(trip);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [programmeOpen, setProgrammeOpen] = useState(false);

  const facts = [
    {
      label: t("tp.fact.destination", "Destination"),
      value: localizeCountry(cleanRawMarkup(trip.country)),
    },
    // Catalogue trips never show dates (client 02/11 #6).
    {
      label: t("tp.fact.dates", "Dates"),
      value: kind === "catalogue" ? "" : displayDates(cleanRawMarkup(trip.dates)),
    },
    trip.duration
      ? { label: t("tp.fact.duration", "Duration"), value: cleanRawMarkup(trip.duration) }
      : null,
    trip.participants
      ? { label: t("tp.fact.group", "Group"), value: cleanRawMarkup(trip.participants) }
      : null,
    // Catalogue trips: no price line at all (client decision 25/11, #1.3).
    isCatalogueTrip(trip)
      ? null
      : {
          label: t("tp.fact.price", "Price"),
          value: showsPrice(trip) ? cleanRawMarkup(trip.price) : t("tp.onRequest", "On request"),
        },
    { label: t("tp.fact.status", "Status"), value: getTripStatusLabel(trip) },
  ].filter((f): f is { label: string; value: string } => Boolean(f && f.value));
  const colon = t("tp.colon", ":");

  // "About this trip" (Admin → trip wizard → Trip page → About this trip),
  // shown with its formatting right under the title. "Click to download the
  // Programme" becomes a link to the email-gated programme download.
  const introHtml = linkProgrammeDownload(
    trip.introHtml ? sanitizeRichHtml(trip.introHtml) : plainTextToHtml(trip.intro),
    isProgrammed,
  );
  const customBlocks = (trip.customParagraphs ?? []).map((cp) => ({
    title: cp.title,
    html: linkProgrammeDownload(
      cp.contentHtml ? sanitizeRichHtml(cp.contentHtml) : plainTextToHtml(cp.content),
      isProgrammed,
    ),
  }));
  const introLong =
    htmlTextLength(introHtml) +
      customBlocks.reduce((n, p) => n + p.title.length + htmlTextLength(p.html), 0) >
    700;
  const onAboutClick = (e: React.MouseEvent<HTMLElement>) => {
    const link = (e.target as HTMLElement).closest(`a[${PROGRAMME_LINK_ATTR}]`);
    if (link) {
      e.preventDefault();
      setProgrammeOpen(true);
    }
  };

  return (
    <PageFrame>
      {trip.isPreview && (
        <div
          role="status"
          className="bg-[var(--ink)] text-[var(--paper)] px-4 py-2 text-xs md:text-sm font-bold uppercase tracking-[0.14em] text-center"
        >
          {t(
            "tp.previewBanner",
            "Preview — this trip is not published. Only people with this private link can see it.",
          )}
        </div>
      )}
      {/* Red scrolling marquee strip (decorative; the same facts are in the header below) */}
      <div
        aria-hidden
        className="bg-[var(--coral)] text-[var(--ink)] border-b border-[var(--ink)] overflow-hidden h-[36px] md:h-[42px] flex items-center"
      >
        <div className="marquee-fast text-[12px] md:text-[13px] tracking-[0.22em] uppercase font-bold px-3">
          <span>
            {marqueeLine} · {marqueeLine} ·{" "}
          </span>
          <span>
            {marqueeLine} · {marqueeLine} ·{" "}
          </span>
        </div>
      </div>

      {/* SEO-16 / SEO-17: crawlable header — breadcrumbs, one H1, key facts */}
      <header className="px-4 md:px-8 pt-6 md:pt-8 bg-[var(--paper)]">
        <Breadcrumbs items={crumbsFor(trip).slice(0, -1).concat({ name })} />
        <h1 className="mt-3 text-2xl md:text-4xl font-bold uppercase leading-[1.05] tracking-tight max-w-5xl">
          {name}
        </h1>
        <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs md:text-sm uppercase tracking-[0.12em]">
          {facts.map((f) => (
            <div key={f.label} className="flex gap-2">
              <dt className="font-medium">
                {f.label}
                {colon}
              </dt>
              <dd className="font-extrabold">{f.value}</dd>
            </div>
          ))}
        </dl>
        {isProgrammed && (
          <div className="mt-4">
            <PdfLeadButton kind="programme" tripSlug={trip.slug} tripName={name} />
          </div>
        )}

        {/* About this trip — the admin's "About this trip" text and custom
            paragraphs, shown right under the title as the trip introduction. */}
        {(introHtml || customBlocks.length > 0) && (
          <section aria-labelledby="about-trip" className="mt-6 max-w-4xl pb-2">
            <h2
              id="about-trip"
              className="text-xs md:text-sm font-extrabold uppercase tracking-[0.16em] text-[var(--ink)]/80"
            >
              {t("trip.about")}
            </h2>
            <div
              id="about-trip-text"
              onClick={onAboutClick}
              className={`relative mt-2 ${
                introLong && !aboutOpen ? "max-h-[13.5rem] overflow-hidden" : ""
              }`}
            >
              {introHtml && (
                <div
                  className="rich-text text-sm md:text-base leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: introHtml }}
                />
              )}
              {customBlocks.map((cp, i) => (
                <div key={`cp-${i}`} className="pt-4">
                  {cp.title && (
                    <h3 className="text-sm md:text-base font-extrabold uppercase tracking-[0.08em]">
                      {cp.title}
                    </h3>
                  )}
                  {cp.html && (
                    <div
                      className="rich-text mt-1 text-sm md:text-base leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: cp.html }}
                    />
                  )}
                </div>
              ))}
              {introLong && !aboutOpen && (
                <div
                  aria-hidden
                  className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[var(--paper)] to-transparent pointer-events-none"
                />
              )}
            </div>
            {introLong && (
              <button
                type="button"
                aria-expanded={aboutOpen}
                aria-controls="about-trip-text"
                onClick={() => setAboutOpen((v) => !v)}
                className="mt-2 text-xs md:text-sm font-bold uppercase tracking-[0.14em] underline underline-offset-4"
              >
                {aboutOpen ? t("trip.readLess") : t("trip.readMore")}
              </button>
            )}
          </section>
        )}
        {isProgrammed && (
          <PdfLeadDialog
            kind="programme"
            tripSlug={trip.slug}
            tripName={name}
            open={programmeOpen}
            onOpenChange={setProgrammeOpen}
          />
        )}
      </header>

      {/* Main 3-Column Reference UI Layout */}
      <div className="p-4 md:p-8 bg-[var(--paper)] border-b border-[var(--ink)]">
        {/* key={trip.slug} forces a remount when navigating between trips —
            TripGridDetail seeds its selection state from `trip` only once. */}
        <TripGridDetail key={trip.slug} trip={trip} />
      </div>

      <section className="px-6 md:px-10 py-6 border-b border-[var(--ink)]">
        <p className="flex flex-wrap gap-x-6 gap-y-2 text-xs md:text-sm font-bold uppercase tracking-[0.14em]">
          {region && (
            <Link
              to={region.path as never}
              className="inline-flex min-h-6 items-center underline underline-offset-4"
            >
              {`${t("tp.moreTrips", "More trips:")} ${region.name}`}
            </Link>
          )}
          <Link
            to="/contact"
            hash="form"
            className="inline-flex min-h-6 items-center underline underline-offset-4"
          >
            {t("tp.askAbout", "Ask about this trip")}
          </Link>
        </p>
      </section>

      {/* More departures section */}
      <section className="border-t border-[var(--ink)]">
        <div className="px-6 md:px-10 py-8 border-b border-[var(--ink)]">
          <h2 className="text-2xl md:text-4xl font-bold uppercase font-mono">
            {t("tp.moreDepartures", "More departures")}
          </h2>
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
                  {...responsiveImg(t.image, SIZES.card, 480)}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  width={500}
                  height={600}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  style={frameStyle(t.heroImageFrame)}
                />
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs md:text-sm tracking-[0.14em] uppercase font-mono font-bold">
                <span className="font-bold">{t.destination}</span>
                <span>{t.status ? getTripStatusLabel(t) : t.month}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </PageFrame>
  );
}
