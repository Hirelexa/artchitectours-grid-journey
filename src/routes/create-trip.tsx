import { useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageFrame } from "@/components/site/PageFrame";
import { TripGridDetail } from "@/components/site/TripGridDetail";
import { fetchTrips, fetchTrip } from "@/lib/api";
import type { Trip } from "@/components/site/TripCard";

export const Route = createFileRoute("/create-trip")({
  loader: async () => {
    const trips = await fetchTrips({ status: "Open" });
    const firstTrip = trips[0] ? await fetchTrip(trips[0].slug) : null;
    return { trips, initialTrip: firstTrip ?? null };
  },
  // Interactive tool, not a landing page for any search query — noindexed like /login, /register,
  // /book/$slug (see the identical rationale on routes/login.tsx).
  head: () => ({
    meta: [
      { title: "Customize & Create Trip — Artchitectours" },
      { name: "description", content: "Customize dates, hotel, and transport options for your architectural journey." },
      { name: "robots", content: "noindex, follow" },
    ],
  }),
  component: CreateTripPage,
});

function CreateTripPage() {
  const { trips, initialTrip } = Route.useLoaderData();
  const [selectedSlug, setSelectedSlug] = useState<string>(initialTrip?.slug ?? trips[0]?.slug ?? "");
  const [currentTrip, setCurrentTrip] = useState<Trip | null>(initialTrip ?? null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedSlug) return;
    let isMounted = true;
    setLoading(true);
    setError(null);

    fetchTrip(selectedSlug)
      .then((t) => {
        if (isMounted) setCurrentTrip(t ?? null);
      })
      .catch((err) => {
        if (isMounted) setError(err instanceof Error ? err.message : "Failed to load destination");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedSlug]);

  return (
    <PageFrame
      marquee="coral"
      marqueeMessage="CREATE & CUSTOMIZE YOUR TRIP · DATES · HOTELS · TRANSPORT · ARCHITECT-LED JOURNEYS"
    >
      <div className="p-4 md:p-8 bg-[var(--paper)] min-h-screen space-y-6">
        {/* Destination selector if multiple trips exist */}
        {trips.length > 0 && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 border-2 border-black bg-white shadow-[2px_2px_0_0_black]">
            <label htmlFor="trip-select" className="font-mono font-bold text-xs md:text-sm uppercase tracking-wider text-black">
              Select Architectural Destination:
            </label>
            <select
              id="trip-select"
              value={selectedSlug}
              onChange={(e) => setSelectedSlug(e.target.value)}
              className="font-mono text-xs md:text-sm font-bold uppercase border-2 border-black px-4 py-2 bg-[#F8FAFC] text-black focus:outline-none focus:ring-2 focus:ring-[#FF5A4E]"
            >
              {trips.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.destination} ({t.country})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* 3-Column Reference UI Layout */}
        <TripGridDetail
          trip={currentTrip}
          isLoading={loading}
          isError={!!error}
          error={error}
          onRetry={() => setSelectedSlug(selectedSlug)}
        />
      </div>
    </PageFrame>
  );
}
