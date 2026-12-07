import { createFileRoute, notFound } from "@tanstack/react-router";
import { PageFrame } from "@/components/site/PageFrame";
import { privateHead } from "@/lib/seo";
import { t, tf } from "@/lib/i18n";
import { MotBookingWizard } from "@/components/site/MotBookingWizard";
import {
  fetchMotTrip,
  fetchBankTransferSettings,
  fetchMotAvailableDates,
  computeAvailableDatesForTrip,
} from "@/lib/api";

export const Route = createFileRoute("/make-your-own-trip/$slug/book")({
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
  head: ({ loaderData }) =>
    privateHead(
      loaderData
        ? tf("hm.mot.bookTitle", { title: loaderData.trip.title })
        : t("hm.mot.notFound", "Trip not found"),
    ),
  component: MotBookPage,
});

function MotBookPage() {
  const { trip, availableDates, bankSettings } = Route.useLoaderData();
  return (
    <PageFrame showBackButton backButtonFallback={`/make-your-own-trip/${trip.slug}`}>
      <div className="py-12 bg-[var(--sand)]/20 min-h-screen">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <MotBookingWizard trip={trip} availableDates={availableDates} bankSettings={bankSettings} />
        </div>
      </div>
    </PageFrame>
  );
}
