import { useEffect } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { fetchTrip } from "@/lib/api";
import { privateHead } from "@/lib/seo";
import { cleanRawMarkup, sanitizeAndFormatParagraphs } from "@/lib/sanitizeProgramText";
import type { HotelItem } from "@/components/site/TripCard";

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
      loaderData ? `Programme – ${cleanRawMarkup(loaderData.trip.destination)}` : "Programme",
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
    ["Destination", cleanRawMarkup(trip.country)],
    ["Dates", cleanRawMarkup(trip.dates)],
    ["Duration", trip.duration ? cleanRawMarkup(trip.duration) : ""],
    ["Group", trip.participants ? cleanRawMarkup(trip.participants) : ""],
    ["Price", cleanRawMarkup(trip.price || "On request")],
  ].filter(([, v]) => v);

  const intro = (trip.intro ?? "")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  const program = trip.program ?? [];
  const list = (title: string, items?: string[]) =>
    items && items.length > 0 ? (
      <section className="mt-8 break-inside-avoid">
        <h2 className="text-lg font-bold uppercase tracking-wide border-b border-black pb-1">
          {title}
        </h2>
        <ul className="mt-3 list-disc pl-5 space-y-1 text-sm leading-relaxed">
          {items.map((it, i) => (
            <li key={i}>{cleanRawMarkup(it)}</li>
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
          ← Back to the trip
        </Link>
        <button type="button" onClick={() => window.print()} className="btn-coral btn-coral-hover">
          Save as PDF / Print <span aria-hidden>→</span>
        </button>
      </div>

      <header className="border-b-2 border-black pb-6">
        <p className="text-xs font-bold uppercase tracking-[0.2em]">Artchitectours · Programme</p>
        <h1 className="mt-2 text-3xl font-bold uppercase leading-tight">{name}</h1>
        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
          {facts.map(([k, v]) => (
            <div key={k} className="flex gap-2">
              <dt className="font-medium uppercase">{k}:</dt>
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
            Day by day
          </h2>
          <ol className="mt-4 space-y-5">
            {program.map((day, i) => (
              <li key={i} className="break-inside-avoid">
                <h3 className="text-sm font-extrabold uppercase">
                  {cleanRawMarkup(day.date) || `Day ${i + 1}`}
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

      {list("Highlights", trip.highlights)}
      {list("Hotels", trip.hotels?.map(hotelTitle))}
      {list("Included", trip.included)}
      {list("Not included", trip.notIncluded)}
      {list("Booking conditions", trip.bookingConditions)}
      {list("Cancellation", trip.cancellation)}

      <footer className="mt-10 border-t border-black pt-4 text-xs leading-relaxed">
        Artchitectours · info@artchitectours.com · +34 935 196 690 · Barcelona, Spain
      </footer>
    </main>
  );
}
