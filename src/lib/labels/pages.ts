import type { SiteLanguage } from "@/lib/i18n";

/** Interface labels — trips list, next departures, destinations, services, about, navigation, chatbot, consent (keys pg.*). Translation pass 06/12: the Spanish and
 *  French sites showed these in English. The English values are the texts the
 *  site showed before, unchanged. Looked up by t() in lib/i18n.ts.
 *
 *  Not here (content, edited in Admin → Content per language): CMS sections of
 *  the About / Services pages, the main menu, reviews. The legal note body is
 *  not translated (it needs an approved legal translation). */
export const PAGE_LABELS: Record<SiteLanguage, Record<string, string>> = {
  en: {
    "pg.site.title": "Architecture Trips Guided by Architects | Artchitectours",
    "pg.site.description":
      "Architecture trips curated and guided by architects: scheduled group departures and tailor-made itineraries to the world's key buildings, studios and cities.",
    "pg.notFound.metaTitle": "Page not found | Artchitectours",
    "pg.notFound.title": "Page not found",
    "pg.notFound.text": "The page you're looking for doesn't exist or has been moved.",
    "pg.notFound.goHome": "Go home",
    "pg.error.title": "This page didn't load",
    "pg.error.text": "Something went wrong on our end. You can try refreshing or head back home.",
    "pg.error.retry": "Try again",
    "pg.a11y.primaryNav": "Primary",
    "pg.a11y.primaryNavMobile": "Primary mobile",
    "pg.a11y.expandNav": "Expand navigation",
    "pg.a11y.collapseNav": "Collapse navigation",
    "pg.a11y.breadcrumb": "Breadcrumb",
    "pg.a11y.goBack": "Go back",
    "pg.a11y.goBackPrevious": "Go back to previous page",
    "pg.a11y.goBackTo": "Go back: {label}",
    "pg.a11y.homeLink": "Artchitectours Home",
    "pg.a11y.emailSpoken": "{label}: {user} at {domain} dot {tld}",
    "pg.nav.trips": "TRIPS ·",
    "pg.nav.nextDepartures": "Next Departures",
    "pg.nav.destinations": "Destinations",
    "pg.nav.makeYourOwnTrip": "Make Your Own Trip",
    "pg.nav.club": "CLUB ·",
    "pg.nav.clubHome": "Architecture Trips CLUB",
    "pg.nav.privileges": "Member Privileges",
    "pg.nav.services": "TRAVEL SERVICES ·",
    "pg.nav.groupTrips": "Group Trips",
    "pg.nav.customItineraries": "Custom Itineraries",
    "pg.nav.corporate": "Corporate Journeys",
    "pg.nav.about": "ABOUT US ·",
    "pg.nav.contact": "CONTACT ·",
    "pg.nav.newsletter": "Subscribe Newsletter",
    "pg.footer.copyright": "© Artchitectours, All rights reserved",
    "pg.footer.phoneSpain": "Spain / Intl",
    "pg.footer.phoneBarcelona": "Barcelona Direct",
    "pg.consent.title": "Analytics cookies",
    "pg.consent.text":
      "We would like to measure how the site is used (pages visited, enquiries sent) with Google Analytics. No advertising cookies are set. You can change your choice at any time.",
    "pg.consent.privacy": "Privacy information",
    "pg.consent.accept": "Accept analytics",
    "pg.consent.decline": "Decline",
    "pg.trips.metaTitle": "Architecture Trips Worldwide Guided by Architects",
    "pg.trips.metaDescription":
      "All Artchitectours architecture trips: scheduled group departures and proposed itineraries in Europe, the Americas, Asia and the Middle East, curated and guided by architects.",
    "pg.trips.heading": "Architecture trips",
    "pg.trips.inRegion.europe": "Europe",
    "pg.trips.inRegion.mediterranean": "Mediterranean Europe",
    "pg.trips.inRegion.america": "the Americas",
    "pg.trips.inRegion.asia": "Asia & Oceania",
    "pg.trips.inRegion.africa": "Africa & the Middle East",
    "pg.trips.filters": "Filters",
    "pg.trips.order": "Order",
    "pg.trips.orderDefault": "Default Order",
    "pg.trips.orderNameAsc": "Name (A-Z)",
    "pg.trips.orderNameDesc": "Name (Z-A)",
    "pg.trips.orderPriceAsc": "Price (Low to High)",
    "pg.trips.orderPriceDesc": "Price (High to Low)",
    "pg.trips.tripType": "Trip Type",
    "pg.trips.allTypes": "All Types",
    "pg.trips.continent": "Continent",
    "pg.trips.allContinents": "All Continents",
    "pg.trips.continentEurope": "Europe",
    "pg.trips.continentAmerica": "America",
    "pg.trips.continentAsia": "Asia & Oceania",
    "pg.trips.continentAfrica": "Africa & Middle East",
    "pg.trips.date": "Date",
    "pg.trips.allDates": "All Dates",
    "pg.trips.spring": "Spring",
    "pg.trips.summer": "Summer",
    "pg.trips.autumn": "Autumn",
    "pg.trips.winter": "Winter",
    "pg.trips.showing": "Showing {n} matching trips",
    "pg.trips.clearFilters": "Clear Filters",
    "pg.trips.noResults": "No trips found matching your selected filters",
    "pg.trips.viewAllDestinations": "View all destinations",
    "pg.region.european-architecture": "European Architecture",
    "pg.region.mediterranean-european-architecture": "Mediterranean-European Architecture",
    "pg.region.america": "America",
    "pg.region.asia-and-oceania": "Asia and Oceania",
    "pg.region.africa-and-middle-east": "Africa and Middle East",
    "pg.region.other": "Other",
    "pg.nextDep.metaTitle": "Next Departures: Scheduled Architecture Trips",
    "pg.nextDep.metaDescription":
      "Upcoming scheduled architecture trips with confirmed departure dates, guided by architects. Choose a departure and reserve your place.",
    "pg.nextDep.heading": "Next departures",
    "pg.nextDep.marquee":
      "NEXT DEPARTURES · NEXT DEPARTURES · NEXT DEPARTURES · NEXT DEPARTURES · NEXT DEPARTURES",
    "pg.nextDep.intro":
      "Scheduled architecture trips with confirmed departure dates, guided by architects. For other dates or a private group,",
    "pg.nextDep.contactUs": "contact us",
    "pg.nextDep.code": "CODE:",
    "pg.dest.metaTitle": "Architecture Trip Destinations by Region",
    "pg.dest.metaDescription":
      "Architecture trips by region, curated and guided by architects: Europe, the Mediterranean, the Americas, Asia and Oceania, Africa and the Middle East.",
    "pg.dest.listName": "Architecture trip regions",
    "pg.dest.marquee": "DESTINATIONS · DESTINATIONS · DESTINATIONS · DESTINATIONS · DESTINATIONS",
    "pg.dest.heading": "Architecture trips by region",
    "pg.dest.intro":
      "Architecture doesn't sit still. Pick a region below to jump straight into the departures, landmarks and studios curated there.",
    "pg.dest.viewTrips": "View trips",
    "pg.dest.summary": "{trips} trips across {regions} regions",
    "pg.dest.browseAll": "Browse full list →",
    "pg.regionPage.european-architecture.h1": "European architecture trips",
    "pg.regionPage.european-architecture.title": "European Architecture Trips Guided by Architects",
    "pg.regionPage.european-architecture.intro":
      "Architecture trips through Central and Northern Europe, designed and guided by architects: masters of modernism, contemporary practices and the cities that shaped them.",
    "pg.regionPage.mediterranean-european-architecture.h1": "Mediterranean architecture trips",
    "pg.regionPage.mediterranean-european-architecture.title":
      "Mediterranean Architecture Trips Guided by Architects",
    "pg.regionPage.mediterranean-european-architecture.intro":
      "Architecture trips around the Mediterranean and Southern Europe, designed and guided by architects: historic centres, modernism and contemporary landmarks.",
    "pg.regionPage.america.h1": "Architecture trips in the Americas",
    "pg.regionPage.america.title": "Architecture Trips in the Americas Guided by Architects",
    "pg.regionPage.america.intro":
      "Architecture trips across North, Central and South America, designed and guided by architects: from skyscraper cities to Latin American modernism.",
    "pg.regionPage.asia-and-oceania.h1": "Architecture trips in Asia and Oceania",
    "pg.regionPage.asia-and-oceania.title":
      "Architecture Trips in Asia and Oceania Guided by Architects",
    "pg.regionPage.asia-and-oceania.intro":
      "Architecture trips in Asia and Oceania, designed and guided by architects: traditional building cultures alongside contemporary architecture.",
    "pg.regionPage.africa-and-middle-east.h1": "Architecture trips in Africa and the Middle East",
    "pg.regionPage.africa-and-middle-east.title":
      "Architecture Trips in Africa and the Middle East",
    "pg.regionPage.africa-and-middle-east.intro":
      "Architecture trips in Africa and the Middle East, designed and guided by architects: historic medinas, new cities and contemporary landmarks.",
    "pg.regionPage.other.h1": "Architecture trips: {name}",
    "pg.regionPage.other.title": "{name} Architecture Trips",
    "pg.regionPage.other.intro": "Architecture trips in {name}, designed and guided by architects.",
    "pg.regionPage.metaCount": "{n} trips.",
    "pg.regionPage.notFound": "Destination not found",
    "pg.regionPage.seeAll": "See all destinations",
    "pg.regionPage.marquee": "{region} · ARCHITECTURE TRIPS · CURATED BY ARCHITECTS",
    "pg.regionPage.tripsLabel": "Trips: {region}",
    "pg.regionPage.otherRegions": "Other regions",
    "pg.regionPage.browseAll": "Browse all trips",
    "pg.landing.tripsLabel": "Trips: {place}",
    "pg.landing.tripsHeading": "Architecture trips in {place}",
    "pg.landing.noTrips":
      "No trips are scheduled here at the moment. Browse all our trips or ask us for a tailor-made itinerary.",
    "pg.landing.cities": "Cities",
    "pg.landing.nearby": "Nearby destinations",
    "pg.landing.upcoming": "Upcoming departures",
    "pg.landing.placesLeft": "{n} places left",
    "pg.landing.testimonials": "What travellers say",
    "pg.landing.faq": "Frequently asked questions",
    "pg.landing.ctaTitle": "Plan your architecture trip",
    "pg.landing.ctaLabel": "Make your own trip",
    "pg.landing.video": "Video",
    "pg.landing.more": "More",
    "pg.landing.previewBanner": "Preview — this version is not public and is not indexed",
    "pg.services.metaTitle": "Architecture Travel Services for Groups and Companies",
    "pg.services.metaDescription":
      "Architecture travel services: student trips for universities, custom itineraries for professional groups and corporate journeys, designed by architects.",
    "pg.services.crumb": "Travel services",
    "pg.services.group.metaTitle": "Architecture Student Trips for University Groups",
    "pg.services.group.metaDescription":
      "Educational architecture trips for students, planned with universities and teachers: academic credits, budget accommodation, visits and meetings with local architects.",
    "pg.services.group.crumb": "Student trips",
    "pg.services.custom.metaTitle": "Tailor-Made Architecture Trips and Custom Itineraries",
    "pg.services.custom.metaDescription":
      "Tailor-made architecture trips for groups and individuals: itinerary design, documentation, meetings with architects and full travel logistics.",
    "pg.services.custom.crumb": "Custom itineraries",
    "pg.services.corporate.metaTitle": "Corporate Architecture Journeys and Professional Seminars",
    "pg.services.corporate.metaDescription":
      "Architecture trips for companies and professional groups: seminars, client relations and team journeys built around architecture and design.",
    "pg.services.corporate.crumb": "Corporate journeys",
    "pg.services.group.tag": "Educational",
    "pg.services.group.t": "Student Trips for Groups",
    "pg.services.group.subtitle": "University & Academic Architecture Travel",
    "pg.services.group.body":
      "Educational trips designed for students in collaboration with the most prestigious universities of architecture — combining academic rigor with budget-friendly travel logistics, youth hostels, and valid university credit agreements.",
    "pg.services.group.detail1":
      "Agreements with universities for travel programs valid as university academic credits",
    "pg.services.group.detail2":
      "Planned side by side with the group's teacher in charge for a perfect planning of the trip",
    "pg.services.group.detail3":
      "Youth hostels or pensions used for accommodation, and coach travel to optimize student budgets",
    "pg.services.group.detail4":
      "Free to follow our proposed route or establish your own custom itinerary under expert guidance",
    "pg.services.group.detail5":
      "Organization of presentations, seminars, and meetings with local architects and designers",
    "pg.services.group.detail6":
      "Integral logistics management including transport, accommodation, support, visas, and museum tickets",
    "pg.services.group.enquireLabel": "Plan Student Tour",
    "pg.services.custom.tag": "Thematic",
    "pg.services.custom.t": "Custom Itineraries",
    "pg.services.custom.subtitle": "Professional Seminars, Workshops & Association Travel",
    "pg.services.custom.body":
      "We organize your architecture trip, tour, activities, seminars and events for professionals, architects' associations, and design organizations — with bespoke itineraries crafted to your exact specifications.",
    "pg.services.custom.detail1":
      "Travel and guided tours designed and directed to professionals, in collaboration with architect’s associations and private companies",
    "pg.services.custom.detail2":
      "The routes and trips are configured as seminars-workshops for the training of professionals",
    "pg.services.custom.detail3":
      "The high adaptation level of the proposals made by local architects makes successful our study trips for professionals",
    "pg.services.custom.detail4":
      "A well planned architecture trip can be part of the marketing strategy of a company both public and private",
    "pg.services.custom.detail5":
      "Architects and town planners update their work systems through seminars and meetings with other experts",
    "pg.services.custom.detail6":
      "We prepare your architecture trip for your group according their interests; our itineraries are tailor made for each client",
    "pg.services.custom.enquireLabel": "Request Custom Quote",
    "pg.services.corporate.tag": "Professional",
    "pg.services.corporate.t": "Corporate Journeys",
    "pg.services.corporate.subtitle": "Executive Events, Networking & Tailor-Made Travel",
    "pg.services.corporate.body":
      "In Artchitectours we have extensive experience organizing tailor-made trips and activities for corporate groups and individuals; always focused on architecture, art, and executive networking at a reasonable cost.",
    "pg.services.corporate.detail1":
      "Advice on the best itinerary according to the purpose of the trip or guided tour",
    "pg.services.corporate.detail2": "Research and documentation of the sites and cities to visit",
    "pg.services.corporate.detail3":
      "Reservation of rooms and organization of presentations and seminars",
    "pg.services.corporate.detail4":
      "Contacts at destination with renowned architects and designers",
    "pg.services.corporate.detail5":
      "Integral management of the logistics of the trip (Transportation, accommodation, support, visas, etc …)",
    "pg.services.corporate.detail6": "Purchase tickets at museums, concerts and exhibitions",
    "pg.services.corporate.enquireLabel": "Enquire for Corporate",
    "pg.services.handle.itinerary":
      "Itinerary advice tailored to the purpose of your trip or guided tour",
    "pg.services.handle.rooms": "Room reservations and organization of presentations and seminars",
    "pg.services.handle.contacts": "Contacts at destination with renowned architects and designers",
    "pg.services.handle.research": "Research and documentation of the sites and cities to visit",
    "pg.services.handle.logistics":
      "Full logistics management — transportation, accommodation, support, visas and more",
    "pg.services.handle.tickets": "Ticket purchasing for museums and exhibitions",
    "pg.services.group.narrative1":
      "Travel and end-of-course activities, inter-university collaboration, end-of-course for Technical Architecture Schools, Universities, and Postgraduate Courses.",
    "pg.services.group.narrative2":
      "Student trips in collaboration with the most prestigious universities of architecture.",
    "pg.services.group.narrative3":
      "Travel where to learn and have fun, thanks to the routes and the organization of a young and dynamic staff that is able to make the trip more pleasant in all aspects. The proposed itineraries are like the professionals, but with a lower expenditure on hotels, travel and diets.",
    "pg.services.group.narrative4":
      "Proposals to achieve the highest level of student achievement; The choice of youth hostels or pensions for accommodation, flying at Low Cost or avoiding the plane if not necessary, using the coach whenever possible.",
    "pg.services.group.callout1.title": "Academic Credits",
    "pg.services.group.callout1.body":
      "We have agreements with universities for these student trips valid as university academic credits.",
    "pg.services.group.callout2.title": "Teacher Collaboration",
    "pg.services.group.callout2.body":
      "We work side by side with the teacher in charge of the group for perfect planning and syllabus integration.",
    "pg.services.custom.narrative1":
      "Travel and guided tours designed and directed to professionals, in collaboration with architect’s associations and private companies.",
    "pg.services.custom.narrative2":
      "The routes and trips are configured as seminars-workshops for the training of architects and urban planners.",
    "pg.services.custom.narrative3":
      "The high adaptation level of the proposals made by local architects, with the utmost care for all logistical issues, guarantees the success of our professional study trips.",
    "pg.services.custom.callout1.title": "Marketing & Client Relations",
    "pg.services.custom.callout1.body":
      "A well planned architecture trip solidifies client relationships, introducing company values through shared architectural discovery.",
    "pg.services.custom.callout2.title": "Professional Seminars",
    "pg.services.custom.callout2.body":
      "Architects update their work systems through targeted seminars, expert roundtables, and project site visits.",
    "pg.services.corporate.narrative1":
      "In Artchitectours we have extensive experience in organizing tailor made trips and activities for corporate groups and institutions.",
    "pg.services.corporate.narrative2":
      "We provide a wide variety of architectural travel services, always prioritizing uncompromising quality at a reasonable cost.",
    "pg.services.corporate.narrative3":
      "Our clients include leading universities, professional architectural associations, corporate design firms, and private organizations.",
    "pg.services.corporate.collective1.title": "Groups of Students",
    "pg.services.corporate.collective1.body":
      "Trips, activities, seminars and events for Technical Architecture Schools, Universities, and Postgraduate Courses.",
    "pg.services.corporate.collective2.title": "Professional Groups",
    "pg.services.corporate.collective2.body":
      "Travel, activities, seminars and events aimed at professionals, schools and companies in the construction or design sector.",
    "pg.services.corporate.collective3.title": "Corporate & Individuals",
    "pg.services.corporate.collective3.body":
      "Bespoke travel, activities, seminars and events for professionals, architecture lovers, and corporate clients.",
    "pg.services.ctaEyebrow": "Need a Customized Proposal?",
    "pg.services.ctaTitle": "Tailor-Made Architectural Travel",
    "pg.services.ctaBody":
      "Our team collaborates directly with university heads, teachers, and corporate leaders to design bespoke itineraries.",
    "pg.services.academicAdvantage": "Academic Advantage {n}",
    "pg.services.professionalFocus": "Professional Focus {n}",
    "pg.services.collective": "Collective {n}",
    "pg.services.exploreCollective": "Explore {title} →",
    "pg.services.weTakeCare": "We Take Care Of:",
    "pg.services.tailorMadeScope": "Tailor-Made Scope:",
    "pg.services.targetCollectives": "Target Collectives & Organizations:",
    "pg.services.executiveScope": "Executive Scope & Services:",
    "pg.services.eyebrow": "Architecture Travel Services",
    "pg.services.heading": "Specialized Travel Solutions",
    "pg.services.intro":
      "Choose a specialized service below to explore customized itineraries, academic agreements, and professional seminars.",
    "pg.services.serviceNumber": "Service {n}",
    "pg.services.explore": "Explore Service",
    "pg.services.handleEyebrow": "Full Scope Management",
    "pg.services.handleHeading": "End-to-End Architectural Logistics",
    "pg.about.metaTitle": "About Artchitectours: Architecture Travel Curated by Architects",
    "pg.about.metaDescription":
      "Artchitectours designs architecture trips, tours and events with a network of local architects, from its headquarters in Barcelona. Mission, network, reviews and CSR.",
    "pg.about.crumb": "About",
    "pg.about.missionHeading": "Your travel & event partner around the world",
    "pg.about.mission1":
      "Artchitectours is a travel, tours and events agency specialised in architecture and urban planning. We began in 2005 doing guided visits with architects in Barcelona, and since then our vocation has been to expand ourselves, covering new countries and cities all over the world.",
    "pg.about.mission2":
      "Our team, formed by local collaborator architects around the world, works to spread architecture, urbanism and design through their passion and knowledge. Our headquarters are in Barcelona, where our architects' team designs and prepares your tailor-made journey or event.",
    "pg.about.mission3":
      "We work with architecture firms, colleges and universities, and tourism and event agencies worldwide — building thematic trips around architecture, art and design.",
    "pg.about.mission4":
      "Every itinerary is designed and vetted by a practicing architect, not a generic tour operator — from the first site visit to the final published program, the goal is always the same: get closer to the buildings, the people who made them, and the cities that grew around them.",
    "pg.about.mission5":
      "Today that means a standing network of local collaborators on the ground across Europe, the Americas and beyond, so every trip we run — however far from Barcelona — still opens the doors a purely commercial tour never could.",
    "pg.about.licensed": "Licensed Travel Agency · Headquartered in Barcelona",
    "pg.about.logoCaption": "Trusted by architecture schools, firms and institutions worldwide",
    "pg.about.statCountries": "Countries visited",
    "pg.about.statClients": "Clients per year",
    "pg.about.statFounded": "Founded in Barcelona",
    "pg.about.csrHeading": "Corporate Social Responsibility",
    "pg.about.csrIntro":
      "At Artchitectours, we recognize the profound impact of travel and architecture on local communities and the environment. Our commitment to CSR reflects our dedication to ethical and sustainable practices.",
    "pg.about.unicefTag": "Partner since 2021",
    "pg.about.unicef1":
      "Since 2021, Artchitectours has been part of UNICEF's Pymes Amigas program — an initiative designed for small and medium-sized enterprises, professional associations and other private-sector groups committed to childhood and sustainable development. We contribute an annual donation to UNICEF Spain's \"Multiplica por la Infancia\" scheme, which pools many small collaborations to multiply their impact.",
    "pg.about.unicef2":
      "Multiplica entities donate to Escuelas para África (Schools for Africa), an initiative founded in 2004 with the Nelson Mandela Foundation and the Peter Krämer Foundation to build child-friendly schools — safe spaces that pair education with access to water, healthcare, food and sanitation.",
    "pg.about.unicefStat1": "Children reached since 2005",
    "pg.about.unicefStat2": "African countries, with a focus on children with disabilities",
    "pg.about.altUnicefField": "UNICEF field program with children",
    "pg.about.altUnicefPartnership":
      "Artchitectours and UNICEF Spain sealing the Pymes Amigas partnership",
    "pg.about.altUnicefSigning": "Signing the UNICEF Pymes Amigas agreement",
    "pg.about.unicefCaption":
      "The CEO of Artchitectours, Mr. Jordi Puig, with the Member of the Board of Trustees of UNICEF Spanish Committee, Mrs. Anna Folch.",
    "pg.about.co2Heading": "CO₂ Footprint",
    "pg.about.co2Tag": "Carbon offsetting",
    "pg.about.co2Text":
      "Our commitment to the environment is a priority that guides all our actions. Through our partnership with Sustainable Travel International (STI) — an organization that has connected travelers and businesses with verified carbon-offset projects since 2002 — we offset 100% of the CO₂ emissions generated by our trips, investing in audited international projects that protect vulnerable ecosystems and promote renewable energy.",
    "pg.about.co2Trip1": "Finland · Alvar Aalto",
    "pg.about.co2Trip2": "Barcelona · Legacy Architecture",
    "pg.about.co2Trip3": "Japan",
    "pg.about.altForest": "Forest conservation area",
    "pg.about.altCo2Badge": "CO2 — committed to the environment",
    "pg.about.co2ColTrip": "Trip",
    "pg.about.co2ColDays": "Days",
    "pg.about.co2ColOffset": "CO₂ offset",
    "pg.about.co2Beyond1":
      "Beyond offsetting, we choose hotels, restaurants and transport providers with responsible practices, favor walkable itineraries and paperless documentation, and build in visits to buildings certified",
    "pg.about.co2BeyondOr": "or",
    "pg.about.co2Beyond2":
      "— exploring green architecture and urban regeneration first-hand in cities like Copenhagen, Vienna and Medellín.",
    "pg.about.co2Projects": "Projects we help support",
    "pg.about.project1.alt": "Green architecture in Copenhagen",
    "pg.about.project1.label": "Copenhagen",
    "pg.about.project2.alt": "Amazon river community conservation",
    "pg.about.project2.label": "Amazon",
    "pg.about.project3.alt": "Wind farm renewable energy",
    "pg.about.project3.label": "Wind farm",
    "pg.about.project4.alt": "Macaw habitat conservation",
    "pg.about.project4.label": "Macaws",
    "pg.about.project5.alt": "Sustainable coffee growing",
    "pg.about.project5.label": "Coffee",
    "pg.about.project6.alt": "Gorilla habitat conservation",
    "pg.about.project6.label": "Gorillas",
    "pg.about.project7.alt": "Lakeside habitat conservation",
    "pg.about.project7.label": "Wetlands",
    "pg.about.principle1.title": "Sustainable travel",
    "pg.about.principle1.body":
      "We prioritize eco-friendly travel options and support local businesses to minimize our carbon footprint.",
    "pg.about.principle2.title": "Community connection",
    "pg.about.principle2.body":
      "Our tours are designed to respect local cultures and foster genuine engagement with the communities we visit.",
    "pg.about.principle3.title": "Education & awareness",
    "pg.about.principle3.body":
      "We raise awareness about architectural conservation and sustainable design through our travel programs.",
    "pg.about.principle4.title": "Local partnerships",
    "pg.about.principle4.body":
      "A portion of our profits is allocated to local organizations focused on conservation, education and community development.",
    "pg.about.principle5.title": "Employee development",
    "pg.about.principle5.body":
      "We invest in training our own team, so socially responsible practice runs through every trip we design.",
    "pg.about.clientsTitle": "Trusted by Colleges, Universities & Global Firms",
    "pg.about.clientsIntro":
      "Our main clients are architecture firms, architects’ colleges and architecture universities, as well as tourism and event agencies — all looking for thematic architectural trips, not just a tourist trip. Our specialized services in architecture, art and design programs are perfectly adapted to the specific needs of our target clients, providing high added value for every program organized.",
    "pg.about.featuredTitle": "Featured Institutional Collaborators",
    "pg.about.clientsCtaEyebrow": "Tailor-Made Architectural Programs & Incentives",
    "pg.about.clientsCtaQuote":
      '"Let us work on your activity or incentive and we will exceed your expectations!"',
    "pg.about.partnersBadge": "60+ Global Partners",
    "pg.about.sinceBadge": "Since 2005",
    "pg.about.bookingIntro1":
      "Our tours, events and travel programs are intended mainly for the updating of professional competences of architects, engineers, companies and organizations, as well as for university study trips.",
    "pg.about.bookingIntro2":
      "Arquitectura Lúdica S.L. acts as organizer of the full trip, guided tour or event (legal travel agency license GC-002939), with rights to subcontract to travel agencies, tour operators, and suppliers all necessary services (flights, hotels, buses, restaurants, etc.).",
    "pg.about.bookingIntro3":
      "Visits include a complete professional program tailored specifically for architects, allowing you to deduct the trip travel expense. Visits and trips take place with a minimum stipulated number of participants.",
    "pg.about.travelRule1.title": "1) Written Offer Approval:",
    "pg.about.travelRule1.body":
      "The client approves in writing, via registration form or e-mail, the offer issued by Arquitectura Lúdica S.L. communicated via web page or PDF. The approval of the offer is binding for the client.",
    "pg.about.travelRule2.title": "2) Circuit Payment:",
    "pg.about.travelRule2.body":
      "The customer will have to pay the price of the entire circuit that the client has reserved to Arquitectura Lúdica S.L after it confirms the availability. Upon receipt of this payment, the order is binding for the Tour Operator.",
    "pg.about.travelRule3.title": "3) Minimum Participants:",
    "pg.about.travelRule3.body":
      "If there is not the minimum number of participants required for the trip at the time specified on each trip, it will be canceled and the payment of the reservation made to Lodic Architecture SL will be refunded.",
    "pg.about.travelRule4.title": "4) Non-Payment Cancellation:",
    "pg.about.travelRule4.body":
      "If the client does not make the payments of the offer issued by the Tour Operator, after approval of the offer, the tour operator has the right to cancel the agreement. In such case, Arquitectura Lúdica S.L has the right to charge a cancellation fee.",
    "pg.about.travelRule6.title": "6) Schedule Adjustments:",
    "pg.about.travelRule6.body":
      "The tour operator reserves the right to change schedules according to service availability and weather conditions.",
    "pg.about.travelRule7.title": "7) Group Size Pricing:",
    "pg.about.travelRule7.body":
      "Prices quoted are per person for a group of a specified minimum size.",
    "pg.about.travelRule8.title": "8) VAT Exclusions:",
    "pg.about.travelRule8.body": "All prices quoted do not add VAT.",
    "pg.about.travelRule9.title": "9) Subcontractor Revisions:",
    "pg.about.travelRule9.body":
      "Arquitectura Lúdica S.L. reserves the right to change prices according to unforeseen subcontractor price changes.",
    "pg.about.travelRule10.title": "10) Force Majeure:",
    "pg.about.travelRule10.body":
      "Date modification rights without liability for force majeure circumstances (e.g. airline staff strikes).",
    "pg.about.travelRule11.title": "11) Price Revisions & Dates:",
    "pg.about.travelRule11.body":
      "Combined trip prices can be revised up to 20 days before departure for exchange rate, transport, tax or fuel variations.",
    "pg.about.travelPenaltiesTitle":
      "5) Cancellation Policy & Ground Services Penalty Scale (Travel Services)",
    "pg.about.tourRule1.title": "1) Written Offer Approval:",
    "pg.about.tourRule1.body":
      "The client must approve in writing (via e-mail or contract) the offer issued by Artchitectours. Approval of the offer is binding for the client.",
    "pg.about.tourRule2.title": "2) 50% Deposit:",
    "pg.about.tourRule2.body":
      "The customer must pay 50% of the price of the entire circuit contracted in writing as a deposit before the tour, after the tour confirms availability.",
    "pg.about.tourRule3.title": "3) Second Payment & Surcharges:",
    "pg.about.tourRule3.body":
      "The second payment of contracted services must be made no later than 10 days before tour date. Tours on Sundays and holidays carry a 20% surcharge.",
    "pg.about.tourRule4.title": "4) Non-Payment Rights:",
    "pg.about.tourRule4.body":
      "If the client fails to complete payments, Artchitectours reserves the right to cancel the agreement and charge applicable cancellation fees.",
    "pg.about.toursPenaltiesTitle":
      "5) Cancellation Policy & Penalty Scale (Guided Tours & Getaways)",
    "pg.about.toursPenaltiesNotice":
      "Legal Jurisdiction: Any dispute shall be resolved exclusively at the Barcelona Court of Justice in Spain.",
    "pg.about.legal1.title": "Package Travel Law Notice",
    "pg.about.legal1.body":
      "The itineraries are not tourist packages within the meaning of the Combined Travel Law; therefore general terms and conditions for package travel do not apply. This mainly applies to the right of participants to cancel a trip for free or against office expenses. Clauses 5 apply to all cancellations.",
    "pg.about.legal2.title": "Exclusions & Personal Documentation",
    "pg.about.legal2.body":
      "Exclusions: Visas, airport taxes, entry/exit taxes, vaccination certificates, parking expenses, extras (coffees, wines, spirits, mineral waters), special dietary regimes, laundry and ironing, optional hotel services.\n\nUser Responsibility: All users (including children) must keep in order their personal, family, visa and sanitary documents (passport or ID). The agency declines responsibility for document compliance issues.",
    "pg.about.legal3.title": "Recommended Travel Insurance",
    "pg.about.legal3.body":
      "We strongly recommend that all clients and participants purchase comprehensive travel insurance covering cancellation fees, medical emergencies, and trip interruptions prior to departure.",
    "pg.cmsPage.notFound": "Page Not Found",
    "pg.cmsPage.notFoundText": "This page could not be found or is no longer published.",
    "pg.cmsPage.returnHome": "Return to Home",
    "pg.cmsPage.eyebrow": "Artchitectours · Special Pages",
    "pg.cmsPage.heroAlt": "Hero banner",
    "pg.cmsPage.contentAlt": "Content visual",
    "pg.cmsPage.highlightAlt": "Highlight",
    "pg.cmsPage.explore": "Explore",
    "pg.legal.metaTitle": "Legal Note",
    "pg.legal.metaDescription":
      "Legal notice, terms of use, intellectual property, and data protection privacy information for Artchitectours Travel.",
    "pg.legal.eyebrow": "Official Information & Legal Terms",
    "pg.legal.heading": "Legal Note",
    "pg.legal.backHome": "Back to Home",
    "pg.legal.contact": "Contact Support",
    "pg.chat.title": "Trip Assistant",
    "pg.chat.subtitle": "Official Artchitectours Travel Advisor",
    "pg.chat.open": "Open trip assistant",
    "pg.chat.close": "Close",
    "pg.chat.send": "Send",
    "pg.chat.verified": "Verified Lead",
    "pg.chat.editDetails": "Edit contact details",
    "pg.chat.edit": "Edit",
    "pg.chat.placeholderName": "Please enter your full name…",
    "pg.chat.placeholderEmail": "Please enter your email (e.g. alex@example.com)…",
    "pg.chat.placeholderAsk": "Ask about trips, custom tours, flights…",
    "pg.chat.welcomeNew":
      "Welcome to Artchitectours!\nI'm your architectural travel assistant.\n\nBefore we begin exploring trips and destinations, could you please tell me your full name?",
    "pg.chat.welcomeBack":
      "Welcome back, {name}!\nI'm your Artchitectours travel advisor. How can I help you today? You can ask about our scheduled tours, custom Make Your Own Trips, flight arrangements, or let me recommend a trip for you!",
    "pg.chat.niceToMeet":
      "Nice to meet you, {name}!\n\nPlease provide your email address (and optionally your phone number) so our team can follow up with your travel options and itinerary quotes:",
    "pg.chat.invalidEmail":
      "Please provide a valid email address (e.g. name@example.com) so our architectural travel advisors can reach you.",
    "pg.chat.allSet":
      "Thank you, {name}! You're all set.\n\nHow can I help you today? You can ask about our scheduled tours, custom Make Your Own Trips (like Southern France or Lyon & Basel), flight arrangements, or let me recommend a trip matching your interests!",
    "pg.chat.allSetArchitecture":
      "Thank you, {name}! You're all set.\n\nHow can I help you today? You can ask about our scheduled architecture tours, custom Make Your Own Trips, flight arrangements, or let me recommend a trip matching your interests!",
    "pg.chat.enterName": "Please enter your name to begin:",
    "pg.chat.error": "Something went wrong reading the trip data. Please try again.",
    "pg.chat.traveler": "Traveler",
    "pg.chat.askMe":
      "Ask me about destinations, dates, custom trips, flight assistance, or how to book.",
    "pg.chat.tripInquiry": "Architectural Trip Inquiry",
    "pg.chat.viewItinerary": "View {name} Itinerary",
    "pg.chat.bookTrip": "Book {name}",
    "pg.chat.openBuilder": "Open {name} Builder",
    "pg.chat.exploreScheduled": "Explore All Scheduled Tours",
    "pg.chat.builder": "Make Your Own Trip Builder",
    "pg.chat.leadIntro":
      "Excellent choice, {firstName}!\n\nI have created a priority travel lead for **{destination}** with your contact information:\n• Name: {name}\n• Email: {email}",
    "pg.chat.leadPhone": "\n• Phone: {phone}",
    "pg.chat.leadOutro":
      "\n\nOur architectural travel advisors in Barcelona will review your request and contact you within 24–48 hours with itinerary details and pricing.\n\nIn the meantime, you can explore the trip or continue asking questions:",
    "pg.chat.motSouthernFrance": "Southern France — Marseille to Firminy",
    "pg.chat.motLyonBasel": "Lyon & Basel — Le Corbusier and the Rhine",
    "pg.chat.southernFrance":
      "**Southern France — Marseille to Firminy** (Make Your Own Trip)\n\n• Highlights: Le Corbusier's Cité Radieuse in Marseille, the Firminy-Vert complex, and the iconic Notre Dame du Haut in Ronchamp.\n• Duration: Flexible (4+ days)\n• Starting Price: From €1,490 per person\n• Inclusions: 4-star boutique design hotels, private transfers, expert architectural guide, and museum entrances.\n\nYou can select your custom departure dates, choose room arrangements, and package flights:",
    "pg.chat.customizeSouthernFrance": "Customize Southern France Trip",
    "pg.chat.bookSouthernFrance": "Book Southern France Now",
    "pg.chat.advisorRoute": "Connect with Advisor for this Route",
    "pg.chat.lyonBasel":
      "**Lyon & Basel — Le Corbusier and the Rhine** (Make Your Own Trip)\n\n• Highlights: Sainte Marie de La Tourette Dominican convent, Lyon's Confluence district by Coop Himmelb(l)au, Basel's Vitra Design Museum & Campus by Herzog & de Meuron, Zaha Hadid, and Frank Gehry.\n• Duration: Flexible (5+ days)\n• Starting Price: From €1,850 per person\n• Inclusions: Curated design hotels, private transport along the Rhine corridor, and private architectural guides.\n\nYou can customize your itinerary, add extra nights, and arrange flights:",
    "pg.chat.customizeLyonBasel": "Customize Lyon & Basel Trip",
    "pg.chat.bookLyonBasel": "Book Lyon & Basel Route",
    "pg.chat.motOverview":
      "We offer flexible **Make Your Own Trip (Customize & Book)** architectural journeys where you choose your dates, hotel tier, flight preferences, and route pacing.\n\nOur current featured custom trips include:\n• **Southern France — Marseille to Firminy** (from €1,490)\n• **Lyon & Basel — Le Corbusier and the Rhine** (from €1,850)\n\nWould you like more details on either of these, or would you like to build a custom private trip for your group?",
    "pg.chat.southernFranceBuilder": "Southern France Builder",
    "pg.chat.lyonBaselBuilder": "Lyon & Basel Builder",
    "pg.chat.customGroup": "Request Custom Group Itinerary",
    "pg.chat.flights":
      "**Flight Assistance & Policies at Artchitectours**:\n\n• **Internal / Domestic Flights**: Included automatically in tours that cover multiple regions (e.g. Rio de Janeiro to Brasília and Brasília to São Paulo in Brazil, or Doha to Abu Dhabi in the UAE).\n• **International Flights**: You can fly into the destination on your own miles/airline, or our licensed travel agency can arrange coordinating international flights from your home airport.\n• **Make Your Own Trip Builder**: Includes an integrated flight search engine to select and package airline tickets directly with your accommodations.\n\nWould you like an advisor to provide a comprehensive quote including flights?",
    "pg.chat.flightQuote": "Request Flight & Trip Quote",
    "pg.chat.support": "Contact Customer Support",
    "pg.chat.recommendations":
      "Here are our top recommended architecture journeys by interest:\n\n• **Classic Modernism & Le Corbusier**: Southern France (Marseille/Ronchamp) & Lyon & Basel\n• **High-Rise Modernism & Prairie Style**: Chicago (Frank Lloyd Wright & Mies van der Rohe)\n• **Nordic & Organic Architecture**: Finland (Alvar Aalto) & Copenhagen Green Architecture\n• **Utopian Urbanism**: Brazil (Oscar Niemeyer in Brasília & Inhotim Art Pavilion)\n• **Avant-Garde & Contemporary**: Japan (Tadao Ando, SANAA & Kengo Kuma in Tokyo/Kyoto)\n• **Catalan Modernism & Mediterranean**: Barcelona, Gaudí & Contemporary Catalonia\n\nWhich style or destination excites you most? Tell me and I'll pull up the full details!",
    "pg.chat.recChicago": "Chicago Architecture Trip",
    "pg.chat.recFinland": "Finland — Alvar Aalto",
    "pg.chat.recSouthernFrance": "Southern France — Le Corbusier",
    "pg.chat.recBrazil": "Brazil — Niemeyer & Inhotim",
    "pg.chat.hello":
      'Hello {firstName}! I can help you explore our {count} scheduled tours, our Customize & Book routes, flight options, or answer questions about pricing and itineraries.\n\nTry asking: "Recommend a trip", "Tell me about Southern France", "Are flights included?", or "Next departures".',
    "pg.chat.youreWelcome":
      "You're very welcome, {firstName}! Is there any other destination or detail I can assist you with?",
    "pg.chat.capabilities":
      "I can assist you with live travel data for Artchitectours:\n• Detailed itineraries, hotels, and included visits for any tour\n• Customize & Book / Make Your Own Trip builder routes\n• Upcoming scheduled departures & seat availability\n• Pricing, packages, installment options, and flight arrangements\n• Creating a priority lead so an architect advisor can tailor an itinerary for you",
    "pg.chat.openPage": "Open {name} page",
    "pg.chat.bookThisTrip": "Book this trip",
    "pg.chat.advisorQuote": "Request Advisor Quote for {name}",
    "pg.chat.noItinerary":
      "I don't have a day-by-day itinerary for {name} yet — the trip page has the latest.",
    "pg.chat.itineraryFor": "Itinerary for {name}:",
    "pg.chat.moreDays": "\n…and {n} more days",
    "pg.chat.includedIn": "Included in {name}:",
    "pg.chat.includedOnPage": "The trip page lists what's included for {name}.",
    "pg.chat.notIncludedIn": "Not included in {name}:",
    "pg.chat.exclusionsOnPage": "See the trip page for exclusions on {name}.",
    "pg.chat.hotelsFor": "Hotels for {name}:",
    "pg.chat.hotelsOnPage": "Accommodation details for {name} are on the trip page.",
    "pg.chat.highlightsOf": "Highlights of {name}:",
    "pg.chat.highlightsOnPage": "The {name} page covers the highlights in detail.",
    "pg.chat.onRequest":
      "{name} is organised on request for your group and dates. Ask an advisor for a tailor-made programme and budget.",
    "pg.chat.pricingFor": "Pricing for {name}:",
    "pg.chat.priceOnRequest": "price on request",
    "pg.chat.package": "Package",
    "pg.chat.durationIs": "{name} is {duration}.",
    "pg.chat.durationOnPage": "Duration for {name} is on the trip page.",
    "pg.chat.places": "{n} places",
    "pg.chat.departuresFor": "Departures for {name}:",
    "pg.chat.datesOnRequest":
      "dates on request — contact us and we'll tell you when new dates open.",
    "pg.chat.placesLeft": "{name} has about {n} places across its scheduled departures.",
    "pg.chat.placesLeftOne": "{name} has about {n} place across its scheduled departures.",
    "pg.chat.noPlaces": "No open places listed for {name} right now — contact us to check.",
    "pg.chat.groupSizeOnPage": "Group size for {name} is shown on the trip page.",
    "pg.chat.factDates": "Dates: {value}",
    "pg.chat.factDuration": "Duration: {value}",
    "pg.chat.factPrice": "Price: {value}",
    "pg.chat.factStatus": "Status: {value}",
    "pg.chat.askAboutTrip":
      "Ask me about its itinerary, hotels, what's included, flight options, or ask to book!",
    "pg.chat.countOne":
      "There is 1 trip with scheduled departures, plus custom Make Your Own Trip builder routes, out of {total} in our architectural catalogue.",
    "pg.chat.countMany":
      "There are {n} trips with scheduled departures, plus custom Make Your Own Trip builder routes, out of {total} in our architectural catalogue.",
    "pg.chat.departingIn": "Scheduled architecture trips departing in {month}:",
    "pg.chat.noneIn":
      "I don't see scheduled departures in {month} right now. Would you like to build a custom trip for {month}?",
    "pg.chat.customizeFor": "Customize a Trip for {month}",
    "pg.chat.cheapest": "Most affordable scheduled architecture trips:",
    "pg.chat.motFrom": "Our custom Make Your Own Trips start from €1,490 per person.",
    "pg.chat.viewCustom": "View Custom Trips",
    "pg.chat.pricingContact": "Contact us for current tour pricing and installment schedules.",
    "pg.chat.nextDepartures": "Next upcoming departures:",
    "pg.chat.seeNextDepartures": "See all next departures",
    "pg.chat.notifyDates": "Contact our team to get notified as soon as new tour dates open.",
    "pg.chat.scheduledList": "Scheduled architecture trips:",
    "pg.chat.listOutro":
      "Plus Customize & Book routes: Southern France, Lyon & Basel.\n\nAsk me about any destination to see the itinerary, hotels, or request a quote!",
    "pg.chat.noScheduled":
      "No trips have scheduled departures right now — ask about our custom trips!",
    "pg.chat.makeYourOwn": "Make Your Own Trip",
    "pg.chat.fallback":
      'I can help you explore any of our architecture tours, {firstName}! You can ask:\n• "Recommend a trip" / "Where should I go?"\n• "Tell me about Southern France" or "Chicago"\n• "Are flights included?" / "How does booking work?"\n• "Cheapest trip" / "Trips in October"\n• "I\'d like to book" to connect directly with an advisor',
    "pg.chat.recommendLink": "Recommend a Trip",
    "pg.chat.allScheduled": "All Scheduled Tours",
    "pg.chat.leadRequest": "I would like an advisor to contact me with a quote for {name}",
    "pg.chat.thisTrip": "this trip",
    "pg.chat.recommendRequest": "Can you recommend a trip for me?",
    "pg.chat.sugItinerary": "Itinerary for {name}",
    "pg.chat.sugIncluded": "What's included?",
    "pg.chat.sugPrice": "How much is it?",
    "pg.chat.sugQuote": "Request quote for {name}",
    "pg.chat.sugRecommend": "Recommend a trip",
    "pg.chat.sugCustomize": "Customize & Book trips",
    "pg.chat.sugFlights": "Are flights included?",
    "pg.chat.sugNext": "Next upcoming departures",
  },
  es: {
    "pg.site.title": "Viajes de arquitectura guiados por arquitectos | Artchitectours",
    "pg.site.description":
      "Viajes de arquitectura diseñados y guiados por arquitectos: salidas en grupo programadas e itinerarios a medida a los edificios, estudios y ciudades clave del mundo.",
    "pg.notFound.metaTitle": "Página no encontrada | Artchitectours",
    "pg.notFound.title": "Página no encontrada",
    "pg.notFound.text": "La página que buscas no existe o se ha movido.",
    "pg.notFound.goHome": "Ir al inicio",
    "pg.error.title": "No se ha podido cargar esta página",
    "pg.error.text":
      "Algo ha fallado por nuestra parte. Puedes recargar la página o volver al inicio.",
    "pg.error.retry": "Reintentar",
    "pg.a11y.primaryNav": "Menú principal",
    "pg.a11y.primaryNavMobile": "Menú principal (móvil)",
    "pg.a11y.expandNav": "Desplegar la navegación",
    "pg.a11y.collapseNav": "Contraer la navegación",
    "pg.a11y.breadcrumb": "Ruta de navegación",
    "pg.a11y.goBack": "Volver atrás",
    "pg.a11y.goBackPrevious": "Volver a la página anterior",
    "pg.a11y.goBackTo": "Volver atrás: {label}",
    "pg.a11y.homeLink": "Inicio de Artchitectours",
    "pg.a11y.emailSpoken": "{label}: {user} arroba {domain} punto {tld}",
    "pg.nav.trips": "VIAJES ·",
    "pg.nav.nextDepartures": "Próximas salidas",
    "pg.nav.destinations": "Destinos",
    "pg.nav.makeYourOwnTrip": "Haz tu propio viaje",
    "pg.nav.club": "CLUB ·",
    "pg.nav.clubHome": "CLUB Viajes de Arquitectura",
    "pg.nav.privileges": "Privilegios de los miembros",
    "pg.nav.services": "SERVICIOS DE VIAJE ·",
    "pg.nav.groupTrips": "Viajes en grupo",
    "pg.nav.customItineraries": "Itinerarios personalizados",
    "pg.nav.corporate": "Viajes corporativos",
    "pg.nav.about": "SOBRE NOSOTROS ·",
    "pg.nav.contact": "CONTACTO ·",
    "pg.nav.newsletter": "Suscribirse al boletín",
    "pg.footer.copyright": "© Artchitectours, todos los derechos reservados",
    "pg.footer.phoneSpain": "España / Internacional",
    "pg.footer.phoneBarcelona": "Barcelona directo",
    "pg.consent.title": "Cookies de analítica",
    "pg.consent.text":
      "Nos gustaría medir cómo se usa el sitio (páginas visitadas, consultas enviadas) con Google Analytics. No se instalan cookies publicitarias. Puedes cambiar tu elección en cualquier momento.",
    "pg.consent.privacy": "Información sobre privacidad",
    "pg.consent.accept": "Aceptar analítica",
    "pg.consent.decline": "Rechazar",
    "pg.trips.metaTitle": "Viajes de arquitectura por todo el mundo guiados por arquitectos",
    "pg.trips.metaDescription":
      "Todos los viajes de arquitectura de Artchitectours: salidas en grupo programadas e itinerarios propuestos en Europa, América, Asia y Oriente Medio, diseñados y guiados por arquitectos.",
    "pg.trips.heading": "Viajes de arquitectura",
    "pg.trips.inRegion.europe": "Europa",
    "pg.trips.inRegion.mediterranean": "Europa mediterránea",
    "pg.trips.inRegion.america": "América",
    "pg.trips.inRegion.asia": "Asia y Oceanía",
    "pg.trips.inRegion.africa": "África y Oriente Medio",
    "pg.trips.filters": "Filtros",
    "pg.trips.order": "Orden",
    "pg.trips.orderDefault": "Orden por defecto",
    "pg.trips.orderNameAsc": "Nombre (A-Z)",
    "pg.trips.orderNameDesc": "Nombre (Z-A)",
    "pg.trips.orderPriceAsc": "Precio (de menor a mayor)",
    "pg.trips.orderPriceDesc": "Precio (de mayor a menor)",
    "pg.trips.tripType": "Tipo de viaje",
    "pg.trips.allTypes": "Todos los tipos",
    "pg.trips.continent": "Continente",
    "pg.trips.allContinents": "Todos los continentes",
    "pg.trips.continentEurope": "Europa",
    "pg.trips.continentAmerica": "América",
    "pg.trips.continentAsia": "Asia y Oceanía",
    "pg.trips.continentAfrica": "África y Oriente Medio",
    "pg.trips.date": "Fecha",
    "pg.trips.allDates": "Todas las fechas",
    "pg.trips.spring": "Primavera",
    "pg.trips.summer": "Verano",
    "pg.trips.autumn": "Otoño",
    "pg.trips.winter": "Invierno",
    "pg.trips.showing": "Mostrando {n} viajes coincidentes",
    "pg.trips.clearFilters": "Limpiar filtros",
    "pg.trips.noResults": "No se han encontrado viajes con los filtros seleccionados",
    "pg.trips.viewAllDestinations": "Ver todos los destinos",
    "pg.region.european-architecture": "Arquitectura europea",
    "pg.region.mediterranean-european-architecture": "Arquitectura mediterráneo-europea",
    "pg.region.america": "América",
    "pg.region.asia-and-oceania": "Asia y Oceanía",
    "pg.region.africa-and-middle-east": "África y Oriente Medio",
    "pg.region.other": "Otros",
    "pg.nextDep.metaTitle": "Próximas salidas: viajes de arquitectura programados",
    "pg.nextDep.metaDescription":
      "Próximos viajes de arquitectura programados con fechas de salida confirmadas, guiados por arquitectos. Elige una salida y reserva tu plaza.",
    "pg.nextDep.heading": "Próximas salidas",
    "pg.nextDep.marquee":
      "PRÓXIMAS SALIDAS · PRÓXIMAS SALIDAS · PRÓXIMAS SALIDAS · PRÓXIMAS SALIDAS · PRÓXIMAS SALIDAS",
    "pg.nextDep.intro":
      "Viajes de arquitectura programados con fechas de salida confirmadas, guiados por arquitectos. Para otras fechas o un grupo privado,",
    "pg.nextDep.contactUs": "contáctanos",
    "pg.nextDep.code": "CÓDIGO:",
    "pg.dest.metaTitle": "Destinos de viajes de arquitectura por región",
    "pg.dest.metaDescription":
      "Viajes de arquitectura por región, diseñados y guiados por arquitectos: Europa, el Mediterráneo, América, Asia y Oceanía, África y Oriente Medio.",
    "pg.dest.listName": "Regiones de los viajes de arquitectura",
    "pg.dest.marquee": "DESTINOS · DESTINOS · DESTINOS · DESTINOS · DESTINOS",
    "pg.dest.heading": "Viajes de arquitectura por región",
    "pg.dest.intro":
      "La arquitectura no se detiene. Elige una región para ir directamente a las salidas, los edificios emblemáticos y los estudios que hemos seleccionado allí.",
    "pg.dest.viewTrips": "Ver viajes",
    "pg.dest.summary": "{trips} viajes en {regions} regiones",
    "pg.dest.browseAll": "Ver la lista completa →",
    "pg.regionPage.european-architecture.h1": "Viajes de arquitectura por Europa",
    "pg.regionPage.european-architecture.title":
      "Viajes de arquitectura europea guiados por arquitectos",
    "pg.regionPage.european-architecture.intro":
      "Viajes de arquitectura por Europa central y del norte, diseñados y guiados por arquitectos: maestros del movimiento moderno, estudios contemporáneos y las ciudades que los formaron.",
    "pg.regionPage.mediterranean-european-architecture.h1":
      "Viajes de arquitectura por el Mediterráneo",
    "pg.regionPage.mediterranean-european-architecture.title":
      "Viajes de arquitectura mediterránea guiados por arquitectos",
    "pg.regionPage.mediterranean-european-architecture.intro":
      "Viajes de arquitectura por el Mediterráneo y el sur de Europa, diseñados y guiados por arquitectos: centros históricos, arquitectura moderna y obras contemporáneas emblemáticas.",
    "pg.regionPage.america.h1": "Viajes de arquitectura por América",
    "pg.regionPage.america.title": "Viajes de arquitectura por América guiados por arquitectos",
    "pg.regionPage.america.intro":
      "Viajes de arquitectura por América del Norte, Central y del Sur, diseñados y guiados por arquitectos: de las ciudades de rascacielos a la arquitectura moderna latinoamericana.",
    "pg.regionPage.asia-and-oceania.h1": "Viajes de arquitectura por Asia y Oceanía",
    "pg.regionPage.asia-and-oceania.title":
      "Viajes de arquitectura por Asia y Oceanía guiados por arquitectos",
    "pg.regionPage.asia-and-oceania.intro":
      "Viajes de arquitectura por Asia y Oceanía, diseñados y guiados por arquitectos: culturas constructivas tradicionales junto a la arquitectura contemporánea.",
    "pg.regionPage.africa-and-middle-east.h1": "Viajes de arquitectura por África y Oriente Medio",
    "pg.regionPage.africa-and-middle-east.title":
      "Viajes de arquitectura por África y Oriente Medio",
    "pg.regionPage.africa-and-middle-east.intro":
      "Viajes de arquitectura por África y Oriente Medio, diseñados y guiados por arquitectos: medinas históricas, ciudades nuevas y obras contemporáneas emblemáticas.",
    "pg.regionPage.other.h1": "Viajes de arquitectura: {name}",
    "pg.regionPage.other.title": "Viajes de arquitectura: {name}",
    "pg.regionPage.other.intro":
      "Viajes de arquitectura en {name}, diseñados y guiados por arquitectos.",
    "pg.regionPage.metaCount": "{n} viajes.",
    "pg.regionPage.notFound": "Destino no encontrado",
    "pg.regionPage.seeAll": "Ver todos los destinos",
    "pg.regionPage.marquee": "{region} · VIAJES DE ARQUITECTURA · DISEÑADOS POR ARQUITECTOS",
    "pg.regionPage.tripsLabel": "Viajes: {region}",
    "pg.regionPage.otherRegions": "Otras regiones",
    "pg.regionPage.browseAll": "Ver todos los viajes",
    "pg.landing.tripsLabel": "Viajes: {place}",
    "pg.landing.tripsHeading": "Viajes de arquitectura en {place}",
    "pg.landing.noTrips":
      "Ahora mismo no hay viajes programados aquí. Consulta todos nuestros viajes o pídenos un itinerario a medida.",
    "pg.landing.cities": "Ciudades",
    "pg.landing.nearby": "Destinos cercanos",
    "pg.landing.upcoming": "Próximas salidas",
    "pg.landing.placesLeft": "Quedan {n} plazas",
    "pg.landing.testimonials": "Lo que dicen nuestros viajeros",
    "pg.landing.faq": "Preguntas frecuentes",
    "pg.landing.ctaTitle": "Planifica tu viaje de arquitectura",
    "pg.landing.ctaLabel": "Diseña tu propio viaje",
    "pg.landing.video": "Vídeo",
    "pg.landing.more": "Más",
    "pg.landing.previewBanner": "Vista previa: esta versión no es pública y no se indexa",
    "pg.services.metaTitle": "Servicios de viajes de arquitectura para grupos y empresas",
    "pg.services.metaDescription":
      "Servicios de viajes de arquitectura: viajes de estudiantes para universidades, itinerarios a medida para grupos profesionales y viajes corporativos, diseñados por arquitectos.",
    "pg.services.crumb": "Servicios de viaje",
    "pg.services.group.metaTitle": "Viajes de arquitectura para grupos universitarios",
    "pg.services.group.metaDescription":
      "Viajes educativos de arquitectura para estudiantes, planificados con universidades y profesores: créditos académicos, alojamiento económico, visitas y encuentros con arquitectos locales.",
    "pg.services.group.crumb": "Viajes de estudiantes",
    "pg.services.custom.metaTitle": "Viajes de arquitectura e itinerarios a medida",
    "pg.services.custom.metaDescription":
      "Viajes de arquitectura a medida para grupos y particulares: diseño del itinerario, documentación, encuentros con arquitectos y toda la logística del viaje.",
    "pg.services.custom.crumb": "Itinerarios a medida",
    "pg.services.corporate.metaTitle":
      "Viajes corporativos de arquitectura y seminarios profesionales",
    "pg.services.corporate.metaDescription":
      "Viajes de arquitectura para empresas y grupos profesionales: seminarios, relaciones con clientes y viajes de equipo en torno a la arquitectura y el diseño.",
    "pg.services.corporate.crumb": "Viajes corporativos",
    "pg.services.group.tag": "Educativo",
    "pg.services.group.t": "Viajes de estudiantes para grupos",
    "pg.services.group.subtitle": "Viajes de arquitectura universitarios y académicos",
    "pg.services.group.body":
      "Viajes educativos diseñados para estudiantes en colaboración con las universidades de arquitectura más prestigiosas: rigor académico con una logística económica, albergues juveniles y convenios de créditos universitarios.",
    "pg.services.group.detail1":
      "Convenios con universidades para que los programas de viaje se reconozcan como créditos académicos universitarios",
    "pg.services.group.detail2":
      "Planificado codo a codo con el profesor responsable del grupo para una planificación perfecta del viaje",
    "pg.services.group.detail3":
      "Alojamiento en albergues juveniles o pensiones y viajes en autocar para optimizar el presupuesto de los estudiantes",
    "pg.services.group.detail4":
      "Libertad para seguir nuestra ruta propuesta o diseñar tu propio itinerario con nuestro asesoramiento experto",
    "pg.services.group.detail5":
      "Organización de presentaciones, seminarios y encuentros con arquitectos y diseñadores locales",
    "pg.services.group.detail6":
      "Gestión logística integral: transporte, alojamiento, asistencia, visados y entradas a museos",
    "pg.services.group.enquireLabel": "Planificar un viaje de estudiantes",
    "pg.services.custom.tag": "Temático",
    "pg.services.custom.t": "Itinerarios a medida",
    "pg.services.custom.subtitle":
      "Seminarios profesionales, talleres y viajes de colegios profesionales",
    "pg.services.custom.body":
      "Organizamos tu viaje de arquitectura, visitas, actividades, seminarios y eventos para profesionales, colegios de arquitectos y organizaciones del diseño, con itinerarios a medida que se ajustan exactamente a lo que necesitas.",
    "pg.services.custom.detail1":
      "Viajes y visitas guiadas diseñados y dirigidos a profesionales, en colaboración con colegios de arquitectos y empresas privadas",
    "pg.services.custom.detail2":
      "Las rutas y los viajes se configuran como seminarios-talleres para la formación de profesionales",
    "pg.services.custom.detail3":
      "El alto grado de adaptación de las propuestas de los arquitectos locales garantiza el éxito de nuestros viajes de estudio para profesionales",
    "pg.services.custom.detail4":
      "Un viaje de arquitectura bien planificado puede formar parte de la estrategia de marketing de una empresa, pública o privada",
    "pg.services.custom.detail5":
      "Arquitectos y urbanistas actualizan sus sistemas de trabajo mediante seminarios y encuentros con otros expertos",
    "pg.services.custom.detail6":
      "Preparamos el viaje de arquitectura de tu grupo según sus intereses: nuestros itinerarios se hacen a medida para cada cliente",
    "pg.services.custom.enquireLabel": "Solicitar presupuesto a medida",
    "pg.services.corporate.tag": "Profesional",
    "pg.services.corporate.t": "Viajes corporativos",
    "pg.services.corporate.subtitle": "Eventos ejecutivos, networking y viajes a medida",
    "pg.services.corporate.body":
      "En Artchitectours tenemos una amplia experiencia organizando viajes y actividades a medida para grupos de empresa y particulares, siempre centrados en la arquitectura, el arte y el networking profesional a un coste razonable.",
    "pg.services.corporate.detail1":
      "Asesoramiento sobre el mejor itinerario según el propósito del viaje o de la visita guiada",
    "pg.services.corporate.detail2":
      "Investigación y documentación de los lugares y ciudades que se visitarán",
    "pg.services.corporate.detail3":
      "Reserva de salas y organización de presentaciones y seminarios",
    "pg.services.corporate.detail4":
      "Contactos en destino con arquitectos y diseñadores de renombre",
    "pg.services.corporate.detail5":
      "Gestión integral de la logística del viaje (transporte, alojamiento, asistencia, visados, etc.)",
    "pg.services.corporate.detail6": "Compra de entradas para museos, conciertos y exposiciones",
    "pg.services.corporate.enquireLabel": "Consultar para empresas",
    "pg.services.handle.itinerary":
      "Asesoramiento sobre el itinerario adaptado al propósito de tu viaje o visita guiada",
    "pg.services.handle.rooms": "Reserva de salas y organización de presentaciones y seminarios",
    "pg.services.handle.contacts": "Contactos en destino con arquitectos y diseñadores de renombre",
    "pg.services.handle.research":
      "Investigación y documentación de los lugares y ciudades que se visitarán",
    "pg.services.handle.logistics":
      "Gestión logística integral: transporte, alojamiento, asistencia, visados y más",
    "pg.services.handle.tickets": "Compra de entradas para museos y exposiciones",
    "pg.services.group.narrative1":
      "Viajes y actividades de fin de curso y colaboración interuniversitaria para escuelas técnicas de arquitectura, universidades y cursos de posgrado.",
    "pg.services.group.narrative2":
      "Viajes de estudiantes en colaboración con las universidades de arquitectura más prestigiosas.",
    "pg.services.group.narrative3":
      "Viajes para aprender y divertirse, gracias a las rutas y a la organización de un equipo joven y dinámico que hace el viaje más agradable en todos los sentidos. Los itinerarios propuestos son como los de los profesionales, pero con un gasto menor en hoteles, transporte y dietas.",
    "pg.services.group.narrative4":
      "Propuestas para que los estudiantes saquen el máximo provecho: albergues juveniles o pensiones para el alojamiento, vuelos de bajo coste o evitar el avión si no es necesario, y autocar siempre que sea posible.",
    "pg.services.group.callout1.title": "Créditos académicos",
    "pg.services.group.callout1.body":
      "Tenemos convenios con universidades para que estos viajes de estudiantes se reconozcan como créditos académicos universitarios.",
    "pg.services.group.callout2.title": "Colaboración con el profesorado",
    "pg.services.group.callout2.body":
      "Trabajamos codo a codo con el profesor responsable del grupo para una planificación perfecta y su integración en el programa de la asignatura.",
    "pg.services.custom.narrative1":
      "Viajes y visitas guiadas diseñados y dirigidos a profesionales, en colaboración con colegios de arquitectos y empresas privadas.",
    "pg.services.custom.narrative2":
      "Las rutas y los viajes se configuran como seminarios-talleres para la formación de arquitectos y urbanistas.",
    "pg.services.custom.narrative3":
      "El alto grado de adaptación de las propuestas de los arquitectos locales, con el máximo cuidado de toda la logística, garantiza el éxito de nuestros viajes de estudio profesionales.",
    "pg.services.custom.callout1.title": "Marketing y relación con clientes",
    "pg.services.custom.callout1.body":
      "Un viaje de arquitectura bien planificado afianza las relaciones con los clientes y transmite los valores de la empresa a través del descubrimiento compartido de la arquitectura.",
    "pg.services.custom.callout2.title": "Seminarios profesionales",
    "pg.services.custom.callout2.body":
      "Los arquitectos actualizan sus sistemas de trabajo con seminarios específicos, mesas redondas de expertos y visitas a obras.",
    "pg.services.corporate.narrative1":
      "En Artchitectours tenemos una amplia experiencia en la organización de viajes y actividades a medida para grupos de empresa e instituciones.",
    "pg.services.corporate.narrative2":
      "Ofrecemos una gran variedad de servicios de viajes de arquitectura, priorizando siempre la máxima calidad a un coste razonable.",
    "pg.services.corporate.narrative3":
      "Entre nuestros clientes hay universidades de referencia, colegios profesionales de arquitectos, estudios de diseño y organizaciones privadas.",
    "pg.services.corporate.collective1.title": "Grupos de estudiantes",
    "pg.services.corporate.collective1.body":
      "Viajes, actividades, seminarios y eventos para escuelas técnicas de arquitectura, universidades y cursos de posgrado.",
    "pg.services.corporate.collective2.title": "Grupos profesionales",
    "pg.services.corporate.collective2.body":
      "Viajes, actividades, seminarios y eventos dirigidos a profesionales, colegios y empresas del sector de la construcción o del diseño.",
    "pg.services.corporate.collective3.title": "Empresas y particulares",
    "pg.services.corporate.collective3.body":
      "Viajes, actividades, seminarios y eventos a medida para profesionales, amantes de la arquitectura y clientes corporativos.",
    "pg.services.ctaEyebrow": "¿Necesitas una propuesta personalizada?",
    "pg.services.ctaTitle": "Viajes de arquitectura a medida",
    "pg.services.ctaBody":
      "Nuestro equipo colabora directamente con responsables universitarios, profesores y directivos de empresa para diseñar itinerarios a medida.",
    "pg.services.academicAdvantage": "Ventaja académica {n}",
    "pg.services.professionalFocus": "Enfoque profesional {n}",
    "pg.services.collective": "Colectivo {n}",
    "pg.services.exploreCollective": "Explorar: {title} →",
    "pg.services.weTakeCare": "Nos encargamos de:",
    "pg.services.tailorMadeScope": "Alcance a medida:",
    "pg.services.targetCollectives": "Colectivos y organizaciones a los que nos dirigimos:",
    "pg.services.executiveScope": "Alcance y servicios para empresas:",
    "pg.services.eyebrow": "Servicios de viajes de arquitectura",
    "pg.services.heading": "Soluciones de viaje especializadas",
    "pg.services.intro":
      "Elige un servicio especializado para descubrir itinerarios personalizados, convenios académicos y seminarios profesionales.",
    "pg.services.serviceNumber": "Servicio {n}",
    "pg.services.explore": "Explorar el servicio",
    "pg.services.handleEyebrow": "Gestión integral",
    "pg.services.handleHeading": "Logística de arquitectura de principio a fin",
    "pg.about.metaTitle": "Sobre Artchitectours: viajes de arquitectura diseñados por arquitectos",
    "pg.about.metaDescription":
      "Artchitectours diseña viajes, visitas y eventos de arquitectura con una red de arquitectos locales, desde su sede en Barcelona. Misión, red, opiniones y RSC.",
    "pg.about.crumb": "Sobre nosotros",
    "pg.about.missionHeading": "Tu socio de viajes y eventos en todo el mundo",
    "pg.about.mission1":
      "Artchitectours es una agencia de viajes, visitas y eventos especializada en arquitectura y urbanismo. Empezamos en 2005 con visitas guiadas por arquitectos en Barcelona y, desde entonces, nuestra vocación ha sido crecer y abarcar nuevos países y ciudades de todo el mundo.",
    "pg.about.mission2":
      "Nuestro equipo, formado por arquitectos colaboradores locales de todo el mundo, trabaja para difundir la arquitectura, el urbanismo y el diseño con su pasión y su conocimiento. Nuestra sede está en Barcelona, donde nuestro equipo de arquitectos diseña y prepara tu viaje o evento a medida.",
    "pg.about.mission3":
      "Trabajamos con estudios de arquitectura, colegios y universidades, y agencias de turismo y eventos de todo el mundo, creando viajes temáticos en torno a la arquitectura, el arte y el diseño.",
    "pg.about.mission4":
      "Cada itinerario lo diseña y revisa un arquitecto en ejercicio, no un operador turístico genérico: desde la primera visita al lugar hasta el programa final publicado, el objetivo es siempre el mismo: acercarse a los edificios, a las personas que los crearon y a las ciudades que crecieron a su alrededor.",
    "pg.about.mission5":
      "Hoy eso significa una red estable de colaboradores locales sobre el terreno en Europa, América y más allá, para que cada viaje que organizamos —por lejos que esté de Barcelona— siga abriendo las puertas que un recorrido puramente comercial nunca podría abrir.",
    "pg.about.licensed": "Agencia de viajes con licencia · Sede en Barcelona",
    "pg.about.logoCaption":
      "Con la confianza de escuelas de arquitectura, estudios e instituciones de todo el mundo",
    "pg.about.statCountries": "Países visitados",
    "pg.about.statClients": "Clientes al año",
    "pg.about.statFounded": "Fundada en Barcelona",
    "pg.about.csrHeading": "Responsabilidad social corporativa",
    "pg.about.csrIntro":
      "En Artchitectours reconocemos el profundo impacto de los viajes y la arquitectura en las comunidades locales y en el medio ambiente. Nuestro compromiso con la RSC refleja nuestra dedicación a las prácticas éticas y sostenibles.",
    "pg.about.unicefTag": "Socio desde 2021",
    "pg.about.unicef1":
      'Desde 2021, Artchitectours forma parte del programa Pymes Amigas de UNICEF, una iniciativa dirigida a pequeñas y medianas empresas, asociaciones profesionales y otros colectivos del sector privado comprometidos con la infancia y el desarrollo sostenible. Realizamos una donación anual a la iniciativa "Multiplica por la Infancia" de UNICEF España, que reúne muchas pequeñas colaboraciones para multiplicar su impacto.',
    "pg.about.unicef2":
      "Las entidades Multiplica donan a Escuelas para África, una iniciativa creada en 2004 con la Fundación Nelson Mandela y la Fundación Peter Krämer para construir escuelas amigas de la infancia: espacios seguros que combinan la educación con el acceso al agua, la salud, la alimentación y el saneamiento.",
    "pg.about.unicefStat1": "Niños atendidos desde 2005",
    "pg.about.unicefStat2": "Países africanos, con especial atención a los niños con discapacidad",
    "pg.about.altUnicefField": "Programa de UNICEF sobre el terreno con niños",
    "pg.about.altUnicefPartnership":
      "Artchitectours y UNICEF España sellan la colaboración Pymes Amigas",
    "pg.about.altUnicefSigning": "Firma del acuerdo Pymes Amigas de UNICEF",
    "pg.about.unicefCaption":
      "El CEO de Artchitectours, Jordi Puig, con Anna Folch, miembro del Patronato del Comité Español de UNICEF.",
    "pg.about.co2Heading": "Huella de CO₂",
    "pg.about.co2Tag": "Compensación de carbono",
    "pg.about.co2Text":
      "Nuestro compromiso con el medio ambiente es una prioridad que guía todas nuestras acciones. Gracias a nuestra colaboración con Sustainable Travel International (STI) —organización que desde 2002 conecta a viajeros y empresas con proyectos verificados de compensación de carbono—, compensamos el 100 % de las emisiones de CO₂ generadas por nuestros viajes e invertimos en proyectos internacionales auditados que protegen ecosistemas vulnerables y promueven las energías renovables.",
    "pg.about.co2Trip1": "Finlandia · Alvar Aalto",
    "pg.about.co2Trip2": "Barcelona · Arquitectura heredada",
    "pg.about.co2Trip3": "Japón",
    "pg.about.altForest": "Zona de conservación forestal",
    "pg.about.altCo2Badge": "CO2 — comprometidos con el medio ambiente",
    "pg.about.co2ColTrip": "Viaje",
    "pg.about.co2ColDays": "Días",
    "pg.about.co2ColOffset": "CO₂ compensado",
    "pg.about.co2Beyond1":
      "Además de compensar, elegimos hoteles, restaurantes y empresas de transporte con prácticas responsables, priorizamos los itinerarios a pie y la documentación sin papel, e incluimos visitas a edificios con certificación",
    "pg.about.co2BeyondOr": "o",
    "pg.about.co2Beyond2":
      "— para conocer de primera mano la arquitectura verde y la regeneración urbana en ciudades como Copenhague, Viena o Medellín.",
    "pg.about.co2Projects": "Proyectos que apoyamos",
    "pg.about.project1.alt": "Arquitectura verde en Copenhague",
    "pg.about.project1.label": "Copenhague",
    "pg.about.project2.alt": "Conservación comunitaria a orillas del Amazonas",
    "pg.about.project2.label": "Amazonas",
    "pg.about.project3.alt": "Parque eólico de energía renovable",
    "pg.about.project3.label": "Parque eólico",
    "pg.about.project4.alt": "Conservación del hábitat de los guacamayos",
    "pg.about.project4.label": "Guacamayos",
    "pg.about.project5.alt": "Cultivo sostenible de café",
    "pg.about.project5.label": "Café",
    "pg.about.project6.alt": "Conservación del hábitat de los gorilas",
    "pg.about.project6.label": "Gorilas",
    "pg.about.project7.alt": "Conservación de hábitats lacustres",
    "pg.about.project7.label": "Humedales",
    "pg.about.principle1.title": "Viajes sostenibles",
    "pg.about.principle1.body":
      "Priorizamos las opciones de viaje respetuosas con el medio ambiente y apoyamos a los negocios locales para reducir nuestra huella de carbono.",
    "pg.about.principle2.title": "Conexión con la comunidad",
    "pg.about.principle2.body":
      "Nuestros recorridos están diseñados para respetar las culturas locales y fomentar un vínculo auténtico con las comunidades que visitamos.",
    "pg.about.principle3.title": "Educación y sensibilización",
    "pg.about.principle3.body":
      "Sensibilizamos sobre la conservación del patrimonio arquitectónico y el diseño sostenible a través de nuestros programas de viaje.",
    "pg.about.principle4.title": "Alianzas locales",
    "pg.about.principle4.body":
      "Destinamos una parte de nuestros beneficios a organizaciones locales dedicadas a la conservación, la educación y el desarrollo comunitario.",
    "pg.about.principle5.title": "Desarrollo del equipo",
    "pg.about.principle5.body":
      "Invertimos en la formación de nuestro propio equipo para que la práctica socialmente responsable esté presente en cada viaje que diseñamos.",
    "pg.about.clientsTitle":
      "Con la confianza de colegios, universidades y estudios internacionales",
    "pg.about.clientsIntro":
      "Nuestros principales clientes son estudios de arquitectura, colegios de arquitectos y universidades de arquitectura, así como agencias de turismo y de eventos: todos buscan viajes temáticos de arquitectura, no un simple viaje turístico. Nuestros servicios especializados en programas de arquitectura, arte y diseño se adaptan perfectamente a las necesidades concretas de nuestros clientes y aportan un alto valor añadido a cada programa organizado.",
    "pg.about.featuredTitle": "Colaboradores institucionales destacados",
    "pg.about.clientsCtaEyebrow": "Programas de arquitectura e incentivos a medida",
    "pg.about.clientsCtaQuote":
      "«¡Déjanos trabajar en tu actividad o incentivo y superaremos tus expectativas!»",
    "pg.about.partnersBadge": "Más de 60 socios internacionales",
    "pg.about.sinceBadge": "Desde 2005",
    "pg.about.bookingIntro1":
      "Nuestros tours, eventos y programas de viaje están orientados principalmente a la actualización de competencias profesionales de arquitectos, ingenieros, empresas y organizaciones, así como a viajes de estudios universitarios.",
    "pg.about.bookingIntro2":
      "Arquitectura Lúdica S.L. actúa como organizador del viaje completo, visita guiada o evento (licencia de agencia de viajes GC-002939), con derecho a subcontratar a agencias de viajes, operadores turísticos y proveedores todos los servicios necesarios (vuelos, hoteles, autobuses, restaurantes, etc.).",
    "pg.about.bookingIntro3":
      "Las visitas incluyen un programa profesional completo diseñado específicamente para arquitectos, lo que permite deducir el gasto del viaje. Las visitas y los viajes se realizan con un número mínimo estipulado de participantes.",
    "pg.about.travelRule1.title": "1) Aprobación de la oferta por escrito:",
    "pg.about.travelRule1.body":
      "El cliente aprueba por escrito, mediante el formulario de inscripción o por email, la oferta emitida por Arquitectura Lúdica S.L. comunicada a través de la web o en PDF. La aprobación de la oferta es vinculante para el cliente.",
    "pg.about.travelRule2.title": "2) Pago del circuito:",
    "pg.about.travelRule2.body":
      "El cliente deberá abonar el precio de todo el circuito reservado a Arquitectura Lúdica S.L. una vez confirmada la disponibilidad. Tras recibir este pago, el pedido es vinculante para el touroperador.",
    "pg.about.travelRule3.title": "3) Mínimo de participantes:",
    "pg.about.travelRule3.body":
      "Si en la fecha fijada para cada viaje no se alcanza el número mínimo de participantes, el viaje se cancelará y se reembolsará el pago de la reserva realizado a Arquitectura Lúdica S.L.",
    "pg.about.travelRule4.title": "4) Cancelación por impago:",
    "pg.about.travelRule4.body":
      "Si el cliente no realiza los pagos de la oferta emitida por el touroperador tras haberla aprobado, el touroperador tiene derecho a cancelar el acuerdo. En tal caso, Arquitectura Lúdica S.L. tiene derecho a cobrar gastos de cancelación.",
    "pg.about.travelRule6.title": "6) Ajustes de horario:",
    "pg.about.travelRule6.body":
      "El touroperador se reserva el derecho a modificar los horarios según la disponibilidad de los servicios y las condiciones meteorológicas.",
    "pg.about.travelRule7.title": "7) Precio según el tamaño del grupo:",
    "pg.about.travelRule7.body":
      "Los precios indicados son por persona para un grupo de un tamaño mínimo determinado.",
    "pg.about.travelRule8.title": "8) IVA no incluido:",
    "pg.about.travelRule8.body": "Los precios indicados no incluyen el IVA.",
    "pg.about.travelRule9.title": "9) Revisiones por subcontratistas:",
    "pg.about.travelRule9.body":
      "Arquitectura Lúdica S.L. se reserva el derecho a modificar los precios en función de cambios imprevistos en los precios de los subcontratistas.",
    "pg.about.travelRule10.title": "10) Fuerza mayor:",
    "pg.about.travelRule10.body":
      "Derecho a modificar las fechas sin responsabilidad en circunstancias de fuerza mayor (p. ej., huelgas del personal de las aerolíneas).",
    "pg.about.travelRule11.title": "11) Revisión de precios y fechas:",
    "pg.about.travelRule11.body":
      "Los precios de los viajes combinados pueden revisarse hasta 20 días antes de la salida por variaciones del tipo de cambio, del transporte, de las tasas o del carburante.",
    "pg.about.travelPenaltiesTitle":
      "5) Política de cancelación y escala de penalizaciones de los servicios de tierra (servicios de viaje)",
    "pg.about.tourRule1.title": "1) Aprobación de la oferta por escrito:",
    "pg.about.tourRule1.body":
      "El cliente debe aprobar por escrito (por email o contrato) la oferta emitida por Artchitectours. La aprobación de la oferta es vinculante para el cliente.",
    "pg.about.tourRule2.title": "2) Depósito del 50 %:",
    "pg.about.tourRule2.body":
      "El cliente debe abonar como depósito, antes de la visita y una vez confirmada la disponibilidad, el 50 % del precio total del circuito contratado por escrito.",
    "pg.about.tourRule3.title": "3) Segundo pago y recargos:",
    "pg.about.tourRule3.body":
      "El segundo pago de los servicios contratados debe realizarse como máximo 10 días antes de la fecha de la visita. Las visitas en domingos y festivos tienen un recargo del 20 %.",
    "pg.about.tourRule4.title": "4) Derechos en caso de impago:",
    "pg.about.tourRule4.body":
      "Si el cliente no completa los pagos, Artchitectours se reserva el derecho a cancelar el acuerdo y cobrar los gastos de cancelación correspondientes.",
    "pg.about.toursPenaltiesTitle":
      "5) Política de cancelación y escala de penalizaciones (visitas guiadas y escapadas)",
    "pg.about.toursPenaltiesNotice":
      "Jurisdicción: cualquier controversia se resolverá exclusivamente ante los tribunales de Barcelona (España).",
    "pg.about.legal1.title": "Aviso sobre la Ley de Viajes Combinados",
    "pg.about.legal1.body":
      "Los itinerarios no son viajes combinados en el sentido de la Ley de Viajes Combinados; por lo tanto, no se aplican las condiciones generales de los viajes combinados. Esto afecta principalmente al derecho de los participantes a cancelar un viaje de forma gratuita o a cambio de gastos de gestión. Las cláusulas 5 se aplican a todas las cancelaciones.",
    "pg.about.legal2.title": "Exclusiones y documentación personal",
    "pg.about.legal2.body":
      "Exclusiones: visados, tasas de aeropuerto, tasas de entrada/salida, certificados de vacunación, gastos de aparcamiento, extras (cafés, vinos, licores, aguas minerales), regímenes alimentarios especiales, lavandería y planchado, y servicios opcionales del hotel.\n\nResponsabilidad del usuario: todos los usuarios (incluidos los niños) deben tener en regla su documentación personal, familiar, de visado y sanitaria (pasaporte o DNI). La agencia declina toda responsabilidad por el incumplimiento de los requisitos de documentación.",
    "pg.about.legal3.title": "Seguro de viaje recomendado",
    "pg.about.legal3.body":
      "Recomendamos encarecidamente a todos los clientes y participantes que contraten antes de la salida un seguro de viaje completo que cubra los gastos de cancelación, las urgencias médicas y la interrupción del viaje.",
    "pg.cmsPage.notFound": "Página no encontrada",
    "pg.cmsPage.notFoundText": "No hemos encontrado esta página o ya no está publicada.",
    "pg.cmsPage.returnHome": "Volver al inicio",
    "pg.cmsPage.eyebrow": "Artchitectours · Páginas especiales",
    "pg.cmsPage.heroAlt": "Imagen de cabecera",
    "pg.cmsPage.contentAlt": "Imagen del contenido",
    "pg.cmsPage.highlightAlt": "Destacado",
    "pg.cmsPage.explore": "Explorar",
    "pg.legal.metaTitle": "Aviso legal",
    "pg.legal.metaDescription":
      "Aviso legal, condiciones de uso, propiedad intelectual e información sobre protección de datos de Artchitectours Travel.",
    "pg.legal.eyebrow": "Información oficial y condiciones legales",
    "pg.legal.heading": "Aviso legal",
    "pg.legal.backHome": "Volver al inicio",
    "pg.legal.contact": "Contactar con soporte",
    "pg.chat.title": "Asistente de viajes",
    "pg.chat.subtitle": "Asesor oficial de viajes de Artchitectours",
    "pg.chat.open": "Abrir el asistente de viajes",
    "pg.chat.close": "Cerrar",
    "pg.chat.send": "Enviar",
    "pg.chat.verified": "Contacto verificado",
    "pg.chat.editDetails": "Editar los datos de contacto",
    "pg.chat.edit": "Editar",
    "pg.chat.placeholderName": "Escribe tu nombre completo…",
    "pg.chat.placeholderEmail": "Escribe tu email (p. ej., alex@ejemplo.com)…",
    "pg.chat.placeholderAsk": "Pregunta por viajes, viajes a medida, vuelos…",
    "pg.chat.welcomeNew":
      "¡Bienvenido a Artchitectours!\nSoy tu asistente de viajes de arquitectura.\n\nAntes de empezar a explorar viajes y destinos, ¿me dices tu nombre completo?",
    "pg.chat.welcomeBack":
      "¡Hola de nuevo, {name}!\nSoy tu asesor de viajes de Artchitectours. ¿En qué puedo ayudarte hoy? Puedes preguntarme por nuestros viajes programados, los viajes a medida de Haz tu propio viaje, los vuelos, o dejar que te recomiende un viaje.",
    "pg.chat.niceToMeet":
      "¡Encantado de conocerte, {name}!\n\nIndícanos tu email (y, si quieres, tu teléfono) para que nuestro equipo pueda enviarte opciones de viaje y presupuestos de itinerarios:",
    "pg.chat.invalidEmail":
      "Indica una dirección de email válida (p. ej., nombre@ejemplo.com) para que nuestros asesores de viajes de arquitectura puedan contactarte.",
    "pg.chat.allSet":
      "¡Gracias, {name}! Ya está todo listo.\n\n¿En qué puedo ayudarte hoy? Puedes preguntarme por nuestros viajes programados, los viajes a medida de Haz tu propio viaje (como el Sur de Francia o Lyon y Basilea), los vuelos, o dejar que te recomiende un viaje según tus intereses.",
    "pg.chat.allSetArchitecture":
      "¡Gracias, {name}! Ya está todo listo.\n\n¿En qué puedo ayudarte hoy? Puedes preguntarme por nuestros viajes de arquitectura programados, los viajes a medida de Haz tu propio viaje, los vuelos, o dejar que te recomiende un viaje según tus intereses.",
    "pg.chat.enterName": "Escribe tu nombre para empezar:",
    "pg.chat.error": "Algo ha fallado al leer los datos del viaje. Inténtalo de nuevo.",
    "pg.chat.traveler": "Viajero",
    "pg.chat.askMe":
      "Pregúntame por destinos, fechas, viajes a medida, ayuda con los vuelos o cómo reservar.",
    "pg.chat.tripInquiry": "Consulta de viaje de arquitectura",
    "pg.chat.viewItinerary": "Ver el itinerario de {name}",
    "pg.chat.bookTrip": "Reservar {name}",
    "pg.chat.openBuilder": "Abrir el configurador: {name}",
    "pg.chat.exploreScheduled": "Ver todos los viajes programados",
    "pg.chat.builder": "Haz tu propio viaje",
    "pg.chat.leadIntro":
      "¡Excelente elección, {firstName}!\n\nHe registrado una solicitud de viaje prioritaria para **{destination}** con tus datos de contacto:\n• Nombre: {name}\n• Email: {email}",
    "pg.chat.leadPhone": "\n• Teléfono: {phone}",
    "pg.chat.leadOutro":
      "\n\nNuestros asesores de viajes de arquitectura en Barcelona revisarán tu solicitud y te contactarán en un plazo de 24–48 horas con los detalles del itinerario y los precios.\n\nMientras tanto, puedes explorar el viaje o seguir preguntando:",
    "pg.chat.motSouthernFrance": "Sur de Francia — De Marsella a Firminy",
    "pg.chat.motLyonBasel": "Lyon y Basilea — Le Corbusier y el Rin",
    "pg.chat.southernFrance":
      "**Sur de Francia — De Marsella a Firminy** (Haz tu propio viaje)\n\n• Lo más destacado: la Cité Radieuse de Le Corbusier en Marsella, el conjunto de Firminy-Vert y la icónica capilla de Notre-Dame-du-Haut en Ronchamp.\n• Duración: flexible (4+ días)\n• Precio: desde 1490 € por persona\n• Incluye: hoteles boutique de diseño de 4 estrellas, traslados privados, guía arquitecto experto y entradas a museos.\n\nPuedes elegir tus fechas de salida, la distribución de las habitaciones y añadir vuelos:",
    "pg.chat.customizeSouthernFrance": "Personalizar el viaje al Sur de Francia",
    "pg.chat.bookSouthernFrance": "Reservar ya el Sur de Francia",
    "pg.chat.advisorRoute": "Hablar con un asesor sobre esta ruta",
    "pg.chat.lyonBasel":
      "**Lyon y Basilea — Le Corbusier y el Rin** (Haz tu propio viaje)\n\n• Lo más destacado: el convento dominico de Sainte Marie de La Tourette, el barrio de La Confluence de Lyon de Coop Himmelb(l)au, y el Vitra Design Museum y el campus Vitra de Basilea, con obras de Herzog & de Meuron, Zaha Hadid y Frank Gehry.\n• Duración: flexible (5+ días)\n• Precio: desde 1850 € por persona\n• Incluye: hoteles de diseño seleccionados, transporte privado a lo largo del Rin y guías arquitectos privados.\n\nPuedes personalizar tu itinerario, añadir noches extra y organizar los vuelos:",
    "pg.chat.customizeLyonBasel": "Personalizar el viaje Lyon y Basilea",
    "pg.chat.bookLyonBasel": "Reservar la ruta Lyon y Basilea",
    "pg.chat.motOverview":
      "Ofrecemos viajes de arquitectura flexibles **Haz tu propio viaje (personaliza y reserva)** en los que eliges las fechas, la categoría de hotel, los vuelos y el ritmo de la ruta.\n\nNuestros viajes a medida destacados ahora mismo:\n• **Sur de Francia — De Marsella a Firminy** (desde 1490 €)\n• **Lyon y Basilea — Le Corbusier y el Rin** (desde 1850 €)\n\n¿Quieres más detalles de alguno de ellos o prefieres diseñar un viaje privado a medida para tu grupo?",
    "pg.chat.southernFranceBuilder": "Configurador Sur de Francia",
    "pg.chat.lyonBaselBuilder": "Configurador Lyon y Basilea",
    "pg.chat.customGroup": "Solicitar un itinerario de grupo a medida",
    "pg.chat.flights":
      "**Vuelos con Artchitectours: ayuda y condiciones**:\n\n• **Vuelos internos / domésticos**: incluidos automáticamente en los viajes que recorren varias regiones (p. ej., de Río de Janeiro a Brasilia y de Brasilia a São Paulo en Brasil, o de Doha a Abu Dabi en los EAU).\n• **Vuelos internacionales**: puedes llegar al destino por tu cuenta, con tus millas o tu aerolínea, o nuestra agencia de viajes con licencia puede organizar vuelos internacionales coordinados desde tu aeropuerto.\n• **Haz tu propio viaje**: incluye un buscador de vuelos integrado para elegir y combinar billetes de avión directamente con tu alojamiento.\n\n¿Quieres que un asesor te prepare un presupuesto completo con vuelos incluidos?",
    "pg.chat.flightQuote": "Pedir presupuesto de vuelo y viaje",
    "pg.chat.support": "Contactar con atención al cliente",
    "pg.chat.recommendations":
      "Estos son los viajes de arquitectura que más recomendamos según tus intereses:\n\n• **Movimiento moderno clásico y Le Corbusier**: Sur de Francia (Marsella/Ronchamp) y Lyon y Basilea\n• **Rascacielos modernos y Prairie School**: Chicago (Frank Lloyd Wright y Mies van der Rohe)\n• **Arquitectura nórdica y orgánica**: Finlandia (Alvar Aalto) y la arquitectura verde de Copenhague\n• **Urbanismo utópico**: Brasil (Oscar Niemeyer en Brasilia y el pabellón de arte de Inhotim)\n• **Vanguardia y arquitectura contemporánea**: Japón (Tadao Ando, SANAA y Kengo Kuma en Tokio/Kioto)\n• **Modernismo catalán y Mediterráneo**: Barcelona, Gaudí y la Cataluña contemporánea\n\n¿Qué estilo o destino te atrae más? ¡Dímelo y te muestro todos los detalles!",
    "pg.chat.recChicago": "Viaje de arquitectura a Chicago",
    "pg.chat.recFinland": "Finlandia — Alvar Aalto",
    "pg.chat.recSouthernFrance": "Sur de Francia — Le Corbusier",
    "pg.chat.recBrazil": "Brasil — Niemeyer e Inhotim",
    "pg.chat.hello":
      "¡Hola, {firstName}! Puedo ayudarte a explorar nuestros {count} viajes programados, nuestras rutas para personalizar y reservar, las opciones de vuelo, o responder a tus preguntas sobre precios e itinerarios.\n\nPrueba a preguntar: “Recomiéndame un viaje”, “Háblame del Sur de Francia”, “¿Los vuelos están incluidos?” o “Próximas salidas”.",
    "pg.chat.youreWelcome":
      "¡De nada, {firstName}! ¿Te puedo ayudar con algún otro destino o detalle?",
    "pg.chat.capabilities":
      "Puedo ayudarte con la información actualizada de los viajes de Artchitectours:\n• Itinerarios detallados, hoteles y visitas incluidas de cada viaje\n• Rutas de Haz tu propio viaje (personaliza y reserva)\n• Próximas salidas programadas y plazas disponibles\n• Precios, paquetes, pago a plazos y vuelos\n• Registrar una solicitud prioritaria para que un arquitecto asesor prepare un itinerario a tu medida",
    "pg.chat.openPage": "Abrir la página de {name}",
    "pg.chat.bookThisTrip": "Reservar este viaje",
    "pg.chat.advisorQuote": "Pedir presupuesto a un asesor: {name}",
    "pg.chat.noItinerary":
      "Todavía no tengo el itinerario día a día de {name}: la página del viaje tiene la información más reciente.",
    "pg.chat.itineraryFor": "Itinerario de {name}:",
    "pg.chat.moreDays": "\n…y {n} días más",
    "pg.chat.includedIn": "Incluido en {name}:",
    "pg.chat.includedOnPage": "La página del viaje detalla qué incluye {name}.",
    "pg.chat.notIncludedIn": "No incluido en {name}:",
    "pg.chat.exclusionsOnPage": "Consulta en la página del viaje lo que no incluye {name}.",
    "pg.chat.hotelsFor": "Hoteles de {name}:",
    "pg.chat.hotelsOnPage": "Los detalles del alojamiento de {name} están en la página del viaje.",
    "pg.chat.highlightsOf": "Lo más destacado de {name}:",
    "pg.chat.highlightsOnPage": "La página de {name} detalla todo lo más destacado.",
    "pg.chat.onRequest":
      "{name} se organiza bajo petición para tu grupo y tus fechas. Pide a un asesor un programa y un presupuesto a medida.",
    "pg.chat.pricingFor": "Precios de {name}:",
    "pg.chat.priceOnRequest": "precio bajo petición",
    "pg.chat.package": "Paquete",
    "pg.chat.durationIs": "{name} dura {duration}.",
    "pg.chat.durationOnPage": "La duración de {name} figura en la página del viaje.",
    "pg.chat.places": "{n} plazas",
    "pg.chat.departuresFor": "Salidas de {name}:",
    "pg.chat.datesOnRequest":
      "fechas bajo petición: escríbenos y te avisaremos cuando abramos nuevas fechas.",
    "pg.chat.placesLeft": "{name} tiene unas {n} plazas disponibles entre sus salidas programadas.",
    "pg.chat.placesLeftOne": "{name} tiene {n} plaza disponible entre sus salidas programadas.",
    "pg.chat.noPlaces":
      "Ahora mismo no hay plazas disponibles para {name}: escríbenos para comprobarlo.",
    "pg.chat.groupSizeOnPage": "El tamaño del grupo de {name} figura en la página del viaje.",
    "pg.chat.factDates": "Fechas: {value}",
    "pg.chat.factDuration": "Duración: {value}",
    "pg.chat.factPrice": "Precio: {value}",
    "pg.chat.factStatus": "Estado: {value}",
    "pg.chat.askAboutTrip":
      "Pregúntame por su itinerario, los hoteles, qué incluye, las opciones de vuelo, ¡o pide reservar!",
    "pg.chat.countOne":
      "Hay 1 viaje con salidas programadas, además de las rutas de Haz tu propio viaje, de un total de {total} en nuestro catálogo de arquitectura.",
    "pg.chat.countMany":
      "Hay {n} viajes con salidas programadas, además de las rutas de Haz tu propio viaje, de un total de {total} en nuestro catálogo de arquitectura.",
    "pg.chat.departingIn": "Viajes de arquitectura programados con salida en {month}:",
    "pg.chat.noneIn":
      "Ahora mismo no veo salidas programadas en {month}. ¿Quieres diseñar un viaje a medida para {month}?",
    "pg.chat.customizeFor": "Personaliza un viaje para {month}",
    "pg.chat.cheapest": "Viajes de arquitectura programados más económicos:",
    "pg.chat.motFrom": "Nuestros viajes de Haz tu propio viaje parten de 1490 € por persona.",
    "pg.chat.viewCustom": "Ver viajes a medida",
    "pg.chat.pricingContact": "Escríbenos para conocer los precios actuales y los plazos de pago.",
    "pg.chat.nextDepartures": "Próximas salidas:",
    "pg.chat.seeNextDepartures": "Ver todas las próximas salidas",
    "pg.chat.notifyDates":
      "Escribe a nuestro equipo y te avisaremos en cuanto se abran nuevas fechas.",
    "pg.chat.scheduledList": "Viajes de arquitectura programados:",
    "pg.chat.listOutro":
      "Además, rutas para personalizar y reservar: Sur de Francia, Lyon y Basilea.\n\n¡Pregúntame por cualquier destino para ver el itinerario y los hoteles, o pide un presupuesto!",
    "pg.chat.noScheduled":
      "Ahora mismo no hay viajes con salidas programadas: ¡pregúntame por nuestros viajes a medida!",
    "pg.chat.makeYourOwn": "Haz tu propio viaje",
    "pg.chat.fallback":
      "¡Puedo ayudarte a explorar cualquiera de nuestros viajes de arquitectura, {firstName}! Puedes preguntar:\n• “Recomiéndame un viaje” / “¿Adónde debería ir?”\n• “Háblame del Sur de Francia” o “Chicago”\n• “¿Los vuelos están incluidos?” / “¿Cómo funciona la reserva?”\n• “El viaje más barato” / “Viajes en octubre”\n• “Quiero reservar” para hablar directamente con un asesor",
    "pg.chat.recommendLink": "Recomiéndame un viaje",
    "pg.chat.allScheduled": "Todos los viajes programados",
    "pg.chat.leadRequest": "Me gustaría que un asesor me contactara con un presupuesto para {name}",
    "pg.chat.thisTrip": "este viaje",
    "pg.chat.recommendRequest": "¿Me puedes recomendar un viaje?",
    "pg.chat.sugItinerary": "Itinerario de {name}",
    "pg.chat.sugIncluded": "¿Qué incluye?",
    "pg.chat.sugPrice": "¿Cuánto cuesta?",
    "pg.chat.sugQuote": "Pedir presupuesto: {name}",
    "pg.chat.sugRecommend": "Recomiéndame un viaje",
    "pg.chat.sugCustomize": "Viajes para personalizar y reservar",
    "pg.chat.sugFlights": "¿Los vuelos están incluidos?",
    "pg.chat.sugNext": "Próximas salidas",
  },
  fr: {
    "pg.site.title": "Voyages d'architecture guidés par des architectes | Artchitectours",
    "pg.site.description":
      "Voyages d'architecture conçus et guidés par des architectes : départs de groupe programmés et itinéraires sur mesure vers les bâtiments, agences et villes incontournables du monde entier.",
    "pg.notFound.metaTitle": "Page introuvable | Artchitectours",
    "pg.notFound.title": "Page introuvable",
    "pg.notFound.text": "La page que vous recherchez n'existe pas ou a été déplacée.",
    "pg.notFound.goHome": "Retour à l'accueil",
    "pg.error.title": "Cette page ne s'est pas chargée",
    "pg.error.text":
      "Une erreur s'est produite de notre côté. Vous pouvez actualiser la page ou revenir à l'accueil.",
    "pg.error.retry": "Réessayer",
    "pg.a11y.primaryNav": "Menu principal",
    "pg.a11y.primaryNavMobile": "Menu principal (mobile)",
    "pg.a11y.expandNav": "Développer la navigation",
    "pg.a11y.collapseNav": "Réduire la navigation",
    "pg.a11y.breadcrumb": "Fil d'Ariane",
    "pg.a11y.goBack": "Revenir en arrière",
    "pg.a11y.goBackPrevious": "Revenir à la page précédente",
    "pg.a11y.goBackTo": "Revenir en arrière : {label}",
    "pg.a11y.homeLink": "Accueil Artchitectours",
    "pg.a11y.emailSpoken": "{label} : {user} arobase {domain} point {tld}",
    "pg.nav.trips": "VOYAGES ·",
    "pg.nav.nextDepartures": "Prochains départs",
    "pg.nav.destinations": "Destinations",
    "pg.nav.makeYourOwnTrip": "Créez votre propre voyage",
    "pg.nav.club": "CLUB ·",
    "pg.nav.clubHome": "CLUB de voyages d'architecture",
    "pg.nav.privileges": "Privilèges membres",
    "pg.nav.services": "SERVICES DE VOYAGE ·",
    "pg.nav.groupTrips": "Voyages de groupe",
    "pg.nav.customItineraries": "Itinéraires personnalisés",
    "pg.nav.corporate": "Voyages d'entreprise",
    "pg.nav.about": "À PROPOS ·",
    "pg.nav.contact": "CONTACT ·",
    "pg.nav.newsletter": "Abonnez-vous à la newsletter",
    "pg.footer.copyright": "© Artchitectours, tous droits réservés",
    "pg.footer.phoneSpain": "Espagne / International",
    "pg.footer.phoneBarcelona": "Barcelone direct",
    "pg.consent.title": "Cookies de mesure d'audience",
    "pg.consent.text":
      "Nous aimerions mesurer l'utilisation du site (pages visitées, demandes envoyées) avec Google Analytics. Aucun cookie publicitaire n'est déposé. Vous pouvez modifier votre choix à tout moment.",
    "pg.consent.privacy": "Informations sur la confidentialité",
    "pg.consent.accept": "Accepter la mesure d'audience",
    "pg.consent.decline": "Refuser",
    "pg.trips.metaTitle": "Voyages d'architecture dans le monde entier guidés par des architectes",
    "pg.trips.metaDescription":
      "Tous les voyages d'architecture d'Artchitectours : départs de groupe programmés et itinéraires proposés en Europe, dans les Amériques, en Asie et au Moyen-Orient, conçus et guidés par des architectes.",
    "pg.trips.heading": "Voyages d'architecture",
    "pg.trips.inRegion.europe": "Europe",
    "pg.trips.inRegion.mediterranean": "Europe méditerranéenne",
    "pg.trips.inRegion.america": "Amérique",
    "pg.trips.inRegion.asia": "Asie et Océanie",
    "pg.trips.inRegion.africa": "Afrique et Moyen-Orient",
    "pg.trips.filters": "Filtres",
    "pg.trips.order": "Ordre",
    "pg.trips.orderDefault": "Ordre par défaut",
    "pg.trips.orderNameAsc": "Nom (A-Z)",
    "pg.trips.orderNameDesc": "Nom (Z-A)",
    "pg.trips.orderPriceAsc": "Prix (croissant)",
    "pg.trips.orderPriceDesc": "Prix (décroissant)",
    "pg.trips.tripType": "Type de voyage",
    "pg.trips.allTypes": "Tous les types",
    "pg.trips.continent": "Continent",
    "pg.trips.allContinents": "Tous les continents",
    "pg.trips.continentEurope": "Europe",
    "pg.trips.continentAmerica": "Amérique",
    "pg.trips.continentAsia": "Asie et Océanie",
    "pg.trips.continentAfrica": "Afrique et Moyen-Orient",
    "pg.trips.date": "Date",
    "pg.trips.allDates": "Toutes les dates",
    "pg.trips.spring": "Printemps",
    "pg.trips.summer": "Été",
    "pg.trips.autumn": "Automne",
    "pg.trips.winter": "Hiver",
    "pg.trips.showing": "Affichage de {n} voyages correspondants",
    "pg.trips.clearFilters": "Réinitialiser les filtres",
    "pg.trips.noResults": "Aucun voyage ne correspond aux filtres sélectionnés",
    "pg.trips.viewAllDestinations": "Voir toutes les destinations",
    "pg.region.european-architecture": "Architecture européenne",
    "pg.region.mediterranean-european-architecture": "Architecture méditerranéenne-européenne",
    "pg.region.america": "Amérique",
    "pg.region.asia-and-oceania": "Asie et Océanie",
    "pg.region.africa-and-middle-east": "Afrique et Moyen-Orient",
    "pg.region.other": "Autres",
    "pg.nextDep.metaTitle": "Prochains départs : voyages d'architecture programmés",
    "pg.nextDep.metaDescription":
      "Prochains voyages d'architecture programmés avec des dates de départ confirmées, guidés par des architectes. Choisissez un départ et réservez votre place.",
    "pg.nextDep.heading": "Prochains départs",
    "pg.nextDep.marquee":
      "PROCHAINS DÉPARTS · PROCHAINS DÉPARTS · PROCHAINS DÉPARTS · PROCHAINS DÉPARTS · PROCHAINS DÉPARTS",
    "pg.nextDep.intro":
      "Voyages d'architecture programmés avec des dates de départ confirmées, guidés par des architectes. Pour d'autres dates ou un groupe privé,",
    "pg.nextDep.contactUs": "contactez-nous",
    "pg.nextDep.code": "CODE :",
    "pg.dest.metaTitle": "Destinations de voyages d'architecture par région",
    "pg.dest.metaDescription":
      "Voyages d'architecture par région, conçus et guidés par des architectes : Europe, Méditerranée, Amériques, Asie et Océanie, Afrique et Moyen-Orient.",
    "pg.dest.listName": "Régions des voyages d'architecture",
    "pg.dest.marquee": "DESTINATIONS · DESTINATIONS · DESTINATIONS · DESTINATIONS · DESTINATIONS",
    "pg.dest.heading": "Voyages d'architecture par région",
    "pg.dest.intro":
      "L'architecture ne s'arrête jamais. Choisissez une région ci-dessous pour accéder directement aux départs, aux monuments et aux agences que nous y avons sélectionnés.",
    "pg.dest.viewTrips": "Voir les voyages",
    "pg.dest.summary": "{trips} voyages dans {regions} régions",
    "pg.dest.browseAll": "Voir la liste complète →",
    "pg.regionPage.european-architecture.h1": "Voyages d'architecture en Europe",
    "pg.regionPage.european-architecture.title":
      "Voyages d'architecture européenne guidés par des architectes",
    "pg.regionPage.european-architecture.intro":
      "Voyages d'architecture en Europe centrale et du Nord, conçus et guidés par des architectes : maîtres du modernisme, agences contemporaines et les villes qui les ont façonnés.",
    "pg.regionPage.mediterranean-european-architecture.h1":
      "Voyages d'architecture en Méditerranée",
    "pg.regionPage.mediterranean-european-architecture.title":
      "Voyages d'architecture méditerranéenne guidés par des architectes",
    "pg.regionPage.mediterranean-european-architecture.intro":
      "Voyages d'architecture autour de la Méditerranée et en Europe du Sud, conçus et guidés par des architectes : centres historiques, modernisme et grandes œuvres contemporaines.",
    "pg.regionPage.america.h1": "Voyages d'architecture dans les Amériques",
    "pg.regionPage.america.title":
      "Voyages d'architecture dans les Amériques guidés par des architectes",
    "pg.regionPage.america.intro":
      "Voyages d'architecture en Amérique du Nord, centrale et du Sud, conçus et guidés par des architectes : des villes de gratte-ciel au modernisme latino-américain.",
    "pg.regionPage.asia-and-oceania.h1": "Voyages d'architecture en Asie et en Océanie",
    "pg.regionPage.asia-and-oceania.title":
      "Voyages d'architecture en Asie et en Océanie guidés par des architectes",
    "pg.regionPage.asia-and-oceania.intro":
      "Voyages d'architecture en Asie et en Océanie, conçus et guidés par des architectes : cultures constructives traditionnelles et architecture contemporaine.",
    "pg.regionPage.africa-and-middle-east.h1":
      "Voyages d'architecture en Afrique et au Moyen-Orient",
    "pg.regionPage.africa-and-middle-east.title":
      "Voyages d'architecture en Afrique et au Moyen-Orient",
    "pg.regionPage.africa-and-middle-east.intro":
      "Voyages d'architecture en Afrique et au Moyen-Orient, conçus et guidés par des architectes : médinas historiques, villes nouvelles et grandes œuvres contemporaines.",
    "pg.regionPage.other.h1": "Voyages d'architecture : {name}",
    "pg.regionPage.other.title": "Voyages d'architecture : {name}",
    "pg.regionPage.other.intro":
      "Voyages d'architecture ({name}), conçus et guidés par des architectes.",
    "pg.regionPage.metaCount": "{n} voyages.",
    "pg.regionPage.notFound": "Destination introuvable",
    "pg.regionPage.seeAll": "Voir toutes les destinations",
    "pg.regionPage.marquee": "{region} · VOYAGES D'ARCHITECTURE · CONÇUS PAR DES ARCHITECTES",
    "pg.regionPage.tripsLabel": "Voyages : {region}",
    "pg.regionPage.otherRegions": "Autres régions",
    "pg.regionPage.browseAll": "Voir tous les voyages",
    "pg.landing.tripsLabel": "Voyages : {place}",
    "pg.landing.tripsHeading": "Voyages d'architecture à {place}",
    "pg.landing.noTrips":
      "Aucun voyage n'est programmé ici pour le moment. Découvrez tous nos voyages ou demandez-nous un itinéraire sur mesure.",
    "pg.landing.cities": "Villes",
    "pg.landing.nearby": "Destinations proches",
    "pg.landing.upcoming": "Prochains départs",
    "pg.landing.placesLeft": "{n} places restantes",
    "pg.landing.testimonials": "Ce que disent nos voyageurs",
    "pg.landing.faq": "Questions fréquentes",
    "pg.landing.ctaTitle": "Préparez votre voyage d'architecture",
    "pg.landing.ctaLabel": "Créez votre propre voyage",
    "pg.landing.video": "Vidéo",
    "pg.landing.more": "En savoir plus",
    "pg.landing.previewBanner": "Aperçu : cette version n'est pas publique et n'est pas indexée",
    "pg.services.metaTitle": "Services de voyages d'architecture pour groupes et entreprises",
    "pg.services.metaDescription":
      "Services de voyages d'architecture : voyages d'étudiants pour les universités, itinéraires sur mesure pour les groupes professionnels et voyages d'entreprise, conçus par des architectes.",
    "pg.services.crumb": "Services de voyage",
    "pg.services.group.metaTitle": "Voyages d'architecture pour groupes universitaires",
    "pg.services.group.metaDescription":
      "Voyages d'architecture éducatifs pour étudiants, préparés avec les universités et les enseignants : crédits académiques, hébergement économique, visites et rencontres avec des architectes locaux.",
    "pg.services.group.crumb": "Voyages d'étudiants",
    "pg.services.custom.metaTitle": "Voyages d'architecture et itinéraires sur mesure",
    "pg.services.custom.metaDescription":
      "Voyages d'architecture sur mesure pour groupes et particuliers : conception de l'itinéraire, documentation, rencontres avec des architectes et logistique complète du voyage.",
    "pg.services.custom.crumb": "Itinéraires sur mesure",
    "pg.services.corporate.metaTitle":
      "Voyages d'entreprise autour de l'architecture et séminaires professionnels",
    "pg.services.corporate.metaDescription":
      "Voyages d'architecture pour entreprises et groupes professionnels : séminaires, relations clients et voyages d'équipe autour de l'architecture et du design.",
    "pg.services.corporate.crumb": "Voyages d'entreprise",
    "pg.services.group.tag": "Éducatif",
    "pg.services.group.t": "Voyages d'étudiants en groupe",
    "pg.services.group.subtitle": "Voyages d'architecture universitaires et académiques",
    "pg.services.group.body":
      "Voyages éducatifs conçus pour les étudiants en collaboration avec les plus prestigieuses universités d'architecture — rigueur académique, logistique économique, auberges de jeunesse et accords de crédits universitaires.",
    "pg.services.group.detail1":
      "Accords avec les universités pour que les programmes de voyage soient reconnus comme crédits académiques universitaires",
    "pg.services.group.detail2":
      "Préparé main dans la main avec l'enseignant responsable du groupe pour une organisation parfaite du voyage",
    "pg.services.group.detail3":
      "Hébergement en auberges de jeunesse ou pensions et trajets en autocar pour optimiser le budget des étudiants",
    "pg.services.group.detail4":
      "Libre à vous de suivre l'itinéraire proposé ou de définir le vôtre avec nos conseils d'experts",
    "pg.services.group.detail5":
      "Organisation de présentations, de séminaires et de rencontres avec des architectes et designers locaux",
    "pg.services.group.detail6":
      "Gestion logistique complète : transport, hébergement, assistance, visas et billets de musées",
    "pg.services.group.enquireLabel": "Planifier un voyage étudiant",
    "pg.services.custom.tag": "Thématique",
    "pg.services.custom.t": "Itinéraires sur mesure",
    "pg.services.custom.subtitle": "Séminaires professionnels, ateliers et voyages d'associations",
    "pg.services.custom.body":
      "Nous organisons votre voyage d'architecture, vos visites, activités, séminaires et événements pour les professionnels, les ordres d'architectes et les organisations du design — avec des itinéraires sur mesure conçus selon vos besoins précis.",
    "pg.services.custom.detail1":
      "Voyages et visites guidées conçus pour les professionnels, en collaboration avec les ordres d'architectes et des entreprises privées",
    "pg.services.custom.detail2":
      "Les itinéraires et les voyages sont conçus comme des séminaires-ateliers pour la formation des professionnels",
    "pg.services.custom.detail3":
      "La grande adaptabilité des propositions de nos architectes locaux fait le succès de nos voyages d'étude pour professionnels",
    "pg.services.custom.detail4":
      "Un voyage d'architecture bien préparé peut s'inscrire dans la stratégie marketing d'une entreprise, publique ou privée",
    "pg.services.custom.detail5":
      "Architectes et urbanistes actualisent leurs méthodes de travail grâce à des séminaires et des rencontres avec d'autres experts",
    "pg.services.custom.detail6":
      "Nous préparons le voyage d'architecture de votre groupe selon ses centres d'intérêt : nos itinéraires sont conçus sur mesure pour chaque client",
    "pg.services.custom.enquireLabel": "Demander un devis sur mesure",
    "pg.services.corporate.tag": "Professionnel",
    "pg.services.corporate.t": "Voyages d'entreprise",
    "pg.services.corporate.subtitle": "Événements de direction, networking et voyages sur mesure",
    "pg.services.corporate.body":
      "Chez Artchitectours, nous avons une longue expérience de l'organisation de voyages et d'activités sur mesure pour les groupes d'entreprise et les particuliers, toujours centrés sur l'architecture, l'art et le networking professionnel, à un coût raisonnable.",
    "pg.services.corporate.detail1":
      "Conseils sur le meilleur itinéraire selon l'objectif du voyage ou de la visite guidée",
    "pg.services.corporate.detail2":
      "Recherche et documentation sur les sites et les villes à visiter",
    "pg.services.corporate.detail3":
      "Réservation de salles et organisation de présentations et de séminaires",
    "pg.services.corporate.detail4":
      "Contacts sur place avec des architectes et designers renommés",
    "pg.services.corporate.detail5":
      "Gestion complète de la logistique du voyage (transport, hébergement, assistance, visas, etc.)",
    "pg.services.corporate.detail6": "Achat de billets pour les musées, concerts et expositions",
    "pg.services.corporate.enquireLabel": "Demande pour entreprise",
    "pg.services.handle.itinerary":
      "Conseils sur l'itinéraire adaptés à l'objectif de votre voyage ou visite guidée",
    "pg.services.handle.rooms":
      "Réservation de salles et organisation de présentations et de séminaires",
    "pg.services.handle.contacts": "Contacts sur place avec des architectes et designers renommés",
    "pg.services.handle.research": "Recherche et documentation sur les sites et villes à visiter",
    "pg.services.handle.logistics":
      "Gestion logistique complète : transport, hébergement, assistance, visas et plus encore",
    "pg.services.handle.tickets": "Achat de billets pour les musées et les expositions",
    "pg.services.group.narrative1":
      "Voyages et activités de fin d'études et collaborations inter-universitaires pour les écoles d'architecture, les universités et les formations de troisième cycle.",
    "pg.services.group.narrative2":
      "Voyages d'étudiants en collaboration avec les plus prestigieuses universités d'architecture.",
    "pg.services.group.narrative3":
      "Des voyages pour apprendre et s'amuser, grâce aux itinéraires et à l'organisation d'une équipe jeune et dynamique qui rend le voyage plus agréable à tous points de vue. Les itinéraires proposés sont semblables à ceux des professionnels, mais avec des dépenses moindres en hôtels, transports et repas.",
    "pg.services.group.narrative4":
      "Des propositions pour que les étudiants en tirent le meilleur parti : auberges de jeunesse ou pensions pour l'hébergement, vols à bas prix ou pas d'avion lorsque ce n'est pas nécessaire, et autocar dès que possible.",
    "pg.services.group.callout1.title": "Crédits académiques",
    "pg.services.group.callout1.body":
      "Nous avons des accords avec des universités pour que ces voyages d'étudiants soient reconnus comme crédits académiques universitaires.",
    "pg.services.group.callout2.title": "Collaboration avec les enseignants",
    "pg.services.group.callout2.body":
      "Nous travaillons main dans la main avec l'enseignant responsable du groupe pour une organisation parfaite et une intégration au programme du cours.",
    "pg.services.custom.narrative1":
      "Voyages et visites guidées conçus pour les professionnels, en collaboration avec les ordres d'architectes et des entreprises privées.",
    "pg.services.custom.narrative2":
      "Les itinéraires et les voyages sont conçus comme des séminaires-ateliers pour la formation des architectes et des urbanistes.",
    "pg.services.custom.narrative3":
      "La grande adaptabilité des propositions de nos architectes locaux, avec le plus grand soin apporté à toute la logistique, garantit le succès de nos voyages d'étude professionnels.",
    "pg.services.custom.callout1.title": "Marketing et relations clients",
    "pg.services.custom.callout1.body":
      "Un voyage d'architecture bien préparé renforce les relations avec les clients et transmet les valeurs de l'entreprise à travers la découverte partagée de l'architecture.",
    "pg.services.custom.callout2.title": "Séminaires professionnels",
    "pg.services.custom.callout2.body":
      "Les architectes actualisent leurs méthodes de travail grâce à des séminaires ciblés, des tables rondes d'experts et des visites de chantiers.",
    "pg.services.corporate.narrative1":
      "Chez Artchitectours, nous avons une longue expérience de l'organisation de voyages et d'activités sur mesure pour les groupes d'entreprise et les institutions.",
    "pg.services.corporate.narrative2":
      "Nous proposons une large gamme de services de voyages d'architecture, en privilégiant toujours une qualité sans compromis à un coût raisonnable.",
    "pg.services.corporate.narrative3":
      "Nos clients comptent des universités de premier plan, des ordres d'architectes, des agences de design et des organisations privées.",
    "pg.services.corporate.collective1.title": "Groupes d'étudiants",
    "pg.services.corporate.collective1.body":
      "Voyages, activités, séminaires et événements pour les écoles d'architecture, les universités et les formations de troisième cycle.",
    "pg.services.corporate.collective2.title": "Groupes professionnels",
    "pg.services.corporate.collective2.body":
      "Voyages, activités, séminaires et événements destinés aux professionnels, ordres et entreprises du secteur de la construction ou du design.",
    "pg.services.corporate.collective3.title": "Entreprises et particuliers",
    "pg.services.corporate.collective3.body":
      "Voyages, activités, séminaires et événements sur mesure pour les professionnels, les amoureux de l'architecture et les clients d'entreprise.",
    "pg.services.ctaEyebrow": "Besoin d'une proposition personnalisée ?",
    "pg.services.ctaTitle": "Voyages d'architecture sur mesure",
    "pg.services.ctaBody":
      "Notre équipe collabore directement avec les responsables d'universités, les enseignants et les dirigeants d'entreprise pour concevoir des itinéraires sur mesure.",
    "pg.services.academicAdvantage": "Avantage académique {n}",
    "pg.services.professionalFocus": "Focus professionnel {n}",
    "pg.services.collective": "Public {n}",
    "pg.services.exploreCollective": "Découvrir : {title} →",
    "pg.services.weTakeCare": "Nous nous occupons de :",
    "pg.services.tailorMadeScope": "Périmètre sur mesure :",
    "pg.services.targetCollectives": "Publics et organisations concernés :",
    "pg.services.executiveScope": "Périmètre et services pour les entreprises :",
    "pg.services.eyebrow": "Services de voyages d'architecture",
    "pg.services.heading": "Solutions de voyage spécialisées",
    "pg.services.intro":
      "Choisissez un service spécialisé ci-dessous pour découvrir des itinéraires personnalisés, des accords académiques et des séminaires professionnels.",
    "pg.services.serviceNumber": "Service {n}",
    "pg.services.explore": "Découvrir le service",
    "pg.services.handleEyebrow": "Gestion complète",
    "pg.services.handleHeading": "Une logistique d'architecture de bout en bout",
    "pg.about.metaTitle":
      "À propos d'Artchitectours : des voyages d'architecture conçus par des architectes",
    "pg.about.metaDescription":
      "Artchitectours conçoit des voyages, des visites et des événements d'architecture avec un réseau d'architectes locaux, depuis son siège de Barcelone. Mission, réseau, avis et RSE.",
    "pg.about.crumb": "À propos",
    "pg.about.missionHeading": "Votre partenaire voyages et événements dans le monde entier",
    "pg.about.mission1":
      "Artchitectours est une agence de voyages, de visites et d'événements spécialisée en architecture et en urbanisme. Nous avons commencé en 2005 par des visites guidées avec des architectes à Barcelone et, depuis, notre vocation est de nous développer en couvrant de nouveaux pays et de nouvelles villes dans le monde entier.",
    "pg.about.mission2":
      "Notre équipe, composée d'architectes collaborateurs locaux du monde entier, s'attache à faire connaître l'architecture, l'urbanisme et le design avec passion et savoir. Notre siège est à Barcelone, où notre équipe d'architectes conçoit et prépare votre voyage ou votre événement sur mesure.",
    "pg.about.mission3":
      "Nous travaillons avec des agences d'architecture, des ordres et des universités, ainsi qu'avec des agences de tourisme et d'événementiel du monde entier, en créant des voyages thématiques autour de l'architecture, de l'art et du design.",
    "pg.about.mission4":
      "Chaque itinéraire est conçu et vérifié par un architecte en exercice, et non par un voyagiste généraliste : de la première visite sur place au programme final publié, l'objectif reste le même — se rapprocher des bâtiments, des personnes qui les ont créés et des villes qui se sont développées autour d'eux.",
    "pg.about.mission5":
      "Aujourd'hui, cela représente un réseau permanent de collaborateurs locaux sur le terrain en Europe, dans les Amériques et au-delà, pour que chaque voyage que nous organisons — aussi loin soit-il de Barcelone — ouvre les portes qu'une visite purement commerciale ne pourrait jamais ouvrir.",
    "pg.about.licensed": "Agence de voyages agréée · Siège à Barcelone",
    "pg.about.logoCaption":
      "La confiance des écoles d'architecture, des agences et des institutions du monde entier",
    "pg.about.statCountries": "Pays visités",
    "pg.about.statClients": "Clients par an",
    "pg.about.statFounded": "Fondée à Barcelone",
    "pg.about.csrHeading": "Responsabilité sociale des entreprises",
    "pg.about.csrIntro":
      "Chez Artchitectours, nous sommes conscients de l'impact profond des voyages et de l'architecture sur les communautés locales et l'environnement. Notre engagement RSE reflète notre attachement à des pratiques éthiques et durables.",
    "pg.about.unicefTag": "Partenaire depuis 2021",
    "pg.about.unicef1":
      "Depuis 2021, Artchitectours fait partie du programme Pymes Amigas de l'UNICEF, une initiative destinée aux petites et moyennes entreprises, associations professionnelles et autres acteurs du secteur privé engagés pour l'enfance et le développement durable. Nous versons chaque année un don au programme « Multiplica por la Infancia » de l'UNICEF Espagne, qui regroupe de nombreuses petites contributions pour en multiplier l'impact.",
    "pg.about.unicef2":
      "Les entités Multiplica soutiennent Escuelas para África (Écoles pour l'Afrique), une initiative lancée en 2004 avec la Fondation Nelson Mandela et la Fondation Peter Krämer pour construire des écoles adaptées aux enfants — des lieux sûrs qui associent l'éducation à l'accès à l'eau, aux soins, à l'alimentation et à l'assainissement.",
    "pg.about.unicefStat1": "Enfants aidés depuis 2005",
    "pg.about.unicefStat2":
      "Pays africains, avec une attention particulière aux enfants en situation de handicap",
    "pg.about.altUnicefField": "Programme de terrain de l'UNICEF auprès des enfants",
    "pg.about.altUnicefPartnership":
      "Artchitectours et l'UNICEF Espagne scellent le partenariat Pymes Amigas",
    "pg.about.altUnicefSigning": "Signature de l'accord Pymes Amigas de l'UNICEF",
    "pg.about.unicefCaption":
      "Le PDG d'Artchitectours, M. Jordi Puig, avec Mme Anna Folch, membre du conseil d'administration du Comité espagnol de l'UNICEF.",
    "pg.about.co2Heading": "Empreinte CO₂",
    "pg.about.co2Tag": "Compensation carbone",
    "pg.about.co2Text":
      "Notre engagement envers l'environnement est une priorité qui guide toutes nos actions. Grâce à notre partenariat avec Sustainable Travel International (STI) — une organisation qui met en relation voyageurs et entreprises avec des projets de compensation carbone vérifiés depuis 2002 —, nous compensons 100 % des émissions de CO₂ générées par nos voyages, en investissant dans des projets internationaux audités qui protègent des écosystèmes vulnérables et favorisent les énergies renouvelables.",
    "pg.about.co2Trip1": "Finlande · Alvar Aalto",
    "pg.about.co2Trip2": "Barcelone · Architecture héritée",
    "pg.about.co2Trip3": "Japon",
    "pg.about.altForest": "Zone de conservation forestière",
    "pg.about.altCo2Badge": "CO2 — engagés pour l'environnement",
    "pg.about.co2ColTrip": "Voyage",
    "pg.about.co2ColDays": "Jours",
    "pg.about.co2ColOffset": "CO₂ compensé",
    "pg.about.co2Beyond1":
      "Au-delà de la compensation, nous choisissons des hôtels, restaurants et transporteurs aux pratiques responsables, privilégions les itinéraires à pied et les documents dématérialisés, et prévoyons des visites de bâtiments certifiés",
    "pg.about.co2BeyondOr": "ou",
    "pg.about.co2Beyond2":
      "— pour découvrir sur place l'architecture verte et la régénération urbaine dans des villes comme Copenhague, Vienne ou Medellín.",
    "pg.about.co2Projects": "Projets que nous soutenons",
    "pg.about.project1.alt": "Architecture verte à Copenhague",
    "pg.about.project1.label": "Copenhague",
    "pg.about.project2.alt": "Conservation communautaire au bord de l'Amazone",
    "pg.about.project2.label": "Amazonie",
    "pg.about.project3.alt": "Parc éolien d'énergie renouvelable",
    "pg.about.project3.label": "Parc éolien",
    "pg.about.project4.alt": "Protection de l'habitat des aras",
    "pg.about.project4.label": "Aras",
    "pg.about.project5.alt": "Culture durable du café",
    "pg.about.project5.label": "Café",
    "pg.about.project6.alt": "Protection de l'habitat des gorilles",
    "pg.about.project6.label": "Gorilles",
    "pg.about.project7.alt": "Protection des habitats lacustres",
    "pg.about.project7.label": "Zones humides",
    "pg.about.principle1.title": "Voyage durable",
    "pg.about.principle1.body":
      "Nous privilégions les options de voyage respectueuses de l'environnement et soutenons les entreprises locales pour réduire notre empreinte carbone.",
    "pg.about.principle2.title": "Lien avec les communautés",
    "pg.about.principle2.body":
      "Nos circuits sont conçus pour respecter les cultures locales et favoriser un véritable échange avec les communautés que nous visitons.",
    "pg.about.principle3.title": "Éducation et sensibilisation",
    "pg.about.principle3.body":
      "Nous sensibilisons à la conservation du patrimoine architectural et au design durable à travers nos programmes de voyage.",
    "pg.about.principle4.title": "Partenariats locaux",
    "pg.about.principle4.body":
      "Une partie de nos bénéfices est reversée à des organisations locales œuvrant pour la conservation, l'éducation et le développement communautaire.",
    "pg.about.principle5.title": "Développement des équipes",
    "pg.about.principle5.body":
      "Nous investissons dans la formation de notre propre équipe afin que des pratiques socialement responsables guident chaque voyage que nous concevons.",
    "pg.about.clientsTitle":
      "La confiance des ordres, des universités et des agences internationales",
    "pg.about.clientsIntro":
      "Nos principaux clients sont des agences d'architecture, des ordres d'architectes et des universités d'architecture, ainsi que des agences de tourisme et d'événementiel — tous à la recherche de voyages thématiques d'architecture, et non d'un simple voyage touristique. Nos services spécialisés en programmes d'architecture, d'art et de design sont parfaitement adaptés aux besoins spécifiques de nos clients et apportent une forte valeur ajoutée à chaque programme organisé.",
    "pg.about.featuredTitle": "Partenaires institutionnels à la une",
    "pg.about.clientsCtaEyebrow": "Programmes d'architecture et voyages incentive sur mesure",
    "pg.about.clientsCtaQuote":
      "« Confiez-nous votre activité ou votre voyage incentive et nous dépasserons vos attentes ! »",
    "pg.about.partnersBadge": "Plus de 60 partenaires internationaux",
    "pg.about.sinceBadge": "Depuis 2005",
    "pg.about.bookingIntro1":
      "Nos circuits, événements et programmes de voyage s'adressent principalement à la mise à jour des compétences professionnelles des architectes, ingénieurs, entreprises et organisations, ainsi qu'aux voyages d'études universitaires.",
    "pg.about.bookingIntro2":
      "Arquitectura Lúdica S.L. agit en tant qu'organisateur de l'ensemble du voyage, de la visite guidée ou de l'événement (licence d'agence de voyages GC-002939), avec le droit de sous-traiter à des agences de voyages, voyagistes et prestataires tous les services nécessaires (vols, hôtels, bus, restaurants, etc.).",
    "pg.about.bookingIntro3":
      "Les visites comprennent un programme professionnel complet conçu spécifiquement pour les architectes, ce qui permet de déduire les frais du voyage. Les visites et les voyages ont lieu avec un nombre minimum de participants.",
    "pg.about.travelRule1.title": "1) Acceptation écrite de l'offre :",
    "pg.about.travelRule1.body":
      "Le client accepte par écrit, via le formulaire d'inscription ou par e-mail, l'offre émise par Arquitectura Lúdica S.L. et communiquée sur le site web ou en PDF. L'acceptation de l'offre engage le client.",
    "pg.about.travelRule2.title": "2) Paiement du circuit :",
    "pg.about.travelRule2.body":
      "Le client devra régler le prix de l'ensemble du circuit réservé auprès d'Arquitectura Lúdica S.L. après confirmation de la disponibilité. À réception de ce paiement, la commande engage le voyagiste.",
    "pg.about.travelRule3.title": "3) Nombre minimum de participants :",
    "pg.about.travelRule3.body":
      "Si le nombre minimum de participants requis n'est pas atteint à la date fixée pour chaque voyage, celui-ci sera annulé et le paiement de la réservation effectué auprès d'Arquitectura Lúdica S.L. sera remboursé.",
    "pg.about.travelRule4.title": "4) Annulation pour non-paiement :",
    "pg.about.travelRule4.body":
      "Si le client n'effectue pas les paiements de l'offre émise par le voyagiste après l'avoir acceptée, le voyagiste a le droit d'annuler le contrat. Dans ce cas, Arquitectura Lúdica S.L. a le droit de facturer des frais d'annulation.",
    "pg.about.travelRule6.title": "6) Ajustements d'horaires :",
    "pg.about.travelRule6.body":
      "Le voyagiste se réserve le droit de modifier les horaires en fonction de la disponibilité des services et des conditions météorologiques.",
    "pg.about.travelRule7.title": "7) Tarifs selon la taille du groupe :",
    "pg.about.travelRule7.body":
      "Les prix indiqués s'entendent par personne pour un groupe d'une taille minimale définie.",
    "pg.about.travelRule8.title": "8) TVA non comprise :",
    "pg.about.travelRule8.body": "Tous les prix indiqués s'entendent hors TVA.",
    "pg.about.travelRule9.title": "9) Révisions liées aux sous-traitants :",
    "pg.about.travelRule9.body":
      "Arquitectura Lúdica S.L. se réserve le droit de modifier les prix en cas de variations imprévues des tarifs des sous-traitants.",
    "pg.about.travelRule10.title": "10) Force majeure :",
    "pg.about.travelRule10.body":
      "Droit de modifier les dates sans engager sa responsabilité en cas de force majeure (par ex. grève du personnel des compagnies aériennes).",
    "pg.about.travelRule11.title": "11) Révision des prix et des dates :",
    "pg.about.travelRule11.body":
      "Les prix des voyages combinés peuvent être révisés jusqu'à 20 jours avant le départ en cas de variation des taux de change, des transports, des taxes ou du carburant.",
    "pg.about.travelPenaltiesTitle":
      "5) Politique d'annulation et barème des pénalités des prestations terrestres (services de voyage)",
    "pg.about.tourRule1.title": "1) Acceptation écrite de l'offre :",
    "pg.about.tourRule1.body":
      "Le client doit accepter par écrit (par e-mail ou contrat) l'offre émise par Artchitectours. L'acceptation de l'offre engage le client.",
    "pg.about.tourRule2.title": "2) Acompte de 50 % :",
    "pg.about.tourRule2.body":
      "Le client doit verser à titre d'acompte, avant la visite et après confirmation de la disponibilité, 50 % du prix de l'ensemble du circuit contracté par écrit.",
    "pg.about.tourRule3.title": "3) Second paiement et majorations :",
    "pg.about.tourRule3.body":
      "Le second paiement des services contractés doit être effectué au plus tard 10 jours avant la date de la visite. Les visites les dimanches et jours fériés font l'objet d'une majoration de 20 %.",
    "pg.about.tourRule4.title": "4) Droits en cas de non-paiement :",
    "pg.about.tourRule4.body":
      "Si le client n'effectue pas l'ensemble des paiements, Artchitectours se réserve le droit d'annuler le contrat et de facturer les frais d'annulation applicables.",
    "pg.about.toursPenaltiesTitle":
      "5) Politique d'annulation et barème des pénalités (visites guidées et escapades)",
    "pg.about.toursPenaltiesNotice":
      "Juridiction : tout litige sera soumis exclusivement aux tribunaux de Barcelone (Espagne).",
    "pg.about.legal1.title": "Avis relatif à la réglementation des voyages à forfait",
    "pg.about.legal1.body":
      "Les itinéraires ne sont pas des forfaits touristiques au sens de la réglementation sur les voyages à forfait ; les conditions générales des voyages à forfait ne s'appliquent donc pas. Cela concerne principalement le droit des participants d'annuler un voyage gratuitement ou moyennant des frais de dossier. Les clauses 5 s'appliquent à toutes les annulations.",
    "pg.about.legal2.title": "Exclusions et documents personnels",
    "pg.about.legal2.body":
      "Exclusions : visas, taxes d'aéroport, taxes d'entrée/de sortie, certificats de vaccination, frais de stationnement, extras (cafés, vins, spiritueux, eaux minérales), régimes alimentaires particuliers, blanchisserie et repassage, services hôteliers optionnels.\n\nResponsabilité de l'utilisateur : tous les utilisateurs (y compris les enfants) doivent avoir en règle leurs documents personnels, familiaux, de visa et sanitaires (passeport ou carte d'identité). L'agence décline toute responsabilité en cas de documents non conformes.",
    "pg.about.legal3.title": "Assurance voyage recommandée",
    "pg.about.legal3.body":
      "Nous recommandons vivement à tous les clients et participants de souscrire, avant le départ, une assurance voyage complète couvrant les frais d'annulation, les urgences médicales et l'interruption du voyage.",
    "pg.cmsPage.notFound": "Page introuvable",
    "pg.cmsPage.notFoundText": "Cette page est introuvable ou n'est plus publiée.",
    "pg.cmsPage.returnHome": "Retour à l'accueil",
    "pg.cmsPage.eyebrow": "Artchitectours · Pages spéciales",
    "pg.cmsPage.heroAlt": "Bannière",
    "pg.cmsPage.contentAlt": "Visuel du contenu",
    "pg.cmsPage.highlightAlt": "Point fort",
    "pg.cmsPage.explore": "Découvrir",
    "pg.legal.metaTitle": "Mentions légales",
    "pg.legal.metaDescription":
      "Mentions légales, conditions d'utilisation, propriété intellectuelle et informations sur la protection des données d'Artchitectours Travel.",
    "pg.legal.eyebrow": "Informations officielles et conditions légales",
    "pg.legal.heading": "Mentions légales",
    "pg.legal.backHome": "Retour à l'accueil",
    "pg.legal.contact": "Contacter l'assistance",
    "pg.chat.title": "Assistant de voyage",
    "pg.chat.subtitle": "Conseiller voyages officiel d'Artchitectours",
    "pg.chat.open": "Ouvrir l'assistant de voyage",
    "pg.chat.close": "Fermer",
    "pg.chat.send": "Envoyer",
    "pg.chat.verified": "Contact vérifié",
    "pg.chat.editDetails": "Modifier les coordonnées",
    "pg.chat.edit": "Modifier",
    "pg.chat.placeholderName": "Saisissez votre nom complet…",
    "pg.chat.placeholderEmail": "Saisissez votre e-mail (par ex. alex@exemple.com)…",
    "pg.chat.placeholderAsk": "Posez vos questions : voyages, circuits sur mesure, vols…",
    "pg.chat.welcomeNew":
      "Bienvenue chez Artchitectours !\nJe suis votre assistant de voyages d'architecture.\n\nAvant de commencer à explorer les voyages et les destinations, pouvez-vous m'indiquer votre nom complet ?",
    "pg.chat.welcomeBack":
      "Bon retour, {name} !\nJe suis votre conseiller voyages Artchitectours. Comment puis-je vous aider aujourd'hui ? Vous pouvez m'interroger sur nos voyages programmés, nos voyages sur mesure « Créez votre propre voyage », les vols, ou me laisser vous recommander un voyage !",
    "pg.chat.niceToMeet":
      "Ravi de vous rencontrer, {name} !\n\nIndiquez votre adresse e-mail (et, si vous le souhaitez, votre téléphone) pour que notre équipe puisse vous envoyer des propositions de voyage et des devis d'itinéraires :",
    "pg.chat.invalidEmail":
      "Indiquez une adresse e-mail valide (par ex. nom@exemple.com) pour que nos conseillers en voyages d'architecture puissent vous joindre.",
    "pg.chat.allSet":
      "Merci, {name} ! Tout est prêt.\n\nComment puis-je vous aider aujourd'hui ? Vous pouvez m'interroger sur nos voyages programmés, nos voyages sur mesure « Créez votre propre voyage » (comme le Sud de la France ou Lyon et Bâle), les vols, ou me laisser vous recommander un voyage selon vos centres d'intérêt !",
    "pg.chat.allSetArchitecture":
      "Merci, {name} ! Tout est prêt.\n\nComment puis-je vous aider aujourd'hui ? Vous pouvez m'interroger sur nos voyages d'architecture programmés, nos voyages sur mesure « Créez votre propre voyage », les vols, ou me laisser vous recommander un voyage selon vos centres d'intérêt !",
    "pg.chat.enterName": "Saisissez votre nom pour commencer :",
    "pg.chat.error":
      "Une erreur s'est produite lors de la lecture des données du voyage. Veuillez réessayer.",
    "pg.chat.traveler": "Voyageur",
    "pg.chat.askMe":
      "Interrogez-moi sur les destinations, les dates, les voyages sur mesure, l'aide pour les vols ou la réservation.",
    "pg.chat.tripInquiry": "Demande de voyage d'architecture",
    "pg.chat.viewItinerary": "Voir l'itinéraire de {name}",
    "pg.chat.bookTrip": "Réserver {name}",
    "pg.chat.openBuilder": "Ouvrir le configurateur : {name}",
    "pg.chat.exploreScheduled": "Voir tous les voyages programmés",
    "pg.chat.builder": "Créez votre propre voyage",
    "pg.chat.leadIntro":
      "Excellent choix, {firstName} !\n\nJ'ai enregistré une demande de voyage prioritaire pour **{destination}** avec vos coordonnées :\n• Nom : {name}\n• E-mail : {email}",
    "pg.chat.leadPhone": "\n• Téléphone : {phone}",
    "pg.chat.leadOutro":
      "\n\nNos conseillers en voyages d'architecture à Barcelone étudieront votre demande et vous contacteront sous 24 à 48 heures avec le détail de l'itinéraire et les tarifs.\n\nEn attendant, vous pouvez explorer le voyage ou continuer à poser vos questions :",
    "pg.chat.motSouthernFrance": "Sud de la France — De Marseille à Firminy",
    "pg.chat.motLyonBasel": "Lyon et Bâle — Le Corbusier et le Rhin",
    "pg.chat.southernFrance":
      "**Sud de la France — De Marseille à Firminy** (Créez votre propre voyage)\n\n• Points forts : la Cité radieuse de Le Corbusier à Marseille, l'ensemble de Firminy-Vert et l'emblématique chapelle Notre-Dame-du-Haut à Ronchamp.\n• Durée : flexible (4 jours et plus)\n• Prix : à partir de 1 490 € par personne\n• Inclus : hôtels-boutiques design 4 étoiles, transferts privés, guide architecte expert et entrées aux musées.\n\nVous pouvez choisir vos dates de départ, la répartition des chambres et ajouter des vols :",
    "pg.chat.customizeSouthernFrance": "Personnaliser le voyage dans le Sud de la France",
    "pg.chat.bookSouthernFrance": "Réserver le Sud de la France",
    "pg.chat.advisorRoute": "Parler à un conseiller de cet itinéraire",
    "pg.chat.lyonBasel":
      "**Lyon et Bâle — Le Corbusier et le Rhin** (Créez votre propre voyage)\n\n• Points forts : le couvent dominicain Sainte-Marie de La Tourette, le quartier de la Confluence à Lyon par Coop Himmelb(l)au, le Vitra Design Museum et le campus Vitra de Bâle, avec des œuvres de Herzog & de Meuron, Zaha Hadid et Frank Gehry.\n• Durée : flexible (5 jours et plus)\n• Prix : à partir de 1 850 € par personne\n• Inclus : hôtels design sélectionnés, transport privé le long du Rhin et guides architectes privés.\n\nVous pouvez personnaliser votre itinéraire, ajouter des nuits et organiser vos vols :",
    "pg.chat.customizeLyonBasel": "Personnaliser le voyage Lyon et Bâle",
    "pg.chat.bookLyonBasel": "Réserver l'itinéraire Lyon et Bâle",
    "pg.chat.motOverview":
      "Nous proposons des voyages d'architecture flexibles **Créez votre propre voyage (personnaliser et réserver)** : vous choisissez vos dates, la catégorie d'hôtel, vos vols et le rythme de l'itinéraire.\n\nNos voyages sur mesure du moment :\n• **Sud de la France — De Marseille à Firminy** (à partir de 1 490 €)\n• **Lyon et Bâle — Le Corbusier et le Rhin** (à partir de 1 850 €)\n\nSouhaitez-vous plus de détails sur l'un d'eux, ou préférez-vous concevoir un voyage privé sur mesure pour votre groupe ?",
    "pg.chat.southernFranceBuilder": "Configurateur Sud de la France",
    "pg.chat.lyonBaselBuilder": "Configurateur Lyon et Bâle",
    "pg.chat.customGroup": "Demander un itinéraire de groupe sur mesure",
    "pg.chat.flights":
      "**Vols avec Artchitectours : assistance et conditions** :\n\n• **Vols intérieurs** : inclus automatiquement dans les voyages qui couvrent plusieurs régions (par ex. de Rio de Janeiro à Brasília et de Brasília à São Paulo au Brésil, ou de Doha à Abou Dabi aux Émirats arabes unis).\n• **Vols internationaux** : vous pouvez rejoindre la destination par vos propres moyens (miles, compagnie de votre choix), ou notre agence de voyages agréée peut organiser des vols internationaux coordonnés depuis votre aéroport.\n• **Créez votre propre voyage** : intègre un moteur de recherche de vols pour choisir et associer vos billets d'avion directement à vos hébergements.\n\nSouhaitez-vous qu'un conseiller vous prépare un devis complet incluant les vols ?",
    "pg.chat.flightQuote": "Demander un devis vol et voyage",
    "pg.chat.support": "Contacter le service client",
    "pg.chat.recommendations":
      "Voici nos voyages d'architecture les plus recommandés selon vos centres d'intérêt :\n\n• **Modernisme classique et Le Corbusier** : Sud de la France (Marseille/Ronchamp) et Lyon et Bâle\n• **Gratte-ciel modernes et Prairie School** : Chicago (Frank Lloyd Wright et Mies van der Rohe)\n• **Architecture nordique et organique** : Finlande (Alvar Aalto) et l'architecture verte de Copenhague\n• **Urbanisme utopique** : Brésil (Oscar Niemeyer à Brasília et le pavillon d'art d'Inhotim)\n• **Avant-garde et architecture contemporaine** : Japon (Tadao Ando, SANAA et Kengo Kuma à Tokyo/Kyoto)\n• **Modernisme catalan et Méditerranée** : Barcelone, Gaudí et la Catalogne contemporaine\n\nQuel style ou quelle destination vous attire le plus ? Dites-le-moi et je vous montrerai tous les détails !",
    "pg.chat.recChicago": "Voyage d'architecture à Chicago",
    "pg.chat.recFinland": "Finlande — Alvar Aalto",
    "pg.chat.recSouthernFrance": "Sud de la France — Le Corbusier",
    "pg.chat.recBrazil": "Brésil — Niemeyer et Inhotim",
    "pg.chat.hello":
      "Bonjour {firstName} ! Je peux vous aider à explorer nos {count} voyages programmés, nos itinéraires à personnaliser et réserver, les options de vol, ou répondre à vos questions sur les prix et les itinéraires.\n\nEssayez : « Recommandez-moi un voyage », « Parlez-moi du Sud de la France », « Les vols sont-ils inclus ? » ou « Prochains départs ».",
    "pg.chat.youreWelcome":
      "Avec plaisir, {firstName} ! Puis-je vous aider pour une autre destination ou un autre détail ?",
    "pg.chat.capabilities":
      "Je peux vous aider avec les informations à jour sur les voyages Artchitectours :\n• Itinéraires détaillés, hôtels et visites incluses de chaque voyage\n• Itinéraires « Créez votre propre voyage » (personnaliser et réserver)\n• Prochains départs programmés et places disponibles\n• Prix, formules, paiement échelonné et vols\n• Enregistrer une demande prioritaire pour qu'un architecte conseiller prépare un itinéraire sur mesure",
    "pg.chat.openPage": "Ouvrir la page {name}",
    "pg.chat.bookThisTrip": "Réserver ce voyage",
    "pg.chat.advisorQuote": "Demander un devis à un conseiller : {name}",
    "pg.chat.noItinerary":
      "Je n'ai pas encore l'itinéraire jour par jour de {name} — la page du voyage contient les dernières informations.",
    "pg.chat.itineraryFor": "Itinéraire de {name} :",
    "pg.chat.moreDays": "\n…et {n} jours de plus",
    "pg.chat.includedIn": "Inclus dans {name} :",
    "pg.chat.includedOnPage": "La page du voyage détaille ce qui est inclus pour {name}.",
    "pg.chat.notIncludedIn": "Non inclus dans {name} :",
    "pg.chat.exclusionsOnPage":
      "Consultez la page du voyage pour savoir ce qui n'est pas inclus dans {name}.",
    "pg.chat.hotelsFor": "Hôtels pour {name} :",
    "pg.chat.hotelsOnPage":
      "Les détails de l'hébergement pour {name} figurent sur la page du voyage.",
    "pg.chat.highlightsOf": "Points forts de {name} :",
    "pg.chat.highlightsOnPage": "La page {name} présente les points forts en détail.",
    "pg.chat.onRequest":
      "{name} est organisé sur demande pour votre groupe et vos dates. Demandez à un conseiller un programme et un budget sur mesure.",
    "pg.chat.pricingFor": "Tarifs pour {name} :",
    "pg.chat.priceOnRequest": "prix sur demande",
    "pg.chat.package": "Formule",
    "pg.chat.durationIs": "{name} dure {duration}.",
    "pg.chat.durationOnPage": "La durée de {name} est indiquée sur la page du voyage.",
    "pg.chat.places": "{n} places",
    "pg.chat.departuresFor": "Départs pour {name} :",
    "pg.chat.datesOnRequest":
      "dates sur demande — contactez-nous et nous vous dirons quand de nouvelles dates seront ouvertes.",
    "pg.chat.placesLeft": "{name} compte environ {n} places sur ses départs programmés.",
    "pg.chat.placesLeftOne": "{name} compte environ {n} place sur ses départs programmés.",
    "pg.chat.noPlaces":
      "Aucune place disponible n'est indiquée pour {name} pour le moment — contactez-nous pour vérifier.",
    "pg.chat.groupSizeOnPage":
      "La taille du groupe pour {name} est indiquée sur la page du voyage.",
    "pg.chat.factDates": "Dates : {value}",
    "pg.chat.factDuration": "Durée : {value}",
    "pg.chat.factPrice": "Prix : {value}",
    "pg.chat.factStatus": "Statut : {value}",
    "pg.chat.askAboutTrip":
      "Interrogez-moi sur son itinéraire, ses hôtels, ce qui est inclus, les options de vol, ou demandez à réserver !",
    "pg.chat.countOne":
      "Il y a 1 voyage avec des départs programmés, plus les itinéraires « Créez votre propre voyage », sur {total} voyages dans notre catalogue d'architecture.",
    "pg.chat.countMany":
      "Il y a {n} voyages avec des départs programmés, plus les itinéraires « Créez votre propre voyage », sur {total} voyages dans notre catalogue d'architecture.",
    "pg.chat.departingIn": "Voyages d'architecture programmés au départ en {month} :",
    "pg.chat.noneIn":
      "Je ne vois aucun départ programmé en {month} pour le moment. Souhaitez-vous concevoir un voyage sur mesure en {month} ?",
    "pg.chat.customizeFor": "Personnalisez un voyage en {month}",
    "pg.chat.cheapest": "Voyages d'architecture programmés les plus abordables :",
    "pg.chat.motFrom":
      "Nos voyages « Créez votre propre voyage » démarrent à partir de 1 490 € par personne.",
    "pg.chat.viewCustom": "Voir les voyages sur mesure",
    "pg.chat.pricingContact":
      "Contactez-nous pour connaître les tarifs actuels et les échéanciers de paiement.",
    "pg.chat.nextDepartures": "Prochains départs :",
    "pg.chat.seeNextDepartures": "Voir tous les prochains départs",
    "pg.chat.notifyDates":
      "Contactez notre équipe pour être prévenu dès l'ouverture de nouvelles dates.",
    "pg.chat.scheduledList": "Voyages d'architecture programmés :",
    "pg.chat.listOutro":
      "Et aussi des itinéraires à personnaliser et réserver : Sud de la France, Lyon et Bâle.\n\nInterrogez-moi sur n'importe quelle destination pour voir l'itinéraire, les hôtels, ou demander un devis !",
    "pg.chat.noScheduled":
      "Aucun voyage n'a de départ programmé pour le moment — demandez-moi nos voyages sur mesure !",
    "pg.chat.makeYourOwn": "Créez votre propre voyage",
    "pg.chat.fallback":
      "Je peux vous aider à explorer tous nos voyages d'architecture, {firstName} ! Vous pouvez demander :\n• « Recommandez-moi un voyage » / « Où devrais-je aller ? »\n• « Parlez-moi du Sud de la France » ou « Chicago »\n• « Les vols sont-ils inclus ? » / « Comment fonctionne la réservation ? »\n• « Le voyage le moins cher » / « Voyages en octobre »\n• « Je voudrais réserver » pour parler directement à un conseiller",
    "pg.chat.recommendLink": "Recommandez-moi un voyage",
    "pg.chat.allScheduled": "Tous les voyages programmés",
    "pg.chat.leadRequest": "Je souhaite qu'un conseiller me contacte avec un devis pour {name}",
    "pg.chat.thisTrip": "ce voyage",
    "pg.chat.recommendRequest": "Pouvez-vous me recommander un voyage ?",
    "pg.chat.sugItinerary": "Itinéraire de {name}",
    "pg.chat.sugIncluded": "Qu'est-ce qui est inclus ?",
    "pg.chat.sugPrice": "Combien ça coûte ?",
    "pg.chat.sugQuote": "Demander un devis : {name}",
    "pg.chat.sugRecommend": "Recommandez-moi un voyage",
    "pg.chat.sugCustomize": "Voyages à personnaliser et réserver",
    "pg.chat.sugFlights": "Les vols sont-ils inclus ?",
    "pg.chat.sugNext": "Prochains départs",
  },
};
