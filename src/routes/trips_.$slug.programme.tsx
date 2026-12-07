import { useEffect } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { fetchTrip } from "@/lib/api";
import { privateHead } from "@/lib/seo";
import { cleanRawMarkup, sanitizeAndFormatParagraphs } from "@/lib/sanitizeProgramText";
import {
  displayDates,
  isCatalogueTrip,
  localizeDayLabel,
  showsPrice,
  transportModeLabel,
  type HotelItem,
} from "@/components/site/TripCard";
import { getSiteLang, t, tf } from "@/lib/i18n";
import { localizeCountry } from "@/lib/localize";
import { localizeTermText } from "@/lib/bookingTerms";

/**
 * Printable programme of a programmed trip — the "download the programme"
 * fallback when no PDF was uploaded in the admin. Built from the same trip
 * data as the trip page; "Save as PDF" uses the browser's print dialog
 * (`?print=1` opens it automatically, which is what the email-gated download
 * button links to). Not indexed: it duplicates /trips/$slug.
 */
export const Route = createFileRoute("/trips_/$slug/programme")({
  staleTime: 0,
  validateSearch: (search: Record<string, unknown>): { print?: string } => ({
    print: typeof search.print === "string" ? search.print : undefined,
  }),
  loader: async ({ params }) => {
    const trip = await fetchTrip(params.slug);
    if (!trip) throw notFound();
    return { trip };
  },
  head: ({ loaderData }) =>
    privateHead(
      loaderData
        ? `${t("tp.programme", "Programme")} – ${cleanRawMarkup(loaderData.trip.destination)}`
        : t("tp.programme", "Programme"),
    ),
  component: ProgrammePage,
});

function hotelTitle(h: HotelItem | string): string {
  return cleanRawMarkup(typeof h === "string" ? h : h.title);
}

function ProgrammePage() {
  const { trip } = Route.useLoaderData();
  const { print } = Route.useSearch();
  const name = cleanRawMarkup(trip.destination);

  useEffect(() => {
    if (print !== "1") return;
    // Let images start loading before the dialog freezes the page.
    const id = window.setTimeout(() => window.print(), 600);
    return () => window.clearTimeout(id);
  }, [print]);

  const facts = [
    [t("tp.fact.destination", "Destination"), localizeCountry(cleanRawMarkup(trip.country))],
    // Catalogue trips: no dates and no price line at all (#1.3).
    [t("tp.fact.dates", "Dates"), isCatalogueTrip(trip) ? "" : displayDates(cleanRawMarkup(trip.dates))],
    [t("tp.fact.duration", "Duration"), trip.duration ? cleanRawMarkup(trip.duration) : ""],
    [t("tp.fact.group", "Group"), trip.participants ? cleanRawMarkup(trip.participants) : ""],
    [
      t("tp.fact.price", "Price"),
      isCatalogueTrip(trip)
        ? ""
        : showsPrice(trip)
          ? cleanRawMarkup(trip.price)
          : t("tp.onRequest", "On request"),
    ],
  ].filter(([, v]) => v);
  const colon = t("tp.colon", ":");

  const intro = (trip.intro ?? "")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  const program = trip.program ?? [];
  // `format` runs on each cleaned item (booking-condition texts typed in English
  // → site language; a no-op on the English site).
  const list = (title: string, items?: string[], format: (s: string) => string = (s) => s) =>
    items && items.length > 0 ? (
      <section className="mt-8 break-inside-avoid">
        <h2 className="text-lg font-bold uppercase tracking-wide border-b border-black pb-1">
          {title}
        </h2>
        <ul className="mt-3 list-disc pl-5 space-y-1 text-sm leading-relaxed">
          {items.map((it, i) => (
            <li key={i}>{format(cleanRawMarkup(it))}</li>
          ))}
        </ul>
      </section>
    ) : null;

  return (
    <main className="mx-auto max-w-3xl bg-white text-black px-6 py-10 font-mono print:px-0 print:py-0">
      <div className="flex items-center justify-between gap-4 print:hidden mb-8">
        <Link
          to="/trips/$slug"
          params={{ slug: trip.slug }}
          className="text-xs font-bold uppercase tracking-[0.14em] underline"
        >
          {t("tp.programme.back", "← Back to the trip")}
        </Link>
        <button type="button" onClick={() => window.print()} className="btn-coral btn-coral-hover">
          {t("tp.programme.print", "Save as PDF / Print")} <span aria-hidden>→</span>
        </button>
      </div>

      <header className="border-b-2 border-black pb-6">
        <p className="text-xs font-bold uppercase tracking-[0.2em]">
          {`Artchitectours · ${t("tp.programme", "Programme")}`}
        </p>
        <h1 className="mt-2 text-3xl font-bold uppercase leading-tight">{name}</h1>
        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
          {facts.map(([k, v]) => (
            <div key={k} className="flex gap-2">
              <dt className="font-medium uppercase">
                {k}
                {colon}
              </dt>
              <dd className="font-bold">{v}</dd>
            </div>
          ))}
        </dl>
      </header>

      {trip.image && (
        <img
          src={trip.image}
          alt=""
          className="mt-6 w-full max-h-[340px] object-cover border border-black"
        />
      )}

      {intro.length > 0 && (
        <section className="mt-8 space-y-3 text-sm leading-relaxed">
          {intro.map((p, i) => (
            <p key={i}>{cleanRawMarkup(p)}</p>
          ))}
        </section>
      )}

      {program.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-bold uppercase tracking-wide border-b border-black pb-1">
            {t("tp.programme.dayByDay", "Day by day")}
          </h2>
          <ol className="mt-4 space-y-5">
            {program.map((day, i) => (
              <li key={i} className="break-inside-avoid">
                <h3 className="text-sm font-extrabold uppercase">
                  {localizeDayLabel(cleanRawMarkup(day.date)) || tf("trip.day", { n: i + 1 })}
                  {day.title ? ` · ${cleanRawMarkup(day.title)}` : ""}
                </h3>
                <div className="mt-1.5 space-y-1.5 text-sm leading-relaxed">
                  {sanitizeAndFormatParagraphs(day.body || "").map((p, j) => (
                    <p key={j}>{p}</p>
                  ))}
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {list(t("trip.tabHighlights", "Highlights"), trip.highlights)}
      {list(t("trip.tabHotels", "Hotels"), trip.hotels?.map(hotelTitle))}
      {list(t("section.included", "Included"), trip.included)}
      {list(t("tp.notIncluded", "Not included"), trip.notIncluded)}
      {list(t("tp.bookingConditions", "Booking conditions"), trip.bookingConditions, localizeTermText)}
      {list(
        t("tp.transport", "Transport"),
        (trip.transport ?? [])
          .filter((tr) => tr && tr.mode && tr.departureCity)
          .map((tr) =>
            [
              // The English site keeps the stored mode as it was (FLIGHTS / TRAIN…).
              getSiteLang() === "en" ? String(tr.mode) : (transportModeLabel(tr.mode) ?? String(tr.mode)),
              tf("tp.transport.from", { city: tr.departureCity }),
              !isCatalogueTrip(trip) && tr.price ? tr.price : "",
            ]
              .filter(Boolean)
              .join(" · "),
          ),
      )}
      {list(
        t("tp.cancellation", "Cancellation"),
        trip.cancellation?.length
          ? trip.cancellation
          : [
              ...(trip.cancellationTerms ?? []).map(
                (r) => `${localizeTermText(r.period)}${colon} ${localizeTermText(r.charge)}`,
              ),
              ...(trip.cancellationNote ? [trip.cancellationNote] : []),
            ],
        localizeTermText,
      )}

      <footer className="mt-10 border-t border-black pt-4 text-xs leading-relaxed">
        {t(
          "tp.programme.footer",
          "Artchitectours · info@artchitectours.com · +34 935 196 690 · Barcelona, Spain",
        )}
      </footer>
    </main>
  );
}
