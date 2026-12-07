import { createFileRoute, Link } from "@tanstack/react-router";
import hero from "@/assets/hero-architecture.jpg";
import { PageFrame } from "@/components/site/PageFrame";
import { NewsletterDialog } from "@/components/site/NewsletterDialog";
import { MapSection } from "@/components/site/MapSection";
import { CalendarGrid } from "@/components/site/CalendarGrid";
import { BuildYourTripSection } from "@/components/site/BuildYourTripSection";
import { FaqSection } from "@/components/site/FaqSection";
import { HomeChatbot } from "@/components/site/HomeChatbot";
import { MapHighlightProvider } from "@/components/site/MapHighlightContext";
import {
  fetchTrips,
  fetchMapTrips,
  fetchMotTrips,
  fetchCmsPage,
  getCmsSection,
  parseHeroMedia,
} from "@/lib/api";
import { usePageZoom } from "@/lib/usePageZoom";
import { buildHead } from "@/lib/seo";
import { responsiveImg, SIZES } from "@/lib/images";
import { t, tf } from "@/lib/i18n";

const HERO_FALLBACK_TITLE =
  "EXPLORE THE CLASSICS AND THE NEWEST IN ARCHITECTURE FROM ALL OVER THE WORLD.";

export const Route = createFileRoute("/")({
  loader: async () => {
    const [trips, cmsPage, mapTrips, motTrips] = await Promise.all([
      fetchTrips(),
      fetchCmsPage("home"),
      // The world map shows only the curated set of Upcoming / Under-Request
      // WordPress trips (see MAP_TRIP_SLUGS in lib/api). No fallback to the full
      // catalogue — an empty result means an empty map, not "show everything".
      fetchMapTrips(),
      fetchMotTrips(),
    ]);
    return { trips, mapTrips, cmsPage, motTrips };
  },
  head: () =>
    buildHead({
      title: t("hm.head.title", "Architecture Trips Guided by Architects | Artchitectours"),
      rawTitle: true,
      description: t(
        "hm.head.description",
        "Architecture trips curated and guided by architects: scheduled group departures and tailor-made itineraries to the world's key buildings, studios and cities.",
      ),
      path: "/",
      image: hero,
    }),
  component: Index,
});

function Index() {
  const { trips, mapTrips, cmsPage, motTrips } = Route.useLoaderData();
  usePageZoom();
  const heroSection = getCmsSection(cmsPage, "hero");
  const heroTitle = heroSection?.title || t("hm.hero.title", HERO_FALLBACK_TITLE);
  // Admin (Content → Home Page → Hero) picks one image, one video, or three
  // videos; `parseHeroMedia` falls back to the legacy single Hero Image so
  // heroes seeded before this feature keep rendering unchanged.
  const heroMedia = parseHeroMedia(heroSection);
  const heroImage = heroMedia.items[0] || hero;
  const headerMarquee = getCmsSection(cmsPage, "header_marquee");

  let heroStyle: {
    fontSize?: string;
    fontWeight?: string;
    fontStyle?: string;
    textTransform?: "uppercase" | "capitalize" | "none" | "lowercase";
    textAlign?: "center" | "left" | "right";
    textColor?: string;
    subtitleSize?: string;
    subtitleColor?: string;
    ctaText?: string;
    ctaLink?: string;
  } = {};

  try {
    if (heroSection?.body && heroSection.body.trim().startsWith("{")) {
      heroStyle = JSON.parse(heroSection.body);
    }
  } catch {}
  const mapMarqueeTop = getCmsSection(cmsPage, "map_marquee_top");
  const mapMarqueeBottom = getCmsSection(cmsPage, "map_marquee_bottom");
  const scheduled = getCmsSection(cmsPage, "scheduled_packages");
  const proposed = getCmsSection(cmsPage, "proposed_trips");
  const buildYourTrip = getCmsSection(cmsPage, "build_your_trip");
  const buildYourTripCta = getCmsSection(cmsPage, "build_your_trip_cta");
  const customizeYourTrip = getCmsSection(cmsPage, "customize_your_trip");
  const faqSection = getCmsSection(cmsPage, "faq");

  const faqCopy = faqSection
    ? {
        eyebrow: faqSection.subtitle ?? undefined,
        heading: faqSection.title ?? undefined,
        intro: faqSection.body ?? undefined,
        faqs: faqSection.items
          ?.filter((i) => i.title && i.body)
          .map((i) => ({ question: i.title!, answer: i.body! })),
      }
    : undefined;

  return (
    <PageFrame
      navCollapsible={false}
      marqueeMessage={headerMarquee?.title !== undefined ? headerMarquee.title : undefined}
      marqueeAnimation={headerMarquee?.subtitle ?? undefined}
      marqueeLink={headerMarquee?.imageUrl ?? undefined}
    >
      <section className="relative w-full flex-1 min-h-[560px] sm:min-h-[640px] lg:min-h-[720px] overflow-hidden border-b border-[var(--ink)]">
        {heroMedia.mode === "videos" || heroMedia.mode === "images" ? (
          <div className="absolute inset-0 grid grid-cols-1 md:grid-cols-3">
            {[0, 1, 2].map((i) => {
              const src = heroMedia.items[i] ?? heroMedia.items[0];
              const slotLink = heroMedia.links?.[i];
              const mediaElement =
                heroMedia.mode === "videos" ? (
                  src ? (
                    <video
                      className="absolute inset-0 w-full h-full object-cover"
                      src={src}
                      autoPlay
                      loop
                      muted
                      playsInline
                    />
                  ) : (
                    <img
                      src={hero}
                      alt=""
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  )
                ) : (
                  <img
                    src={src || hero}
                    alt={t("hm.hero.imageAlt", "Architectural building")}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                );

              return (
                <div
                  key={i}
                  className="relative h-full overflow-hidden border-[var(--ink)] md:border-r md:last:border-r-0"
                >
                  {mediaElement}
                  {slotLink && (
                    <a
                      href={slotLink}
                      className="absolute inset-0 z-10 cursor-pointer"
                      aria-label={tf("hm.hero.linkN", { n: i + 1 })}
                    />
                  )}
                </div>
              );
            })}
          </div>
        ) : heroMedia.mode === "video" && heroMedia.items[0] ? (
          <div className="absolute inset-0">
            <video
              className="absolute inset-0 w-full h-full object-cover"
              src={heroMedia.items[0]}
              autoPlay
              loop
              muted
              playsInline
            />
            {heroMedia.links?.[0] && (
              <a
                href={heroMedia.links[0]}
                className="absolute inset-0 z-10 cursor-pointer"
                aria-label={t("hm.hero.link", "View hero link")}
              />
            )}
          </div>
        ) : (
          <div className="absolute inset-0">
            <img
              {...responsiveImg(heroImage, SIZES.full, 1600)}
              alt=""
              width={1600}
              height={1000}
              fetchPriority="high"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover"
            />
            {heroMedia.links?.[0] && (
              <a
                href={heroMedia.links[0]}
                className="absolute inset-0 z-10 cursor-pointer"
                aria-label={t("hm.hero.link", "View hero link")}
              />
            )}
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/15 to-black/50" />
        <div className="absolute top-3 right-3 md:top-4 md:right-4 z-20">
          <NewsletterDialog trips={trips} />
        </div>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-6">
          <div
            className="max-w-4xl drop-shadow-[0_2px_18px_rgba(0,0,0,0.65)] pointer-events-auto"
            style={{ textAlign: heroStyle.textAlign || "center" }}
          >
            <h1
              className="leading-[1.1] tracking-[-0.02em]"
              style={{
                color: heroStyle.textColor || "#ffffff",
                fontSize: heroStyle.fontSize || undefined,
                fontWeight: heroStyle.fontWeight || "800",
                fontStyle: heroStyle.fontStyle || "normal",
                textTransform: (heroStyle.textTransform as any) || "uppercase",
              }}
            >
              <span
                className={
                  heroStyle.fontSize
                    ? ""
                    : "text-[24px] sm:text-[32px] md:text-[42px] lg:text-[50px] font-extrabold tracking-tight"
                }
              >
                {heroTitle}
              </span>
            </h1>
            {heroSection?.subtitle && (
              <p
                className="mt-3 drop-shadow-[0_1px_6px_rgba(0,0,0,0.8)]"
                style={{
                  color: heroStyle.subtitleColor || "#f4f4f5",
                  fontSize: heroStyle.subtitleSize || "1.1rem",
                  fontWeight: 500,
                }}
              >
                {heroSection.subtitle}
              </p>
            )}
            {heroStyle.ctaText ? (
              <div className="mt-5">
                <a
                  href={heroStyle.ctaLink || "/trips"}
                  className="inline-flex items-center gap-2 bg-[var(--coral)] text-[var(--ink)] font-extrabold text-xs md:text-sm uppercase tracking-wider px-6 py-3 border border-[var(--ink)] shadow-[3px_3px_0_0_var(--ink)] hover:translate-x-[1px] hover:translate-y-[1px] transition-all"
                >
                  {heroStyle.ctaText} <span aria-hidden>→</span>
                </a>
              </div>
            ) : (
              /* SEO-15: real calls to action in the first viewport */
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Link
                  to="/trips/next-departures"
                  className="bg-[var(--coral)] text-[var(--ink)] border border-[var(--ink)] px-5 py-3 text-xs md:text-sm font-extrabold uppercase tracking-[0.14em] shadow-[2px_2px_0_0_var(--ink)] hover:-translate-y-0.5 transition-transform"
                >
                  {t("hm.hero.nextDepartures", "See next departures")}
                </Link>
                <Link
                  to="/contact"
                  hash="form"
                  className="bg-[var(--paper)] text-[var(--ink)] border border-[var(--ink)] px-5 py-3 text-xs md:text-sm font-extrabold uppercase tracking-[0.14em] shadow-[2px_2px_0_0_var(--ink)] hover:-translate-y-0.5 transition-transform"
                >
                  {t("hm.hero.groupTrip", "Plan a group trip")}
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>
      <MapHighlightProvider>
        <CalendarGrid
          trips={trips}
          scheduledTrips={mapTrips}
          afterScheduled={
            <BuildYourTripSection
              trips={motTrips}
              copy={{
                heading: buildYourTrip?.title ?? undefined,
                subtitle: buildYourTrip?.subtitle ?? undefined,
                intro: buildYourTrip?.body ?? undefined,
                steps: buildYourTrip?.items
                  ?.filter((i) => i.title && i.body)
                  .map((i) => ({ title: i.title ?? "", body: i.body ?? "" })),
                cta: buildYourTripCta?.title ?? undefined,
                ctaLinkUrl:
                  buildYourTripCta?.subtitle ||
                  buildYourTripCta?.linkUrl ||
                  buildYourTrip?.linkUrl ||
                  undefined,
                ctaContentBelow: buildYourTripCta?.body ?? undefined,
                customizeHeading: customizeYourTrip?.title ?? undefined,
                customizeSubtitle: customizeYourTrip?.subtitle ?? undefined,
                customizeIntro: customizeYourTrip?.body ?? undefined,
                customizeItems: customizeYourTrip?.items?.length
                  ? customizeYourTrip.items
                      ?.filter((i) => i.title)
                      .map((i) => ({
                        title: i.title ?? "",
                        subtitle: i.subtitle ?? undefined,
                        body: i.body ?? undefined,
                        linkUrl: i.linkUrl ?? undefined,
                        imageUrl: i.imageUrl ?? undefined,
                      }))
                  : undefined,
              }}
            />
          }
          copy={{
            scheduledMarquee:
              scheduled?.imageUrl !== undefined ? scheduled.imageUrl || "" : undefined,
            scheduledMarqueeAnimation: (scheduled as any)?.subtitle ?? undefined,
            scheduledMarqueeLink: (scheduled as any)?.linkUrl ?? undefined,
            scheduledHeading: scheduled?.title ?? undefined,
            scheduledSubtitle: scheduled?.subtitle ?? undefined,
            scheduledNotice: scheduled?.body ?? undefined,
            proposedHeading: proposed?.title ?? undefined,
            proposedSubtitle: proposed?.subtitle ?? undefined,
            proposedFooter: proposed?.body ?? undefined,
            proposedLinks: proposed?.items?.map((i) => i.linkUrl ?? undefined),
            proposedItems: proposed?.items,
          }}
        />
      </MapHighlightProvider>
      <FaqSection copy={faqCopy} />
      <HomeChatbot trips={trips} />
    </PageFrame>
  );
}
