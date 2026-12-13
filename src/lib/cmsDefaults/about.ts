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
import { t, getSiteLang } from "@/lib/i18n";
import { localizeCountry } from "@/lib/localize";
import { localizeTermText } from "@/lib/bookingTerms";
import { paragraphs, type SeedItem, type SeedPage } from "./types";

/** Admin sections of the About page that the website does not show (no block
 *  on the page reads them): left in the database, removed from the admin. */
export const ABOUT_UNUSED_SECTIONS = ["hero", "network", "network_links"] as const;

/** Client-directory filter keys (stored in the item's Link field, the same in
 *  every language) and their translated labels. */
export const CLIENT_CATEGORIES = [
  { id: "Institutions & Colleges", label: "clients.institutions" },
  { id: "Universities & Schools", label: "clients.universities" },
  { id: "Architecture & Design Firms", label: "clients.firms" },
  { id: "Corporate & Travel Networks", label: "clients.corporate" },
] as const;

type ClientCategory = (typeof CLIENT_CATEGORIES)[number]["id"];

const CLIENT_LIST: { name: string; category: ClientCategory; location: string }[] = [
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

// Place names and partner types on the client cards, per site language
// (client names are proper nouns and stay as written).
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

const FEATURED_PARTNERS = [
  { name: "American Institute of Architecture (AIA)", tag: "Professional Association", loc: "USA" },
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

const LOGO_MARQUEE = [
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

/** The licence number in texts is written {licence}: the website puts the
 *  number from Admin → Site settings → Company there (lib/cmsContent.withLicence). */
export const LICENCE_PLACEHOLDER = "{licence}";

const penaltyRow = (period: string, fee: string): SeedItem => ({
  title: localizeTermText(period),
  body: localizeTermText(fee),
});

/** The numbered eyebrow label ("Company / Agency") — the website adds "01 / ". */
const eyebrowLabel = (key: string) => t(key);

/**
 * Admin → Content → About Page — built-in content (see ./types). QA 12/12
 * batch 2 #7: everything the page shows comes from these sections, so the
 * admin shows what the website shows.
 */
export function aboutDefaults(): SeedPage {
  const co2Projects: [string, string, string][] = [
    [
      copenhagen,
      t("pg.about.project1.alt", "Green architecture in Copenhagen"),
      t("pg.about.project1.label", "Copenhagen"),
    ],
    [
      partnerAmazon,
      t("pg.about.project2.alt", "Amazon river community conservation"),
      t("pg.about.project2.label", "Amazon"),
    ],
    [
      partnerWind,
      t("pg.about.project3.alt", "Wind farm renewable energy"),
      t("pg.about.project3.label", "Wind farm"),
    ],
    [
      partnerMacaws,
      t("pg.about.project4.alt", "Macaw habitat conservation"),
      t("pg.about.project4.label", "Macaws"),
    ],
    [
      partnerCoffee,
      t("pg.about.project5.alt", "Sustainable coffee growing"),
      t("pg.about.project5.label", "Coffee"),
    ],
    [
      partnerGorilla,
      t("pg.about.project6.alt", "Gorilla habitat conservation"),
      t("pg.about.project6.label", "Gorillas"),
    ],
    [
      partnerLake,
      t("pg.about.project7.alt", "Lakeside habitat conservation"),
      t("pg.about.project7.label", "Wetlands"),
    ],
  ];
  return {
    // 01 / Company
    mission: {
      subtitle: eyebrowLabel("about.company"),
      title: t("pg.about.missionHeading", "Your travel & event partner around the world"),
      body: paragraphs([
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
      ]),
    },
    mission_facts: {
      title: "2005",
      subtitle: t("pg.about.licensed", "Licensed Travel Agency · Headquartered in Barcelona"),
    },
    // 02 / Clients
    clients_intro: {
      subtitle: eyebrowLabel("about.clients"),
      title: t("pg.about.clientsTitle", "Trusted by Colleges, Universities & Global Firms"),
      body: t(
        "pg.about.clientsIntro",
        "Our main clients are architecture firms, architects’ colleges and architecture universities, as well as tourism and event agencies — all looking for thematic architectural trips, not just a tourist trip. Our specialized services in architecture, art and design programs are perfectly adapted to the specific needs of our target clients, providing high added value for every program organized.",
      ),
    },
    clients_badges: {
      title: t("pg.about.partnersBadge", "60+ Global Partners"),
      subtitle: t("pg.about.sinceBadge", "Since 2005"),
    },
    clients_featured: {
      title: t("pg.about.featuredTitle", "Featured Institutional Collaborators"),
      items: FEATURED_PARTNERS.map((p) => ({
        title: p.name,
        subtitle: localName(p.tag),
        body: localName(p.loc),
      })),
    },
    clients_list: {
      items: CLIENT_LIST.map((c) => ({
        title: c.name,
        subtitle: localName(c.location),
        linkUrl: c.category,
      })),
    },
    clients_cta: {
      subtitle: t("pg.about.clientsCtaEyebrow", "Tailor-Made Architectural Programs & Incentives"),
      title: t(
        "pg.about.clientsCtaQuote",
        '"Let us work on your activity or incentive and we will exceed your expectations!"',
      ),
      // The button adds its own arrow.
      body: t("clients.cta").replace(/\s*→\s*$/, ""),
      imageUrl: "/contact",
    },
    logo_marquee: {
      subtitle: t(
        "pg.about.logoCaption",
        "Trusted by architecture schools, firms and institutions worldwide",
      ),
      title: LOGO_MARQUEE.map((name) => localizeCountry(name)).join(" · "),
    },
    // Figures under the marquee: an empty number shows the live figure from
    // Admin → Site settings (Countries visited / Clients per year).
    stats: {
      items: [
        { title: "", body: t("pg.about.statCountries", "Countries visited"), linkUrl: "countries" },
        { title: "", body: t("pg.about.statClients", "Clients per year"), linkUrl: "clients" },
        { title: "2005", body: t("pg.about.statFounded", "Founded in Barcelona") },
      ],
    },
    // 04 / Booking conditions
    booking_intro: {
      subtitle: eyebrowLabel("about.conditions"),
      title: t("about.conditions", "Booking Conditions"),
      body: paragraphs([
        t(
          "pg.about.bookingIntro1",
          "Our tours, events and travel programs are intended mainly for the updating of professional competences of architects, engineers, companies and organizations, as well as for university study trips.",
        ),
        t(
          "pg.about.bookingIntro2",
          "Arquitectura Lúdica S.L. acts as organizer of the full trip, guided tour or event (legal travel agency license GC-002939), with rights to subcontract to travel agencies, tour operators, and suppliers all necessary services (flights, hotels, buses, restaurants, etc.).",
        ).replace(/GC-\d{6}/g, LICENCE_PLACEHOLDER),
        t(
          "pg.about.bookingIntro3",
          "Visits include a complete professional program tailored specifically for architects, allowing you to deduct the trip travel expense. Visits and trips take place with a minimum stipulated number of participants.",
        ),
      ]),
    },
    booking_badge: {
      title: `${t("booking.licenseLabel")}: ${LICENCE_PLACEHOLDER} · Arquitectura Lúdica S.L.`,
    },
    booking_travel_rules: {
      title: t("booking.tabTravel"),
      items: [
        [
          "pg.about.travelRule1",
          "1) Written Offer Approval:",
          "The client approves in writing, via registration form or e-mail, the offer issued by Arquitectura Lúdica S.L. communicated via web page or PDF. The approval of the offer is binding for the client.",
        ],
        [
          "pg.about.travelRule2",
          "2) Circuit Payment:",
          "The customer will have to pay the price of the entire circuit that the client has reserved to Arquitectura Lúdica S.L after it confirms the availability. Upon receipt of this payment, the order is binding for the Tour Operator.",
        ],
        [
          "pg.about.travelRule3",
          "3) Minimum Participants:",
          "If there is not the minimum number of participants required for the trip at the time specified on each trip, it will be canceled and the payment of the reservation made to Lodic Architecture SL will be refunded.",
        ],
        [
          "pg.about.travelRule4",
          "4) Non-Payment Cancellation:",
          "If the client does not make the payments of the offer issued by the Tour Operator, after approval of the offer, the tour operator has the right to cancel the agreement. In such case, Arquitectura Lúdica S.L has the right to charge a cancellation fee.",
        ],
        [
          "pg.about.travelRule6",
          "6) Schedule Adjustments:",
          "The tour operator reserves the right to change schedules according to service availability and weather conditions.",
        ],
        [
          "pg.about.travelRule7",
          "7) Group Size Pricing:",
          "Prices quoted are per person for a group of a specified minimum size.",
        ],
        ["pg.about.travelRule8", "8) VAT Exclusions:", "All prices quoted do not add VAT."],
        [
          "pg.about.travelRule9",
          "9) Subcontractor Revisions:",
          "Arquitectura Lúdica S.L. reserves the right to change prices according to unforeseen subcontractor price changes.",
        ],
        [
          "pg.about.travelRule10",
          "10) Force Majeure:",
          "Date modification rights without liability for force majeure circumstances (e.g. airline staff strikes).",
        ],
        [
          "pg.about.travelRule11",
          "11) Price Revisions & Dates:",
          "Combined trip prices can be revised up to 20 days before departure for exchange rate, transport, tax or fuel variations.",
        ],
      ].map(([key, title, body]) => ({
        title: t(`${key}.title`, title),
        body: t(`${key}.body`, body),
      })),
    },
    booking_travel_penalties: {
      subtitle: t(
        "pg.about.travelPenaltiesTitle",
        "5) Cancellation Policy & Ground Services Penalty Scale (Travel Services)",
      ),
      title: t("booking.noticeText"),
      body: localizeTermText(
        "*Once air tickets are issued, they will generate 100% of the expenses, unless the rate permits changes or full/partial refunds under service provider conditions.",
      ),
      items: [
        penaltyRow("More than 90 days", "15% of the price"),
        penaltyRow("65 to 90 days", "25% of the price"),
        penaltyRow("32 to 64 days", "75% of the price"),
        penaltyRow("15 to 31 days", "85% of the price"),
        penaltyRow("7 to 14 days", "95% of the price"),
        penaltyRow("Less than 7 days", "100% of the price"),
      ],
    },
    booking_tours_rules: {
      title: t("booking.tabTours"),
      items: [
        [
          "pg.about.tourRule1",
          "1) Written Offer Approval:",
          "The client must approve in writing (via e-mail or contract) the offer issued by Artchitectours. Approval of the offer is binding for the client.",
        ],
        [
          "pg.about.tourRule2",
          "2) 50% Deposit:",
          "The customer must pay 50% of the price of the entire circuit contracted in writing as a deposit before the tour, after the tour confirms availability.",
        ],
        [
          "pg.about.tourRule3",
          "3) Second Payment & Surcharges:",
          "The second payment of contracted services must be made no later than 10 days before tour date. Tours on Sundays and holidays carry a 20% surcharge.",
        ],
        [
          "pg.about.tourRule4",
          "4) Non-Payment Rights:",
          "If the client fails to complete payments, Artchitectours reserves the right to cancel the agreement and charge applicable cancellation fees.",
        ],
      ].map(([key, title, body]) => ({
        title: t(`${key}.title`, title),
        body: t(`${key}.body`, body),
      })),
    },
    booking_tours_penalties: {
      subtitle: t(
        "pg.about.toursPenaltiesTitle",
        "5) Cancellation Policy & Penalty Scale (Guided Tours & Getaways)",
      ),
      title: t("booking.toursText"),
      body: t(
        "pg.about.toursPenaltiesNotice",
        "Legal Jurisdiction: Any dispute shall be resolved exclusively at the Barcelona Court of Justice in Spain.",
      ),
      items: [
        penaltyRow("More than 30 days", "No charge (0%)"),
        penaltyRow("15 to 30 days", "50% of the price"),
        penaltyRow("8 to 14 days", "75% of the price"),
        penaltyRow("2 to 7 days", "90% of the price"),
        penaltyRow("Less than 2 days", "100% of the price"),
      ],
    },
    booking_legal: {
      title: t("booking.tabLegal"),
      items: [
        [
          "pg.about.legal1",
          "Package Travel Law Notice",
          "The itineraries are not tourist packages within the meaning of the Combined Travel Law; therefore general terms and conditions for package travel do not apply. This mainly applies to the right of participants to cancel a trip for free or against office expenses. Clauses 5 apply to all cancellations.",
        ],
        [
          "pg.about.legal2",
          "Exclusions & Personal Documentation",
          "Exclusions: Visas, airport taxes, entry/exit taxes, vaccination certificates, parking expenses, extras (coffees, wines, spirits, mineral waters), special dietary regimes, laundry and ironing, optional hotel services.\n\nUser Responsibility: All users (including children) must keep in order their personal, family, visa and sanitary documents (passport or ID). The agency declines responsibility for document compliance issues.",
        ],
        [
          "pg.about.legal3",
          "Recommended Travel Insurance",
          "We strongly recommend that all clients and participants purchase comprehensive travel insurance covering cancellation fees, medical emergencies, and trip interruptions prior to departure.",
        ],
      ].map(([key, title, body]) => ({
        title: t(`${key}.title`, title),
        body: t(`${key}.body`, body),
      })),
    },
    // 05 / CSR
    csr_eyebrow: {
      title: eyebrowLabel("about.csr"),
    },
    csr_intro: {
      title: t("pg.about.csrHeading", "Corporate Social Responsibility"),
      body: t(
        "pg.about.csrIntro",
        "At Artchitectours, we recognize the profound impact of travel and architecture on local communities and the environment. Our commitment to CSR reflects our dedication to ethical and sustainable practices.",
      ),
    },
    csr_unicef: {
      title: "UNICEF · Pymes Amigas",
      subtitle: t("pg.about.unicefTag", "Partner since 2021"),
      body: paragraphs([
        t(
          "pg.about.unicef1",
          "Since 2021, Artchitectours has been part of UNICEF's Pymes Amigas program — an initiative designed for small and medium-sized enterprises, professional associations and other private-sector groups committed to childhood and sustainable development. We contribute an annual donation to UNICEF Spain's \"Multiplica por la Infancia\" scheme, which pools many small collaborations to multiply their impact.",
        ),
        t(
          "pg.about.unicef2",
          "Multiplica entities donate to Escuelas para África (Schools for Africa), an initiative founded in 2004 with the Nelson Mandela Foundation and the Peter Krämer Foundation to build child-friendly schools — safe spaces that pair education with access to water, healthcare, food and sanitation.",
        ),
      ]),
    },
    // Items: title = admin reference, body = image description (alt text).
    csr_unicef_images: {
      subtitle: t(
        "pg.about.unicefCaption",
        "The CEO of Artchitectours, Mr. Jordi Puig, with the Member of the Board of Trustees of UNICEF Spanish Committee, Mrs. Anna Folch.",
      ),
      items: [
        {
          title: "Image 1",
          imageUrl: unicefImg,
          body: t("pg.about.altUnicefField", "UNICEF field program with children"),
        },
        {
          title: "Image 2",
          imageUrl: unicefSeal,
          body: "Formamos parte de Pymes Amigas — UNICEF, 2025",
        },
        {
          title: "Image 3",
          imageUrl: unicefHandshake,
          body: t(
            "pg.about.altUnicefPartnership",
            "Artchitectours and UNICEF Spain sealing the Pymes Amigas partnership",
          ),
        },
        {
          title: "Image 4",
          imageUrl: unicefSigning,
          body: t("pg.about.altUnicefSigning", "Signing the UNICEF Pymes Amigas agreement"),
        },
      ],
    },
    csr_unicef_stats: {
      items: [
        { title: "28.5M", body: t("pg.about.unicefStat1", "Children reached since 2005") },
        {
          title: "13",
          body: t(
            "pg.about.unicefStat2",
            "African countries, with a focus on children with disabilities",
          ),
        },
      ],
    },
    csr_co2: {
      title: t("pg.about.co2Heading", "CO₂ Footprint"),
      subtitle: t("pg.about.co2Tag", "Carbon offsetting"),
      body: t(
        "pg.about.co2Text",
        "Our commitment to the environment is a priority that guides all our actions. Through our partnership with Sustainable Travel International (STI) — an organization that has connected travelers and businesses with verified carbon-offset projects since 2002 — we offset 100% of the CO₂ emissions generated by our trips, investing in audited international projects that protect vulnerable ecosystems and promote renewable energy.",
      ),
    },
    // "LEED" and "BREEAM" are shown in bold wherever they appear.
    csr_co2_more: {
      body: [
        t(
          "pg.about.co2Beyond1",
          "Beyond offsetting, we choose hotels, restaurants and transport providers with responsible practices, favor walkable itineraries and paperless documentation, and build in visits to buildings certified",
        ),
        "LEED",
        t("pg.about.co2BeyondOr", "or"),
        "BREEAM",
        t(
          "pg.about.co2Beyond2",
          "— exploring green architecture and urban regeneration first-hand in cities like Copenhagen, Vienna and Medellín.",
        ),
      ].join(" "),
    },
    // Section title = heading over the project pictures; items: title = admin
    // reference, subtitle = label shown on hover (pictures 3–9), body = alt text.
    csr_co2_images: {
      title: t("pg.about.co2Projects", "Projects we help support"),
      items: [
        {
          title: "Image 1",
          imageUrl: co2Img,
          body: t("pg.about.altForest", "Forest conservation area"),
        },
        {
          title: "Image 2",
          imageUrl: co2Badge,
          body: t("pg.about.altCo2Badge", "CO2 — committed to the environment"),
        },
        ...co2Projects.map(([imageUrl, alt, label], i) => ({
          title: `Image ${i + 3}`,
          imageUrl,
          subtitle: label,
          body: alt,
        })),
      ],
    },
    // Section title / subtitle / body = the three column headings.
    csr_co2_table: {
      title: t("pg.about.co2ColTrip", "Trip"),
      subtitle: t("pg.about.co2ColDays", "Days"),
      body: t("pg.about.co2ColOffset", "CO₂ offset"),
      items: [
        { title: t("pg.about.co2Trip1", "Finland · Alvar Aalto"), subtitle: "8", body: "15.625 t" },
        {
          title: t("pg.about.co2Trip2", "Barcelona · Legacy Architecture"),
          subtitle: "7",
          body: "26.25 t",
        },
        { title: t("pg.about.co2Trip3", "Japan"), subtitle: "15", body: "588 t" },
      ],
    },
    csr_principles: {
      items: [1, 2, 3, 4, 5].map((n) => ({
        title: t(`pg.about.principle${n}.title`, PRINCIPLES_EN[n - 1][0]),
        body: t(`pg.about.principle${n}.body`, PRINCIPLES_EN[n - 1][1]),
      })),
    },
  };
}

const PRINCIPLES_EN: [string, string][] = [
  [
    "Sustainable travel",
    "We prioritize eco-friendly travel options and support local businesses to minimize our carbon footprint.",
  ],
  [
    "Community connection",
    "Our tours are designed to respect local cultures and foster genuine engagement with the communities we visit.",
  ],
  [
    "Education & awareness",
    "We raise awareness about architectural conservation and sustainable design through our travel programs.",
  ],
  [
    "Local partnerships",
    "A portion of our profits is allocated to local organizations focused on conservation, education and community development.",
  ],
  [
    "Employee development",
    "We invest in training our own team, so socially responsible practice runs through every trip we design.",
  ],
];
