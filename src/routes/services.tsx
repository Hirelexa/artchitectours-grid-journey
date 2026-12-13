import {
  Route as RouteIcon,
  Presentation,
  Handshake,
  BookOpen,
  Bus,
  Ticket,
  type LucideIcon,
} from "lucide-react";
import { siteIcon, isIconImage } from "@/lib/siteIcons";
import { t, tf } from "@/lib/i18n";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PageFrame } from "@/components/site/PageFrame";
import { CTAButton } from "@/components/site/CTAButton";
import { fetchCmsPage, getCmsSection, getCmsSectionItems } from "@/lib/api";
import { cmsParagraphs, cmsText, cmsWithDefaults } from "@/lib/cmsContent";
import { SERVICE_IDS, servicesDefaults } from "@/lib/cmsDefaults/services";
import { breadcrumbJsonLd, buildHead, graphJsonLd } from "@/lib/seo";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";

// Each service view is a distinct, linkable page (old URLs such as
// /architecture-travel-services/student-trips/ 301 here), so each gets its own
// title, description and self-canonical including ?service=.
const SERVICE_SEO: Record<string, { title: string; description: string; crumb: string }> = {
  "group-trips": {
    title: t("pg.services.group.metaTitle", "Architecture Student Trips for University Groups"),
    description: t(
      "pg.services.group.metaDescription",
      "Educational architecture trips for students, planned with universities and teachers: academic credits, budget accommodation, visits and meetings with local architects.",
    ),
    crumb: t("pg.services.group.crumb", "Student trips"),
  },
  "custom-itineraries": {
    title: t(
      "pg.services.custom.metaTitle",
      "Tailor-Made Architecture Trips and Custom Itineraries",
    ),
    description: t(
      "pg.services.custom.metaDescription",
      "Tailor-made architecture trips for groups and individuals: itinerary design, documentation, meetings with architects and full travel logistics.",
    ),
    crumb: t("pg.services.custom.crumb", "Custom itineraries"),
  },
  corporate: {
    title: t(
      "pg.services.corporate.metaTitle",
      "Corporate Architecture Journeys and Professional Seminars",
    ),
    description: t(
      "pg.services.corporate.metaDescription",
      "Architecture trips for companies and professional groups: seminars, client relations and team journeys built around architecture and design.",
    ),
    crumb: t("pg.services.corporate.crumb", "Corporate journeys"),
  },
};

type ServicesSearch = { service?: string };

export const Route = createFileRoute("/services")({
  validateSearch: (search: Record<string, unknown>): ServicesSearch => ({
    service: typeof search.service === "string" ? search.service : undefined,
  }),
  loaderDeps: ({ search }) => ({ service: search.service }),
  loader: async ({ deps }) => ({
    cmsPage: (await fetchCmsPage("services").catch(() => null)) ?? null,
    service: deps.service,
  }),
  head: ({ loaderData }) => {
    const active = SERVICE_SEO[loaderData?.service ?? ""];
    const path = active ? `/services?service=${loaderData?.service}` : "/services";
    return buildHead({
      title:
        active?.title ??
        t("pg.services.metaTitle", "Architecture Travel Services for Groups and Companies"),
      description:
        active?.description ??
        t(
          "pg.services.metaDescription",
          "Architecture travel services: student trips for universities, custom itineraries for professional groups and corporate journeys, designed by architects.",
        ),
      path,
      jsonLd: graphJsonLd([
        breadcrumbJsonLd([
          { name: t("pg.services.crumb", "Travel services"), path: "/services" },
          ...(active ? [{ name: active.crumb, path }] : []),
        ]),
      ]),
    });
  },
  component: ServicesPage,
});

/** The three service pages, in display order (texts: Admin → Content → Services Page). */
const SERVICES = SERVICE_IDS.map((id, i) => ({ id, n: String(i + 1).padStart(2, "0") }));

/** `{n}` / `{title}` in an admin label. */
function fill(text: string, values: Record<string, string>) {
  return text.replace(/\{(\w+)\}/g, (m, k: string) => values[k] ?? m);
}

// "What we handle" cards without a chosen icon get one matched to the card
// TITLE (any language), never by position (client 27/10 #5).
const HANDLE_ICONS: [RegExp, LucideIcon][] = [
  [/itinerar|itinéraire/i, RouteIcon],
  [/\broom|\bsala|\bsalle|seminar|séminaire/i, Presentation],
  [/contact/i, Handshake],
  [/research|investiga|recherche|documenta/i, BookOpen],
  [/logist/i, Bus],
  [/ticket|entrada|billet/i, Ticket],
];

function ServicesPage() {
  const { service: serviceSlug } = Route.useSearch();
  const { cmsPage } = Route.useLoaderData();
  // Admin → Content → Services Page is the only source of the texts (QA 12/12 #7).
  const cms = cmsWithDefaults(cmsPage, "services", servicesDefaults());
  const sec = (key: string) => getCmsSection(cms, key);
  const rows = (key: string) => getCmsSectionItems(cms, key);

  const active = SERVICES.find((s) => s.id === serviceSlug);
  const activeCms = active ? sec(active.id) : undefined;
  const activeMeta = active ? sec(`${active.id}_meta`) : undefined;
  const activeTitle = cmsText(activeCms, "title");
  const activeBody = cmsText(activeCms, "body");

  const isStudentTrips = active?.id === "group-trips";
  const isCustomItineraries = active?.id === "custom-itineraries";
  const isCorporate = active?.id === "corporate";

  const narrativeParagraphs = active ? cmsParagraphs(sec(`${active.id}_narrative`)) : [];

  const calloutsSec = active ? sec(`${active.id}_callouts`) : undefined;
  const calloutBoxes = active
    ? rows(`${active.id}_callouts`).map((it) => ({ title: it.title || "", body: it.body || "" }))
    : [];
  const calloutLabel = (i: number) =>
    fill(cmsText(calloutsSec, "subtitle"), { n: String(i + 1).padStart(2, "0") });

  const collectivesCmsSec = sec("corporate_collectives");
  const corporateCollectives = rows("corporate_collectives").map((it) => ({
    title: it.title || "",
    body: it.body || "",
    target: (it.linkUrl || "").trim(),
  }));

  const careSec = active ? sec(`${active.id}_care`) : undefined;
  const careBullets = active
    ? rows(`${active.id}_care`)
        .map((it) => it.title || "")
        .filter(Boolean)
    : [];

  const ctaCms = active ? sec(`${active.id}_cta`) : undefined;
  const enquireLabel = cmsText(activeMeta, "title");

  const overview = sec("overview");
  const whatWeHandleCms = sec("what_we_handle");
  const whatWeHandleCards = rows("what_we_handle").map((it) => {
    const title = it.title || "";
    return {
      title,
      desc: it.body || "",
      icon: siteIcon(it.imageUrl) ?? HANDLE_ICONS.find(([re]) => re.test(title))?.[1] ?? RouteIcon,
      customImage: isIconImage(it.imageUrl) ? it.imageUrl : null,
    };
  });

  return (
    <PageFrame>
      {/* HERO BANNER SECTION (Shown only when active service is selected) */}
      {active && (
        <div className="relative w-full overflow-hidden border-b border-[var(--ink)] bg-[var(--paper)]">
          <img
            src={cmsText(activeCms, "imageUrl")}
            alt={activeTitle}
            className="w-full h-[40vh] md:h-[60vh] lg:h-[80vh] object-cover block"
          />
        </div>
      )}

      {/* MAIN CONTENT AREA WITH SIDEBAR SELECTOR & EDITORIAL GRID */}
      <section className="w-full px-6 md:px-10 lg:px-12 py-10 md:py-14">
        {active ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* LEFT STICKY SIDEBAR (4 COLS ON DESKTOP) */}
            <div className="lg:col-span-4 lg:sticky lg:top-20 space-y-6">
              {/* QUICK QUOTE CALLOUT CARD */}
              <div className="border border-[var(--ink)] bg-[var(--ink)] text-white p-6 space-y-4 shadow-md">
                <div className="text-[10px] font-bold tracking-[0.22em] uppercase text-[var(--coral)]">
                  {cmsText(ctaCms, "subtitle")}
                </div>
                <h3 className="text-xl font-bold uppercase leading-snug">
                  {cmsText(ctaCms, "title")}
                </h3>
                <p className="text-xs leading-relaxed text-neutral-300">
                  {cmsText(ctaCms, "body")}
                </p>
                {enquireLabel && (
                  <div className="pt-2">
                    <CTAButton to="/contact" hash="form">
                      {enquireLabel} →
                    </CTAButton>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT MAIN DETAILS PANEL (8 COLS ON DESKTOP) */}
            <div className="lg:col-span-8 space-y-10">
              {/* SERVICE OVERVIEW & INTRO NARRATIVE */}
              <div className="space-y-4 border-b border-[var(--ink)]/20 pb-8">
                <Breadcrumbs
                  items={[
                    { name: t("pg.services.crumb", "Travel services"), path: "/services" },
                    { name: SERVICE_SEO[active.id]?.crumb ?? activeTitle },
                  ]}
                />
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--coral-ink)] font-mono">
                    {active.n} / {cmsText(activeCms, "subtitle")}
                  </span>
                  <span className="text-[var(--ink)]/30">•</span>
                  <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--ink)]/70">
                    {cmsText(activeMeta, "subtitle")}
                  </span>
                </div>
                <h1 className="text-2xl md:text-4xl font-extrabold uppercase leading-tight">
                  {activeTitle}
                </h1>
                <p className="text-base md:text-lg leading-relaxed text-[var(--ink)]/90 font-medium">
                  {activeBody}
                </p>
              </div>

              {/* RICH SERVICE-SPECIFIC SECTIONS */}
              {isStudentTrips ? (
                <div className="space-y-8">
                  {/* NARRATIVE PARAGRAPHS */}
                  <div className="space-y-4 text-sm md:text-base leading-relaxed">
                    {narrativeParagraphs.map((p, i) => (
                      <p key={i} className="text-[var(--ink)]/85">
                        {p}
                      </p>
                    ))}
                  </div>

                  {/* FEATURE CALLOUT CARDS */}
                  {calloutBoxes.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {calloutBoxes.map((c, i) => (
                        <div
                          key={i}
                          className="p-5 border border-[var(--ink)] bg-[var(--paleblue)]/30 space-y-2 relative overflow-hidden"
                        >
                          <div className="w-1.5 h-full bg-[var(--coral)] absolute left-0 top-0" />
                          <span className="text-[10px] font-mono font-bold tracking-[0.2em] uppercase text-[var(--coral-ink)] block">
                            {calloutLabel(i)}
                          </span>
                          <h4 className="text-base font-bold uppercase">{c.title}</h4>
                          <p className="text-xs md:text-sm leading-relaxed text-[var(--ink)]/80">
                            {c.body}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* WE TAKE CARE OF: GRID CARDS */}
                  <div className="space-y-4 pt-4 border-t border-[var(--ink)]/20">
                    <h3 className="text-xl font-bold uppercase">{cmsText(careSec, "title")}</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {careBullets.map((d, i) => (
                        <div
                          key={i}
                          className="p-4 border border-[var(--ink)] bg-[var(--paper)] flex items-start gap-3 hover:border-[var(--coral)] transition-colors"
                        >
                          <span className="h-2 w-2 bg-[var(--coral)] shrink-0 mt-2" />
                          <span className="text-xs md:text-sm font-medium leading-relaxed">
                            {d}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : isCustomItineraries ? (
                <div className="space-y-8">
                  {/* NARRATIVE PARAGRAPHS */}
                  <div className="space-y-4 text-sm md:text-base leading-relaxed">
                    {narrativeParagraphs.map((p, i) => (
                      <p key={i} className="text-[var(--ink)]/85">
                        {p}
                      </p>
                    ))}
                  </div>

                  {/* FEATURE CALLOUT CARDS */}
                  {calloutBoxes.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {calloutBoxes.map((c, i) => (
                        <div
                          key={i}
                          className="p-5 border border-[var(--ink)] bg-[var(--paleblue)]/30 space-y-2 relative overflow-hidden"
                        >
                          <div className="w-1.5 h-full bg-[var(--coral)] absolute left-0 top-0" />
                          <span className="text-[10px] font-mono font-bold tracking-[0.2em] uppercase text-[var(--coral-ink)] block">
                            {calloutLabel(i)}
                          </span>
                          <h4 className="text-base font-bold uppercase">{c.title}</h4>
                          <p className="text-xs md:text-sm leading-relaxed text-[var(--ink)]/80">
                            {c.body}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* WE TAKE CARE OF: GRID CARDS */}
                  <div className="space-y-4 pt-4 border-t border-[var(--ink)]/20">
                    <h3 className="text-xl font-bold uppercase">{cmsText(careSec, "title")}</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {careBullets.map((d, i) => (
                        <div
                          key={i}
                          className="p-4 border border-[var(--ink)] bg-[var(--paper)] flex items-start gap-3 hover:border-[var(--coral)] transition-colors"
                        >
                          <span className="h-2 w-2 bg-[var(--coral)] shrink-0 mt-2" />
                          <span className="text-xs md:text-sm font-medium leading-relaxed">
                            {d}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : isCorporate ? (
                <div className="space-y-8">
                  {/* NARRATIVE PARAGRAPHS */}
                  <div className="space-y-4 text-sm md:text-base leading-relaxed">
                    {narrativeParagraphs.map((p, i) => (
                      <p key={i} className="text-[var(--ink)]/85">
                        {p}
                      </p>
                    ))}
                  </div>

                  {/* THREE COLLECTIVES CARDS */}
                  <div className="space-y-4 pt-4 border-t border-[var(--ink)]/20">
                    <h3 className="text-xl font-bold uppercase">
                      {cmsText(collectivesCmsSec, "title")}
                    </h3>
                    <div className="grid gap-4">
                      {corporateCollectives.map((c, i) => (
                        <div
                          key={i}
                          className="p-5 border border-[var(--ink)] bg-[oklch(0.98_0.002_90)] flex flex-col justify-between gap-3"
                        >
                          <div>
                            <span className="text-[10px] font-mono font-bold tracking-[0.2em] uppercase text-[var(--coral-ink)] block mb-1">
                              {fill(cmsText(collectivesCmsSec, "subtitle"), {
                                n: String(i + 1).padStart(2, "0"),
                              })}
                            </span>
                            <h4 className="text-base md:text-lg font-bold uppercase">{c.title}</h4>
                            <p className="mt-1 text-xs md:text-sm leading-relaxed text-[var(--ink)]/80">
                              {c.body}
                            </p>
                          </div>
                          {c.target && (
                            <Link
                              to="/services"
                              search={{ service: c.target }}
                              className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-[0.16em] text-[var(--coral-ink)] hover:underline pt-1"
                            >
                              {fill(cmsText(collectivesCmsSec, "body"), { title: c.title })}
                            </Link>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* WE TAKE CARE OF: GRID CARDS */}
                  <div className="space-y-4 pt-4 border-t border-[var(--ink)]/20">
                    <h3 className="text-xl font-bold uppercase">{cmsText(careSec, "title")}</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {careBullets.map((d, i) => (
                        <div
                          key={i}
                          className="p-4 border border-[var(--ink)] bg-[var(--paper)] flex items-start gap-3 hover:border-[var(--coral)] transition-colors"
                        >
                          <span className="h-2 w-2 bg-[var(--coral)] shrink-0 mt-2" />
                          <span className="text-xs md:text-sm font-medium leading-relaxed">
                            {d}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {careBullets.map((d, i) => (
                      <div
                        key={i}
                        className="p-4 border border-[var(--ink)] bg-[var(--paper)] flex items-start gap-3"
                      >
                        <span className="h-2 w-2 bg-[var(--coral)] shrink-0 mt-2" />
                        <span className="text-xs md:text-sm font-medium leading-relaxed">{d}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* OVERVIEW VIEW: 3-COLUMN ARCHITECTURAL EDITORIAL CARDS */
          <div className="space-y-12">
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--coral-ink)] font-mono">
                {cmsText(overview, "subtitle")}
              </span>
              <h1 className="text-3xl md:text-5xl font-extrabold uppercase leading-tight">
                {cmsText(overview, "title")}
              </h1>
              <p className="text-sm md:text-base text-[var(--ink)]/80 font-medium">
                {cmsText(overview, "body")}
              </p>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 md:gap-8">
              {SERVICES.map((s) => {
                const sCms = sec(s.id);
                const sTitle = cmsText(sCms, "title");
                const sBody = cmsText(sCms, "body");
                const sImg = cmsText(sCms, "imageUrl");
                const sTag = cmsText(sCms, "subtitle");

                return (
                  <Link
                    key={s.n}
                    to="/services"
                    search={{ service: s.id }}
                    className="group border border-[var(--ink)] bg-[var(--paper)] hover:bg-[oklch(0.98_0.002_90)] flex flex-col justify-between transition-all duration-300 shadow-sm hover:shadow-md"
                  >
                    <div>
                      <div className="aspect-[16/10] overflow-hidden border-b border-[var(--ink)] relative">
                        <img
                          src={sImg}
                          alt={sTitle}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        {sTag && (
                          <span className="absolute top-3 right-3 text-[10px] font-mono tracking-[0.2em] uppercase bg-[var(--paper)] border border-[var(--ink)] px-2.5 py-1 font-bold">
                            {sTag}
                          </span>
                        )}
                      </div>

                      <div className="p-6 space-y-4">
                        <div className="flex items-center justify-between border-b border-[var(--ink)]/15 pb-2">
                          <span className="text-xs font-mono font-bold uppercase text-[var(--coral-ink)]">
                            {tf("pg.services.serviceNumber", { n: s.n })}
                          </span>
                          <span className="text-xs uppercase font-medium text-[var(--ink)]/60">
                            Artchitectours
                          </span>
                        </div>

                        <h3 className="text-xl font-bold uppercase leading-snug group-hover:text-[var(--coral-ink)] transition-colors">
                          {sTitle}
                        </h3>

                        <p className="text-xs md:text-sm leading-relaxed text-[var(--ink)]/80">
                          {sBody}
                        </p>
                      </div>
                    </div>

                    <div className="p-6 pt-0">
                      <div className="w-full border border-[var(--ink)] bg-[var(--ink)] text-white py-3 text-center text-xs font-bold uppercase tracking-[0.16em] group-hover:bg-[var(--coral)] transition-colors flex items-center justify-center gap-2">
                        <span>{t("pg.services.explore", "Explore Service")}</span>
                        <span>→</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* END-TO-END WHAT WE HANDLE SECTION */}
      <section className="border-t border-b border-[var(--ink)] bg-[oklch(0.98_0.002_90)] px-6 md:px-10 lg:px-12 py-12 md:py-16">
        <div className="w-full space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-mono font-bold tracking-[0.2em] uppercase text-[var(--coral-ink)]">
              {cmsText(whatWeHandleCms, "subtitle")}
            </span>
            <h2 className="text-2xl md:text-4xl font-extrabold uppercase leading-tight">
              {cmsText(whatWeHandleCms, "title")}
            </h2>
            <p className="text-xs md:text-sm text-[var(--ink)]/75">
              {cmsText(whatWeHandleCms, "body")}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {whatWeHandleCards.map((c, i) => {
              const IconComp = c.icon;
              return (
                <div
                  key={i}
                  className="group p-6 border border-[var(--ink)] bg-[var(--paper)] space-y-4 shadow-sm hover:border-[var(--coral)] hover:shadow-md transition-all duration-200"
                >
                  <div className="w-12 h-12 border border-[var(--ink)] bg-[var(--paleblue)] flex items-center justify-center text-[var(--coral)] group-hover:bg-[var(--coral)] group-hover:text-[var(--paper)] transition-colors">
                    {c.customImage ? (
                      <img src={c.customImage} alt="" className="w-6 h-6 object-contain" />
                    ) : (
                      <IconComp className="w-6 h-6 stroke-[1.75]" />
                    )}
                  </div>
                  <h4 className="text-base font-bold uppercase tracking-tight leading-snug">
                    {c.title}
                  </h4>
                  <p className="text-xs leading-relaxed text-[var(--ink)]/80">{c.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </PageFrame>
  );
}
