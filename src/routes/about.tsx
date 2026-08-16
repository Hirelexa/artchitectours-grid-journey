import { useState, type ReactNode } from "react";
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
import { fetchSiteStats, fetchCmsPage, getCmsSection } from "@/lib/api";
import { canonicalLink } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  loader: async () => {
    const [siteStats, cmsPage] = await Promise.all([fetchSiteStats(), fetchCmsPage("about")]);
    return { siteStats, cmsPage };
  },
  head: ({ match }) => ({
    meta: [
      { title: "About Us — Artchitectours" },
      { name: "description", content: "A travel agency curated by architects. Our mission, reviews, and CSR." },
      { property: "og:title", content: "About Us — Artchitectours" },
      { property: "og:description", content: "A travel agency curated by architects." },
    ],
    links: [canonicalLink(match.pathname)],
  }),
  component: AboutPage,
});

const DEFAULT_MISSION_PARAGRAPHS = [
  "Artchitectours is the world's reference travel, tours and events agency related to architecture and urban planning worldwide. We began in 2005 doing guided visits with architects in Barcelona, and since then our vocation has been to expand ourselves, covering new countries and cities all over the world.",
  "Our team, formed by local collaborator architects around the world, works to spread architecture, urbanism and design through their passion and knowledge. Our headquarters are in Barcelona, where our architects' team designs and prepares your tailor-made journey or event.",
  "We work with architecture firms, colleges and universities, and tourism and event agencies worldwide — building thematic trips around architecture, art and design.",
  "Every itinerary is designed and vetted by a practicing architect, not a generic tour operator — from the first site visit to the final published program, the goal is always the same: get closer to the buildings, the people who made them, and the cities that grew around them.",
  "Today that means a standing network of local collaborators on the ground across Europe, the Americas and beyond, so every trip we run — however far from Barcelona — still opens the doors a purely commercial tour never could.",
];
const DEFAULT_LOGO_MARQUEE = [
  "COAC · Catalonia", "CTAV · Valencia", "ETSAB Barcelona", "UPC", "UIC Barcelona",
  "Mackenzie University", "American Institute of Architects", "Mies van der Rohe Foundation",
  "Boscolo Travel Inside", "American Express",
];
const DEFAULT_NETWORK_LINKS = [
  { l: "English", href: "https://www.artchitectours.com/" },
  { l: "Spain", href: "https://artchitectours.es" },
  { l: "France", href: "https://artchitectours.fr" },
  { l: "Catalonia", href: "https://artchitectours.cat" },
  { l: "Brazil", href: "https://artchitectours.com.br" },
];
const DEFAULT_CSR_PRINCIPLES = [
  { t: "Sustainable travel", body: "We prioritize eco-friendly travel options and support local businesses to minimize our carbon footprint." },
  { t: "Community connection", body: "Our tours are designed to respect local cultures and foster genuine engagement with the communities we visit." },
  { t: "Education & awareness", body: "We raise awareness about architectural conservation and sustainable design through our travel programs." },
  { t: "Local partnerships", body: "A portion of our profits is allocated to local organizations focused on conservation, education and community development." },
  { t: "Employee development", body: "We invest in training our own team, so socially responsible practice runs through every trip we design." },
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
  const missionHeading = missionCms?.title || "Your travel & event partner around the world";
  const missionParagraphs = missionCms?.body ? missionCms.body.split("\n\n") : DEFAULT_MISSION_PARAGRAPHS;

  const logoMarqueeCms = getCmsSection(cmsPage, "logo_marquee");
  const logoMarqueeCaption = logoMarqueeCms?.subtitle || "Trusted by architecture schools, firms and institutions worldwide";
  const logoMarqueeItems = logoMarqueeCms?.title ? logoMarqueeCms.title.split(" · ") : DEFAULT_LOGO_MARQUEE;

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
    networkLinksCms?.subtitle || "We also run dedicated local-language sites — each link below opens a separate Artchitectours website";
  const networkLinks = networkLinksCms?.items?.length
    ? networkLinksCms.items.map((i) => ({ l: i.title || "", href: i.linkUrl || "#" }))
    : DEFAULT_NETWORK_LINKS;

  const csrIntroCms = getCmsSection(cmsPage, "csr_intro");
  const csrHeading = csrIntroCms?.title || "Corporate Social Responsibility";
  const csrIntro =
    csrIntroCms?.body ||
    "At Artchitectours, we recognize the profound impact of travel and architecture on local communities and the environment. Our commitment to CSR reflects our dedication to ethical and sustainable practices.";

  const csrUnicefCms = getCmsSection(cmsPage, "csr_unicef");
  const csrUnicefHeading = csrUnicefCms?.title || "UNICEF · Pymes Amigas";
  const csrUnicefTag = csrUnicefCms?.subtitle || "Partner since 2021";
  const csrUnicefParagraphs = csrUnicefCms?.body
    ? csrUnicefCms.body.split("\n\n")
    : [
        "Since 2021, Artchitectours has been part of UNICEF's Pymes Amigas program — an initiative designed for small and medium-sized enterprises, professional associations and other private-sector groups committed to childhood and sustainable development. We contribute an annual donation to UNICEF Spain's \"Multiplica por la Infancia\" scheme, which pools many small collaborations to multiply their impact.",
        "Multiplica entities donate to Escuelas para África (Schools for Africa), an initiative founded in 2004 with the Nelson Mandela Foundation and the Peter Krämer Foundation to build child-friendly schools — safe spaces that pair education with access to water, healthcare, food and sanitation.",
      ];

  const csrUnicefImagesCms = getCmsSection(cmsPage, "csr_unicef_images");
  const csrUnicefImages = csrUnicefImagesCms?.items?.length
    ? csrUnicefImagesCms.items.map((i) => i.imageUrl || "").filter(Boolean)
    : [unicefImg, unicefSeal, unicefHandshake, unicefSigning];

  const csrUnicefStatsCms = getCmsSection(cmsPage, "csr_unicef_stats");
  const csrUnicefStats = csrUnicefStatsCms?.items?.length
    ? csrUnicefStatsCms.items.map((i) => ({ n: i.title || "", l: i.body || "" }))
    : [
        { n: "28.5M", l: "Children reached since 2005" },
        { n: "13", l: "African countries, with a focus on children with disabilities" },
      ];

  const csrCo2Cms = getCmsSection(cmsPage, "csr_co2");
  const csrCo2Heading = csrCo2Cms?.title || "CO₂ Footprint";
  const csrCo2Tag = csrCo2Cms?.subtitle || "Carbon offsetting";
  const csrCo2Paragraph =
    csrCo2Cms?.body ||
    "Our commitment to the environment is a priority that guides all our actions. Through our partnership with Sustainable Travel International (STI) — an organization that has connected travelers and businesses with verified carbon-offset projects since 2002 — we offset 100% of the CO₂ emissions generated by our trips, investing in audited international projects that protect vulnerable ecosystems and promote renewable energy.";

  const csrCo2ImagesCms = getCmsSection(cmsPage, "csr_co2_images");
  const csrCo2Images = csrCo2ImagesCms?.items?.length
    ? csrCo2ImagesCms.items.map((i) => i.imageUrl || "").filter(Boolean)
    : [co2Img, co2Badge, copenhagen, partnerAmazon, partnerWind, partnerMacaws, partnerCoffee, partnerGorilla, partnerLake];

  const csrCo2TableCms = getCmsSection(cmsPage, "csr_co2_table");
  const csrCo2TableRows = csrCo2TableCms?.items?.length
    ? csrCo2TableCms.items.map((i) => ({ trip: i.title || "", days: i.subtitle || "", offset: i.body || "" }))
    : [
        { trip: "Finland · Alvar Aalto", days: "8", offset: "15.625 t" },
        { trip: "Barcelona · Legacy Architecture", days: "7", offset: "26.25 t" },
        { trip: "Japan", days: "15", offset: "588 t" },
      ];

  const csrPrinciplesCms = getCmsSection(cmsPage, "csr_principles");
  const csrPrinciples = csrPrinciplesCms?.items?.length
    ? csrPrinciplesCms.items.map((i) => ({ t: i.title || "", body: i.body || "" }))
    : DEFAULT_CSR_PRINCIPLES;

  return (
    <PageFrame>
      <HeroLayout
        image={heroImage}
        eyebrow={heroEyebrow}
        title={<>{heroTitleText.split("\n").map((line, i, arr) => (
          <span key={i}>{line}{i < arr.length - 1 && <br />}</span>
        ))}</>}
        intro={heroIntro}
      />

      <section id="mission" className="grid grid-cols-1 lg:grid-cols-2 border-b border-[var(--ink)]">
        <div className="p-6 md:p-10 border-b lg:border-b-0 lg:border-r border-[var(--ink)] flex flex-col justify-between gap-10">
          <div>
            <div className="text-[11px] tracking-[0.22em] uppercase mb-3">01 / Mission</div>
            <h2 className="text-3xl md:text-5xl font-bold uppercase leading-[0.95]">{missionHeading}</h2>
          </div>
          <div className="border-t border-[var(--ink)] pt-4">
            <div className="text-4xl md:text-5xl font-bold leading-none">2005</div>
            <div className="mt-2 text-[11px] tracking-[0.22em] uppercase text-[var(--muted-foreground)]">Founded in Barcelona, still headquartered there today</div>
          </div>
        </div>
        <div className="p-6 md:p-10 text-sm uppercase tracking-[0.05em] leading-relaxed flex flex-col gap-4">
          {missionParagraphs.map((p, i) => <p key={i}>{p}</p>)}
        </div>
      </section>

      <section className="border-b border-[var(--ink)] py-6">
        <div className="px-6 md:px-10 text-[10px] tracking-[0.22em] uppercase text-[var(--muted-foreground)] mb-4">
          {logoMarqueeCaption}
        </div>
        <div className="marquee-viewport relative overflow-hidden">
          <div className="marquee-track items-center pl-4">
            {[...logoMarqueeItems, ...logoMarqueeItems].map((c, i) => (
              <span key={i} className="inline-flex items-center gap-6 text-lg md:text-2xl font-bold uppercase tracking-[0.02em] text-[var(--ink)]">
                {c}
                <span aria-hidden className="text-[var(--coral)]">·</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-3 border-b border-[var(--ink)] text-center">
        {[
          { n: siteStats.countriesVisited, l: "Countries visited" },
          { n: siteStats.clientsPerYear, l: "Clients per year" },
          { n: "2005", l: "Founded in Barcelona" },
        ].map((s, i) => (
          <div key={s.l} className={"p-6 md:p-10 " + (i < 2 ? "border-r border-[var(--ink)]" : "")}>
            <div className="text-4xl md:text-6xl font-bold tabular-nums leading-none">{s.n}</div>
            <div className="mt-3 text-[11px] tracking-[0.22em] uppercase text-[var(--muted-foreground)]">{s.l}</div>
          </div>
        ))}
      </section>

      <section id="network" className="border-b border-[var(--ink)]">
        <div className="p-6 md:p-10 pb-0 md:pb-0">
          <div className="text-[11px] tracking-[0.22em] uppercase mb-3">02 / Global Network</div>
          <h2 className="text-3xl md:text-5xl font-bold uppercase leading-[0.95] max-w-3xl">
            {networkHeading}
          </h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 mt-8">
          {networkTiles.map((g) => (
            <div key={g.c} className="group relative aspect-square overflow-hidden border-t border-[var(--ink)] border-r even:border-r-0 md:border-r md:last:border-r-0">
              <img
                src={g.img}
                alt={g.c}
                loading="lazy"
                width={500}
                height={500}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
              <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 via-black/5 to-transparent" />
              <span className="absolute bottom-3 left-3 text-[var(--paper)] text-[11px] tracking-[0.22em] uppercase font-bold">
                {g.c}
              </span>
            </div>
          ))}
        </div>
        <div className="px-6 md:px-10 py-6 border-t border-[var(--ink)]">
          <div className="text-[11px] tracking-[0.22em] uppercase text-[var(--muted-foreground)] mb-3">
            {networkLinksCaption}
          </div>
          <div className="flex flex-wrap gap-3">
            {networkLinks.map((r) => (
              <a
                key={r.l}
                href={r.href}
                target="_blank"
                rel="noreferrer"
                className="group inline-flex items-center gap-2 border border-[var(--ink)] px-3 py-2 text-[11px] tracking-[0.12em] uppercase font-bold hover:bg-[var(--ink)] hover:text-[var(--paper)] transition-colors"
              >
                <span>{r.l}</span>
                <span aria-hidden className="transition-transform duration-300 ease-out group-hover:translate-x-0.5">↗</span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <ReviewsSection />

      <section id="csr" className="p-6 md:p-10 flex flex-col gap-6">
        <div className="text-[11px] tracking-[0.22em] uppercase">04 / CSR</div>
        <h2 className="text-3xl md:text-5xl font-bold uppercase leading-[0.95] max-w-4xl">
          {csrHeading}
        </h2>
        {csrIntroCms?.subtitle && (
          <div className="text-[11px] tracking-[0.22em] uppercase text-[var(--muted-foreground)]">{csrIntroCms.subtitle}</div>
        )}
        <p className="text-sm uppercase tracking-[0.05em] leading-relaxed max-w-3xl">
          {csrIntro}
        </p>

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
                <span className="block text-xl md:text-3xl font-bold uppercase tracking-[0.05em]">{csrUnicefHeading}</span>
                <span className="block mt-1.5 text-xs md:text-sm tracking-[0.22em] uppercase text-[var(--muted-foreground)]">{csrUnicefTag}</span>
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
                <span className="block text-xl md:text-3xl font-bold uppercase tracking-[0.05em]">{csrCo2Heading}</span>
                <span className="block mt-1.5 text-xs md:text-sm tracking-[0.22em] uppercase text-[var(--muted-foreground)]">{csrCo2Tag}</span>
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
                          alt="UNICEF field program with children"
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
                          {csrUnicefParagraphs.map((p, i) => <p key={i}>{p}</p>)}
                        </div>

                        <div className="grid grid-cols-2 divide-x divide-[var(--ink)] border border-[var(--ink)]">
                          {csrUnicefStats.map((stat, i) => (
                            <div key={i} className="p-4 md:p-6">
                              <div className="text-3xl md:text-5xl font-bold leading-none">{stat.n}</div>
                              <div className="mt-2 text-[10px] md:text-xs tracking-[0.15em] uppercase text-[var(--muted-foreground)]">{stat.l}</div>
                            </div>
                          ))}
                        </div>

                        <div className="border-t border-[var(--ink)] pt-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div className="group aspect-[4/3] overflow-hidden border border-[var(--ink)]">
                              <img
                                src={csrUnicefImages[2]}
                                alt="Artchitectours and UNICEF Spain sealing the Pymes Amigas partnership"
                                loading="lazy"
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                            </div>
                            <div className="group aspect-[4/3] overflow-hidden border border-[var(--ink)]">
                              <img
                                src={csrUnicefImages[3]}
                                alt="Signing the UNICEF Pymes Amigas agreement"
                                loading="lazy"
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                            </div>
                          </div>
                          <p className="mt-3 text-[11px] italic text-[var(--muted-foreground)]">
                            The CEO of Artchitectours, Mr. Jordi Puig, with the Member of the Board of Trustees of UNICEF Spanish Committee, Mrs. Anna Folch.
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
                          alt="Forest conservation area"
                          loading="lazy"
                          className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                        <div className="absolute bottom-4 right-4 w-24 h-24 bg-[var(--paper)] border border-[var(--ink)] p-2">
                          <img
                            src={csrCo2Images[1]}
                            alt="CO2 — committed to the environment"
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
                                  <th className="text-left font-bold px-3 py-2">Trip</th>
                                  <th className="text-left font-bold px-3 py-2">Days</th>
                                  <th className="text-right font-bold px-3 py-2">CO₂ offset</th>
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
                                    <td className="px-3 py-2 text-right font-bold text-[var(--coral)]">{row.offset}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          <p>
                            Beyond offsetting, we choose hotels, restaurants and transport providers with responsible practices, favor walkable itineraries and paperless documentation, and build in visits to buildings certified <strong>LEED</strong> or <strong>BREEAM</strong> — exploring green architecture and urban regeneration first-hand in cities like Copenhagen, Vienna and Medellín.
                          </p>
                        </div>

                        <div className="border-t border-[var(--ink)] pt-4">
                          <div className="text-[10px] tracking-[0.22em] uppercase text-[var(--muted-foreground)] mb-3">
                            Projects we help support
                          </div>
                          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-7 gap-2">
                            {[
                              { src: csrCo2Images[2], alt: "Green architecture in Copenhagen", label: "Copenhagen" },
                              { src: csrCo2Images[3], alt: "Amazon river community conservation", label: "Amazon" },
                              { src: csrCo2Images[4], alt: "Wind farm renewable energy", label: "Wind farm" },
                              { src: csrCo2Images[5], alt: "Macaw habitat conservation", label: "Macaws" },
                              { src: csrCo2Images[6], alt: "Sustainable coffee growing", label: "Coffee" },
                              { src: csrCo2Images[7], alt: "Gorilla habitat conservation", label: "Gorillas" },
                              { src: csrCo2Images[8], alt: "Lakeside habitat conservation", label: "Wetlands" },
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
              <p className="mt-2 text-sm normal-case tracking-normal leading-relaxed text-[var(--muted-foreground)]">{c.body}</p>
            </div>
          ))}
        </div>
      </section>
    </PageFrame>
  );
}