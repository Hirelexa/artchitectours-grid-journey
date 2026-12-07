import { createFileRoute, Link } from "@tanstack/react-router";
import { Tag } from "lucide-react";
import { PageFrame } from "@/components/site/PageFrame";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { breadcrumbJsonLd, buildHead, graphJsonLd, itemListJsonLd } from "@/lib/seo";
import { responsiveImg, SIZES } from "@/lib/images";
import { fetchTrips, formatPriceWithSymbolAfter } from "@/lib/api";
import { clubPriceLabel, priceExtras, type Trip } from "@/components/site/TripCard";
import { frameStyle } from "@/lib/frame";
import { formatDateRangeDMY } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { localizeCountry } from "@/lib/localize";

export const Route = createFileRoute("/trips/next-departures")({
  // Client feedback 02/12 §1.4: only trips with a departure after today
  // (Europe/Madrid), soonest first. The backend filters (`?upcoming=true`) and
  // fetchTrips re-checks the same rule (lib/nextDepartures) — also on the static
  // fallback data. Rendered per request (no edge cache), so a departure drops
  // out of the list the day it leaves.
  loader: () => fetchTrips({ upcoming: true }),
  head: ({ loaderData }) =>
    buildHead({
      title: t("pg.nextDep.metaTitle", "Next Departures: Scheduled Architecture Trips"),
      description: t(
        "pg.nextDep.metaDescription",
        "Upcoming scheduled architecture trips with confirmed departure dates, guided by architects. Choose a departure and reserve your place.",
      ),
      path: "/trips/next-departures",
      jsonLd: graphJsonLd([
        breadcrumbJsonLd([
          { name: t("nav.trips", "Trips"), path: "/trips" },
          { name: t("pg.nextDep.heading", "Next departures"), path: "/trips/next-departures" },
        ]),
        itemListJsonLd(
          t("pg.nextDep.heading", "Next departures"),
          (loaderData ?? []).map((t) => ({ name: t.destination, path: `/trips/${t.slug}` })),
        ),
      ]),
    }),
  component: NextDepartures,
});

const M = t(
  "pg.nextDep.marquee",
  "NEXT DEPARTURES · NEXT DEPARTURES · NEXT DEPARTURES · NEXT DEPARTURES · NEXT DEPARTURES",
);

function formatTripHeader(trip: { destination?: string; country?: string }) {
  const dest = trip.destination || "";
  const country = trip.country || "";
  if (dest.includes("·")) return dest;
  if (country && country !== "Worldwide" && !dest.toLowerCase().includes(country.toLowerCase())) {
    return `${localizeCountry(country)} · ${dest}`;
  }
  return dest;
}

function PriceBadge({ trip }: { trip: Trip }) {
  if (!trip.price) return <span>—</span>;
  const trimmed = trip.price.trim();
  const lower = trimmed.toLowerCase();
  if (lower.includes("request") || lower.includes("petición") || lower.includes("demande")) {
    return <span>{trimmed}</span>;
  }

  const currentFormatted = formatPriceWithSymbolAfter(trimmed);
  // Real price struck through (reduced price published) and the Club line
  // (client 05/12 #2/#4) — only when the backend sends them.
  const { original, club } = priceExtras(trip);
  const originalFormatted = original ? formatPriceWithSymbolAfter(original) : null;

  return (
    <div className="flex flex-col items-end justify-center text-right">
      <div className="flex items-baseline gap-1.5 justify-end flex-wrap">
        {originalFormatted && (
          <s className="opacity-70 text-xs sm:text-sm font-semibold tracking-normal">
            <span className="sr-only">{t("price.was")} </span>
            {originalFormatted}
          </s>
        )}
        <span className="font-extrabold text-sm sm:text-base">{currentFormatted}</span>
      </div>
      {club && (
        <span className="text-[11px] sm:text-xs font-bold tracking-normal leading-tight">
          {clubPriceLabel(formatPriceWithSymbolAfter(club))}
        </span>
      )}

      {(trip.discountCode || trip.discountInfo) && (
        <div className="mt-1 bg-white text-[var(--coral)] text-[10px] sm:text-xs font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border border-white/40 shadow-sm flex items-center justify-center gap-1">
          <Tag className="w-3 h-3 text-[var(--coral)] shrink-0" />
          <span>
            {trip.discountCode ? `${t("pg.nextDep.code", "CODE:")} ${trip.discountCode}` : ""}
            {trip.discountCode && trip.discountInfo ? " · " : ""}
            {trip.discountInfo ? trip.discountInfo : ""}
          </span>
        </div>
      )}
    </div>
  );
}

function NextDepartures() {
  const upcoming = Route.useLoaderData();

  return (
    <PageFrame marquee="coral" marqueeMessage={M}>
      <section className="px-6 md:px-10 pt-8 md:pt-10">
        <Breadcrumbs
          items={[
            { name: t("nav.trips", "Trips"), path: "/trips" },
            { name: t("pg.nextDep.heading", "Next departures") },
          ]}
        />
        <h1 className="mt-3 text-3xl md:text-5xl font-bold uppercase leading-[0.95]">
          {t("pg.nextDep.heading", "Next departures")}
        </h1>
        <p className="mt-3 text-sm md:text-base leading-relaxed max-w-2xl font-medium">
          {t(
            "pg.nextDep.intro",
            "Scheduled architecture trips with confirmed departure dates, guided by architects. For other dates or a private group,",
          )}{" "}
          <Link to="/contact" hash="form" className="underline font-bold">
            {t("pg.nextDep.contactUs", "contact us")}
          </Link>
          .
        </p>
      </section>

      {upcoming.length === 0 ? (
        <section className="px-6 md:px-10 py-10 md:py-14">
          <div className="max-w-2xl border-2 border-[var(--ink)] bg-[var(--paper)] shadow-[3px_3px_0_0_var(--ink)] px-5 py-6 md:px-8 md:py-8">
            <p className="text-base md:text-lg font-bold">
              {t("nextDepartures.empty", "There are no scheduled departures at the moment.")}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                to="/trips"
                className="bg-[var(--coral)] text-[var(--ink)] border border-[var(--ink)] px-4 py-2.5 text-xs md:text-sm font-extrabold uppercase tracking-[0.14em] shadow-[2px_2px_0_0_var(--ink)]"
              >
                {t("nextDepartures.emptyTrips", "See all our trips")}
              </Link>
              <Link
                to="/contact"
                hash="form"
                className="bg-[var(--paper)] text-[var(--ink)] border border-[var(--ink)] px-4 py-2.5 text-xs md:text-sm font-extrabold uppercase tracking-[0.14em] shadow-[2px_2px_0_0_var(--ink)]"
              >
                {t("nextDepartures.emptyContact", "Ask us about dates")}
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-12 lg:gap-14 px-8 sm:px-12 md:px-14 py-8 md:py-12">
          {upcoming.map((trip) => {
            return (
              <Link
                key={trip.slug}
                to="/trips/$slug"
                params={{ slug: trip.slug }}
                data-next-departure={trip.nextDepartureDate ?? undefined}
                className="group flex flex-col h-full border-2 border-[var(--ink)] bg-[var(--paper)] transition-all duration-300 hover:-translate-y-1 shadow-[3px_3px_0_0_var(--ink)] hover:shadow-[5px_5px_0_0_var(--ink)]"
              >
                <div className="bg-[var(--ink)] text-[var(--paper)] px-3 py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wider text-center min-h-[3.25rem] flex items-center justify-center border-b border-[var(--ink)] leading-tight">
                  {formatTripHeader(trip)}
                </div>
                <div className="relative aspect-[3/5] border-b border-[var(--ink)] flex-1">
                  <div className="absolute inset-0 overflow-hidden">
                    <img
                      {...responsiveImg(trip.image, SIZES.cardThird)}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      width={500}
                      height={833}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      style={frameStyle(trip.heroImageFrame)}
                    />
                  </div>
                  {/* Client 05/12 #1: the price box sits in the same place on
                      every card — the top-right corner of the photo, inside
                      the card on every screen size (it used to alternate
                      sides and heights and stick out of the card). */}
                  <div className="absolute top-3 right-3 z-10 max-w-[calc(100%-1.5rem)] whitespace-nowrap rounded-2xl bg-[var(--coral)] text-[var(--ink)] font-extrabold text-sm sm:text-base px-4 py-2 sm:px-5 sm:py-2.5 shadow-lg tracking-wide">
                    <PriceBadge trip={trip} />
                  </div>
                </div>
                {/* The next departure only (DD/MM/YYYY), never an earlier one. */}
                <div className="bg-[var(--ink)] text-[var(--paper)] px-3 py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wider text-center mt-auto leading-tight">
                  <span className="sr-only">
                    {t("nextDepartures.departure", "Next departure")}:{" "}
                  </span>
                  <time dateTime={trip.nextDepartureDate ?? undefined}>
                    {formatDateRangeDMY(trip.nextDepartureDate, trip.nextReturnDate)}
                  </time>
                </div>
              </Link>
            );
          })}
        </section>
      )}
    </PageFrame>
  );
}
