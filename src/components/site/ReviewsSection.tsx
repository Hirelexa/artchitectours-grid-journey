import { useEffect, useRef, useState } from "react";
import { Star, ChevronLeft, ChevronRight } from "lucide-react";
import { fetchReviews, type SiteReview } from "@/lib/api";
import { subscribeRealtime } from "@/lib/realtime";

export type Review = { q: string; a: string };

const ROTATE_MS = 6000;

function toReview(r: SiteReview): Review {
  // Google-sourced reviews (see we_travel_service/utils/google_reviews.py)
  // have an author name instead of a trip/month/year — manually entered
  // SiteReview fallback rows keep the original "Trip to X — Month Year" format.
  if (r.authorName) {
    return { q: r.content, a: `${r.authorName} · Google review` };
  }
  const title = (r.tripTitle || "").replace(/^trip to\s+/i, "");
  return { q: r.content, a: `Trip to ${title} — ${r.month} ${r.year}` };
}

export function ReviewsSection() {
  const [reviews, setReviews] = useState<Review[]>([]);

  useEffect(() => {
    fetchReviews().then((data) => setReviews(data.map(toReview)));
  }, []);

  // Live updates: a review created/edited/deleted from the WeTravel admin
  // refreshes this list instantly, without a manual refresh.
  useEffect(() => {
    return subscribeRealtime(({ event_type }) => {
      if (
        event_type === "review.created" ||
        event_type === "review.updated" ||
        event_type === "review.deleted"
      ) {
        fetchReviews().then((data) => setReviews(data.map(toReview)));
      }
    });
  }, []);

  // Carousel: a sliding track of review cards (1 / 2 / 3 visible by screen
  // width) that holds any number of testimonials. It advances one card every
  // few seconds, pauses while hovered/focused, and can be swiped or driven
  // with the arrows.
  const trackRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  const cardStep = () => {
    const track = trackRef.current;
    const first = track?.querySelector<HTMLElement>("[data-review]");
    return first ? first.offsetWidth : 0;
  };

  const scrollToIndex = (i: number) => {
    const track = trackRef.current;
    if (!track || reviews.length === 0) return;
    const step = cardStep();
    const maxScroll = track.scrollWidth - track.clientWidth;
    const target = (((i % reviews.length) + reviews.length) % reviews.length) * step;
    // Past the last full "page": wrap back to the start.
    track.scrollTo({ left: target > maxScroll + 2 ? 0 : target, behavior: "smooth" });
  };

  // Keep the counter in sync with manual swipes.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const onScroll = () => {
      const step = cardStep();
      if (step) setCurrent(Math.round(track.scrollLeft / step));
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => track.removeEventListener("scroll", onScroll);
  }, [reviews.length]);

  useEffect(() => {
    if (paused || reviews.length < 2) return;
    const id = setInterval(() => {
      const track = trackRef.current;
      if (!track) return;
      const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
      scrollToIndex(atEnd ? 0 : current + 1);
    }, ROTATE_MS);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, reviews.length, current]);

  if (reviews.length === 0) return null;

  return (
    <section id="reviews" className="scroll-mt-14 border-b border-[var(--ink)]">
      <div className="px-6 md:px-10 pt-6 md:pt-10 pb-6">
        <div className="text-xs md:text-sm font-bold tracking-[0.14em] uppercase text-[var(--ink)]/80 mb-6">
          3/ Reviews
        </div>
        <div className="border border-[var(--ink)] bg-[var(--paleblue)] p-6 md:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3 md:gap-4">
            <img
              src="/images/google-maps-pin.png"
              alt="Google Maps"
              className="w-10 h-10 md:w-12 md:h-12 object-contain shrink-0"
            />
            <span className="text-6xl md:text-7xl font-bold leading-none">5.0</span>
            <div>
              <div className="flex gap-0.5 text-[var(--coral-ink)]">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="w-5 h-5 md:w-6 md:h-6 fill-current" />
                ))}
              </div>
              <div className="mt-1 text-xs md:text-sm font-bold tracking-[0.14em] uppercase text-[var(--ink)]">
                {reviews.length > 0 ? `${reviews.length} reviews on Google` : "Reviews on Google"}
              </div>
            </div>
          </div>
          <a
            href="https://www.google.com/maps/search/?api=1&query=Artchitectours"
            target="_blank"
            rel="noreferrer"
            className="btn-coral btn-coral-hover shrink-0 flex items-center gap-2"
          >
            <img
              src="/images/google-maps-pin.png"
              alt="Google"
              className="w-4 h-4 object-contain shrink-0 bg-white rounded-full p-0.5"
            />
            <span>Read reviews on Google</span> <span aria-hidden>→</span>
          </a>
        </div>
      </div>
      <div
        className="relative border-t border-[var(--ink)]"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
      >
        <div
          ref={trackRef}
          role="region"
          aria-roledescription="carousel"
          aria-label="Testimonials"
          tabIndex={0}
          className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden focus-visible:outline-2 focus-visible:outline-[var(--ink)]"
        >
          {reviews.map((r, i) => (
            <blockquote
              key={i}
              data-review
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${reviews.length}`}
              className="snap-start shrink-0 basis-[88%] sm:basis-1/2 lg:basis-1/3 p-6 md:p-10 border-r border-[var(--ink)] flex flex-col justify-between gap-6 min-h-[260px]"
            >
              <p className="text-base md:text-lg uppercase leading-snug tracking-[0.02em]">
                <span
                  aria-hidden
                  className="block text-4xl leading-none text-[var(--coral-ink)] mb-2"
                >
                  “
                </span>
                {r.q}
              </p>
              <footer className="text-xs md:text-sm font-bold tracking-[0.14em] uppercase text-[var(--ink)]/80 flex items-center gap-1.5">
                {r.a.includes("Google") && (
                  <img
                    src="/images/google-maps-pin.png"
                    alt="Google"
                    className="w-3.5 h-3.5 object-contain shrink-0"
                  />
                )}
                <span>{r.a}</span>
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
      {reviews.length > 1 && (
        <div className="flex items-center justify-between gap-4 px-6 md:px-10 py-4 border-t border-[var(--ink)]">
          <span
            className="text-xs md:text-sm font-mono font-bold tracking-[0.14em] uppercase"
            aria-live="polite"
          >
            {String(Math.min(current + 1, reviews.length)).padStart(2, "0")} /{" "}
            {String(reviews.length).padStart(2, "0")}
          </span>
          <div className="flex-1 h-1 bg-[var(--ink)]/15 max-w-md" aria-hidden>
            <div
              className="h-full bg-[var(--coral)] transition-all duration-500"
              style={{
                width: `${((Math.min(current, reviews.length - 1) + 1) / reviews.length) * 100}%`,
              }}
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              aria-label="Previous review"
              onClick={() => scrollToIndex(current - 1)}
              className="w-10 h-10 flex items-center justify-center rounded-full border border-[var(--ink)] bg-[var(--paper)] hover:bg-[var(--coral)] transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              aria-label="Next review"
              onClick={() => scrollToIndex(current + 1)}
              className="w-10 h-10 flex items-center justify-center rounded-full border border-[var(--ink)] bg-[var(--paper)] hover:bg-[var(--coral)] transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
