import studentTripsImg from "@/assets/student_trips.jpg";
import tailorMadeImg from "@/assets/tailor_made_trips.jpg";
import architectureTripImg from "@/assets/architecture_trip.jpg";
import { t } from "@/lib/i18n";
import { paragraphs, type SeedPage, type SeedSection } from "./types";

/** Admin sections of the Services page the website does not show: left in the
 *  database, removed from the admin (QA 12/12 #7). The service cards' own
 *  "Detail Bullets" rows are not shown either — the bullets on a service page
 *  are the "…_care" list. */
export const SERVICES_UNUSED_SECTIONS = [
  "hero",
  "group-trips_extra",
  "custom-itineraries_extra",
] as const;

export const SERVICE_IDS = ["group-trips", "custom-itineraries", "corporate"] as const;
export type ServiceId = (typeof SERVICE_IDS)[number];

/** Raw template of a label with a {placeholder} (tf would fill it in). */
const template = (key: string, fallback: string) => t(key, fallback);

const ctaCard = (): SeedSection => ({
  subtitle: t("pg.services.ctaEyebrow", "Need a Customized Proposal?"),
  title: t("pg.services.ctaTitle", "Tailor-Made Architectural Travel"),
  body: t(
    "pg.services.ctaBody",
    "Our team collaborates directly with university heads, teachers, and corporate leaders to design bespoke itineraries.",
  ),
});

const bullets = (list: string[]) => list.map((title) => ({ title }));

/**
 * Admin → Content → Services Page — built-in content (see ./types). QA 12/12
 * batch 2 #7: every text the page shows comes from these sections.
 *
 * Per service (group-trips / custom-itineraries / corporate):
 *  - `<id>`: card + page title, tag on the card (subtitle), description, image;
 *  - `<id>_meta`: line next to the number on the service page (subtitle) and
 *    the enquiry button text (title);
 *  - `<id>_narrative`, `<id>_callouts`, `<id>_care`, `<id>_cta`.
 * `{n}` / `{title}` in a label are filled in by the website.
 */
export function servicesDefaults(): SeedPage {
  return {
    overview: {
      subtitle: t("pg.services.eyebrow", "Architecture Travel Services"),
      title: t("pg.services.heading", "Specialized Travel Solutions"),
      body: t(
        "pg.services.intro",
        "Choose a specialized service below to explore customized itineraries, academic agreements, and professional seminars.",
      ),
    },

    // 01 — Student trips
    "group-trips": {
      title: t("pg.services.group.t", "Student Trips for Groups"),
      subtitle: t("pg.services.group.tag", "Educational"),
      body: t(
        "pg.services.group.body",
        "Educational trips designed for students in collaboration with the most prestigious universities of architecture — combining academic rigor with budget-friendly travel logistics, youth hostels, and valid university credit agreements.",
      ),
      imageUrl: studentTripsImg,
    },
    "group-trips_meta": {
      subtitle: t("pg.services.group.subtitle", "University & Academic Architecture Travel"),
      title: t("pg.services.group.enquireLabel", "Plan Student Tour"),
    },
    "group-trips_narrative": {
      body: paragraphs([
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
      ]),
    },
    "group-trips_callouts": {
      subtitle: template("pg.services.academicAdvantage", "Academic Advantage {n}"),
      items: [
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
      ],
    },
    "group-trips_care": {
      title: t("pg.services.weTakeCare", "We Take Care Of:"),
      items: bullets([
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
      ]),
    },
    "group-trips_cta": ctaCard(),

    // 02 — Custom itineraries
    "custom-itineraries": {
      title: t("pg.services.custom.t", "Custom Itineraries"),
      subtitle: t("pg.services.custom.tag", "Thematic"),
      body: t(
        "pg.services.custom.body",
        "We organize your architecture trip, tour, activities, seminars and events for professionals, architects' associations, and design organizations — with bespoke itineraries crafted to your exact specifications.",
      ),
      imageUrl: architectureTripImg,
    },
    "custom-itineraries_meta": {
      subtitle: t(
        "pg.services.custom.subtitle",
        "Professional Seminars, Workshops & Association Travel",
      ),
      title: t("pg.services.custom.enquireLabel", "Request Custom Quote"),
    },
    "custom-itineraries_narrative": {
      body: paragraphs([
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
      ]),
    },
    "custom-itineraries_callouts": {
      subtitle: template("pg.services.professionalFocus", "Professional Focus {n}"),
      items: [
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
      ],
    },
    "custom-itineraries_care": {
      title: t("pg.services.tailorMadeScope", "Tailor-Made Scope:"),
      items: bullets([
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
      ]),
    },
    "custom-itineraries_cta": ctaCard(),

    // 03 — Corporate journeys
    corporate: {
      title: t("pg.services.corporate.t", "Corporate Journeys"),
      subtitle: t("pg.services.corporate.tag", "Professional"),
      body: t(
        "pg.services.corporate.body",
        "In Artchitectours we have extensive experience organizing tailor-made trips and activities for corporate groups and individuals; always focused on architecture, art, and executive networking at a reasonable cost.",
      ),
      imageUrl: tailorMadeImg,
    },
    corporate_meta: {
      subtitle: t(
        "pg.services.corporate.subtitle",
        "Executive Events, Networking & Tailor-Made Travel",
      ),
      title: t("pg.services.corporate.enquireLabel", "Enquire for Corporate"),
    },
    corporate_narrative: {
      body: paragraphs([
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
      ]),
    },
    // Items: link = the service page the card opens (group-trips / custom-itineraries / corporate).
    corporate_collectives: {
      title: t("pg.services.targetCollectives", "Target Collectives & Organizations:"),
      subtitle: template("pg.services.collective", "Collective {n}"),
      body: template("pg.services.exploreCollective", "Explore {title} →"),
      items: [
        {
          title: t("pg.services.corporate.collective1.title", "Groups of Students"),
          body: t(
            "pg.services.corporate.collective1.body",
            "Trips, activities, seminars and events for Technical Architecture Schools, Universities, and Postgraduate Courses.",
          ),
          linkUrl: "group-trips",
        },
        {
          title: t("pg.services.corporate.collective2.title", "Professional Groups"),
          body: t(
            "pg.services.corporate.collective2.body",
            "Travel, activities, seminars and events aimed at professionals, schools and companies in the construction or design sector.",
          ),
          linkUrl: "custom-itineraries",
        },
        {
          title: t("pg.services.corporate.collective3.title", "Corporate & Individuals"),
          body: t(
            "pg.services.corporate.collective3.body",
            "Bespoke travel, activities, seminars and events for professionals, architecture lovers, and corporate clients.",
          ),
          linkUrl: "custom-itineraries",
        },
      ],
    },
    corporate_care: {
      title: t("pg.services.executiveScope", "Executive Scope & Services:"),
      items: bullets([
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
      ]),
    },
    corporate_cta: ctaCard(),

    // "What we handle" — each card: title, its own description and an icon.
    what_we_handle: {
      subtitle: t("pg.services.handleEyebrow", "Full Scope Management"),
      title: t("pg.services.handleHeading", "End-to-End Architectural Logistics"),
      body: t("services.intro"),
      items: (
        [
          [
            "itinerary",
            "Route",
            "Itinerary advice tailored to the purpose of your trip or guided tour",
          ],
          [
            "rooms",
            "Presentation",
            "Room reservations and organization of presentations and seminars",
          ],
          [
            "contacts",
            "Handshake",
            "Contacts at destination with renowned architects and designers",
          ],
          ["research", "BookOpen", "Research and documentation of the sites and cities to visit"],
          [
            "logistics",
            "Bus",
            "Full logistics management — transportation, accommodation, support, visas and more",
          ],
          ["tickets", "Ticket", "Ticket purchasing for museums and exhibitions"],
        ] as const
      ).map(([key, icon, title]) => ({
        title: t(`pg.services.handle.${key}`, title),
        body: t(`services.${key}`),
        imageUrl: icon,
      })),
    },
  };
}
