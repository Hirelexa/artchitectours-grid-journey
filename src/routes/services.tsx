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
import studentTripsImg from "@/assets/student_trips.jpg";
import tailorMadeImg from "@/assets/tailor_made_trips.jpg";
import architectureTripImg from "@/assets/architecture_trip.jpg";
import img from "@/assets/trip-porto.jpg";
import { PageFrame } from "@/components/site/PageFrame";
import { CTAButton } from "@/components/site/CTAButton";
import { fetchCmsPage, getCmsSection, getCmsSectionItems } from "@/lib/api";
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
  loader: async ({ deps }) => ({ cmsPage: await fetchCmsPage("services"), service: deps.service }),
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

const SERVICES = [
  {
    n: "01",
    id: "group-trips",
    tag: t("pg.services.group.tag", "Educational"),
    t: t("pg.services.group.t", "Student Trips for Groups"),
    subtitle: t("pg.services.group.subtitle", "University & Academic Architecture Travel"),
    image: studentTripsImg,
    heroEyebrow: "Architecture Travel Services · Educational",
    heroTitle: "Student trips\nfor groups",
    heroIntro:
      "Educational trips designed for students in collaboration with the most prestigious universities of architecture — combining rigorous academic study with budget-conscious travel, youth accommodation, and university credits.",
    body: t(
      "pg.services.group.body",
      "Educational trips designed for students in collaboration with the most prestigious universities of architecture — combining academic rigor with budget-friendly travel logistics, youth hostels, and valid university credit agreements.",
    ),
    details: [
      t(
        "pg.services.group.detail1",
        "Agreements with universities for travel programs valid as university academic credits",
      ),
      t(
        "pg.services.group.detail2",
        "Planned side by side with the group's teacher in charge for a perfect planning of the trip",
      ),
      t(
        "pg.services.group.detail3",
        "Youth hostels or pensions used for accommodation, and coach travel to optimize student budgets",
      ),
      t(
        "pg.services.group.detail4",
        "Free to follow our proposed route or establish your own custom itinerary under expert guidance",
      ),
      t(
        "pg.services.group.detail5",
        "Organization of presentations, seminars, and meetings with local architects and designers",
      ),
      t(
        "pg.services.group.detail6",
        "Integral logistics management including transport, accommodation, support, visas, and museum tickets",
      ),
    ],
    to: "/contact" as const,
    hash: "form",
    enquireLabel: t("pg.services.group.enquireLabel", "Plan Student Tour"),
  },
  {
    n: "02",
    id: "custom-itineraries",
    tag: t("pg.services.custom.tag", "Thematic"),
    t: t("pg.services.custom.t", "Custom Itineraries"),
    subtitle: t(
      "pg.services.custom.subtitle",
      "Professional Seminars, Workshops & Association Travel",
    ),
    image: architectureTripImg,
    heroEyebrow: "Architecture Travel Services · Thematic",
    heroTitle: "Custom\nItineraries",
    heroIntro:
      "We organize your architecture trip, tour, activities, seminars and events for professionals and construction sector or art and design related organizations — tailor-made for every client.",
    body: t(
      "pg.services.custom.body",
      "We organize your architecture trip, tour, activities, seminars and events for professionals, architects' associations, and design organizations — with bespoke itineraries crafted to your exact specifications.",
    ),
    details: [
      t(
        "pg.services.custom.detail1",
        "Travel and guided tours designed and directed to professionals, in collaboration with architect’s associations and private companies",
      ),
      t(
        "pg.services.custom.detail2",
        "The routes and trips are configured as seminars-workshops for the training of professionals",
      ),
      t(
        "pg.services.custom.detail3",
        "The high adaptation level of the proposals made by local architects makes successful our study trips for professionals",
      ),
      t(
        "pg.services.custom.detail4",
        "A well planned architecture trip can be part of the marketing strategy of a company both public and private",
      ),
      t(
        "pg.services.custom.detail5",
        "Architects and town planners update their work systems through seminars and meetings with other experts",
      ),
      t(
        "pg.services.custom.detail6",
        "We prepare your architecture trip for your group according their interests; our itineraries are tailor made for each client",
      ),
    ],
    to: "/contact" as const,
    hash: "form",
    enquireLabel: t("pg.services.custom.enquireLabel", "Request Custom Quote"),
  },
  {
    n: "03",
    id: "corporate",
    tag: t("pg.services.corporate.tag", "Professional"),
    t: t("pg.services.corporate.t", "Corporate Journeys"),
    subtitle: t(
      "pg.services.corporate.subtitle",
      "Executive Events, Networking & Tailor-Made Travel",
    ),
    image: tailorMadeImg,
    heroEyebrow: "Architecture Travel Services · Professional",
    heroTitle: "Corporate\nJourneys",
    heroIntro:
      "In Artchitectours we have wide experience organizing tailor-made trips and corporate activities for groups and individuals — always focused on architecture, art, and high-level professional networking.",
    body: t(
      "pg.services.corporate.body",
      "In Artchitectours we have extensive experience organizing tailor-made trips and activities for corporate groups and individuals; always focused on architecture, art, and executive networking at a reasonable cost.",
    ),
    details: [
      t(
        "pg.services.corporate.detail1",
        "Advice on the best itinerary according to the purpose of the trip or guided tour",
      ),
      t(
        "pg.services.corporate.detail2",
        "Research and documentation of the sites and cities to visit",
      ),
      t(
        "pg.services.corporate.detail3",
        "Reservation of rooms and organization of presentations and seminars",
      ),
      t(
        "pg.services.corporate.detail4",
        "Contacts at destination with renowned architects and designers",
      ),
      t(
        "pg.services.corporate.detail5",
        "Integral management of the logistics of the trip (Transportation, accommodation, support, visas, etc …)",
      ),
      t("pg.services.corporate.detail6", "Purchase tickets at museums, concerts and exhibitions"),
    ],
    to: "/contact" as const,
    hash: "form",
    enquireLabel: t("pg.services.corporate.enquireLabel", "Enquire for Corporate"),
  },
];

// "What we handle" cards (client 27/10 #5). Each card's description and icon
// are matched to the card by its TITLE (any language), never by position: the
// old position-based defaults put the wrong text under most cards. The Admin
// can set both per card (description; icon from the line-icon set).
type HandleKey = "itinerary" | "rooms" | "contacts" | "research" | "logistics" | "tickets";
const HANDLE_KEYS: [HandleKey, RegExp, LucideIcon][] = [
  ["itinerary", /itinerar|itinéraire/i, RouteIcon],
  ["rooms", /\broom|\bsala|\bsalle|seminar|séminaire/i, Presentation],
  ["contacts", /contact/i, Handshake],
  ["research", /research|investiga|recherche|documenta/i, BookOpen],
  ["logistics", /logist/i, Bus],
  ["tickets", /ticket|entrada|billet/i, Ticket],
];
const HANDLE_DEFAULT_TITLES: Record<HandleKey, string> = {
  itinerary: t(
    "pg.services.handle.itinerary",
    "Itinerary advice tailored to the purpose of your trip or guided tour",
  ),
  rooms: t(
    "pg.services.handle.rooms",
    "Room reservations and organization of presentations and seminars",
  ),
  contacts: t(
    "pg.services.handle.contacts",
    "Contacts at destination with renowned architects and designers",
  ),
  research: t(
    "pg.services.handle.research",
    "Research and documentation of the sites and cities to visit",
  ),
  logistics: t(
    "pg.services.handle.logistics",
    "Full logistics management — transportation, accommodation, support, visas and more",
  ),
  tickets: t("pg.services.handle.tickets", "Ticket purchasing for museums and exhibitions"),
};

function handleKeyOf(title: string, index: number): (typeof HANDLE_KEYS)[number] {
  return HANDLE_KEYS.find(([, re]) => re.test(title)) ?? HANDLE_KEYS[index % HANDLE_KEYS.length];
}

const STUDENT_NARRATIVE = [
  t(
    "pg.services.group.narrative1",
    "Travel and end-of-course activities, inter-university collaboration, end-of-course for Technical Architecture Schools, Universities, and Postgraduate Courses.",
  ),
  t(
    "pg.services.group.narrative2",
    "Student trips in collaboration with the most prestigious universities of architecture.",
  ),
  t(
    "pg.services.group.narrative3",
    "Travel where to learn and have fun, thanks to the routes and the organization of a young and dynamic staff that is able to make the trip more pleasant in all aspects. The proposed itineraries are like the professionals, but with a lower expenditure on hotels, travel and diets.",
  ),
  t(
    "pg.services.group.narrative4",
    "Proposals to achieve the highest level of student achievement; The choice of youth hostels or pensions for accommodation, flying at Low Cost or avoiding the plane if not necessary, using the coach whenever possible.",
  ),
];

const STUDENT_CALLOUTS = [
  {
    title: t("pg.services.group.callout1.title", "Academic Credits"),
    body: t(
      "pg.services.group.callout1.body",
      "We have agreements with universities for these student trips valid as university academic credits.",
    ),
  },
  {
    title: t("pg.services.group.callout2.title", "Teacher Collaboration"),
    body: t(
      "pg.services.group.callout2.body",
      "We work side by side with the teacher in charge of the group for perfect planning and syllabus integration.",
    ),
  },
];

const CUSTOM_NARRATIVE = [
  t(
    "pg.services.custom.narrative1",
    "Travel and guided tours designed and directed to professionals, in collaboration with architect’s associations and private companies.",
  ),
  t(
    "pg.services.custom.narrative2",
    "The routes and trips are configured as seminars-workshops for the training of architects and urban planners.",
  ),
  t(
    "pg.services.custom.narrative3",
    "The high adaptation level of the proposals made by local architects, with the utmost care for all logistical issues, guarantees the success of our professional study trips.",
  ),
];

const CUSTOM_CALLOUTS = [
  {
    title: t("pg.services.custom.callout1.title", "Marketing & Client Relations"),
    body: t(
      "pg.services.custom.callout1.body",
      "A well planned architecture trip solidifies client relationships, introducing company values through shared architectural discovery.",
    ),
  },
  {
    title: t("pg.services.custom.callout2.title", "Professional Seminars"),
    body: t(
      "pg.services.custom.callout2.body",
      "Architects update their work systems through targeted seminars, expert roundtables, and project site visits.",
    ),
  },
];

const CORPORATE_NARRATIVE = [
  t(
    "pg.services.corporate.narrative1",
    "In Artchitectours we have extensive experience in organizing tailor made trips and activities for corporate groups and institutions.",
  ),
  t(
    "pg.services.corporate.narrative2",
    "We provide a wide variety of architectural travel services, always prioritizing uncompromising quality at a reasonable cost.",
  ),
  t(
    "pg.services.corporate.narrative3",
    "Our clients include leading universities, professional architectural associations, corporate design firms, and private organizations.",
  ),
];

const CORPORATE_COLLECTIVES = [
  {
    title: t("pg.services.corporate.collective1.title", "Groups of Students"),
    body: t(
      "pg.services.corporate.collective1.body",
      "Trips, activities, seminars and events for Technical Architecture Schools, Universities, and Postgraduate Courses.",
    ),
    target: "group-trips",
  },
  {
    title: t("pg.services.corporate.collective2.title", "Professional Groups"),
    body: t(
      "pg.services.corporate.collective2.body",
      "Travel, activities, seminars and events aimed at professionals, schools and companies in the construction or design sector.",
    ),
    target: "custom-itineraries",
  },
  {
    title: t("pg.services.corporate.collective3.title", "Corporate & Individuals"),
    body: t(
      "pg.services.corporate.collective3.body",
      "Bespoke travel, activities, seminars and events for professionals, architecture lovers, and corporate clients.",
    ),
    target: "custom-itineraries",
  },
];

function ServicesPage() {
  const { service: serviceSlug } = Route.useSearch();
  const { cmsPage } = Route.useLoaderData();

  const active = SERVICES.find((s) => s.id === serviceSlug);
  const activeCms = active ? getCmsSection(cmsPage, active.id) : undefined;
  const activeTitle = activeCms?.title || active?.t;
  const activeBody = activeCms?.body || active?.body;

  const isStudentTrips = active?.id === "group-trips";
  const isCustomItineraries = active?.id === "custom-itineraries";
  const isCorporate = active?.id === "corporate";

  // Narrative paragraphs from CMS (e.g. section "group-trips_narrative")
  const narrativeCms = active ? getCmsSection(cmsPage, `${active.id}_narrative`) : undefined;
  const narrativeParagraphs = narrativeCms?.body
    ? narrativeCms.body.split(/\n\s*\n/).filter(Boolean)
    : isStudentTrips
      ? STUDENT_NARRATIVE
      : isCustomItineraries
        ? CUSTOM_NARRATIVE
        : isCorporate
          ? CORPORATE_NARRATIVE
          : [];

  // Callout boxes from CMS (e.g. section "group-trips_callouts")
  const calloutsCmsItems = active ? getCmsSectionItems(cmsPage, `${active.id}_callouts`) : [];
  const calloutBoxes =
    calloutsCmsItems.length > 0
      ? calloutsCmsItems.map((it) => ({ title: it.title || "", body: it.body || "" }))
      : isStudentTrips
        ? STUDENT_CALLOUTS
        : isCustomItineraries
          ? CUSTOM_CALLOUTS
          : [];

  // Corporate collectives from CMS (e.g. section "corporate_collectives")
  const collectivesCmsSec = getCmsSection(cmsPage, "corporate_collectives");
  const collectivesCmsItems = getCmsSectionItems(cmsPage, "corporate_collectives");
  const corporateCollectives =
    collectivesCmsItems.length > 0
      ? collectivesCmsItems.map((it, i) => ({
          title: it.title || CORPORATE_COLLECTIVES[i]?.title || "",
          body: it.body || CORPORATE_COLLECTIVES[i]?.body || "",
          target: CORPORATE_COLLECTIVES[i]?.target || "custom-itineraries",
        }))
      : CORPORATE_COLLECTIVES;

  // Care / Scope bullets from CMS (e.g. section "group-trips_care", "custom-itineraries_care", "corporate_care")
  const careCmsItems = active ? getCmsSectionItems(cmsPage, `${active.id}_care`) : [];
  const careBullets =
    careCmsItems.length > 0
      ? careCmsItems.map((it) => it.title || "").filter(Boolean)
      : (active?.details ?? []);

  // CTA Card from CMS (e.g. section "group-trips_cta", "custom-itineraries_cta", "corporate_cta")
  const ctaCms = active ? getCmsSection(cmsPage, `${active.id}_cta`) : undefined;
  const ctaEyebrow = ctaCms?.subtitle || t("pg.services.ctaEyebrow", "Need a Customized Proposal?");
  const ctaTitle = ctaCms?.title || t("pg.services.ctaTitle", "Tailor-Made Architectural Travel");
  const ctaBody =
    ctaCms?.body ||
    t(
      "pg.services.ctaBody",
      "Our team collaborates directly with university heads, teachers, and corporate leaders to design bespoke itineraries.",
    );

  // What We Handle Section from CMS
  const whatWeHandleCms = getCmsSection(cmsPage, "what_we_handle");
  const whatWeHandleItems = getCmsSectionItems(cmsPage, "what_we_handle");
  const whatWeHandleCards = (
    whatWeHandleItems.length > 0
      ? whatWeHandleItems.map((it) => ({
          title: it.title || "",
          body: it.body,
          image: it.imageUrl,
        }))
      : HANDLE_KEYS.map(([key]) => ({ title: HANDLE_DEFAULT_TITLES[key], body: "", image: "" }))
  ).map((c, i) => {
    const [key, , defaultIcon] = handleKeyOf(c.title, i);
    return {
      title: c.title,
      desc: c.body?.trim() || t(`services.${key}`),
      icon: siteIcon(c.image) ?? defaultIcon,
      customImage: isIconImage(c.image) ? c.image : null,
    };
  });

  return (
    <PageFrame>
      {/* HERO BANNER SECTION (Shown only when active service is selected) */}
      {active && (
        <div className="relative w-full overflow-hidden border-b border-[var(--ink)] bg-[var(--paper)]">
          <img
            src={activeCms?.imageUrl || active.image}
            alt={activeTitle || active.t}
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
                  {ctaEyebrow}
                </div>
                <h3 className="text-xl font-bold uppercase leading-snug">{ctaTitle}</h3>
                <p className="text-xs leading-relaxed text-neutral-300">{ctaBody}</p>
                <div className="pt-2">
                  <CTAButton to="/contact" hash="form">
                    {active.enquireLabel} →
                  </CTAButton>
                </div>
              </div>
            </div>

            {/* RIGHT MAIN DETAILS PANEL (8 COLS ON DESKTOP) */}
            <div className="lg:col-span-8 space-y-10">
              {/* SERVICE OVERVIEW & INTRO NARRATIVE */}
              <div className="space-y-4 border-b border-[var(--ink)]/20 pb-8">
                <Breadcrumbs
                  items={[
                    { name: t("pg.services.crumb", "Travel services"), path: "/services" },
                    { name: SERVICE_SEO[active.id]?.crumb ?? active.t },
                  ]}
                />
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--coral-ink)] font-mono">
                    {active.n} / {active.tag}
                  </span>
                  <span className="text-[var(--ink)]/30">•</span>
                  <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--ink)]/70">
                    {active.subtitle}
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
                            {tf("pg.services.academicAdvantage", { n: `0${i + 1}` })}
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
                    <h3 className="text-xl font-bold uppercase">
                      {t("pg.services.weTakeCare", "We Take Care Of:")}
                    </h3>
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
                            {tf("pg.services.professionalFocus", { n: `0${i + 1}` })}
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
                    <h3 className="text-xl font-bold uppercase">
                      {t("pg.services.tailorMadeScope", "Tailor-Made Scope:")}
                    </h3>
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
                      {collectivesCmsSec?.title ||
                        t("pg.services.targetCollectives", "Target Collectives & Organizations:")}
                    </h3>
                    <div className="grid gap-4">
                      {corporateCollectives.map((c, i) => (
                        <div
                          key={i}
                          className="p-5 border border-[var(--ink)] bg-[oklch(0.98_0.002_90)] flex flex-col justify-between gap-3"
                        >
                          <div>
                            <span className="text-[10px] font-mono font-bold tracking-[0.2em] uppercase text-[var(--coral-ink)] block mb-1">
                              {tf("pg.services.collective", { n: `0${i + 1}` })}
                            </span>
                            <h4 className="text-base md:text-lg font-bold uppercase">{c.title}</h4>
                            <p className="mt-1 text-xs md:text-sm leading-relaxed text-[var(--ink)]/80">
                              {c.body}
                            </p>
                          </div>
                          <Link
                            to="/services"
                            search={{ service: c.target }}
                            className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-[0.16em] text-[var(--coral-ink)] hover:underline pt-1"
                          >
                            {tf("pg.services.exploreCollective", { title: c.title })}
                          </Link>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* WE TAKE CARE OF: GRID CARDS */}
                  <div className="space-y-4 pt-4 border-t border-[var(--ink)]/20">
                    <h3 className="text-xl font-bold uppercase">
                      {t("pg.services.executiveScope", "Executive Scope & Services:")}
                    </h3>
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
                {t("pg.services.eyebrow", "Architecture Travel Services")}
              </span>
              <h1 className="text-3xl md:text-5xl font-extrabold uppercase leading-tight">
                {t("pg.services.heading", "Specialized Travel Solutions")}
              </h1>
              <p className="text-sm md:text-base text-[var(--ink)]/80 font-medium">
                {t(
                  "pg.services.intro",
                  "Choose a specialized service below to explore customized itineraries, academic agreements, and professional seminars.",
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 md:gap-8">
              {SERVICES.map((s) => {
                const sCms = getCmsSection(cmsPage, s.id);
                const sTitle = sCms?.title || s.t;
                const sBody = sCms?.body || s.body;
                const sImg = sCms?.imageUrl || s.image;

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
                        <span className="absolute top-3 right-3 text-[10px] font-mono tracking-[0.2em] uppercase bg-[var(--paper)] border border-[var(--ink)] px-2.5 py-1 font-bold">
                          {s.tag}
                        </span>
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
              {whatWeHandleCms?.subtitle || t("pg.services.handleEyebrow", "Full Scope Management")}
            </span>
            <h2 className="text-2xl md:text-4xl font-extrabold uppercase leading-tight">
              {whatWeHandleCms?.title ||
                t("pg.services.handleHeading", "End-to-End Architectural Logistics")}
            </h2>
            <p className="text-xs md:text-sm text-[var(--ink)]/75">
              {whatWeHandleCms?.body?.trim() || t("services.intro")}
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
