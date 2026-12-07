import { useEffect, useState } from "react";
import { createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import { PageFrame } from "@/components/site/PageFrame";
import { buildHead, privateHead } from "@/lib/seo";
import { MotTripHeader } from "@/components/site/MotTripHeader";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { TripGridDetail, type DetailedItem } from "@/components/site/TripGridDetail";
import type { Trip } from "@/components/site/TripCard";
import {
  fetchMotTrip,
  fetchBankTransferSettings,
  type BankTransferSettings,
  fetchMotAvailableDates,
  computeAvailableDatesForTrip,
  type MotTrip,
} from "@/lib/api";
import { MotBookingWizard } from "@/components/site/MotBookingWizard";
import { getSiteLang, t, tf } from "@/lib/i18n";
import { localizeDuration } from "@/lib/localize";

export const Route = createFileRoute("/make-your-own-trip/$slug/")({
  staleTime: 0,
  gcTime: 0,
  loader: async ({ params }) => {
    const trip = await fetchMotTrip(params.slug);
    if (!trip) throw notFound();
    const currentYear = new Date().getFullYear();
    const [dates, bankSettings] = await Promise.all([
      fetchMotAvailableDates(params.slug, currentYear).catch(() => null),
      fetchBankTransferSettings().catch(() => undefined),
    ]);
    let availableDates = dates?.available_dates ?? [];
    if (!availableDates.length) {
      availableDates = computeAvailableDatesForTrip(trip);
    }
    return { trip, availableDates, bankSettings };
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) return privateHead(t("hm.mot.notFound", "Trip not found"));
    const { trip } = loaderData;
    return buildHead({
      title: tf("hm.mot.headTitle", { title: trip.title }),
      description: trip.summary || tf("hm.mot.headDescription", { title: trip.title }),
      path: `/make-your-own-trip/${params.slug}`,
      image: trip.hero_image,
    });
  },
  component: MotLanding,
  notFoundComponent: () => (
    <PageFrame>
      <div className="p-10 uppercase tracking-[0.22em] font-mono">
        {t("hm.mot.notFound", "Trip not found")}
      </div>
    </PageFrame>
  ),
});

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function seasonLabel(months: string[]): string {
  if (!months.length) return t("hm.mot.yearRoundLower", "Year round");
  const idx = (m: string) => MON.indexOf(m.slice(0, 3));
  const sorted = [...months].sort((a, b) => idx(a) - idx(b));
  // Short month in the site language ("Apr" / "abr" / "avr."); English unchanged.
  const short = (m: string) => {
    const lang = getSiteLang();
    if (lang === "en" || idx(m) < 0) return m.slice(0, 3);
    return new Intl.DateTimeFormat(lang, { month: "short", timeZone: "UTC" }).format(
      new Date(Date.UTC(2000, idx(m), 1)),
    );
  };
  return sorted.length === 1
    ? short(sorted[0])
    : `${short(sorted[0])} – ${short(sorted[sorted.length - 1])}`;
}

function toTripShape(m: MotTrip): Trip {
  const pkgs = m.packages ?? [];
  const cheapest = pkgs.length
    ? Math.min(...pkgs.map((p) => p.price).filter((n) => n > 0))
    : m.starting_price;
  const price = cheapest > 0 ? `${m.currency} ${Math.round(cheapest)}` : "On request";
  return {
    slug: m.slug,
    destination: m.title,
    country: m.country ?? m.destination ?? "",
    image: m.hero_image ?? m.gallery[0] ?? "",
    gallery: m.gallery ?? [],
    month: "",
    dates: seasonLabel(m.season_months),
    price,
    status: "Open",
    duration: localizeDuration(`${m.min_days}+ days`),
    participants: `${m.min_pax}-${m.max_pax}`,
    intro: m.summary ?? undefined,
    program: m.itinerary.map((d) => ({
      date: tf("trip.day", { n: d.day_number }),
      title: d.title ?? "",
      body: d.body ?? "",
      images: d.image_url ? [d.image_url] : undefined,
    })),
    highlights: m.highlights.map((h) =>
      [h.title, h.description].filter(Boolean).join(" — "),
    ),
    hotels: m.city_nights.map((c) =>
      tf(c.nights === 1 ? "hm.mot.nightInOne" : "hm.mot.nightInMany", { n: c.nights, city: c.city }),
    ),
    included: m.included ?? [],
    notIncluded: m.not_included ?? [],
    transport: m.transportation ? [{ mode: m.transportation, departureCity: m.destination ?? "" }] : [],
    bookingConditions: m.booking_conditions ?? [],
    cancellation: m.cancellation_terms ?? [],
    addons: m.addons.map((a) => `${a.title}: ${m.currency} ${Math.round(a.price)}`),
    packages: pkgs.map((p) => ({
      id: p.id,
      name: p.name,
      price: p.price,
      currency: p.currency ?? m.currency,
      description: p.description ?? null,
      depositAmount: p.deposit_amount ?? null,
      min_pax: p.min_pax ?? null,
      max_pax: p.max_pax ?? null,
    })),
    departures: [],
    bookingCtaLabel: "Customize & Book",
  } as Trip;
}

function MotLanding() {
  const { trip, availableDates, bankSettings } = Route.useLoaderData();
  const [isCustomizing, setIsCustomizing] = useState(false);

  useEffect(() => {
    // Also open the wizard when the customer comes back from their bank
    // (Global Payments return URL carries ?bank_booking=…), so it can show
    // the payment status instead of the plain trip page.
    if (
      typeof window !== "undefined" &&
      (window.location.hash === "#customize" || /[?&]bank_booking=/.test(window.location.href))
    ) {
      setIsCustomizing(true);
      setTimeout(() => {
        const el = document.getElementById("customize");
        el?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    }
  }, []);

  const goBook = () => {
    setIsCustomizing(true);
    setTimeout(() => {
      const el = document.getElementById("customize");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 60);
  };

  const mapped = toTripShape(trip);
  const marquee = t("hm.mot.tripMarquee", "MAKE YOUR OWN TRIP · CHOOSE YOUR DATES · SELECT HOTELS · ");
  const pkgPrices = (trip.packages ?? []).map((p) => p.price).filter((n) => n > 0);
  const headerStartingPrice = pkgPrices.length ? Math.min(...pkgPrices) : trip.starting_price;
  const highlightsDetailed: DetailedItem[] = trip.highlights.map((h) => ({
    text: [h.title, h.description].filter(Boolean).join(" — "),
    image: h.image_url ?? null,
  }));
  const addonsDetailed: DetailedItem[] = trip.addons.map((a) => ({
    text: `${a.title}: ${trip.currency} ${Math.round(a.price)}`,
    image: a.image_url ?? null,
  }));

  return (
    <PageFrame showBackButton backButtonFallback="/make-your-own-trip">
      <div className="bg-[var(--coral)] text-[var(--paper)] border-b border-[var(--ink)] overflow-hidden h-[36px] md:h-[42px] flex items-center">
        <div className="marquee-fast text-[12px] md:text-[13px] tracking-[0.22em] uppercase font-bold px-3">
          <span>
            {trip.title.toUpperCase()} · {marquee}
          </span>
          <span aria-hidden>
            {trip.title.toUpperCase()} · {marquee}
          </span>
        </div>
      </div>

      <header className="px-4 md:px-8 pt-6 md:pt-8 bg-[var(--paper)]">
        <Breadcrumbs
          items={[
            { name: t("hm.mot.breadcrumb", "Make your own trip"), path: "/make-your-own-trip" },
            { name: trip.title },
          ]}
        />
        <h1 className="mt-3 text-3xl md:text-5xl font-bold uppercase leading-[0.95]">
          {trip.title}
        </h1>
      </header>

      <MotTripHeader
        minDays={trip.min_days}
        startingPrice={headerStartingPrice}
        seasonMonths={trip.season_months}
        startWeekdays={trip.start_weekdays}
        minPax={trip.min_pax}
        maxPax={trip.max_pax}
        activityLevel={trip.activity_level}
        cityNights={trip.city_nights}
        transportation={trip.transportation ?? undefined}
        onCustomizeClick={goBook}
      />

      {/* Same 3-column detail UI as every regular trip */}
      <div className="p-4 md:p-8 bg-[var(--paper)] border-b border-[var(--ink)]">
        <TripGridDetail
          key={trip.slug}
          trip={mapped}
          onProceedToBudget={goBook}
          highlightsDetailed={highlightsDetailed}
          addonsDetailed={addonsDetailed}
        />
      </div>

      {/* Customization form revealed when user clicks "Customize & Book This Trip" */}
      {isCustomizing && (
        <div id="customize" className="scroll-mt-6 bg-[var(--paper)] border-t-2 border-[var(--ink)]">
          <MotBookingWizard trip={trip} availableDates={availableDates} bankSettings={bankSettings} embedded={true} />
        </div>
      )}
    </PageFrame>
  );
}
