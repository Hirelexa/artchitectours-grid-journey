import { useState, type ReactNode } from "react";
import { breadcrumbJsonLd, buildHead, graphJsonLd } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import img from "@/assets/trip-mexico.jpg";
import brasilia from "@/assets/trip-brasilia.jpg";
import marrakech from "@/assets/trip-marrakech.jpg";
import tokyo from "@/assets/trip-tokyo.jpg";
import porto from "@/assets/trip-porto.jpg";
import copenhagen from "@/assets/trip-copenhagen.jpg";
import unicefImg from "@/assets/csr-unicef.jpg";
import unicefSeal from "@/assets/csr-unicef-seal.jpg";
import unicefHandshake from "@/assets/csr-unicef-handshake.jpg";
import unicefSigning from "@/assets/csr-unicef-signing.jpg";
import co2Img from "@/assets/csr-co2.jpg";
import co2Badge from "@/assets/csr-co2-badge.jpg";
import partnerCoffee from "@/assets/csr-partner-coffee.jpg";
import partnerGorilla from "@/assets/csr-partner-gorilla.jpg";
import partnerMacaws from "@/assets/csr-partner-macaws.jpg";
import partnerWind from "@/assets/csr-partner-wind.jpg";
import partnerAmazon from "@/assets/csr-partner-amazon.jpg";
import partnerLake from "@/assets/csr-partner-lake.jpg";
import { PageFrame } from "@/components/site/PageFrame";
import { HeroLayout } from "@/components/site/HeroLayout";
import { CTAButton } from "@/components/site/CTAButton";
import { ReviewsSection } from "@/components/site/ReviewsSection";
import { AlertTriangle, FileText, Landmark, Plane } from "lucide-react";
import { t, getSiteLang } from "@/lib/i18n";
import { localizeCountry } from "@/lib/localize";
import { localizeTermText } from "@/lib/bookingTerms";
import { fetchSiteStats, fetchCmsPage, getCmsSection, getCmsSectionItems } from "@/lib/api";

export const Route = createFileRoute("/about")({
  loader: async () => {
    const [siteStats, cmsPage] = await Promise.all([fetchSiteStats(), fetchCmsPage("about")]);
    return { siteStats, cmsPage };
  },
  head: () =>
    buildHead({
      title: t(
        "pg.about.metaTitle",
        "About Artchitectours: Architecture Travel Curated by Architects",
      ),
      description: t(
        "pg.about.metaDescription",
        "Artchitectours designs architecture trips, tours and events with a network of local architects, from its headquarters in Barcelona. Mission, network, reviews and CSR.",
      ),
      path: "/about",
      jsonLd: graphJsonLd([
        breadcrumbJsonLd([{ name: t("pg.about.crumb", "About"), path: "/about" }]),
      ]),
    }),
  component: AboutPage,
});

const DEFAULT_MISSION_PARAGRAPHS = [
  t(
    "pg.about.mission1",
    "Artchitectours is a travel, tours and events agency specialised in architecture and urban planning. We began in 2005 doing guided visits with architects in Barcelona, and since then our vocation has been to expand ourselves, covering new countries and cities all over the world.",
  ),
  t(
    "pg.about.mission2",
    "Our team, formed by local collaborator architects around the world, works to spread architecture, urbanism and design through their passion and knowledge. Our headquarters are in Barcelona, where our architects' team designs and prepares your tailor-made journey or event.",
  ),
  t(
    "pg.about.mission3",
    "We work with architecture firms, colleges and universities, and tourism and event agencies worldwide — building thematic trips around architecture, art and design.",
  ),
  t(
    "pg.about.mission4",
    "Every itinerary is designed and vetted by a practicing architect, not a generic tour operator — from the first site visit to the final published program, the goal is always the same: get closer to the buildings, the people who made them, and the cities that grew around them.",
  ),
  t(
    "pg.about.mission5",
    "Today that means a standing network of local collaborators on the ground across Europe, the Americas and beyond, so every trip we run — however far from Barcelona — still opens the doors a purely commercial tour never could.",
  ),
];
const DEFAULT_LOGO_MARQUEE = [
  "COAC · Catalonia",
  "CTAV · Valencia",
  "ETSAB Barcelona",
  "UPC",
  "UIC Barcelona",
  "Mackenzie University",
  "American Institute of Architects",
  "Mies van der Rohe Foundation",
  "Boscolo Travel Inside",
  "American Express",
];
const DEFAULT_NETWORK_LINKS = [
  { l: "English", href: "https://www.artchitectours.com/" },
  { l: "Spain", href: "https://artchitectours.es" },
  { l: "France", href: "https://artchitectours.fr" },
  { l: "Catalonia", href: "https://artchitectours.cat" },
  { l: "Brazil", href: "https://artchitectours.com.br" },
];

const DEFAULT_CSR_PRINCIPLES = [
  {
    t: t("pg.about.principle1.title", "Sustainable travel"),
    body: t(
      "pg.about.principle1.body",
      "We prioritize eco-friendly travel options and support local businesses to minimize our carbon footprint.",
    ),
  },
  {
    t: t("pg.about.principle2.title", "Community connection"),
    body: t(
      "pg.about.principle2.body",
      "Our tours are designed to respect local cultures and foster genuine engagement with the communities we visit.",
    ),
  },
  {
    t: t("pg.about.principle3.title", "Education & awareness"),
    body: t(
      "pg.about.principle3.body",
      "We raise awareness about architectural conservation and sustainable design through our travel programs.",
    ),
  },
  {
    t: t("pg.about.principle4.title", "Local partnerships"),
    body: t(
      "pg.about.principle4.body",
      "A portion of our profits is allocated to local organizations focused on conservation, education and community development.",
    ),
  },
  {
    t: t("pg.about.principle5.title", "Employee development"),
    body: t(
      "pg.about.principle5.body",
      "We invest in training our own team, so socially responsible practice runs through every trip we design.",
    ),
  },
];

function AboutPage() {
  const { siteStats, cmsPage } = Route.useLoaderData();
  const [activeCsr, setActiveCsr] = useState<"unicef" | "co2" | null>("unicef");

  const heroCms = getCmsSection(cmsPage, "hero");
  const heroEyebrow = heroCms?.subtitle || "About us / Since 2005";
  const heroTitleText = heroCms?.title || "Curated by\nArchitects";
  const heroIntro = heroCms?.body || "Trips, experiences, and places. All in one service.";
  const heroImage = heroCms?.imageUrl || img;

  const missionCms = getCmsSection(cmsPage, "mission");
  const missionHeading =
    missionCms?.title ||
    t("pg.about.missionHeading", "Your travel & event partner around the world");
  const missionParagraphs = missionCms?.body
    ? missionCms.body.split("\n\n")
    : DEFAULT_MISSION_PARAGRAPHS;

  const logoMarqueeCms = getCmsSection(cmsPage, "logo_marquee");
  const logoMarqueeCaption =
    logoMarqueeCms?.subtitle ||
    t("pg.about.logoCaption", "Trusted by architecture schools, firms and institutions worldwide");
  const logoMarqueeItems = logoMarqueeCms?.title
    ? logoMarqueeCms.title.split(" · ")
    : DEFAULT_LOGO_MARQUEE.map((name) => localizeCountry(name));

  const networkCms = getCmsSection(cmsPage, "network");
  const networkHeading = networkCms?.title || "Local architects, everywhere you land";
  const networkTiles = networkCms?.items?.length
    ? networkCms.items.map((i) => ({ img: i.imageUrl || "", c: i.title || "" }))
    : [
        { img: brasilia, c: "Brazil" },
        { img: marrakech, c: "Morocco" },
        { img: tokyo, c: "Japan" },
        { img: porto, c: "Portugal" },
      ];

  const networkLinksCms = getCmsSection(cmsPage, "network_links");
  const networkLinksCaption =
    networkLinksCms?.subtitle ||
    "We also run dedicated local-language sites — each link below opens a separate Artchitectours website";
  const networkLinks = networkLinksCms?.items?.length
    ? networkLinksCms.items.map((i) => ({ l: i.title || "", href: i.linkUrl || "#" }))
    : DEFAULT_NETWORK_LINKS;

  const csrIntroCms = getCmsSection(cmsPage, "csr_intro");
  const csrHeading =
    csrIntroCms?.title || t("pg.about.csrHeading", "Corporate Social Responsibility");
  const csrIntro =
    csrIntroCms?.body ||
    t(
      "pg.about.csrIntro",
      "At Artchitectours, we recognize the profound impact of travel and architecture on local communities and the environment. Our commitment to CSR reflects our dedication to ethical and sustainable practices.",
    );

  const csrUnicefCms = getCmsSection(cmsPage, "csr_unicef");
  const csrUnicefHeading = csrUnicefCms?.title || "UNICEF · Pymes Amigas";
  const csrUnicefTag = csrUnicefCms?.subtitle || t("pg.about.unicefTag", "Partner since 2021");
  const csrUnicefParagraphs = csrUnicefCms?.body
    ? csrUnicefCms.body.split("\n\n")
    : [
        t(
          "pg.about.unicef1",
          "Since 2021, Artchitectours has been part of UNICEF's Pymes Amigas program — an initiative designed for small and medium-sized enterprises, professional associations and other private-sector groups committed to childhood and sustainable development. We contribute an annual donation to UNICEF Spain's \"Multiplica por la Infancia\" scheme, which pools many small collaborations to multiply their impact.",
        ),
        t(
          "pg.about.unicef2",
          "Multiplica entities donate to Escuelas para África (Schools for Africa), an initiative founded in 2004 with the Nelson Mandela Foundation and the Peter Krämer Foundation to build child-friendly schools — safe spaces that pair education with access to water, healthcare, food and sanitation.",
        ),
      ];

  const csrUnicefImagesCms = getCmsSection(cmsPage, "csr_unicef_images");
  const csrUnicefImages = csrUnicefImagesCms?.items?.length
    ? csrUnicefImagesCms.items.map((i) => i.imageUrl || "").filter(Boolean)
    : [unicefImg, unicefSeal, unicefHandshake, unicefSigning];

  const csrUnicefStatsCms = getCmsSection(cmsPage, "csr_unicef_stats");
  const csrUnicefStats = csrUnicefStatsCms?.items?.length
    ? csrUnicefStatsCms.items.map((i) => ({ n: i.title || "", l: i.body || "" }))
    : [
        { n: "28.5M", l: t("pg.about.unicefStat1", "Children reached since 2005") },
        {
          n: "13",
          l: t(
            "pg.about.unicefStat2",
            "African countries, with a focus on children with disabilities",
          ),
        },
      ];

  const csrCo2Cms = getCmsSection(cmsPage, "csr_co2");
  const csrCo2Heading = csrCo2Cms?.title || t("pg.about.co2Heading", "CO₂ Footprint");
  const csrCo2Tag = csrCo2Cms?.subtitle || t("pg.about.co2Tag", "Carbon offsetting");
  const csrCo2Paragraph =
    csrCo2Cms?.body ||
    t(
      "pg.about.co2Text",
      "Our commitment to the environment is a priority that guides all our actions. Through our partnership with Sustainable Travel International (STI) — an organization that has connected travelers and businesses with verified carbon-offset projects since 2002 — we offset 100% of the CO₂ emissions generated by our trips, investing in audited international projects that protect vulnerable ecosystems and promote renewable energy.",
    );

  const csrCo2ImagesCms = getCmsSection(cmsPage, "csr_co2_images");
  const csrCo2Images = csrCo2ImagesCms?.items?.length
    ? csrCo2ImagesCms.items.map((i) => i.imageUrl || "").filter(Boolean)
    : [
        co2Img,
        co2Badge,
        copenhagen,
        partnerAmazon,
        partnerWind,
        partnerMacaws,
        partnerCoffee,
        partnerGorilla,
        partnerLake,
      ];

  const csrCo2TableCms = getCmsSection(cmsPage, "csr_co2_table");
  const csrCo2TableRows = csrCo2TableCms?.items?.length
    ? csrCo2TableCms.items.map((i) => ({
        trip: i.title || "",
        days: i.subtitle || "",
        offset: i.body || "",
      }))
    : [
        { trip: t("pg.about.co2Trip1", "Finland · Alvar Aalto"), days: "8", offset: "15.625 t" },
        {
          trip: t("pg.about.co2Trip2", "Barcelona · Legacy Architecture"),
          days: "7",
          offset: "26.25 t",
        },
        { trip: t("pg.about.co2Trip3", "Japan"), days: "15", offset: "588 t" },
      ];

  const csrPrinciplesCms = getCmsSection(cmsPage, "csr_principles");
  const csrPrinciples = csrPrinciplesCms?.items?.length
    ? csrPrinciplesCms.items.map((i) => ({ t: i.title || "", body: i.body || "" }))
    : DEFAULT_CSR_PRINCIPLES;

  return (
    <PageFrame>
      <section
        id="company"
        id-alias="agency"
        className="scroll-mt-14 grid grid-cols-1 lg:grid-cols-2 border-b border-[var(--ink)]"
      >
        <span id="agency" className="sr-only" />
        <div className="p-6 md:p-10 border-b lg:border-b-0 lg:border-r border-[var(--ink)] flex flex-col justify-between gap-10">
          <div>
            <div className="text-xs md:text-sm font-bold tracking-[0.14em] uppercase text-[var(--ink)]/80 mb-3">
              {sectionEyebrow(1, missionCms?.subtitle, "about.company")}
            </div>
            <h1 className="text-3xl md:text-5xl font-bold uppercase leading-[0.95]">
              {missionHeading}
            </h1>
          </div>
          <div className="border-t border-[var(--ink)] pt-4">
            <div className="text-4xl md:text-5xl font-bold leading-none">2005</div>
            <div className="mt-2 text-xs md:text-sm font-semibold tracking-[0.14em] uppercase text-[var(--ink)]/80">
              {t("pg.about.licensed", "Licensed Travel Agency · Headquartered in Barcelona")}
            </div>
          </div>
        </div>
        <div className="p-6 md:p-10 text-sm md:text-base uppercase tracking-[0.05em] leading-relaxed flex flex-col gap-4 font-medium">
          {missionParagraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </section>

      {/* CLIENTS SECTION (#client) */}
      <ClientSection cmsPage={cmsPage} />

      <section className="border-b border-[var(--ink)] py-6">
        <div className="px-6 md:px-10 text-xs font-bold tracking-[0.14em] uppercase text-[var(--ink)]/80 mb-4">
          {logoMarqueeCaption}
        </div>
        <div className="marquee-viewport relative overflow-hidden">
          <div className="marquee-track items-center pl-4">
            {[...logoMarqueeItems, ...logoMarqueeItems].map((c, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-6 text-lg md:text-2xl font-bold uppercase tracking-[0.02em] text-[var(--ink)]"
              >
                {c}
                <span aria-hidden className="text-[var(--coral-ink)]">
                  ·
                </span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Figures sized by the section width (container query), not the viewport:
          with the side menu open a 768px screen leaves ~120–160px per column and
          "20,000" at text-6xl ran into "2005". */}
      <section className="@container grid grid-cols-3 border-b border-[var(--ink)] text-center">
        {[
          { n: siteStats.countriesVisited, l: t("pg.about.statCountries", "Countries visited") },
          { n: siteStats.clientsPerYear, l: t("pg.about.statClients", "Clients per year") },
          { n: "2005", l: t("pg.about.statFounded", "Founded in Barcelona") },
        ].map((s, i) => (
          <div
            key={s.l}
            className={
              "p-4 @xl:p-6 @3xl:p-8 @5xl:p-10 " + (i < 2 ? "border-r border-[var(--ink)]" : "")
            }
          >
            <div className="text-2xl @md:text-3xl @xl:text-4xl @3xl:text-5xl @5xl:text-6xl font-bold tabular-nums leading-none whitespace-nowrap">
              {s.n}
            </div>
            <div className="mt-3 text-xs md:text-sm font-bold tracking-[0.14em] uppercase text-[var(--ink)]/80">
              {s.l}
            </div>
          </div>
        ))}
      </section>

      <ReviewsSection />

      {/* 4/ BOOKING CONDITIONS SECTION (#conditions) */}
      <BookingConditionsSection cmsPage={cmsPage} />

      <section id="csr" className="scroll-mt-14 p-6 md:p-10 flex flex-col gap-6">
        <div className="text-[11px] tracking-[0.22em] uppercase">
          {sectionEyebrow(5, null, "about.csr")}
        </div>
        <h2 className="text-3xl md:text-5xl font-bold uppercase leading-[0.95] max-w-4xl">
          {csrHeading}
        </h2>
        {csrIntroCms?.subtitle && (
          <div className="text-[11px] tracking-[0.22em] uppercase text-[var(--muted-foreground)]">
            {csrIntroCms.subtitle}
          </div>
        )}
        <p className="text-sm uppercase tracking-[0.05em] leading-relaxed max-w-3xl">{csrIntro}</p>

        <div className="flex flex-col">
          {/* Tabs Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 border border-[var(--ink)]">
            <button
              onClick={() => setActiveCsr(activeCsr === "unicef" ? null : "unicef")}
              className={`p-6 md:p-8 text-left transition-colors flex items-center justify-between border-b md:border-b-0 md:border-r border-[var(--ink)] hover:bg-[var(--paleblue)] ${
                activeCsr === "unicef" ? "bg-[var(--paleblue)]" : ""
              }`}
            >
              <span>
                <span className="block text-xl md:text-3xl font-bold uppercase tracking-[0.05em]">
                  {csrUnicefHeading}
                </span>
                <span className="block mt-1.5 text-xs md:text-sm tracking-[0.22em] uppercase text-[var(--muted-foreground)]">
                  {csrUnicefTag}
                </span>
              </span>
              <span
                className={`text-4xl font-light leading-none shrink-0 transition-transform duration-300 ease-out ${
                  activeCsr === "unicef" ? "rotate-45" : ""
                }`}
              >
                +
              </span>
            </button>
            <button
              onClick={() => setActiveCsr(activeCsr === "co2" ? null : "co2")}
              className={`p-6 md:p-8 text-left transition-colors flex items-center justify-between hover:bg-[var(--paleblue)] ${
                activeCsr === "co2" ? "bg-[var(--paleblue)]" : ""
              }`}
            >
              <span>
                <span className="block text-xl md:text-3xl font-bold uppercase tracking-[0.05em]">
                  {csrCo2Heading}
                </span>
                <span className="block mt-1.5 text-xs md:text-sm tracking-[0.22em] uppercase text-[var(--muted-foreground)]">
                  {csrCo2Tag}
                </span>
              </span>
              <span
                className={`text-4xl font-light leading-none shrink-0 transition-transform duration-300 ease-out ${
                  activeCsr === "co2" ? "rotate-45" : ""
                }`}
              >
                +
              </span>
            </button>
          </div>

          {/* Full-width expanding content area */}
          <div
            className={`grid transition-[grid-template-rows] duration-500 ease-in-out ${
              activeCsr ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
            }`}
          >
            <div className="overflow-hidden border-x border-b border-[var(--ink)] border-t-0">
              <div className="p-6 md:p-10 relative">
                {activeCsr === "unicef" && (
                  <div className="animate-in fade-in zoom-in-95 duration-500">
                    <div className="grid grid-cols-1 lg:grid-cols-4 xl:grid-cols-5 gap-8">
                      {/* Left: Image */}
                      <div className="lg:col-span-2 xl:col-span-2 relative w-full h-64 lg:h-auto min-h-[300px] overflow-hidden border border-[var(--ink)] group">
                        <img
                          src={csrUnicefImages[0]}
                          alt={t("pg.about.altUnicefField", "UNICEF field program with children")}
                          loading="lazy"
                          className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                        <div className="absolute bottom-4 right-4 w-24 h-24 bg-[var(--paper)] border border-[var(--ink)] p-2">
                          <img
                            src={csrUnicefImages[1]}
                            alt="Formamos parte de Pymes Amigas — UNICEF, 2025"
                            className="w-full h-full object-contain"
                          />
                        </div>
                      </div>
                      {/* Right: Content */}
                      <div className="lg:col-span-2 xl:col-span-3 flex flex-col gap-8">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm normal-case tracking-normal leading-relaxed">
                          {csrUnicefParagraphs.map((p, i) => (
                            <p key={i}>{p}</p>
                          ))}
                        </div>

                        <div className="grid grid-cols-2 divide-x divide-[var(--ink)] border border-[var(--ink)]">
                          {csrUnicefStats.map((stat, i) => (
                            <div key={i} className="p-4 md:p-6">
                              <div className="text-3xl md:text-5xl font-bold leading-none">
                                {stat.n}
                              </div>
                              <div className="mt-2 text-[10px] md:text-xs tracking-[0.15em] uppercase text-[var(--muted-foreground)]">
                                {stat.l}
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="border-t border-[var(--ink)] pt-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div className="group aspect-[4/3] overflow-hidden border border-[var(--ink)]">
                              <img
                                src={csrUnicefImages[2]}
                                alt={t(
                                  "pg.about.altUnicefPartnership",
                                  "Artchitectours and UNICEF Spain sealing the Pymes Amigas partnership",
                                )}
                                loading="lazy"
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                            </div>
                            <div className="group aspect-[4/3] overflow-hidden border border-[var(--ink)]">
                              <img
                                src={csrUnicefImages[3]}
                                alt={t(
                                  "pg.about.altUnicefSigning",
                                  "Signing the UNICEF Pymes Amigas agreement",
                                )}
                                loading="lazy"
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                            </div>
                          </div>
                          <p className="mt-3 text-[11px] italic text-[var(--muted-foreground)]">
                            {t(
                              "pg.about.unicefCaption",
                              "The CEO of Artchitectours, Mr. Jordi Puig, with the Member of the Board of Trustees of UNICEF Spanish Committee, Mrs. Anna Folch.",
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeCsr === "co2" && (
                  <div className="animate-in fade-in zoom-in-95 duration-500">
                    <div className="grid grid-cols-1 lg:grid-cols-4 xl:grid-cols-5 gap-8">
                      {/* Left: Image */}
                      <div className="lg:col-span-2 xl:col-span-2 relative w-full h-64 lg:h-auto min-h-[300px] overflow-hidden border border-[var(--ink)] group">
                        <img
                          src={csrCo2Images[0]}
                          alt={t("pg.about.altForest", "Forest conservation area")}
                          loading="lazy"
                          className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                        <div className="absolute bottom-4 right-4 w-24 h-24 bg-[var(--paper)] border border-[var(--ink)] p-2">
                          <img
                            src={csrCo2Images[1]}
                            alt={t("pg.about.altCo2Badge", "CO2 — committed to the environment")}
                            className="w-full h-full object-contain"
                          />
                        </div>
                      </div>
                      {/* Right: Content */}
                      <div className="lg:col-span-2 xl:col-span-3 flex flex-col gap-6">
                        <div className="text-sm normal-case tracking-normal leading-relaxed flex flex-col gap-4">
                          <p>{csrCo2Paragraph}</p>
                          <div className="border border-[var(--ink)] overflow-x-auto">
                            <table className="w-full text-xs sm:text-sm min-w-[420px]">
                              <thead>
                                <tr className="bg-[var(--ink)] text-[var(--paper)] uppercase text-[10px] tracking-[0.1em]">
                                  <th className="text-left font-bold px-3 py-2">
                                    {t("pg.about.co2ColTrip", "Trip")}
                                  </th>
                                  <th className="text-left font-bold px-3 py-2">
                                    {t("pg.about.co2ColDays", "Days")}
                                  </th>
                                  <th className="text-right font-bold px-3 py-2">
                                    {t("pg.about.co2ColOffset", "CO₂ offset")}
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {csrCo2TableRows.map((row) => (
                                  <tr
                                    key={row.trip}
                                    className="border-t border-[var(--ink)] hover:bg-[var(--paleblue)] transition-colors"
                                  >
                                    <td className="px-3 py-2">{row.trip}</td>
                                    <td className="px-3 py-2">{row.days}</td>
                                    <td className="px-3 py-2 text-right font-bold text-[var(--coral-ink)]">
                                      {row.offset}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          <p>
                            {t(
                              "pg.about.co2Beyond1",
                              "Beyond offsetting, we choose hotels, restaurants and transport providers with responsible practices, favor walkable itineraries and paperless documentation, and build in visits to buildings certified",
                            )}{" "}
                            <strong>LEED</strong> {t("pg.about.co2BeyondOr", "or")}{" "}
                            <strong>BREEAM</strong>{" "}
                            {t(
                              "pg.about.co2Beyond2",
                              "— exploring green architecture and urban regeneration first-hand in cities like Copenhagen, Vienna and Medellín.",
                            )}
                          </p>
                        </div>

                        <div className="border-t border-[var(--ink)] pt-4">
                          <div className="text-[10px] tracking-[0.22em] uppercase text-[var(--muted-foreground)] mb-3">
                            {t("pg.about.co2Projects", "Projects we help support")}
                          </div>
                          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-7 gap-2">
                            {[
                              {
                                src: csrCo2Images[2],
                                alt: t("pg.about.project1.alt", "Green architecture in Copenhagen"),
                                label: t("pg.about.project1.label", "Copenhagen"),
                              },
                              {
                                src: csrCo2Images[3],
                                alt: t(
                                  "pg.about.project2.alt",
                                  "Amazon river community conservation",
                                ),
                                label: t("pg.about.project2.label", "Amazon"),
                              },
                              {
                                src: csrCo2Images[4],
                                alt: t("pg.about.project3.alt", "Wind farm renewable energy"),
                                label: t("pg.about.project3.label", "Wind farm"),
                              },
                              {
                                src: csrCo2Images[5],
                                alt: t("pg.about.project4.alt", "Macaw habitat conservation"),
                                label: t("pg.about.project4.label", "Macaws"),
                              },
                              {
                                src: csrCo2Images[6],
                                alt: t("pg.about.project5.alt", "Sustainable coffee growing"),
                                label: t("pg.about.project5.label", "Coffee"),
                              },
                              {
                                src: csrCo2Images[7],
                                alt: t("pg.about.project6.alt", "Gorilla habitat conservation"),
                                label: t("pg.about.project6.label", "Gorillas"),
                              },
                              {
                                src: csrCo2Images[8],
                                alt: t("pg.about.project7.alt", "Lakeside habitat conservation"),
                                label: t("pg.about.project7.label", "Wetlands"),
                              },
                            ].map((p) => (
                              <div
                                key={p.alt}
                                className="group relative aspect-square overflow-hidden border border-[var(--ink)]"
                              >
                                <img
                                  src={p.src}
                                  alt={p.alt}
                                  loading="lazy"
                                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-110"
                                />
                                <div className="absolute inset-x-0 bottom-0 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out bg-[var(--ink)]/90 text-[var(--paper)] text-[9px] sm:text-[10px] tracking-[0.12em] uppercase font-bold text-center py-1.5">
                                  {p.label}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-x-8 gap-y-6 w-full pt-4">
          {csrPrinciples.map((c) => (
            <div key={c.t} className="border-t border-[var(--ink)] pt-4">
              <div className="text-sm font-bold uppercase tracking-[0.05em]">{c.t}</div>
              <p className="mt-2 text-sm normal-case tracking-normal leading-relaxed text-[var(--muted-foreground)]">
                {c.body}
              </p>
            </div>
          ))}
        </div>
      </section>
    </PageFrame>
  );
}

const CLIENT_LIST: {
  name: string;
  category:
    | "Institutions & Colleges"
    | "Universities & Schools"
    | "Architecture & Design Firms"
    | "Corporate & Travel Networks";
  location: string;
}[] = [
  // Colleges & Institutions
  {
    name: "American Institute of Architecture (AIA)",
    category: "Institutions & Colleges",
    location: "USA",
  },
  {
    name: "Col·legi d’Arquitectes de Catalunya (COAC)",
    category: "Institutions & Colleges",
    location: "Spain",
  },
  {
    name: "Col·legi d’arquitectes i aparelladors de Girona",
    category: "Institutions & Colleges",
    location: "Spain",
  },
  {
    name: "Official Associate of Architects of the Balearic Islands (COAIB)",
    category: "Institutions & Colleges",
    location: "Spain",
  },
  {
    name: "Territorial College of Architects of Valencia (CTAV)",
    category: "Institutions & Colleges",
    location: "Spain",
  },
  {
    name: "Official College of Architects of Zaragoza",
    category: "Institutions & Colleges",
    location: "Spain",
  },
  {
    name: "College of architects of Castilla la Mancha",
    category: "Institutions & Colleges",
    location: "Spain",
  },
  {
    name: "Colegio de Arquitectos de Jaén",
    category: "Institutions & Colleges",
    location: "Spain",
  },
  { name: "ASBEA (Brazil)", category: "Institutions & Colleges", location: "Brazil" },
  { name: "Mies Van Der Rohe Foundation", category: "Institutions & Colleges", location: "Spain" },
  {
    name: "Center for Technological Education of Luxemburg (CTEL)",
    category: "Institutions & Colleges",
    location: "Luxembourg",
  },
  {
    name: "Ministère de l’Éducation nationale et Formation professionnelle (MEF)",
    category: "Institutions & Colleges",
    location: "France",
  },
  {
    name: "General Mutuality of Civil Servants (MUFACE)",
    category: "Institutions & Colleges",
    location: "Spain",
  },

  // Universities & Schools
  {
    name: "Higher Technical School of Architecture of Barcelona (ETSAB)",
    category: "Universities & Schools",
    location: "Spain",
  },
  {
    name: "Universitat Politècnica de Catalunya (UPC)",
    category: "Universities & Schools",
    location: "Spain",
  },
  {
    name: "Universitat Internacional de Catalunya (UIC)",
    category: "Universities & Schools",
    location: "Spain",
  },
  {
    name: "ELISAVA (Higher School of Design)",
    category: "Universities & Schools",
    location: "Spain",
  },
  {
    name: "School of Architecture of the UCAM (Murcia)",
    category: "Universities & Schools",
    location: "Spain",
  },
  { name: "European University of Madrid", category: "Universities & Schools", location: "Spain" },
  {
    name: "DEDAB Delegació d'Estudiants de l'ETSAB",
    category: "Universities & Schools",
    location: "Spain",
  },
  {
    name: "IED European Design Institute – Barcelona",
    category: "Universities & Schools",
    location: "Spain",
  },
  {
    name: "Technische Universität Carolo-Wilhelmina",
    category: "Universities & Schools",
    location: "Germany",
  },
  {
    name: "Université de Technologie de Compiègne",
    category: "Universities & Schools",
    location: "France",
  },
  {
    name: "Mackenzie University (Sao Paulo)",
    category: "Universities & Schools",
    location: "Brazil",
  },
  {
    name: "International University of Architecture of Mexico D.F.",
    category: "Universities & Schools",
    location: "Mexico",
  },
  {
    name: "Modern Art Museum & Institute of Chicago",
    category: "Universities & Schools",
    location: "USA",
  },

  // Architecture & Design Firms
  {
    name: "Rogers Stirk Harbour + Partners",
    category: "Architecture & Design Firms",
    location: "UK",
  },
  {
    name: "Mosche Tzur Architects Urbanists",
    category: "Architecture & Design Firms",
    location: "Israel",
  },
  { name: "ACK arkitekter mnal npa", category: "Architecture & Design Firms", location: "Norway" },
  {
    name: "AEBI & Vincent Architecten sia AG",
    category: "Architecture & Design Firms",
    location: "Switzerland",
  },
  {
    name: "Arqs. Jason & Zeiguer",
    category: "Architecture & Design Firms",
    location: "South America",
  },
  { name: "Aspan Viak", category: "Architecture & Design Firms", location: "Norway" },
  { name: "BAC Barcelona", category: "Architecture & Design Firms", location: "Spain" },
  { name: "Brunamonti Construzioni", category: "Architecture & Design Firms", location: "Italy" },
  { name: "DHV Group", category: "Architecture & Design Firms", location: "Netherlands" },
  { name: "Håheim Prosjekt as", category: "Architecture & Design Firms", location: "Finland" },
  { name: "Team M architekten", category: "Architecture & Design Firms", location: "Germany" },
  { name: "Technal", category: "Architecture & Design Firms", location: "International" },
  {
    name: "Absolute Constructions S.A.",
    category: "Architecture & Design Firms",
    location: "Europe",
  },
  { name: "Habitat Futura Magazine", category: "Architecture & Design Firms", location: "Spain" },

  // Corporate & Travel Networks
  { name: "American Express", category: "Corporate & Travel Networks", location: "Global" },
  { name: "Omnitel (HP)", category: "Corporate & Travel Networks", location: "Global" },
  { name: "Lastminute.com", category: "Corporate & Travel Networks", location: "Global" },
  { name: "Metrovacesa", category: "Corporate & Travel Networks", location: "Spain" },
  { name: "Boscolo Travel Inside", category: "Corporate & Travel Networks", location: "Italy" },
  {
    name: "Grimm Touristik Wetzlar GTW",
    category: "Corporate & Travel Networks",
    location: "Germany",
  },
  { name: "Intercruises", category: "Corporate & Travel Networks", location: "Global" },
  { name: "Ábacco International", category: "Corporate & Travel Networks", location: "Spain" },
  { name: "Acting & Vita", category: "Corporate & Travel Networks", location: "Spain" },
  { name: "Archmedium", category: "Corporate & Travel Networks", location: "Spain" },
  { name: "DIBA – Turisme Industrial", category: "Corporate & Travel Networks", location: "Spain" },
  { name: "Emotion Store", category: "Corporate & Travel Networks", location: "Spain" },
  { name: "ICONO Serveis Culturals", category: "Corporate & Travel Networks", location: "Spain" },
  { name: "OH-Barcelona", category: "Corporate & Travel Networks", location: "Spain" },
  { name: "OKsions", category: "Corporate & Travel Networks", location: "Spain" },
  {
    name: "Original Destination Promotors & Consulting",
    category: "Corporate & Travel Networks",
    location: "Europe",
  },
  { name: "Plato Hospital", category: "Corporate & Travel Networks", location: "Spain" },
  { name: "Rock", category: "Corporate & Travel Networks", location: "Europe" },
  { name: "She – Spanish Heritage", category: "Corporate & Travel Networks", location: "Spain" },
  { name: "Transeurope", category: "Corporate & Travel Networks", location: "Europe" },
  { name: "Triangulo Marketing Group", category: "Corporate & Travel Networks", location: "Spain" },
  { name: "Trips Olympia – Madrid", category: "Corporate & Travel Networks", location: "Spain" },
];

// Place names and partner types shown on the client cards, per site language
// (client names are proper nouns and stay as written; the category stays the
// English filter key and is shown translated).
const PLACE_NAMES: Record<string, [string, string]> = {
  Spain: ["España", "Espagne"],
  Europe: ["Europa", "Europe"],
  Germany: ["Alemania", "Allemagne"],
  USA: ["EE. UU.", "États-Unis"],
  Norway: ["Noruega", "Norvège"],
  Italy: ["Italia", "Italie"],
  France: ["Francia", "France"],
  Brazil: ["Brasil", "Brésil"],
  UK: ["Reino Unido", "Royaume-Uni"],
  "UK / Global": ["Reino Unido / Global", "Royaume-Uni / Global"],
  Global: ["Global", "International"],
  Switzerland: ["Suiza", "Suisse"],
  "South America": ["Sudamérica", "Amérique du Sud"],
  Netherlands: ["Países Bajos", "Pays-Bas"],
  Mexico: ["México", "Mexique"],
  Luxembourg: ["Luxemburgo", "Luxembourg"],
  Israel: ["Israel", "Israël"],
  International: ["Internacional", "International"],
  Finland: ["Finlandia", "Finlande"],
  Barcelona: ["Barcelona", "Barcelone"],
  "Professional Association": ["Asociación profesional", "Association professionnelle"],
  "College of Architects": ["Colegio de arquitectos", "Ordre des architectes"],
  "Cultural Foundation": ["Fundación cultural", "Fondation culturelle"],
  "University Faculty": ["Facultad universitaria", "Faculté universitaire"],
  "Architecture Firm": ["Estudio de arquitectura", "Agence d'architecture"],
  "Global Corporate": ["Empresa internacional", "Entreprise internationale"],
  Collaborator: ["Colaborador", "Collaborateur"],
};
function localName(value: string): string {
  const lang = getSiteLang();
  const hit = PLACE_NAMES[value];
  return hit && lang !== "en" ? hit[lang === "es" ? 0 : 1] : value;
}
const CATEGORY_KEYS: Record<string, string> = {
  "Institutions & Colleges": "clients.institutions",
  "Universities & Schools": "clients.universities",
  "Architecture & Design Firms": "clients.firms",
  "Corporate & Travel Networks": "clients.corporate",
};

function ClientSection({ cmsPage }: { cmsPage?: any }) {
  const [selectedCat, setSelectedCat] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const categories = [
    { id: "All", label: t("clients.all") },
    { id: "Institutions & Colleges", label: t("clients.institutions") },
    { id: "Universities & Schools", label: t("clients.universities") },
    { id: "Architecture & Design Firms", label: t("clients.firms") },
    { id: "Corporate & Travel Networks", label: t("clients.corporate") },
  ];

  const clientsIntroCms = getCmsSection(cmsPage, "clients_intro");
  const eyebrow = sectionEyebrow(2, clientsIntroCms?.subtitle, "about.clients");
  const title =
    clientsIntroCms?.title ||
    t("pg.about.clientsTitle", "Trusted by Colleges, Universities & Global Firms");
  const preamble =
    clientsIntroCms?.body ||
    t(
      "pg.about.clientsIntro",
      "Our main clients are architecture firms, architects’ colleges and architecture universities, as well as tourism and event agencies — all looking for thematic architectural trips, not just a tourist trip. Our specialized services in architecture, art and design programs are perfectly adapted to the specific needs of our target clients, providing high added value for every program organized.",
    );

  const featuredCmsSec = getCmsSection(cmsPage, "clients_featured");
  const featuredCmsItems = getCmsSectionItems(cmsPage, "clients_featured");
  const featuredTitle =
    featuredCmsSec?.title || t("pg.about.featuredTitle", "Featured Institutional Collaborators");
  const featuredPartners =
    featuredCmsItems.length > 0
      ? featuredCmsItems.map((it) => ({
          name: it.title || "",
          tag: it.subtitle || "Collaborator",
          loc: it.body || "",
        }))
      : [
          {
            name: "American Institute of Architecture (AIA)",
            tag: "Professional Association",
            loc: "USA",
          },
          {
            name: "Col·legi d’Arquitectes de Catalunya (COAC)",
            tag: "College of Architects",
            loc: "Spain",
          },
          { name: "Mies Van Der Rohe Foundation", tag: "Cultural Foundation", loc: "Barcelona" },
          { name: "ETSAB — School of Architecture", tag: "University Faculty", loc: "Barcelona" },
          { name: "Rogers Stirk Harbour + Partners", tag: "Architecture Firm", loc: "UK / Global" },
          { name: "American Express", tag: "Global Corporate", loc: "Global" },
        ];

  const clientsCmsItems = getCmsSectionItems(cmsPage, "clients_list");
  const clientList =
    clientsCmsItems.length > 0
      ? clientsCmsItems.map((it) => ({
          name: it.title || "",
          location: it.subtitle || "Global",
          category: (it.body as any) || "Institutions & Colleges",
        }))
      : CLIENT_LIST;

  const clientsCtaCms = getCmsSection(cmsPage, "clients_cta");
  const ctaEyebrow =
    clientsCtaCms?.subtitle ||
    t("pg.about.clientsCtaEyebrow", "Tailor-Made Architectural Programs & Incentives");
  const ctaQuote =
    clientsCtaCms?.title ||
    t(
      "pg.about.clientsCtaQuote",
      '"Let us work on your activity or incentive and we will exceed your expectations!"',
    );

  const filteredClients = clientList.filter((client) => {
    const matchesCat = selectedCat === "All" || client.category === selectedCat;
    const matchesSearch =
      client.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      client.location.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <section
      id="clients"
      id-alias="client"
      className="scroll-mt-14 border-b border-[var(--ink)] p-6 md:p-12 flex flex-col gap-10 bg-[var(--paper)]"
    >
      <span id="client" className="sr-only" />
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[var(--ink)] pb-8">
        <div>
          <div className="text-xs md:text-sm font-bold tracking-[0.18em] uppercase text-[var(--coral)] mb-2">
            {eyebrow}
          </div>
          <h2 className="text-3xl md:text-5xl font-bold uppercase leading-[0.95] tracking-tight">
            {title}
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <span className="px-3 py-1.5 border border-[var(--ink)] text-xs font-bold uppercase tracking-[0.14em] bg-[var(--paleblue)] text-[var(--ink)]">
            {t("pg.about.partnersBadge", "60+ Global Partners")}
          </span>
          <span className="px-3 py-1.5 border border-[var(--ink)] text-xs font-bold uppercase tracking-[0.14em] bg-[var(--ink)] text-[var(--paper)]">
            {t("pg.about.sinceBadge", "Since 2005")}
          </span>
        </div>
      </div>

      {/* Preamble */}
      <div className="text-sm md:text-base uppercase tracking-[0.05em] leading-relaxed max-w-4xl font-medium text-[var(--ink)]/90">
        {preamble}
      </div>

      {/* Featured Institutional Partners Highlight Showcase */}
      <div className="border border-[var(--ink)] bg-[oklch(0.98_0.002_90)] p-6 md:p-8">
        <div className="text-xs font-bold tracking-[0.18em] uppercase text-[var(--coral)] mb-4">
          {featuredTitle}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {featuredPartners.map((fp, i) => (
            <div
              key={i}
              className="p-4 border border-[var(--ink)] bg-[var(--paper)] flex flex-col justify-between gap-3 transition-transform duration-300 hover:-translate-y-0.5 hover:shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono uppercase tracking-widest text-[var(--coral)] font-bold">
                  {localName(fp.tag)}
                </span>
                <span className="text-[10px] font-bold tracking-[0.14em] uppercase px-2 py-0.5 border border-[var(--ink)]/40 text-[var(--ink)]/70">
                  {localName(fp.loc)}
                </span>
              </div>
              <div className="font-bold text-sm uppercase tracking-[0.02em] text-[var(--ink)]">
                {fp.name}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col lg:flex-row gap-4 justify-between items-stretch lg:items-center border-t border-b border-[var(--ink)] py-5">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCat(cat.id)}
              className={`px-3.5 py-2 text-xs font-bold uppercase tracking-[0.1em] transition-all border ${
                selectedCat === cat.id
                  ? "bg-[var(--ink)] text-[var(--paper)] border-[var(--ink)] shadow-sm"
                  : "bg-transparent text-[var(--ink)] border-[var(--ink)]/40 hover:border-[var(--ink)] hover:bg-[var(--paleblue)]"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
        <div className="relative w-full lg:w-80">
          <input
            type="text"
            placeholder={t("clients.search")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-4 py-2 text-xs uppercase font-bold tracking-[0.1em] border border-[var(--ink)] bg-transparent text-[var(--ink)] focus:outline-none focus:bg-[var(--paleblue)] placeholder:text-[var(--ink)]/50"
          />
        </div>
      </div>

      {/* Client Directory Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {filteredClients.map((client, idx) => (
          <div
            key={idx}
            className="group p-5 border border-[var(--ink)]/30 hover:border-[var(--ink)] bg-[var(--paper)] hover:bg-[var(--paleblue)] transition-all flex flex-col justify-between gap-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-block w-2 h-2 rounded-full bg-[var(--coral)]" />
              <span className="text-[10px] font-mono font-bold tracking-[0.14em] uppercase px-2 py-0.5 border border-[var(--ink)]/30 text-[var(--ink)]/80">
                {localName(client.location)}
              </span>
            </div>
            <div>
              <h3 className="font-bold text-sm uppercase tracking-[0.02em] leading-snug group-hover:text-[var(--coral)] transition-colors">
                {client.name}
              </h3>
              <div className="mt-2 text-[10px] font-mono uppercase text-[var(--ink)]/60 tracking-wider">
                {CATEGORY_KEYS[client.category]
                  ? t(CATEGORY_KEYS[client.category])
                  : client.category}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Exceed Expectations Banner */}
      <div className="border border-[var(--ink)] p-8 bg-[var(--ink)] text-[var(--paper)] flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <div className="text-xs font-bold tracking-[0.18em] uppercase text-[var(--coral)] mb-2">
            {ctaEyebrow}
          </div>
          <p className="text-lg md:text-xl font-bold uppercase tracking-[0.03em] max-w-2xl">
            {ctaQuote}
          </p>
        </div>
        <CTAButton to="/contact" label={t("clients.cta")} variant="coral" />
      </div>
    </section>
  );
}

/** About sections are numbered 01–05 in every language (client 27/10 #6.1). A
 *  label typed in the Admin keeps its text; its number is always the section's. */
function sectionEyebrow(n: number, cmsLabel: string | null | undefined, fallbackKey: string) {
  const label = (cmsLabel || "").replace(/^\s*\d+\s*[./)]?\s*\/?\s*/, "").trim() || t(fallbackKey);
  return `${String(n).padStart(2, "0")} / ${label}`;
}

function BookingConditionsSection({ cmsPage }: { cmsPage?: any }) {
  const [activeTab, setActiveTab] = useState<"travel" | "getaways" | "legal">("travel");

  const bookingIntroCms = getCmsSection(cmsPage, "booking_intro");
  const eyebrow = sectionEyebrow(4, bookingIntroCms?.subtitle, "about.conditions");
  // Licence number from the Admin (same in every language); the label is translated.
  const licenseBadge = `${t("booking.licenseLabel")}: ${bookingIntroCms?.imageUrl?.trim() || "GC-002939"} · Arquitectura Lúdica S.L.`;
  const title = bookingIntroCms?.title || t("about.conditions", "Booking Conditions");
  const preambleParagraphs = bookingIntroCms?.body
    ? bookingIntroCms.body.split("\n\n").filter(Boolean)
    : [
        t(
          "pg.about.bookingIntro1",
          "Our tours, events and travel programs are intended mainly for the updating of professional competences of architects, engineers, companies and organizations, as well as for university study trips.",
        ),
        t(
          "pg.about.bookingIntro2",
          "Arquitectura Lúdica S.L. acts as organizer of the full trip, guided tour or event (legal travel agency license GC-002939), with rights to subcontract to travel agencies, tour operators, and suppliers all necessary services (flights, hotels, buses, restaurants, etc.).",
        ),
        t(
          "pg.about.bookingIntro3",
          "Visits include a complete professional program tailored specifically for architects, allowing you to deduct the trip travel expense. Visits and trips take place with a minimum stipulated number of participants.",
        ),
      ];

  // Travel rules & penalties
  const travelRulesCms = getCmsSectionItems(cmsPage, "booking_travel_rules");
  const travelRules =
    travelRulesCms.length > 0
      ? travelRulesCms.map((it) => ({ title: it.title || "", body: it.body || "" }))
      : [
          {
            title: t("pg.about.travelRule1.title", "1) Written Offer Approval:"),
            body: t(
              "pg.about.travelRule1.body",
              "The client approves in writing, via registration form or e-mail, the offer issued by Arquitectura Lúdica S.L. communicated via web page or PDF. The approval of the offer is binding for the client.",
            ),
          },
          {
            title: t("pg.about.travelRule2.title", "2) Circuit Payment:"),
            body: t(
              "pg.about.travelRule2.body",
              "The customer will have to pay the price of the entire circuit that the client has reserved to Arquitectura Lúdica S.L after it confirms the availability. Upon receipt of this payment, the order is binding for the Tour Operator.",
            ),
          },
          {
            title: t("pg.about.travelRule3.title", "3) Minimum Participants:"),
            body: t(
              "pg.about.travelRule3.body",
              "If there is not the minimum number of participants required for the trip at the time specified on each trip, it will be canceled and the payment of the reservation made to Lodic Architecture SL will be refunded.",
            ),
          },
          {
            title: t("pg.about.travelRule4.title", "4) Non-Payment Cancellation:"),
            body: t(
              "pg.about.travelRule4.body",
              "If the client does not make the payments of the offer issued by the Tour Operator, after approval of the offer, the tour operator has the right to cancel the agreement. In such case, Arquitectura Lúdica S.L has the right to charge a cancellation fee.",
            ),
          },
          {
            title: t("pg.about.travelRule6.title", "6) Schedule Adjustments:"),
            body: t(
              "pg.about.travelRule6.body",
              "The tour operator reserves the right to change schedules according to service availability and weather conditions.",
            ),
          },
          {
            title: t("pg.about.travelRule7.title", "7) Group Size Pricing:"),
            body: t(
              "pg.about.travelRule7.body",
              "Prices quoted are per person for a group of a specified minimum size.",
            ),
          },
          {
            title: t("pg.about.travelRule8.title", "8) VAT Exclusions:"),
            body: t("pg.about.travelRule8.body", "All prices quoted do not add VAT."),
          },
          {
            title: t("pg.about.travelRule9.title", "9) Subcontractor Revisions:"),
            body: t(
              "pg.about.travelRule9.body",
              "Arquitectura Lúdica S.L. reserves the right to change prices according to unforeseen subcontractor price changes.",
            ),
          },
          {
            title: t("pg.about.travelRule10.title", "10) Force Majeure:"),
            body: t(
              "pg.about.travelRule10.body",
              "Date modification rights without liability for force majeure circumstances (e.g. airline staff strikes).",
            ),
          },
          {
            title: t("pg.about.travelRule11.title", "11) Price Revisions & Dates:"),
            body: t(
              "pg.about.travelRule11.body",
              "Combined trip prices can be revised up to 20 days before departure for exchange rate, transport, tax or fuel variations.",
            ),
          },
        ];

  const travelPenaltiesSec = getCmsSection(cmsPage, "booking_travel_penalties");
  const travelPenaltiesItems = getCmsSectionItems(cmsPage, "booking_travel_penalties");
  const travelPenaltiesTitle =
    travelPenaltiesSec?.subtitle ||
    t(
      "pg.about.travelPenaltiesTitle",
      "5) Cancellation Policy & Ground Services Penalty Scale (Travel Services)",
    );
  const travelPenaltiesFootnote =
    travelPenaltiesSec?.body ||
    "*Once air tickets are issued, they will generate 100% of the expenses, unless the rate permits changes or full/partial refunds under service provider conditions.";
  const travelPenalties =
    travelPenaltiesItems.length > 0
      ? travelPenaltiesItems.map((it) => ({ period: it.title || "", fee: it.body || "" }))
      : [
          { period: "More than 90 days", fee: "15% of the price" },
          { period: "65 to 90 days", fee: "25% of the price" },
          { period: "32 to 64 days", fee: "75% of the price" },
          { period: "15 to 31 days", fee: "85% of the price" },
          { period: "7 to 14 days", fee: "95% of the price" },
          { period: "Less than 7 days", fee: "100% of the price" },
        ];

  // Guided Tours rules & penalties
  const toursRulesCms = getCmsSectionItems(cmsPage, "booking_tours_rules");
  const toursRules =
    toursRulesCms.length > 0
      ? toursRulesCms.map((it) => ({ title: it.title || "", body: it.body || "" }))
      : [
          {
            title: t("pg.about.tourRule1.title", "1) Written Offer Approval:"),
            body: t(
              "pg.about.tourRule1.body",
              "The client must approve in writing (via e-mail or contract) the offer issued by Artchitectours. Approval of the offer is binding for the client.",
            ),
          },
          {
            title: t("pg.about.tourRule2.title", "2) 50% Deposit:"),
            body: t(
              "pg.about.tourRule2.body",
              "The customer must pay 50% of the price of the entire circuit contracted in writing as a deposit before the tour, after the tour confirms availability.",
            ),
          },
          {
            title: t("pg.about.tourRule3.title", "3) Second Payment & Surcharges:"),
            body: t(
              "pg.about.tourRule3.body",
              "The second payment of contracted services must be made no later than 10 days before tour date. Tours on Sundays and holidays carry a 20% surcharge.",
            ),
          },
          {
            title: t("pg.about.tourRule4.title", "4) Non-Payment Rights:"),
            body: t(
              "pg.about.tourRule4.body",
              "If the client fails to complete payments, Artchitectours reserves the right to cancel the agreement and charge applicable cancellation fees.",
            ),
          },
        ];

  const toursPenaltiesSec = getCmsSection(cmsPage, "booking_tours_penalties");
  const toursPenaltiesItems = getCmsSectionItems(cmsPage, "booking_tours_penalties");
  const toursPenaltiesTitle =
    toursPenaltiesSec?.subtitle ||
    t(
      "pg.about.toursPenaltiesTitle",
      "5) Cancellation Policy & Penalty Scale (Guided Tours & Getaways)",
    );
  const toursPenaltiesNotice =
    toursPenaltiesSec?.body ||
    t(
      "pg.about.toursPenaltiesNotice",
      "Legal Jurisdiction: Any dispute shall be resolved exclusively at the Barcelona Court of Justice in Spain.",
    );
  const toursPenalties =
    toursPenaltiesItems.length > 0
      ? toursPenaltiesItems.map((it) => ({ period: it.title || "", fee: it.body || "" }))
      : [
          { period: "More than 30 days", fee: "No charge (0%)" },
          { period: "15 to 30 days", fee: "50% of the price" },
          { period: "8 to 14 days", fee: "75% of the price" },
          { period: "2 to 7 days", fee: "90% of the price" },
          { period: "Less than 2 days", fee: "100% of the price" },
        ];

  // Legal cards
  const legalCardsCms = getCmsSectionItems(cmsPage, "booking_legal");
  const legalCards =
    legalCardsCms.length > 0
      ? legalCardsCms.map((it) => ({ title: it.title || "", body: it.body || "" }))
      : [
          {
            title: t("pg.about.legal1.title", "Package Travel Law Notice"),
            body: t(
              "pg.about.legal1.body",
              "The itineraries are not tourist packages within the meaning of the Combined Travel Law; therefore general terms and conditions for package travel do not apply. This mainly applies to the right of participants to cancel a trip for free or against office expenses. Clauses 5 apply to all cancellations.",
            ),
          },
          {
            title: t("pg.about.legal2.title", "Exclusions & Personal Documentation"),
            body: t(
              "pg.about.legal2.body",
              "Exclusions: Visas, airport taxes, entry/exit taxes, vaccination certificates, parking expenses, extras (coffees, wines, spirits, mineral waters), special dietary regimes, laundry and ironing, optional hotel services.\n\nUser Responsibility: All users (including children) must keep in order their personal, family, visa and sanitary documents (passport or ID). The agency declines responsibility for document compliance issues.",
            ),
          },
          {
            title: t("pg.about.legal3.title", "Recommended Travel Insurance"),
            body: t(
              "pg.about.legal3.body",
              "We strongly recommend that all clients and participants purchase comprehensive travel insurance covering cancellation fees, medical emergencies, and trip interruptions prior to departure.",
            ),
          },
        ];

  return (
    <section
      id="conditions"
      className="scroll-mt-14 border-b border-[var(--ink)] p-6 md:p-10 flex flex-col gap-8 bg-[var(--paper)]"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[var(--ink)] pb-6">
        <div>
          <div className="text-xs md:text-sm font-bold tracking-[0.14em] uppercase text-[var(--coral)] mb-2">
            {eyebrow}
          </div>
          <h2 className="text-3xl md:text-5xl font-bold uppercase leading-[0.95]">{title}</h2>
        </div>
        <div className="px-3 py-1.5 border border-[var(--ink)] bg-[var(--paleblue)] text-xs font-bold uppercase tracking-[0.1em] text-[var(--ink)]">
          {licenseBadge}
        </div>
      </div>

      {/* Preamble Box */}
      <div className="p-6 border border-[var(--ink)] bg-[oklch(0.98_0.002_90)] flex flex-col gap-3 text-xs md:text-sm uppercase tracking-[0.05em] leading-relaxed font-medium">
        {preambleParagraphs.map((p, i) => (
          <p
            key={i}
            className={i === preambleParagraphs.length - 1 ? "text-[var(--coral)] font-bold" : ""}
          >
            {p}
          </p>
        ))}
      </div>

      {/* Policy Navigation Tabs */}
      <div className="grid grid-cols-1 md:grid-cols-3 border border-[var(--ink)]">
        <button
          onClick={() => setActiveTab("travel")}
          className={`p-4 text-left font-bold text-xs md:text-sm uppercase tracking-[0.1em] border-b md:border-b-0 md:border-r border-[var(--ink)] transition-colors ${
            activeTab === "travel"
              ? "bg-[var(--ink)] text-[var(--paper)]"
              : "hover:bg-[var(--paleblue)]"
          }`}
        >
          {getCmsSection(cmsPage, "booking_travel_rules")?.title || t("booking.tabTravel")}
        </button>
        <button
          onClick={() => setActiveTab("getaways")}
          className={`p-4 text-left font-bold text-xs md:text-sm uppercase tracking-[0.1em] border-b md:border-b-0 md:border-r border-[var(--ink)] transition-colors ${
            activeTab === "getaways"
              ? "bg-[var(--ink)] text-[var(--paper)]"
              : "hover:bg-[var(--paleblue)]"
          }`}
        >
          {getCmsSection(cmsPage, "booking_tours_rules")?.title || t("booking.tabTours")}
        </button>
        <button
          onClick={() => setActiveTab("legal")}
          className={`p-4 text-left font-bold text-xs md:text-sm uppercase tracking-[0.1em] transition-colors ${
            activeTab === "legal"
              ? "bg-[var(--ink)] text-[var(--paper)]"
              : "hover:bg-[var(--paleblue)]"
          }`}
        >
          {getCmsSection(cmsPage, "booking_legal")?.title || t("booking.tabLegal")}
        </button>
      </div>

      {/* Tab 1: Travel Services */}
      {activeTab === "travel" && (
        <div className="flex flex-col gap-6 text-xs md:text-sm uppercase tracking-[0.04em] leading-relaxed font-medium">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {travelRules.map((rule, idx) => (
              <div key={idx} className="p-4 border border-[var(--ink)]">
                <span className="font-bold text-[var(--coral)] mr-2">{rule.title}</span>
                {rule.body}
              </div>
            ))}
          </div>

          {/* Redesigned Penalty Fee Section */}
          <div className="border border-[var(--ink)] bg-[var(--paper)] overflow-hidden">
            <div className="p-4 md:p-5 bg-[var(--ink)] text-[var(--paper)] flex flex-wrap items-center justify-between gap-3">
              <div className="font-bold text-xs md:text-sm uppercase tracking-[0.14em]">
                {travelPenaltiesTitle}
              </div>
              <span className="px-2.5 py-1 bg-[var(--coral)] text-[var(--paper)] text-[10px] md:text-xs font-mono font-bold uppercase tracking-wider">
                {t("booking.scale")}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--ink)] bg-[var(--paper)]">
              {/* Left Column: Context & Airfare warning */}
              <div className="lg:col-span-5 p-5 md:p-6 flex flex-col justify-between gap-6 bg-[oklch(0.99_0.002_90)]">
                <div className="space-y-3">
                  <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-[var(--paleblue)] border border-[var(--ink)] text-[11px] font-bold uppercase tracking-wider text-[var(--ink)]">
                    <FileText className="w-3.5 h-3.5" aria-hidden />
                    <span>{t("booking.notice")}</span>
                  </div>
                  <p className="text-xs md:text-sm font-sans normal-case tracking-normal leading-relaxed text-[var(--ink)]/85">
                    {travelPenaltiesSec?.title?.trim() || t("booking.noticeText")}
                  </p>
                </div>

                <div className="p-4 border border-[var(--ink)] bg-[var(--paleblue)] space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--coral)]">
                    <Plane className="w-3.5 h-3.5" aria-hidden />
                    <span>{t("booking.airfare")}</span>
                  </div>
                  <p className="text-xs font-mono leading-relaxed text-[var(--ink)]/80">
                    {localizeTermText(travelPenaltiesFootnote)}
                  </p>
                </div>
              </div>

              {/* Right Column: Balanced Structured Scale Table */}
              <div className="lg:col-span-7 flex flex-col justify-between">
                <div className="grid grid-cols-12 bg-[var(--paleblue)] border-b border-[var(--ink)] px-5 py-3 text-xs font-bold uppercase tracking-wider">
                  <span className="col-span-7 text-[var(--ink)]">{t("booking.period")}</span>
                  <span className="col-span-5 text-right text-[var(--coral)]">
                    {t("booking.fee")}
                  </span>
                </div>
                <div className="divide-y divide-[var(--ink)] flex-1">
                  {travelPenalties.map((row, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 items-center px-5 py-3.5 text-xs md:text-sm hover:bg-[var(--paleblue)]/40 transition-colors"
                    >
                      <div className="col-span-7 font-bold uppercase tracking-wide flex items-center gap-2.5">
                        <span className="w-2 h-2 rounded-full bg-[var(--coral)] shrink-0" />
                        <span className="text-[var(--ink)]">{localizeTermText(row.period)}</span>
                      </div>
                      <div className="col-span-5 text-right font-mono font-extrabold text-sm md:text-base text-[var(--coral)]">
                        {localizeTermText(row.fee)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Guided Tours & Getaways */}
      {activeTab === "getaways" && (
        <div className="flex flex-col gap-6 text-xs md:text-sm uppercase tracking-[0.04em] leading-relaxed font-medium">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {toursRules.map((rule, idx) => (
              <div key={idx} className="p-4 border border-[var(--ink)]">
                <span className="font-bold text-[var(--coral)] mr-2">{rule.title}</span>
                {rule.body}
              </div>
            ))}
          </div>

          {/* Redesigned Getaway Penalty Table */}
          <div className="border border-[var(--ink)] bg-[var(--paper)] overflow-hidden">
            <div className="p-4 md:p-5 bg-[var(--ink)] text-[var(--paper)] flex flex-wrap items-center justify-between gap-3">
              <div className="font-bold text-xs md:text-sm uppercase tracking-[0.14em]">
                {toursPenaltiesTitle}
              </div>
              <span className="px-2.5 py-1 bg-[var(--coral)] text-[var(--paper)] text-[10px] md:text-xs font-mono font-bold uppercase tracking-wider">
                {t("booking.scale")}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--ink)] bg-[var(--paper)]">
              {/* Left Column: Excursion rules & notice */}
              <div className="lg:col-span-5 p-5 md:p-6 flex flex-col justify-between gap-6 bg-[oklch(0.99_0.002_90)]">
                <div className="space-y-3">
                  <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-[var(--paleblue)] border border-[var(--ink)] text-[11px] font-bold uppercase tracking-wider text-[var(--ink)]">
                    <Landmark className="w-3.5 h-3.5" aria-hidden />
                    <span>{t("booking.toursPolicy")}</span>
                  </div>
                  <p className="text-xs md:text-sm font-sans normal-case tracking-normal leading-relaxed text-[var(--ink)]/85">
                    {toursPenaltiesSec?.title?.trim() || t("booking.toursText")}
                  </p>
                </div>

                <div className="p-4 border border-[var(--ink)] bg-[var(--paleblue)] space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--coral)]">
                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden />
                    <span>{t("booking.toursNotice")}</span>
                  </div>
                  <p className="text-xs font-mono leading-relaxed text-[var(--ink)]/80">
                    {toursPenaltiesNotice}
                  </p>
                </div>
              </div>

              {/* Right Column: Balanced Scale Table */}
              <div className="lg:col-span-7 flex flex-col justify-between">
                <div className="grid grid-cols-12 bg-[var(--paleblue)] border-b border-[var(--ink)] px-5 py-3 text-xs font-bold uppercase tracking-wider">
                  <span className="col-span-7 text-[var(--ink)]">{t("booking.period")}</span>
                  <span className="col-span-5 text-right text-[var(--coral)]">
                    {t("booking.fee")}
                  </span>
                </div>
                <div className="divide-y divide-[var(--ink)] flex-1">
                  {toursPenalties.map((row, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 items-center px-5 py-3.5 text-xs md:text-sm hover:bg-[var(--paleblue)]/40 transition-colors"
                    >
                      <div className="col-span-7 font-bold uppercase tracking-wide flex items-center gap-2.5">
                        <span className="w-2 h-2 rounded-full bg-[var(--coral)] shrink-0" />
                        <span className="text-[var(--ink)]">{localizeTermText(row.period)}</span>
                      </div>
                      <div className="col-span-5 text-right font-mono font-extrabold text-sm md:text-base text-[var(--coral)]">
                        {localizeTermText(row.fee)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Legal & Exclusions */}
      {activeTab === "legal" && (
        <div className="flex flex-col gap-6 text-xs md:text-sm uppercase tracking-[0.04em] leading-relaxed font-medium">
          {legalCards.map((card, idx) => (
            <div
              key={idx}
              className={`p-5 border border-[var(--ink)] ${
                idx === legalCards.length - 1
                  ? "bg-[var(--ink)] text-[var(--paper)]"
                  : idx === 0
                    ? "bg-[var(--paleblue)]"
                    : ""
              }`}
            >
              <h4
                className={`font-bold text-sm uppercase mb-2 ${idx === 0 || idx === legalCards.length - 1 ? "text-[var(--coral)]" : ""}`}
              >
                {card.title}
              </h4>
              {card.body.split("\n\n").map((p, i) => (
                <p key={i} className={i > 0 ? "mt-3" : ""}>
                  {p}
                </p>
              ))}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
