import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BedDouble, CalendarDays, Plane, Plus } from "lucide-react";
import { PageFrame } from "@/components/site/PageFrame";
import { privateHead } from "@/lib/seo";
import { t, tf } from "@/lib/i18n";
import { formatDateDMY } from "@/lib/dates";
import { countLabel } from "@/lib/localize";
import { fetchMyTrip, type MyTripFlightLeg, type MyTripPage } from "@/lib/api";

/**
 * "My trip" (QA 12/12 #1): a booking's private itinerary, opened from the
 * voucher email's "View Full Trip Itinerary" button. The token in the URL is
 * the booking's signed private link (backend public_urls.itinerary_token):
 * no login, never indexed. Day-by-day programme with the traveller's dates,
 * hotels, add-ons, flights and payments.
 */
export const Route = createFileRoute("/my-trip/$token")({
  head: () => privateHead(t("myTrip.title", "Your trip itinerary")),
  component: MyTrip,
});

function money(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function dmy(iso?: string | null): string {
  return iso ? formatDateDMY(iso) || iso : "";
}

function SectionTitle({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <h2 className="flex items-center gap-2 text-sm md:text-base font-extrabold uppercase tracking-[0.14em] text-[var(--ink)] mb-4">
      {icon}
      {children}
    </h2>
  );
}

function FlightLeg({ label, leg }: { label: string; leg?: MyTripFlightLeg | null }) {
  if (!leg || (!leg.from && !leg.to)) return null;
  return (
    <li className="text-sm md:text-base">
      <span className="font-extrabold uppercase">{label}</span>{" "}
      {[leg.from, leg.to].filter(Boolean).join(" → ")}
      {leg.flightNumber ? ` · ${leg.flightNumber}` : ""}
      {leg.departure ? ` · ${leg.departure.replace("T", " ").slice(0, 16)}` : ""}
    </li>
  );
}

function MyTrip() {
  const { token } = Route.useParams();
  const [data, setData] = useState<MyTripPage | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchMyTrip(token)
      .then((page) => alive && setData(page))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [token]);

  if (failed) {
    return (
      <PageFrame>
        <div className="px-6 md:px-10 py-16 max-w-2xl">
          <h1 className="text-2xl md:text-4xl font-bold uppercase">
            {t("myTrip.title", "Your trip itinerary")}
          </h1>
          <p className="mt-4 text-base">
            {t(
              "myTrip.invalid",
              "This link is not valid any more. Please contact us and we will send you your itinerary.",
            )}
          </p>
          <Link to="/contact" hash="form" className="btn-coral btn-coral-hover mt-6 inline-flex">
            {t("nav.contact")} <span aria-hidden>→</span>
          </Link>
        </div>
      </PageFrame>
    );
  }

  if (!data) {
    return (
      <PageFrame>
        <div
          className="px-6 md:px-10 py-16 text-sm uppercase tracking-[0.2em] font-bold"
          role="status"
        >
          …
        </div>
      </PageFrame>
    );
  }

  const { payments } = data;
  return (
    <PageFrame>
      <header className="px-6 md:px-10 py-8 md:py-10 border-b border-[var(--ink)] bg-[var(--paper)]">
        <div className="text-xs md:text-sm font-extrabold uppercase tracking-[0.16em] text-[var(--coral-ink)]">
          {t("myTrip.title", "Your trip itinerary")}
        </div>
        <h1 className="mt-2 text-2xl md:text-4xl font-bold uppercase leading-[1.05] tracking-tight max-w-4xl">
          {data.tripTitle}
        </h1>
        <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs md:text-sm uppercase tracking-[0.12em]">
          <div className="flex gap-2">
            <dt className="font-medium">{t("tasks.booking", "Booking")}:</dt>
            <dd className="font-extrabold">{data.reference}</dd>
          </div>
          {data.startDate && (
            <div className="flex gap-2">
              <dt className="font-medium">{t("myTrip.dates", "Dates")}:</dt>
              <dd className="font-extrabold">
                {dmy(data.startDate)}
                {data.endDate ? ` – ${dmy(data.endDate)}` : ""}
              </dd>
            </div>
          )}
          <div className="flex gap-2">
            <dt className="font-medium">{t("myTrip.travellers", "Travellers")}:</dt>
            <dd className="font-extrabold">{data.travelers}</dd>
          </div>
        </dl>
        {data.approval !== "approved" && (
          <p className="mt-4 max-w-3xl text-sm md:text-base leading-relaxed">
            {t(
              "myTrip.pending",
              "Our team confirms every hotel and service of your trip; you will receive an email when everything is confirmed.",
            )}
          </p>
        )}
      </header>

      <div className="grid lg:grid-cols-[1.6fr_1fr]">
        <section className="px-6 md:px-10 py-8 border-b lg:border-b-0 lg:border-r border-[var(--ink)]">
          <SectionTitle icon={<CalendarDays className="w-5 h-5" aria-hidden />}>
            {t("myTrip.programme", "Day by day")}
          </SectionTitle>
          {data.days.length === 0 ? (
            <p className="text-sm md:text-base">
              {t("myTrip.noProgramme", "Your detailed programme will be sent to you by email.")}
            </p>
          ) : (
            <ol className="space-y-6">
              {data.days.map((d) => (
                <li key={d.day} className="border-l-4 border-[var(--coral)] pl-4">
                  <div className="text-xs md:text-sm font-extrabold uppercase tracking-[0.12em] text-[var(--ink)]/70">
                    {tf("myTrip.day", { n: d.day })}
                    {d.date ? ` · ${dmy(d.date)}` : ""}
                  </div>
                  {d.title && (
                    <h3 className="mt-1 text-base md:text-lg font-bold uppercase">{d.title}</h3>
                  )}
                  {d.body && (
                    <p className="mt-1 text-sm md:text-base leading-relaxed whitespace-pre-line">
                      {d.body}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          )}
        </section>

        <aside className="px-6 md:px-10 py-8 space-y-8">
          {data.hotels.length > 0 && (
            <section>
              <SectionTitle icon={<BedDouble className="w-5 h-5" aria-hidden />}>
                {t("myTrip.hotels", "Hotels")}
              </SectionTitle>
              <ul className="space-y-3">
                {data.hotels.map((h, i) => (
                  <li key={i} className="text-sm md:text-base">
                    <div className="font-extrabold uppercase">
                      {h.city}
                      {h.ownHotel ? "" : `: ${h.name}`}
                    </div>
                    <div className="text-[var(--ink)]/75">
                      {h.ownHotel
                        ? t("myTrip.ownHotel", "Hotel booked by you")
                        : countLabel(h.nights, "night")}
                      {h.checkIn ? ` · ${dmy(h.checkIn)} → ${dmy(h.checkOut)}` : ""}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {data.flights && (data.flights.outbound || data.flights.inbound) && (
            <section>
              <SectionTitle icon={<Plane className="w-5 h-5" aria-hidden />}>
                {t("myTrip.flights", "Flights")}
              </SectionTitle>
              <ul className="space-y-1.5">
                <FlightLeg label={t("myTrip.outbound", "Outbound")} leg={data.flights.outbound} />
                <FlightLeg label={t("myTrip.return", "Return")} leg={data.flights.inbound} />
              </ul>
              {data.flights.pnr && (
                <p className="mt-2 text-sm">
                  {t("myTrip.pnr", "Booking reference (PNR)")}: <b>{data.flights.pnr}</b>
                </p>
              )}
            </section>
          )}

          {data.addons.length > 0 && (
            <section>
              <SectionTitle icon={<Plus className="w-5 h-5" aria-hidden />}>
                {t("myTrip.addons", "Add-ons")}
              </SectionTitle>
              <ul className="space-y-1.5 text-sm md:text-base">
                {data.addons.map((a, i) => (
                  <li key={i}>
                    {a.name}
                    {a.quantity > 1 ? ` ×${a.quantity}` : ""}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="border border-[var(--ink)] p-4">
            <h2 className="text-sm md:text-base font-extrabold uppercase tracking-[0.14em] mb-3">
              {t("myTrip.payments", "Payments")}
            </h2>
            <dl className="space-y-1.5 text-sm md:text-base">
              <div className="flex justify-between gap-4">
                <dt>{t("myTrip.total", "Trip total")}</dt>
                <dd className="font-bold">{money(payments.grandTotal, payments.currency)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>{t("myTrip.paid", "Paid")}</dt>
                <dd className="font-bold">{money(payments.paid, payments.currency)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>{t("myTrip.balance", "Balance")}</dt>
                <dd className="font-bold">{money(payments.balance, payments.currency)}</dd>
              </div>
            </dl>
            {payments.schedule.length > 0 && (
              <ul className="mt-3 pt-3 border-t border-[var(--ink)]/20 space-y-1 text-xs md:text-sm">
                {payments.schedule.map((row, i) => (
                  <li key={i} className="flex justify-between gap-4">
                    <span>
                      {row.name}
                      {row.dueDate ? ` · ${dmy(row.dueDate)}` : ""}
                    </span>
                    <span
                      className={row.status === "paid" ? "line-through opacity-60" : "font-bold"}
                    >
                      {money(row.amount, payments.currency)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <Link to="/contact" hash="form" className="btn-coral btn-coral-hover inline-flex">
            {t("myTrip.question", "A question about your trip?")} <span aria-hidden>→</span>
          </Link>
        </aside>
      </div>
    </PageFrame>
  );
}
