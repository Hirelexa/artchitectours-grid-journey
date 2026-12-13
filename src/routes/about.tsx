import { useState } from "react";
import { breadcrumbJsonLd, buildHead, graphJsonLd } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { PageFrame } from "@/components/site/PageFrame";
import { CTAButton } from "@/components/site/CTAButton";
import { ReviewsSection } from "@/components/site/ReviewsSection";
import { AlertTriangle, FileText, Landmark, Plane } from "lucide-react";
import { t } from "@/lib/i18n";
import {
  fetchSiteStats,
  fetchCmsPage,
  getCmsSection,
  getCmsSectionItems,
  type CmsPage,
} from "@/lib/api";
import { cmsParagraphs, cmsText, cmsWithDefaults, withLicence } from "@/lib/cmsContent";
import { aboutDefaults, CLIENT_CATEGORIES } from "@/lib/cmsDefaults/about";
import { useLicenceNumber } from "@/lib/rootData";

export const Route = createFileRoute("/about")({
  loader: async () => {
    const [siteStats, cmsPage] = await Promise.all([
      fetchSiteStats(),
      fetchCmsPage("about").catch(() => null),
    ]);
    return { siteStats, cmsPage: cmsPage ?? null };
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

/** "LEED" / "BREEAM" in bold inside a plain CMS paragraph. */
function withCertifications(text: string) {
  return text
    .split(/\b(LEED|BREEAM)\b/)
    .map((part, i) => (i % 2 === 1 ? <strong key={i}>{part}</strong> : part));
}

function AboutPage() {
  const { siteStats, cmsPage } = Route.useLoaderData();
  const [activeCsr, setActiveCsr] = useState<"unicef" | "co2" | null>("unicef");
  // Admin → Content → About Page is the only source of the texts (QA 12/12 #7).
  const cms = cmsWithDefaults(cmsPage, "about", aboutDefaults());
  const sec = (key: string) => getCmsSection(cms, key);
  const rows = (key: string) => getCmsSectionItems(cms, key);

  const missionCms = sec("mission");
  const missionFacts = sec("mission_facts");

  const logoMarqueeCms = sec("logo_marquee");
  const logoMarqueeItems = cmsText(logoMarqueeCms, "title")
    .split(/\s+·\s+/)
    .map((x) => x.trim())
    .filter(Boolean);

  // An empty number shows the live figure from Admin → Site settings.
  const liveFigure: Record<string, string> = {
    countries: siteStats.countriesVisited,
    clients: siteStats.clientsPerYear,
  };
  const stats = rows("stats").map((it) => ({
    n: it.title?.trim() || liveFigure[(it.linkUrl || "").trim()] || "",
    l: it.body || "",
  }));

  const csrIntroCms = sec("csr_intro");
  const csrUnicefCms = sec("csr_unicef");
  const csrUnicefImagesCms = sec("csr_unicef_images");
  const unicefImages = rows("csr_unicef_images").map((i) => ({
    src: i.imageUrl || "",
    alt: i.body || "",
  }));
  const csrUnicefStats = rows("csr_unicef_stats").map((i) => ({
    n: i.title || "",
    l: i.body || "",
  }));
  const csrCo2Cms = sec("csr_co2");
  const csrCo2ImagesCms = sec("csr_co2_images");
  const co2Images = rows("csr_co2_images").map((i) => ({
    src: i.imageUrl || "",
    alt: i.body || "",
    label: i.subtitle || "",
  }));
  const csrCo2TableCms = sec("csr_co2_table");
  const csrCo2TableRows = rows("csr_co2_table").map((i) => ({
    trip: i.title || "",
    days: i.subtitle || "",
    offset: i.body || "",
  }));
  const csrPrinciples = rows("csr_principles").map((i) => ({
    t: i.title || "",
    body: i.body || "",
  }));
  const co2More = cmsText(sec("csr_co2_more"), "body");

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
              {sectionEyebrow(1, cmsText(missionCms, "subtitle"))}
            </div>
            <h1 className="text-3xl md:text-5xl font-bold uppercase leading-[0.95]">
              {cmsText(missionCms, "title")}
            </h1>
          </div>
          <div className="border-t border-[var(--ink)] pt-4">
            <div className="text-4xl md:text-5xl font-bold leading-none">
              {cmsText(missionFacts, "title")}
            </div>
            <div className="mt-2 text-xs md:text-sm font-semibold tracking-[0.14em] uppercase text-[var(--ink)]/80">
              {cmsText(missionFacts, "subtitle")}
            </div>
          </div>
        </div>
        <div className="p-6 md:p-10 text-sm md:text-base uppercase tracking-[0.05em] leading-relaxed flex flex-col gap-4 font-medium">
          {cmsParagraphs(missionCms).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </section>

      {/* CLIENTS SECTION (#client) */}
      <ClientSection cms={cms} />

      <section className="border-b border-[var(--ink)] py-6">
        <div className="px-6 md:px-10 text-xs font-bold tracking-[0.14em] uppercase text-[var(--ink)]/80 mb-4">
          {cmsText(logoMarqueeCms, "subtitle")}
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
        {stats.map((s, i) => (
          <div
            key={i}
            className={
              "p-4 @xl:p-6 @3xl:p-8 @5xl:p-10 " +
              (i < stats.length - 1 ? "border-r border-[var(--ink)]" : "")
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
      <BookingConditionsSection cms={cms} />

      <section id="csr" className="scroll-mt-14 p-6 md:p-10 flex flex-col gap-6">
        <div className="text-[11px] tracking-[0.22em] uppercase">
          {sectionEyebrow(5, cmsText(sec("csr_eyebrow"), "title"))}
        </div>
        <h2 className="text-3xl md:text-5xl font-bold uppercase leading-[0.95] max-w-4xl">
          {cmsText(csrIntroCms, "title")}
        </h2>
        {csrIntroCms?.subtitle && (
          <div className="text-[11px] tracking-[0.22em] uppercase text-[var(--muted-foreground)]">
            {csrIntroCms.subtitle}
          </div>
        )}
        <p className="text-sm uppercase tracking-[0.05em] leading-relaxed max-w-3xl">
          {cmsText(csrIntroCms, "body")}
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
                <span className="block text-xl md:text-3xl font-bold uppercase tracking-[0.05em]">
                  {cmsText(csrUnicefCms, "title")}
                </span>
                <span className="block mt-1.5 text-xs md:text-sm tracking-[0.22em] uppercase text-[var(--muted-foreground)]">
                  {cmsText(csrUnicefCms, "subtitle")}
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
                  {cmsText(csrCo2Cms, "title")}
                </span>
                <span className="block mt-1.5 text-xs md:text-sm tracking-[0.22em] uppercase text-[var(--muted-foreground)]">
                  {cmsText(csrCo2Cms, "subtitle")}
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
                          src={unicefImages[0]?.src}
                          alt={unicefImages[0]?.alt ?? ""}
                          loading="lazy"
                          className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                        <div className="absolute bottom-4 right-4 w-24 h-24 bg-[var(--paper)] border border-[var(--ink)] p-2">
                          <img
                            src={unicefImages[1]?.src}
                            alt={unicefImages[1]?.alt ?? ""}
                            className="w-full h-full object-contain"
                          />
                        </div>
                      </div>
                      {/* Right: Content */}
                      <div className="lg:col-span-2 xl:col-span-3 flex flex-col gap-8">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm normal-case tracking-normal leading-relaxed">
                          {cmsParagraphs(csrUnicefCms).map((p, i) => (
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
                                src={unicefImages[2]?.src}
                                alt={unicefImages[2]?.alt ?? ""}
                                loading="lazy"
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                            </div>
                            <div className="group aspect-[4/3] overflow-hidden border border-[var(--ink)]">
                              <img
                                src={unicefImages[3]?.src}
                                alt={unicefImages[3]?.alt ?? ""}
                                loading="lazy"
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                            </div>
                          </div>
                          <p className="mt-3 text-[11px] italic text-[var(--muted-foreground)]">
                            {cmsText(csrUnicefImagesCms, "subtitle")}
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
                          src={co2Images[0]?.src}
                          alt={co2Images[0]?.alt ?? ""}
                          loading="lazy"
                          className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                        <div className="absolute bottom-4 right-4 w-24 h-24 bg-[var(--paper)] border border-[var(--ink)] p-2">
                          <img
                            src={co2Images[1]?.src}
                            alt={co2Images[1]?.alt ?? ""}
                            className="w-full h-full object-contain"
                          />
                        </div>
                      </div>
                      {/* Right: Content */}
                      <div className="lg:col-span-2 xl:col-span-3 flex flex-col gap-6">
                        <div className="text-sm normal-case tracking-normal leading-relaxed flex flex-col gap-4">
                          <p>{cmsText(csrCo2Cms, "body")}</p>
                          <div className="border border-[var(--ink)] overflow-x-auto">
                            <table className="w-full text-xs sm:text-sm min-w-[420px]">
                              <thead>
                                <tr className="bg-[var(--ink)] text-[var(--paper)] uppercase text-[10px] tracking-[0.1em]">
                                  <th className="text-left font-bold px-3 py-2">
                                    {cmsText(csrCo2TableCms, "title")}
                                  </th>
                                  <th className="text-left font-bold px-3 py-2">
                                    {cmsText(csrCo2TableCms, "subtitle")}
                                  </th>
                                  <th className="text-right font-bold px-3 py-2">
                                    {cmsText(csrCo2TableCms, "body")}
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {csrCo2TableRows.map((row, i) => (
                                  <tr
                                    key={i}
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
                          {co2More && <p>{withCertifications(co2More)}</p>}
                        </div>

                        <div className="border-t border-[var(--ink)] pt-4">
                          <div className="text-[10px] tracking-[0.22em] uppercase text-[var(--muted-foreground)] mb-3">
                            {cmsText(csrCo2ImagesCms, "title")}
                          </div>
                          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-7 gap-2">
                            {co2Images.slice(2).map((p, i) => (
                              <div
                                key={i}
                                className="group relative aspect-square overflow-hidden border border-[var(--ink)]"
                              >
                                <img
                                  src={p.src}
                                  alt={p.alt}
                                  loading="lazy"
                                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-110"
                                />
                                {p.label && (
                                  <div className="absolute inset-x-0 bottom-0 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out bg-[var(--ink)]/90 text-[var(--paper)] text-[9px] sm:text-[10px] tracking-[0.12em] uppercase font-bold text-center py-1.5">
                                    {p.label}
                                  </div>
                                )}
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
          {csrPrinciples.map((c, i) => (
            <div key={i} className="border-t border-[var(--ink)] pt-4">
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

function ClientSection({ cms }: { cms: CmsPage }) {
  const [selectedCat, setSelectedCat] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const categories = [
    { id: "All", label: t("clients.all") },
    ...CLIENT_CATEGORIES.map((c) => ({ id: c.id, label: t(c.label) })),
  ];
  const categoryLabel = (id: string) => {
    const hit = CLIENT_CATEGORIES.find((c) => c.id === id);
    return hit ? t(hit.label) : id;
  };

  const intro = getCmsSection(cms, "clients_intro");
  const badges = getCmsSection(cms, "clients_badges");
  const featured = getCmsSection(cms, "clients_featured");
  const cta = getCmsSection(cms, "clients_cta");
  const featuredPartners = getCmsSectionItems(cms, "clients_featured").map((it) => ({
    name: it.title || "",
    tag: it.subtitle || "",
    loc: it.body || "",
  }));
  // The category (filter) is the row's Link field, the same in every language;
  // rows saved before 12/12 kept it in the Body field.
  const clientList = getCmsSectionItems(cms, "clients_list").map((it) => ({
    name: it.title || "",
    location: it.subtitle || "",
    category: (it.linkUrl || it.body || "").trim(),
  }));
  const ctaLabel = cmsText(cta, "body");
  const ctaLink = cmsText(cta, "imageUrl").trim() || "/contact";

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
            {sectionEyebrow(2, cmsText(intro, "subtitle"))}
          </div>
          <h2 className="text-3xl md:text-5xl font-bold uppercase leading-[0.95] tracking-tight">
            {cmsText(intro, "title")}
          </h2>
        </div>
        <div className="flex items-center gap-3">
          {cmsText(badges, "title") && (
            <span className="px-3 py-1.5 border border-[var(--ink)] text-xs font-bold uppercase tracking-[0.14em] bg-[var(--paleblue)] text-[var(--ink)]">
              {cmsText(badges, "title")}
            </span>
          )}
          {cmsText(badges, "subtitle") && (
            <span className="px-3 py-1.5 border border-[var(--ink)] text-xs font-bold uppercase tracking-[0.14em] bg-[var(--ink)] text-[var(--paper)]">
              {cmsText(badges, "subtitle")}
            </span>
          )}
        </div>
      </div>

      {/* Preamble */}
      <div className="text-sm md:text-base uppercase tracking-[0.05em] leading-relaxed max-w-4xl font-medium text-[var(--ink)]/90">
        {cmsText(intro, "body")}
      </div>

      {/* Featured Institutional Partners Highlight Showcase */}
      <div className="border border-[var(--ink)] bg-[oklch(0.98_0.002_90)] p-6 md:p-8">
        <div className="text-xs font-bold tracking-[0.18em] uppercase text-[var(--coral)] mb-4">
          {cmsText(featured, "title")}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {featuredPartners.map((fp, i) => (
            <div
              key={i}
              className="p-4 border border-[var(--ink)] bg-[var(--paper)] flex flex-col justify-between gap-3 transition-transform duration-300 hover:-translate-y-0.5 hover:shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono uppercase tracking-widest text-[var(--coral)] font-bold">
                  {fp.tag}
                </span>
                <span className="text-[10px] font-bold tracking-[0.14em] uppercase px-2 py-0.5 border border-[var(--ink)]/40 text-[var(--ink)]/70">
                  {fp.loc}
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
                {client.location}
              </span>
            </div>
            <div>
              <h3 className="font-bold text-sm uppercase tracking-[0.02em] leading-snug group-hover:text-[var(--coral)] transition-colors">
                {client.name}
              </h3>
              <div className="mt-2 text-[10px] font-mono uppercase text-[var(--ink)]/60 tracking-wider">
                {categoryLabel(client.category)}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Exceed Expectations Banner */}
      <div className="border border-[var(--ink)] p-8 bg-[var(--ink)] text-[var(--paper)] flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <div className="text-xs font-bold tracking-[0.18em] uppercase text-[var(--coral)] mb-2">
            {cmsText(cta, "subtitle")}
          </div>
          <p className="text-lg md:text-xl font-bold uppercase tracking-[0.03em] max-w-2xl">
            {cmsText(cta, "title")}
          </p>
        </div>
        {ctaLabel && <CTAButton to={ctaLink}>{ctaLabel}</CTAButton>}
      </div>
    </section>
  );
}

/** About sections are numbered 01–05 in every language (client 27/10 #6.1). A
 *  label typed in the Admin keeps its text; its number is always the section's. */
function sectionEyebrow(n: number, cmsLabel: string) {
  const label = cmsLabel.replace(/^\s*\d+\s*[./)]?\s*\/?\s*/, "").trim();
  return label ? `${String(n).padStart(2, "0")} / ${label}` : "";
}

function BookingConditionsSection({ cms }: { cms: CmsPage }) {
  const [activeTab, setActiveTab] = useState<"travel" | "getaways" | "legal">("travel");

  const intro = getCmsSection(cms, "booking_intro");
  // Licence number: Admin → Site settings → Company (one number for the whole
  // site); until it is set, the number this page has always shown.
  const licence = useLicenceNumber(intro?.imageUrl?.trim() || "GC-002939");
  const licenseBadge = withLicence(cmsText(getCmsSection(cms, "booking_badge"), "title"), licence);
  const title = cmsText(intro, "title");
  const preambleParagraphs = cmsParagraphs(intro).map((p) => withLicence(p, licence));
  const pairs = (key: string) =>
    getCmsSectionItems(cms, key).map((it) => ({ title: it.title || "", body: it.body || "" }));
  const scale = (key: string) =>
    getCmsSectionItems(cms, key).map((it) => ({ period: it.title || "", fee: it.body || "" }));

  const travelRulesSec = getCmsSection(cms, "booking_travel_rules");
  const travelRules = pairs("booking_travel_rules");
  const travelPenaltiesSec = getCmsSection(cms, "booking_travel_penalties");
  const travelPenalties = scale("booking_travel_penalties");
  const toursRulesSec = getCmsSection(cms, "booking_tours_rules");
  const toursRules = pairs("booking_tours_rules");
  const toursPenaltiesSec = getCmsSection(cms, "booking_tours_penalties");
  const toursPenalties = scale("booking_tours_penalties");
  const legalSec = getCmsSection(cms, "booking_legal");
  const legalCards = pairs("booking_legal");
  const eyebrow = sectionEyebrow(4, cmsText(intro, "subtitle"));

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
          {cmsText(travelRulesSec, "title")}
        </button>
        <button
          onClick={() => setActiveTab("getaways")}
          className={`p-4 text-left font-bold text-xs md:text-sm uppercase tracking-[0.1em] border-b md:border-b-0 md:border-r border-[var(--ink)] transition-colors ${
            activeTab === "getaways"
              ? "bg-[var(--ink)] text-[var(--paper)]"
              : "hover:bg-[var(--paleblue)]"
          }`}
        >
          {cmsText(toursRulesSec, "title")}
        </button>
        <button
          onClick={() => setActiveTab("legal")}
          className={`p-4 text-left font-bold text-xs md:text-sm uppercase tracking-[0.1em] transition-colors ${
            activeTab === "legal"
              ? "bg-[var(--ink)] text-[var(--paper)]"
              : "hover:bg-[var(--paleblue)]"
          }`}
        >
          {cmsText(legalSec, "title")}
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
                {cmsText(travelPenaltiesSec, "subtitle")}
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
                    {cmsText(travelPenaltiesSec, "title")}
                  </p>
                </div>

                <div className="p-4 border border-[var(--ink)] bg-[var(--paleblue)] space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--coral)]">
                    <Plane className="w-3.5 h-3.5" aria-hidden />
                    <span>{t("booking.airfare")}</span>
                  </div>
                  <p className="text-xs font-mono leading-relaxed text-[var(--ink)]/80">
                    {cmsText(travelPenaltiesSec, "body")}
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
                        <span className="text-[var(--ink)]">{row.period}</span>
                      </div>
                      <div className="col-span-5 text-right font-mono font-extrabold text-sm md:text-base text-[var(--coral)]">
                        {row.fee}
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
                {cmsText(toursPenaltiesSec, "subtitle")}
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
                    {cmsText(toursPenaltiesSec, "title")}
                  </p>
                </div>

                <div className="p-4 border border-[var(--ink)] bg-[var(--paleblue)] space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--coral)]">
                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden />
                    <span>{t("booking.toursNotice")}</span>
                  </div>
                  <p className="text-xs font-mono leading-relaxed text-[var(--ink)]/80">
                    {cmsText(toursPenaltiesSec, "body")}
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
                        <span className="text-[var(--ink)]">{row.period}</span>
                      </div>
                      <div className="col-span-5 text-right font-mono font-extrabold text-sm md:text-base text-[var(--coral)]">
                        {row.fee}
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
