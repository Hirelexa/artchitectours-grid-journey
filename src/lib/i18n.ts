export type SiteLanguage = "en" | "es" | "fr";

// 06/12 translation pass: per-area label dictionaries (type-only import of
// SiteLanguage there, so no import cycle at runtime).
import { TRIP_LABELS } from "@/lib/labels/trip";
import { HOME_LABELS } from "@/lib/labels/home";
import { PAGE_LABELS } from "@/lib/labels/pages";
import { FORM_LABELS } from "@/lib/labels/forms";

export function getSiteLang(): SiteLanguage {
  let envLang = "";
  try {
    if (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_SITE_LANG) {
      envLang = import.meta.env.VITE_SITE_LANG.toString();
    }
  } catch {}
  if (
    !envLang &&
    typeof process !== "undefined" &&
    process &&
    process.env &&
    process.env.VITE_SITE_LANG
  ) {
    envLang = process.env.VITE_SITE_LANG.toString();
  }
  const clean = envLang.toLowerCase().trim();
  if (clean === "es" || clean === "spa" || clean === "spanish") return "es";
  if (clean === "fr" || clean === "fra" || clean === "french") return "fr";
  return "en";
}

const UI_DICTIONARY: Record<SiteLanguage, Record<string, string>> = {
  en: {
    "nav.home": "Home",
    "nav.trips": "Trips",
    "nav.destinations": "Destinations",
    "nav.about": "About Us",
    "nav.contact": "Contact",
    "cta.bookNow": "Book Now",
    "cta.viewDetails": "View Details",
    "label.days": "Days",
    "label.datesOnRequest": "Dates on request",
    "label.priceOnRequest": "Price on request",
    "label.open": "Open",
    "label.completed": "Completed",
    "label.soldOut": "Sold out",
    "section.highlights": "Highlights",
    "section.included": "Included",
    "section.notIncluded": "Not Included",
    "section.itinerary": "Itinerary Program",
    "newsletter.button": "Newsletter",
    "newsletter.title": "Subscribe to our Newsletter",
    "newsletter.subtitle":
      "Subscribe to our newsletter to receive the latest architecture trips, updates and news.",
    "newsletter.submit": "Subscribe",
    "newsletter.submitting": "Subscribing…",
    "newsletter.successTitle": "Welcome Aboard",
    "newsletter.successMessage": "Subscribed successfully! You will receive updates shortly.",
    "newsletter.error": "Something went wrong. Please try again.",
  },
  es: {
    "nav.home": "Inicio",
    "nav.trips": "Viajes",
    "nav.destinations": "Destinos",
    "nav.about": "Sobre Nosotros",
    "nav.contact": "Contacto",
    "cta.bookNow": "Reservar Ahora",
    "cta.viewDetails": "Ver Detalles",
    "label.days": "Días",
    "label.datesOnRequest": "Fechas bajo petición",
    "label.priceOnRequest": "Precio bajo petición",
    "label.open": "Abierto",
    "label.completed": "Completado",
    "label.soldOut": "Agotado",
    "section.highlights": "Puntos Destacados",
    "section.included": "Incluido",
    "section.notIncluded": "No Incluido",
    "section.itinerary": "Programa de Itinerario",
    "newsletter.button": "Newsletter",
    "newsletter.title": "Suscríbete a nuestra Newsletter",
    "newsletter.subtitle":
      "Suscríbete a nuestra newsletter para recibir los últimos viajes de arquitectura, novedades y actualizaciones.",
    "newsletter.submit": "Suscribirse",
    "newsletter.submitting": "Suscribiendo…",
    "newsletter.successTitle": "Bienvenido a bordo",
    "newsletter.successMessage":
      "¡Suscripción realizada con éxito! Recibirás nuestras novedades muy pronto.",
    "newsletter.error": "Algo salió mal. Por favor, inténtalo de nuevo.",
  },
  fr: {
    "nav.home": "Accueil",
    "nav.trips": "Voyages",
    "nav.destinations": "Destinations",
    "nav.about": "À Propos",
    "nav.contact": "Contact",
    "cta.bookNow": "Réserver Maintenant",
    "cta.viewDetails": "Voir Les Détails",
    "label.days": "Jours",
    "label.datesOnRequest": "Dates sur demande",
    "label.priceOnRequest": "Prix sur demande",
    "label.open": "Ouvert",
    "label.completed": "Terminé",
    "label.soldOut": "Complet",
    "section.highlights": "Points Forts",
    "section.included": "Inclus",
    "section.notIncluded": "Non Inclus",
    "section.itinerary": "Programme d'Itinéraire",
    "newsletter.button": "Newsletter",
    "newsletter.title": "Abonnez-vous à notre Newsletter",
    "newsletter.subtitle":
      "Abonnez-vous à notre newsletter pour recevoir les derniers voyages d'architecture, actualités et mises à jour.",
    "newsletter.submit": "S'abonner",
    "newsletter.submitting": "Envoi en cours…",
    "newsletter.successTitle": "Bienvenue à bord",
    "newsletter.successMessage":
      "Inscription réussie ! Vous recevrez nos actualités très prochainement.",
    "newsletter.error": "Une erreur s'est produite. Veuillez réessayer.",
  },
};

// Client feedback 02/11 (v2): every new piece of UI copy exists in the three
// site languages. Content (trips, reviews, CMS text) comes translated from the
// backend; this dictionary only covers interface labels.
const UI_DICTIONARY_0211: Record<SiteLanguage, Record<string, string>> = {
  en: {
    "tag.open": "Open trip",
    "tag.past": "Past trip",
    "tag.catalogue": "Catalogue",
    "tag.full": "Full",
    "calendar.showPast": "Show past trips",
    "calendar.hidePast": "Hide past trips",
    "calendar.pastHeading": "Past trips",
    "calendar.pastSub": "Trips whose dates have already passed",
    "cta.customizeTrip": "Customize your trip",
    "cta.viewAllTrips": "View all trips",
    "search.label": "Where do you want to go?",
    "search.placeholder": "Search a city or a country — e.g. Kyoto, Lisbon, Chicago",
    "search.clear": "Clear search",
    "search.suggestions": "Suggestions",
    "search.trips": "Trips",
    "search.places": "Destinations",
    "search.matches": "{count} trips go to {place}",
    "search.match": "1 trip goes to {place}",
    "search.noTripYet": "We don't have a trip to {place} yet – you might like…",
    "search.noMatch": "No trip matches “{query}” yet – you might like…",
    "search.sameCountry": "These trips also go to {country}:",
    "search.sameRegion": "Similar trips in {region}:",
    "search.featured": "Trips you might like:",
    "search.seeResults": "See results",
    "search.customizeTo": "Customize your trip to {place}",
    "trip.about": "About this trip",
    "trip.readMore": "Read more",
    "trip.readLess": "Read less",
    "trip.photo": "Photo {n} of {total}",
    "trip.prevPhoto": "Previous photo",
    "trip.nextPhoto": "Next photo",
    "trip.day": "Day {n}",
    "trip.accommodationNote":
      "Accommodation: you can select Artchitectours accommodation or arrange your own hotel for each travel day during booking.",
    "pdf.catalogueButton": "Download the catalogue (PDF)",
    "pdf.catalogueTitle": "Download our trips catalogue",
    "pdf.catalogueIntro":
      "Leave your email and we'll send you our catalogue of architecture trips.",
    "pdf.programmeButton": "Download the program (PDF)",
    "pdf.programmeTitle": "Download the program",
    "pdf.programmeIntro": "Leave your email and we'll send you the full program of {trip}.",
    "pdf.firstName": "First name (optional)",
    "pdf.email": "Email",
    "pdf.consent": "I have read and accept the privacy policy",
    "pdf.consentRequired": "Please accept the privacy policy to continue.",
    "pdf.newsletter": "I'd also like to receive the newsletter (optional)",
    "pdf.submit": "Send me the PDF",
    "pdf.sending": "Sending…",
    "pdf.sentEmail": "Done! We've emailed you the PDF and your download has started.",
    "pdf.sentNoEmail": "Done! Your download has started.",
    "pdf.open": "Open the PDF",
    "pdf.error": "Something went wrong. Please try again.",
    "pdf.privacy":
      "We use your email to send you this document and, only if you tick the box, our newsletter.",
    "privacy.policy": "Privacy policy",
    "reviews.title": "What our travellers say",
    "reviews.prev": "Previous review",
    "reviews.next": "Next review",
    "reviews.goTo": "Go to review {n}",
    "reviews.readMore": "Read more",
    "reviews.readLess": "Read less",
    "reviews.onGoogle": "{count} reviews on Google",
    "reviews.readOnGoogle": "Read reviews on Google",
    "reviews.pause": "Pause autoplay",
    "reviews.play": "Play autoplay",
    "contact.consent": "I have read and accept the privacy policy",
    "contact.send": "Send",
    "contact.sending": "Sending…",
    "contact.phones": "Phones by country",
    "contact.write": "Email & Skype",
    "contact.office": "Headquarters & hours",
    "contact.findUs": "Find us everywhere",
    "contact.followAlong": "Follow along",
    back: "Back",
    "footer.eyebrow": "Bespoke Architectural Journeys",
    "footer.heading": "Planning a group, corporate study, or custom itinerary?",
    "footer.intro":
      "Our practicing architect travel advisors assist with private study trips, university groups, and tailored route planning.",
    "footer.whatsapp": "WhatsApp Chat",
    "footer.inquire": "Inquire Now",
    "footer.callCenter": "Call Center",
    "footer.googleReviews": "Google reviews",
    "footer.license": "Official Registered Agency",
    "footer.ssl": "256-Bit SSL Secured",
    "footer.pci": "PCI-DSS Level 1 Safe",
    "footer.carbon": "100% Carbon Neutral",
    "footer.reforestation": "Verified Reforestation",
    "footer.about":
      "Artchitectours is a licensed international travel agency curating specialized architecture tours and study trips led by practicing architects worldwide.",
    "footer.partner": "Corporate Partner",
    "footer.unicef":
      "Supporting child welfare and sustainable educational travel initiatives internationally.",
    "footer.licensed": "Licensed Agency",
    "footer.tours": "Curated Tours",
    "footer.allTours": "All Scheduled Tours",
    "footer.services": "Services & Planning",
    "footer.builder": "Make Your Own Trip Builder",
    "footer.groups": "Private Groups & Architectural Firms",
    "footer.university": "University & Academic Study Programs",
    "footer.aboutLink": "About Artchitectours",
    "footer.contact": "Contact & Inquiries",
    "footer.legal": "Legal Note & Notice",
    "footer.phoneHelp": "Direct telephone assistance and international traveler support:",
    "footer.hours": "Mon – Fri: 09:00 – 19:00 CET",
    "footer.agency": "Licensed International Travel Agency",
    "footer.follow": "Follow Us:",
    "footer.moreInfo": "More Info",
    "footer.lessInfo": "Less Info",
    "footer.legalShort": "Legal Note",
    "clients.all": "All Clients",
    "clients.institutions": "Institutions & Colleges",
    "clients.universities": "Universities & Schools",
    "clients.firms": "Architecture & Design Firms",
    "clients.corporate": "Corporate & Travel Networks",
    "clients.search": "Search clients or locations...",
    "clients.cta": "Request Client Proposal →",
    "trip.loading": "Loading trip details…",
    "trip.loadError": "We couldn't load this trip right now.",
    "trip.loadErrorHelp":
      "Please try again in a moment, or contact us and we'll send you the programme.",
    "trip.retry": "Try again",
    "trip.tabProgram": "Program",
    "trip.tabHighlights": "Highlights",
    "trip.tabHotels": "Hotels",
    "trip.tabPrice": "Price / Terms",
    "trip.tabAddons": "Add ons",
    "trip.hotelsOnRequest": "Hotel details are confirmed on request.",
    "booking.tabTravel": "01. Travel Services (Package Programs)",
    "booking.tabTours": "02. Guided Tours & Getaways",
    "booking.tabLegal": "03. Legal Jurisdiction & Exclusions",
    "booking.licenseLabel": "Legal Travel Agency License",
    "about.company": "Company / Agency",
    "about.clients": "Clients",
    "about.reviews": "Reviews",
    "about.conditions": "Booking Conditions",
    "about.csr": "CSR",
    "passport.eyebrow": "Loyalty programme",
    "passport.heading": "Artchitectours Passport",
    "passport.trips": "Full trips & tours",
    "passport.visits": "Guided visits (4h / 8h)",
    "passport.note":
      "Your passport is updated and emailed to you after every trip or tour booked. Cannot be combined with other promotions.",
    "passport.register": "Register for the Artchitectours Passport programme now!",
    "passport.success": "Registration successful!",
    "passport.successText":
      "Thank you for joining the Artchitectours Passport programme. We have received your registration and will issue your digital passport shortly.",
    "map.open": "Open trips",
    "map.past": "Past trips",
    "map.catalogue": "Catalogue",
    "map.customize": "Customize & book",
    "marquee.header":
      "ARTCHITECTURAL TRIPS · CURATED BY ARCHITECTS · ARCHITECTURE, URBANISM AND DESIGN FOCUS · TRAVEL: LIVE THE ARCHITECTURE · TRAVEL AGENCY EXPERT IN ARCHITECTURAL TRIPS",
    "marquee.map":
      "YOU SEE THE WORLD DIFFERENTLY · ARCHITECTURE IS TO BE LIVED · EXPLORE THE WORLD'S ARCHITECTURE",
    "marquee.mapFoot":
      "· TRIPS DESIGNED BY ARCHITECTS FOR ARCHITECTS · THE WORLD IS NOT JUST TO BE VISITED; IT IS TO BE UNDERSTOOD, LIVED AND ENVISIONED ·",
    "tile.catalogue": "See our trips catalogue",
    "tile.catalogueSub": "Catalogue",
    "tile.co2": "CO₂ commitment",
    "tile.co2Sub": "Sustainability",
    "tile.club": "Travel Club",
    "tile.clubSub": "Architecture Trips Club",
    "tile.reviews": "Reviews",
    "tile.reviewsSub": "Testimonials",
    "club.passportTitle": "Your Artchitectours Passport",
    "club.passportText":
      "As a club member, you'll receive your own Passport. Each time you travel with us, you can collect a new stamp in your Passport and unlock discounts on future trips.",
    "club.passportLink": "See the Passport",
    "passport.intro":
      "Artchitectours wants to reward your loyalty — thank you for trusting us. Every trip or guided tour booked earns you a stamp in your digital passport (delivered as a PDF); collect them to unlock better discounts on what comes next.",
    "services.intro":
      "We handle every detail of your journey so you can focus entirely on the architecture.",
    "services.itinerary":
      "Advice on the itinerary according to the purpose of your trip or guided tour: the buildings, themes and pace that suit your group.",
    "services.rooms":
      "We book meeting rooms and organise presentations, lectures and seminars at your destination, with the technical set-up they need.",
    "services.contacts":
      "Meetings and studio visits with renowned local architects, urban planners and designers, arranged through our network.",
    "services.research":
      "Research and documentation on the sites and cities you will visit, so every visit is prepared and placed in context.",
    "services.logistics":
      "Complete logistics: transport, accommodation, on-site support, visas and everything in between.",
    "services.tickets":
      "Tickets and reservations for museums, exhibitions and buildings, booked in advance.",
    "booking.notice": "Written Notice Requirement",
    "booking.noticeText":
      "The customer has the right to cancel the order in writing. The client must pay a cancellation fee determined by the timeframe prior to the program departure date.",
    "booking.airfare": "Airfare & Flight Ticket Conditions",
    "booking.scale": "Scale of Deductions",
    "booking.period": "Prior Time Before Departure",
    "booking.fee": "Cancellation Fee (% of Price)",
    "booking.toursPolicy": "Day Tours & Getaways Policy",
    "booking.toursText":
      "For day tours, excursions and architectural getaways, cancellation charges apply based on the notice period received prior to the scheduled date.",
    "booking.toursNotice": "Important Non-Refundable Notice",
    "reviews.googleTotal": "{count} reviews on Google",
    "reviews.googleRating": "Rating on Google",
    "trip.programmeSoon": "The day-by-day programme is coming soon. Ask us for the details.",
    "tasks.title": "My trip tasks",
    "tasks.intro":
      "Please complete these tasks for each traveller. Your answers are saved as you go and only our team can see them. New stages open as your trip approaches.",
    "tasks.booking": "Booking",
    "tasks.departure": "Departure",
    "tasks.traveller": "Traveller",
    "tasks.open": "Open",
    "tasks.locked": "Not open yet",
    "tasks.rule.registration": "Open since your booking",
    "tasks.rule.post_deposit": "Opens when the deposit is received",
    "tasks.rule.health_medical": "Opens when the deposit is received",
    "tasks.rule.pre_departure": "Opens 30 days before departure",
    "tasks.stage.registration": "Registration",
    "tasks.stage.post_deposit": "After the deposit",
    "tasks.stage.health_medical": "Health & medical",
    "tasks.stage.pre_departure": "Before departure",
    "tasks.required": "Required",
    "tasks.save": "Save",
    "tasks.saving": "Saving…",
    "tasks.saved": "Saved",
    "tasks.done": "Done",
    "tasks.upload": "Upload a file",
    "tasks.replace": "Replace file",
    "tasks.viewFile": "View uploaded file",
    "tasks.confirm": "I confirm",
    "tasks.choose": "Choose…",
    "tasks.progress": "{done} of {total} completed",
    "tasks.invalid":
      "This link is not valid or has expired. Please check the email we sent you or contact us.",
    "tasks.error": "Could not save. Please try again.",
    "tasks.none": "There are no tasks for this trip yet.",
    "tasks.cancelled": "This booking has been cancelled.",
  },
  es: {
    "tag.open": "Viaje abierto",
    "tag.past": "Viaje pasado",
    "tag.catalogue": "Catálogo",
    "tag.full": "Completo",
    "calendar.showPast": "Mostrar viajes pasados",
    "calendar.hidePast": "Ocultar viajes pasados",
    "calendar.pastHeading": "Viajes pasados",
    "calendar.pastSub": "Viajes cuyas fechas ya han pasado",
    "cta.customizeTrip": "Personaliza tu viaje",
    "cta.viewAllTrips": "Ver todos los viajes",
    "search.label": "¿A dónde quieres ir?",
    "search.placeholder": "Busca una ciudad o un país — p. ej. Kioto, Lisboa, Chicago",
    "search.clear": "Borrar búsqueda",
    "search.suggestions": "Sugerencias",
    "search.trips": "Viajes",
    "search.places": "Destinos",
    "search.matches": "{count} viajes van a {place}",
    "search.match": "1 viaje va a {place}",
    "search.noTripYet": "Todavía no tenemos un viaje a {place} – quizá te interese…",
    "search.noMatch": "Ningún viaje coincide con “{query}” – quizá te interese…",
    "search.sameCountry": "Estos viajes también van a {country}:",
    "search.sameRegion": "Viajes similares en {region}:",
    "search.featured": "Viajes que te pueden gustar:",
    "search.seeResults": "Ver resultados",
    "search.customizeTo": "Personaliza tu viaje a {place}",
    "trip.about": "Sobre este viaje",
    "trip.readMore": "Leer más",
    "trip.readLess": "Leer menos",
    "trip.photo": "Foto {n} de {total}",
    "trip.prevPhoto": "Foto anterior",
    "trip.nextPhoto": "Foto siguiente",
    "trip.day": "Día {n}",
    "trip.accommodationNote":
      "Alojamiento: puedes elegir los alojamientos de Artchitectours o reservar tu propio hotel para cada día del viaje durante la reserva.",
    "pdf.catalogueButton": "Descargar el catálogo (PDF)",
    "pdf.catalogueTitle": "Descarga nuestro catálogo de viajes",
    "pdf.catalogueIntro":
      "Déjanos tu email y te enviaremos nuestro catálogo de viajes de arquitectura.",
    "pdf.programmeButton": "Descargar el programa (PDF)",
    "pdf.programmeTitle": "Descargar el programa",
    "pdf.programmeIntro": "Déjanos tu email y te enviaremos el programa completo de {trip}.",
    "pdf.firstName": "Nombre (opcional)",
    "pdf.email": "Email",
    "pdf.consent": "He leído y acepto la política de privacidad",
    "pdf.consentRequired": "Acepta la política de privacidad para continuar.",
    "pdf.newsletter": "También quiero recibir la newsletter (opcional)",
    "pdf.submit": "Enviarme el PDF",
    "pdf.sending": "Enviando…",
    "pdf.sentEmail": "¡Listo! Te hemos enviado el PDF por email y la descarga ha comenzado.",
    "pdf.sentNoEmail": "¡Listo! La descarga ha comenzado.",
    "pdf.open": "Abrir el PDF",
    "pdf.error": "Algo salió mal. Por favor, inténtalo de nuevo.",
    "pdf.privacy":
      "Usamos tu email para enviarte este documento y, solo si marcas la casilla, nuestra newsletter.",
    "privacy.policy": "Política de privacidad",
    "reviews.title": "Lo que dicen nuestros viajeros",
    "reviews.prev": "Opinión anterior",
    "reviews.next": "Opinión siguiente",
    "reviews.goTo": "Ir a la opinión {n}",
    "reviews.readMore": "Leer más",
    "reviews.readLess": "Leer menos",
    "reviews.onGoogle": "{count} opiniones en Google",
    "reviews.readOnGoogle": "Leer opiniones en Google",
    "reviews.pause": "Pausar reproducción",
    "reviews.play": "Reanudar reproducción",
    "contact.consent": "He leído y acepto la política de privacidad",
    "contact.send": "Enviar",
    "contact.sending": "Enviando…",
    "contact.phones": "Teléfonos por país",
    "contact.write": "Email y Skype",
    "contact.office": "Sede y horario",
    "contact.findUs": "Encuéntranos en todas partes",
    "contact.followAlong": "Síguenos",
    back: "Volver",
    "footer.eyebrow": "Viajes de arquitectura a medida",
    "footer.heading": "¿Preparas un viaje de grupo, de empresa o un itinerario a medida?",
    "footer.intro":
      "Nuestros asesores, arquitectos en ejercicio, te ayudan con viajes de estudio privados, grupos universitarios y rutas a medida.",
    "footer.whatsapp": "Chat de WhatsApp",
    "footer.inquire": "Consúltanos",
    "footer.callCenter": "Atención telefónica",
    "footer.googleReviews": "opiniones en Google",
    "footer.license": "Agencia oficial registrada",
    "footer.ssl": "Conexión segura SSL de 256 bits",
    "footer.pci": "Pagos con PCI-DSS nivel 1",
    "footer.carbon": "100 % neutro en carbono",
    "footer.reforestation": "Reforestación verificada",
    "footer.about":
      "Artchitectours es una agencia de viajes internacional con licencia que organiza visitas y viajes de estudio de arquitectura guiados por arquitectos en ejercicio en todo el mundo.",
    "footer.partner": "Socio corporativo",
    "footer.unicef":
      "Apoyamos el bienestar infantil y las iniciativas de viajes educativos sostenibles en todo el mundo.",
    "footer.licensed": "Agencia con licencia",
    "footer.tours": "Viajes seleccionados",
    "footer.allTours": "Todos los viajes",
    "footer.services": "Servicios y planificación",
    "footer.builder": "Haz tu propio viaje",
    "footer.groups": "Grupos privados y estudios de arquitectura",
    "footer.university": "Programas universitarios y académicos",
    "footer.aboutLink": "Sobre Artchitectours",
    "footer.contact": "Contacto y consultas",
    "footer.legal": "Aviso legal",
    "footer.phoneHelp": "Atención telefónica directa y asistencia internacional al viajero:",
    "footer.hours": "Lun – Vie: 09:00 – 19:00 CET",
    "footer.agency": "Agencia de viajes internacional con licencia",
    "footer.follow": "Síguenos:",
    "footer.moreInfo": "Más información",
    "footer.lessInfo": "Menos información",
    "footer.legalShort": "Aviso legal",
    "clients.all": "Todos los clientes",
    "clients.institutions": "Instituciones y colegios",
    "clients.universities": "Universidades y escuelas",
    "clients.firms": "Estudios de arquitectura y diseño",
    "clients.corporate": "Empresas y redes de viaje",
    "clients.search": "Buscar clientes o lugares…",
    "clients.cta": "Solicitar una propuesta →",
    "trip.loading": "Cargando el viaje…",
    "trip.loadError": "No hemos podido cargar este viaje ahora mismo.",
    "trip.loadErrorHelp":
      "Vuelve a intentarlo en unos minutos o contáctanos y te enviaremos el programa.",
    "trip.retry": "Reintentar",
    "trip.tabProgram": "Programa",
    "trip.tabHighlights": "Lo más destacado",
    "trip.tabHotels": "Hoteles",
    "trip.tabPrice": "Precio / Condiciones",
    "trip.tabAddons": "Extras",
    "trip.hotelsOnRequest": "Los hoteles se confirman bajo petición.",
    "booking.tabTravel": "01. Servicios de viaje (programas completos)",
    "booking.tabTours": "02. Visitas guiadas y escapadas",
    "booking.tabLegal": "03. Jurisdicción legal y exclusiones",
    "booking.licenseLabel": "Licencia legal de agencia de viajes",
    "about.company": "Empresa / Agencia",
    "about.clients": "Clientes",
    "about.reviews": "Reseñas",
    "about.conditions": "Condiciones de reserva",
    "about.csr": "RSC",
    "passport.eyebrow": "Programa de fidelidad",
    "passport.heading": "Pasaporte Artchitectours",
    "passport.trips": "Viajes y tours completos",
    "passport.visits": "Visitas guiadas (4 h / 8 h)",
    "passport.note":
      "Tu pasaporte se actualiza y se te envía por email después de cada viaje o tour reservado. No acumulable a otras promociones.",
    "passport.register": "¡Inscríbete ahora en el programa Pasaporte Artchitectours!",
    "passport.success": "¡Inscripción completada!",
    "passport.successText":
      "Gracias por unirte al programa Pasaporte Artchitectours. Hemos recibido tu inscripción y te enviaremos tu pasaporte digital en breve.",
    "map.open": "Viajes abiertos",
    "map.past": "Viajes pasados",
    "map.catalogue": "Catálogo",
    "map.customize": "Personaliza y reserva",
    "marquee.header":
      "VIAJES DE ARQUITECTURA · DISEÑADOS POR ARQUITECTOS · ARQUITECTURA, URBANISMO Y DISEÑO · VIAJAR: VIVIR LA ARQUITECTURA · AGENCIA EXPERTA EN VIAJES DE ARQUITECTURA",
    "marquee.map":
      "VES EL MUNDO DE OTRA MANERA · LA ARQUITECTURA SE VIVE · DESCUBRE LA ARQUITECTURA DEL MUNDO",
    "marquee.mapFoot":
      "· VIAJES DISEÑADOS POR ARQUITECTOS PARA ARQUITECTOS · EL MUNDO NO SOLO SE VISITA; SE ENTIENDE, SE VIVE Y SE IMAGINA ·",
    "tile.catalogue": "Ver nuestro catálogo de viajes",
    "tile.catalogueSub": "Catálogo",
    "tile.co2": "Compromiso CO₂",
    "tile.co2Sub": "Sostenibilidad",
    "tile.club": "Club de viajes",
    "tile.clubSub": "Architecture Trips Club",
    "tile.reviews": "Opiniones",
    "tile.reviewsSub": "Testimonios",
    "club.passportTitle": "Tu Pasaporte Artchitectours",
    "club.passportText":
      "Como miembro del club, recibirás tu propio Pasaporte. Cada vez que viajes con nosotros, podrás conseguir un nuevo sello en tu Pasaporte y desbloquear descuentos en tus próximos viajes.",
    "club.passportLink": "Ver el Pasaporte",
    "passport.intro":
      "Artchitectours quiere premiar tu fidelidad: gracias por confiar en nosotros. Cada viaje o visita guiada que reserves te da un sello en tu pasaporte digital (en PDF); colecciónalos para conseguir mejores descuentos en lo que venga después.",
    "services.intro":
      "Nos ocupamos de cada detalle de tu viaje para que te centres por completo en la arquitectura.",
    "services.itinerary":
      "Asesoramiento sobre el itinerario según el objetivo de tu viaje o visita guiada: los edificios, los temas y el ritmo que mejor se adaptan a tu grupo.",
    "services.rooms":
      "Reservamos salas y organizamos presentaciones, conferencias y seminarios en el destino, con el equipo técnico necesario.",
    "services.contacts":
      "Encuentros y visitas a estudios de arquitectos, urbanistas y diseñadores locales de renombre, a través de nuestra red de contactos.",
    "services.research":
      "Investigación y documentación sobre los lugares y ciudades que visitarás, para que cada visita esté preparada y contextualizada.",
    "services.logistics":
      "Logística completa: transporte, alojamiento, asistencia en destino, visados y todo lo demás.",
    "services.tickets":
      "Entradas y reservas para museos, exposiciones y edificios, gestionadas con antelación.",
    "booking.notice": "Requisito de aviso por escrito",
    "booking.noticeText":
      "El cliente tiene derecho a cancelar el pedido por escrito. El cliente deberá abonar una penalización determinada por el plazo que falte para la fecha de salida del programa.",
    "booking.airfare": "Condiciones de los billetes de avión",
    "booking.scale": "Escala de deducciones",
    "booking.period": "Tiempo previo a la salida",
    "booking.fee": "Penalización (% del precio)",
    "booking.toursPolicy": "Política de visitas de un día y escapadas",
    "booking.toursText":
      "Para visitas de un día, excursiones y escapadas de arquitectura, se aplican gastos de cancelación según la antelación con que se reciba el aviso.",
    "booking.toursNotice": "Aviso importante: no reembolsable",
    "reviews.googleTotal": "{count} opiniones en Google",
    "reviews.googleRating": "Valoración en Google",
    "trip.programmeSoon": "El programa día a día estará disponible pronto. Pídenos los detalles.",
    "tasks.title": "Mis tareas del viaje",
    "tasks.intro":
      "Completa estas tareas para cada viajero. Las respuestas se guardan al momento y solo nuestro equipo puede verlas. Las siguientes etapas se abren a medida que se acerca el viaje.",
    "tasks.booking": "Reserva",
    "tasks.departure": "Salida",
    "tasks.traveller": "Viajero",
    "tasks.open": "Abierta",
    "tasks.locked": "Aún no disponible",
    "tasks.rule.registration": "Abierta desde tu reserva",
    "tasks.rule.post_deposit": "Se abre al recibir el depósito",
    "tasks.rule.health_medical": "Se abre al recibir el depósito",
    "tasks.rule.pre_departure": "Se abre 30 días antes de la salida",
    "tasks.stage.registration": "Registro",
    "tasks.stage.post_deposit": "Tras el depósito",
    "tasks.stage.health_medical": "Salud y medicina",
    "tasks.stage.pre_departure": "Antes de la salida",
    "tasks.required": "Obligatoria",
    "tasks.save": "Guardar",
    "tasks.saving": "Guardando…",
    "tasks.saved": "Guardado",
    "tasks.done": "Hecho",
    "tasks.upload": "Subir un archivo",
    "tasks.replace": "Sustituir archivo",
    "tasks.viewFile": "Ver archivo subido",
    "tasks.confirm": "Lo confirmo",
    "tasks.choose": "Elige…",
    "tasks.progress": "{done} de {total} completadas",
    "tasks.invalid":
      "Este enlace no es válido o ha caducado. Revisa el email que te enviamos o contacta con nosotros.",
    "tasks.error": "No se ha podido guardar. Inténtalo de nuevo.",
    "tasks.none": "Todavía no hay tareas para este viaje.",
    "tasks.cancelled": "Esta reserva ha sido cancelada.",
  },
  fr: {
    "tag.open": "Voyage ouvert",
    "tag.past": "Voyage passé",
    "tag.catalogue": "Catalogue",
    "tag.full": "Complet",
    "calendar.showPast": "Afficher les voyages passés",
    "calendar.hidePast": "Masquer les voyages passés",
    "calendar.pastHeading": "Voyages passés",
    "calendar.pastSub": "Voyages dont les dates sont passées",
    "cta.customizeTrip": "Personnalisez votre voyage",
    "cta.viewAllTrips": "Voir tous les voyages",
    "search.label": "Où voulez-vous aller ?",
    "search.placeholder": "Cherchez une ville ou un pays — ex. Kyoto, Lisbonne, Chicago",
    "search.clear": "Effacer la recherche",
    "search.suggestions": "Suggestions",
    "search.trips": "Voyages",
    "search.places": "Destinations",
    "search.matches": "{count} voyages vont à {place}",
    "search.match": "1 voyage va à {place}",
    "search.noTripYet": "Nous n'avons pas encore de voyage à {place} – ceci pourrait vous plaire…",
    "search.noMatch": "Aucun voyage ne correspond à « {query} » – ceci pourrait vous plaire…",
    "search.sameCountry": "Ces voyages vont aussi en {country} :",
    "search.sameRegion": "Voyages similaires en {region} :",
    "search.featured": "Des voyages qui pourraient vous plaire :",
    "search.seeResults": "Voir les résultats",
    "search.customizeTo": "Personnalisez votre voyage à {place}",
    "trip.about": "À propos de ce voyage",
    "trip.readMore": "Lire la suite",
    "trip.readLess": "Réduire",
    "trip.photo": "Photo {n} sur {total}",
    "trip.prevPhoto": "Photo précédente",
    "trip.nextPhoto": "Photo suivante",
    "trip.day": "Jour {n}",
    "trip.accommodationNote":
      "Hébergement : vous pouvez choisir les hébergements Artchitectours ou réserver votre propre hôtel pour chaque jour du voyage lors de la réservation.",
    "pdf.catalogueButton": "Télécharger le catalogue (PDF)",
    "pdf.catalogueTitle": "Téléchargez notre catalogue de voyages",
    "pdf.catalogueIntro":
      "Laissez votre email et nous vous enverrons notre catalogue de voyages d'architecture.",
    "pdf.programmeButton": "Télécharger le programme (PDF)",
    "pdf.programmeTitle": "Télécharger le programme",
    "pdf.programmeIntro":
      "Laissez votre email et nous vous enverrons le programme complet de {trip}.",
    "pdf.firstName": "Prénom (facultatif)",
    "pdf.email": "Email",
    "pdf.consent": "J'ai lu et j'accepte la politique de confidentialité",
    "pdf.consentRequired": "Veuillez accepter la politique de confidentialité pour continuer.",
    "pdf.newsletter": "Je souhaite aussi recevoir la newsletter (facultatif)",
    "pdf.submit": "Recevoir le PDF",
    "pdf.sending": "Envoi…",
    "pdf.sentEmail":
      "C'est fait ! Nous vous avons envoyé le PDF par email et le téléchargement a commencé.",
    "pdf.sentNoEmail": "C'est fait ! Le téléchargement a commencé.",
    "pdf.open": "Ouvrir le PDF",
    "pdf.error": "Une erreur s'est produite. Veuillez réessayer.",
    "pdf.privacy":
      "Nous utilisons votre email pour vous envoyer ce document et, seulement si vous cochez la case, notre newsletter.",
    "privacy.policy": "Politique de confidentialité",
    "reviews.title": "Ce que disent nos voyageurs",
    "reviews.prev": "Avis précédent",
    "reviews.next": "Avis suivant",
    "reviews.goTo": "Aller à l'avis {n}",
    "reviews.readMore": "Lire la suite",
    "reviews.readLess": "Réduire",
    "reviews.onGoogle": "{count} avis sur Google",
    "reviews.readOnGoogle": "Lire les avis sur Google",
    "reviews.pause": "Mettre en pause",
    "reviews.play": "Reprendre",
    "contact.consent": "J'ai lu et j'accepte la politique de confidentialité",
    "contact.send": "Envoyer",
    "contact.sending": "Envoi…",
    "contact.phones": "Téléphones par pays",
    "contact.write": "Email et Skype",
    "contact.office": "Siège et horaires",
    "contact.findUs": "Retrouvez-nous partout",
    "contact.followAlong": "Suivez-nous",
    back: "Retour",
    "footer.eyebrow": "Voyages d'architecture sur mesure",
    "footer.heading":
      "Vous préparez un voyage de groupe, d'entreprise ou un itinéraire sur mesure ?",
    "footer.intro":
      "Nos conseillers, architectes en exercice, vous accompagnent pour les voyages d'étude privés, les groupes universitaires et les itinéraires sur mesure.",
    "footer.whatsapp": "Discussion WhatsApp",
    "footer.inquire": "Nous contacter",
    "footer.callCenter": "Service téléphonique",
    "footer.googleReviews": "avis Google",
    "footer.license": "Agence officielle enregistrée",
    "footer.ssl": "Connexion sécurisée SSL 256 bits",
    "footer.pci": "Paiements PCI-DSS niveau 1",
    "footer.carbon": "100 % neutre en carbone",
    "footer.reforestation": "Reforestation vérifiée",
    "footer.about":
      "Artchitectours est une agence de voyages internationale agréée qui organise des visites et des voyages d'étude d'architecture menés par des architectes en exercice dans le monde entier.",
    "footer.partner": "Partenaire entreprise",
    "footer.unicef":
      "Nous soutenons le bien-être des enfants et les initiatives de voyages éducatifs durables dans le monde.",
    "footer.licensed": "Agence agréée",
    "footer.tours": "Voyages sélectionnés",
    "footer.allTours": "Tous les voyages",
    "footer.services": "Services et organisation",
    "footer.builder": "Créez votre propre voyage",
    "footer.groups": "Groupes privés et agences d'architecture",
    "footer.university": "Programmes universitaires et d'études",
    "footer.aboutLink": "À propos d'Artchitectours",
    "footer.contact": "Contact et demandes",
    "footer.legal": "Mentions légales",
    "footer.phoneHelp": "Assistance téléphonique directe et aide aux voyageurs à l'international :",
    "footer.hours": "Lun – Ven : 09h00 – 19h00 CET",
    "footer.agency": "Agence de voyages internationale agréée",
    "footer.follow": "Suivez-nous :",
    "footer.moreInfo": "Plus d'infos",
    "footer.lessInfo": "Moins d'infos",
    "footer.legalShort": "Mentions légales",
    "clients.all": "Tous les clients",
    "clients.institutions": "Institutions et ordres",
    "clients.universities": "Universités et écoles",
    "clients.firms": "Agences d'architecture et de design",
    "clients.corporate": "Entreprises et réseaux de voyage",
    "clients.search": "Rechercher des clients ou des lieux…",
    "clients.cta": "Demander une proposition →",
    "trip.loading": "Chargement du voyage…",
    "trip.loadError": "Nous n'avons pas pu charger ce voyage pour le moment.",
    "trip.loadErrorHelp":
      "Réessayez dans un instant, ou contactez-nous et nous vous enverrons le programme.",
    "trip.retry": "Réessayer",
    "trip.tabProgram": "Programme",
    "trip.tabHighlights": "Points forts",
    "trip.tabHotels": "Hôtels",
    "trip.tabPrice": "Prix / Conditions",
    "trip.tabAddons": "Options",
    "trip.hotelsOnRequest": "Les hôtels sont confirmés sur demande.",
    "booking.tabTravel": "01. Services de voyage (programmes complets)",
    "booking.tabTours": "02. Visites guidées et escapades",
    "booking.tabLegal": "03. Juridiction et exclusions",
    "booking.licenseLabel": "Licence légale d'agence de voyages",
    "about.company": "Entreprise / Agence",
    "about.clients": "Clients",
    "about.reviews": "Avis",
    "about.conditions": "Conditions de réservation",
    "about.csr": "RSE",
    "passport.eyebrow": "Programme de fidélité",
    "passport.heading": "Passeport Artchitectours",
    "passport.trips": "Voyages et circuits complets",
    "passport.visits": "Visites guidées (4 h / 8 h)",
    "passport.note":
      "Votre passeport est mis à jour et vous est envoyé par e-mail après chaque voyage ou visite réservé. Non cumulable avec d'autres promotions.",
    "passport.register": "Inscrivez-vous dès maintenant au programme Passeport Artchitectours !",
    "passport.success": "Inscription réussie !",
    "passport.successText":
      "Merci de rejoindre le programme Passeport Artchitectours. Nous avons bien reçu votre inscription et vous enverrons votre passeport numérique très bientôt.",
    "map.open": "Voyages ouverts",
    "map.past": "Voyages passés",
    "map.catalogue": "Catalogue",
    "map.customize": "Personnalisez et réservez",
    "marquee.header":
      "VOYAGES D'ARCHITECTURE · CONÇUS PAR DES ARCHITECTES · ARCHITECTURE, URBANISME ET DESIGN · VOYAGER : VIVRE L'ARCHITECTURE · AGENCE EXPERTE EN VOYAGES D'ARCHITECTURE",
    "marquee.map":
      "VOUS VOYEZ LE MONDE AUTREMENT · L'ARCHITECTURE SE VIT · DÉCOUVREZ L'ARCHITECTURE DU MONDE",
    "marquee.mapFoot":
      "· VOYAGES CONÇUS PAR DES ARCHITECTES POUR DES ARCHITECTES · LE MONDE NE SE VISITE PAS SEULEMENT ; IL SE COMPREND, SE VIT ET S'IMAGINE ·",
    "tile.catalogue": "Voir notre catalogue de voyages",
    "tile.catalogueSub": "Catalogue",
    "tile.co2": "Engagement CO₂",
    "tile.co2Sub": "Durabilité",
    "tile.club": "Club de voyages",
    "tile.clubSub": "Architecture Trips Club",
    "tile.reviews": "Avis",
    "tile.reviewsSub": "Témoignages",
    "club.passportTitle": "Votre Passeport Artchitectours",
    "club.passportText":
      "En tant que membre du club, vous recevrez votre propre Passeport. À chaque voyage avec nous, vous obtiendrez un nouveau tampon dans votre Passeport et débloquerez des réductions sur vos prochains voyages.",
    "club.passportLink": "Voir le Passeport",
    "passport.intro":
      "Artchitectours souhaite récompenser votre fidélité — merci de votre confiance. Chaque voyage ou visite guidée réservé vous donne un tampon dans votre passeport numérique (au format PDF) ; collectionnez-les pour débloquer de meilleures réductions sur les suivants.",
    "services.intro":
      "Nous nous occupons de chaque détail de votre voyage pour que vous puissiez vous concentrer entièrement sur l'architecture.",
    "services.itinerary":
      "Conseil sur l'itinéraire selon l'objectif de votre voyage ou visite guidée : les bâtiments, les thèmes et le rythme adaptés à votre groupe.",
    "services.rooms":
      "Nous réservons des salles et organisons présentations, conférences et séminaires sur place, avec l'équipement technique nécessaire.",
    "services.contacts":
      "Rencontres et visites d'agences avec des architectes, urbanistes et designers locaux reconnus, grâce à notre réseau.",
    "services.research":
      "Recherche et documentation sur les sites et les villes visités, pour que chaque visite soit préparée et mise en contexte.",
    "services.logistics":
      "Logistique complète : transport, hébergement, assistance sur place, visas et tout le reste.",
    "services.tickets":
      "Billets et réservations pour musées, expositions et bâtiments, réservés à l'avance.",
    "booking.notice": "Exigence de notification écrite",
    "booking.noticeText":
      "Le client a le droit d'annuler la commande par écrit. Il doit payer des frais d'annulation déterminés par le délai restant avant la date de départ du programme.",
    "booking.airfare": "Conditions des billets d'avion",
    "booking.scale": "Barème des déductions",
    "booking.period": "Délai avant le départ",
    "booking.fee": "Frais d'annulation (% du prix)",
    "booking.toursPolicy": "Politique des visites d'une journée et escapades",
    "booking.toursText":
      "Pour les visites d'une journée, excursions et escapades d'architecture, des frais d'annulation s'appliquent selon le préavis reçu avant la date prévue.",
    "booking.toursNotice": "Avis important : non remboursable",
    "reviews.googleTotal": "{count} avis sur Google",
    "reviews.googleRating": "Note sur Google",
    "trip.programmeSoon":
      "Le programme jour par jour sera bientôt disponible. Demandez-nous les détails.",
    "tasks.title": "Mes tâches de voyage",
    "tasks.intro":
      "Merci de compléter ces tâches pour chaque voyageur. Vos réponses sont enregistrées au fur et à mesure et seule notre équipe peut les voir. Les étapes suivantes s'ouvrent à l'approche du voyage.",
    "tasks.booking": "Réservation",
    "tasks.departure": "Départ",
    "tasks.traveller": "Voyageur",
    "tasks.open": "Ouverte",
    "tasks.locked": "Pas encore ouverte",
    "tasks.rule.registration": "Ouverte depuis votre réservation",
    "tasks.rule.post_deposit": "S'ouvre à réception de l'acompte",
    "tasks.rule.health_medical": "S'ouvre à réception de l'acompte",
    "tasks.rule.pre_departure": "S'ouvre 30 jours avant le départ",
    "tasks.stage.registration": "Inscription",
    "tasks.stage.post_deposit": "Après l'acompte",
    "tasks.stage.health_medical": "Santé et médical",
    "tasks.stage.pre_departure": "Avant le départ",
    "tasks.required": "Obligatoire",
    "tasks.save": "Enregistrer",
    "tasks.saving": "Enregistrement…",
    "tasks.saved": "Enregistré",
    "tasks.done": "Fait",
    "tasks.upload": "Envoyer un fichier",
    "tasks.replace": "Remplacer le fichier",
    "tasks.viewFile": "Voir le fichier envoyé",
    "tasks.confirm": "Je confirme",
    "tasks.choose": "Choisir…",
    "tasks.progress": "{done} sur {total} complétées",
    "tasks.invalid":
      "Ce lien n'est pas valide ou a expiré. Vérifiez l'email que nous vous avons envoyé ou contactez-nous.",
    "tasks.error": "Impossible d'enregistrer. Veuillez réessayer.",
    "tasks.none": "Il n'y a pas encore de tâches pour ce voyage.",
    "tasks.cancelled": "Cette réservation a été annulée.",
  },
};

// Platform tests 25/11: DD/MM/YYYY date fields (#2.4) and the language switcher (#2.17).
const UI_DICTIONARY_2511: Record<SiteLanguage, Record<string, string>> = {
  en: {
    "date.placeholder": "DD/MM/YYYY",
    "date.openCalendar": "Open calendar",
    "date.invalid": "Enter a valid date as DD/MM/YYYY.",
    "date.notBefore": "Choose a date on or after {date}.",
    "date.notAfter": "Choose a date on or before {date}.",
    "lang.switcher": "Language",
    "lang.current": "{name} (current language)",
  },
  es: {
    "date.placeholder": "DD/MM/AAAA",
    "date.openCalendar": "Abrir calendario",
    "date.invalid": "Introduce una fecha válida con el formato DD/MM/AAAA.",
    "date.notBefore": "Elige una fecha igual o posterior al {date}.",
    "date.notAfter": "Elige una fecha igual o anterior al {date}.",
    "lang.switcher": "Idioma",
    "lang.current": "{name} (idioma actual)",
  },
  fr: {
    "date.placeholder": "JJ/MM/AAAA",
    "date.openCalendar": "Ouvrir le calendrier",
    "date.invalid": "Saisissez une date valide au format JJ/MM/AAAA.",
    "date.notBefore": "Choisissez une date à partir du {date}.",
    "date.notAfter": "Choisissez une date jusqu'au {date}.",
    "lang.switcher": "Langue",
    "lang.current": "{name} (langue actuelle)",
  },
};

// Client feedback 02/12: Next Departures (1.4), Reviews (1.1/1.2), Passport as a Club benefit (1.3), footer (1.5).
const UI_DICTIONARY_0212: Record<SiteLanguage, Record<string, string>> = {
  en: {
    "nextDepartures.empty": "There are no scheduled departures at the moment.",
    "nextDepartures.emptyTrips": "See all our trips",
    "nextDepartures.emptyContact": "Ask us about dates",
    "nextDepartures.departure": "Next departure",
    "footer.contactForm": "Contact form",
    "footer.emailUs": "Email us",
    "reviews.googleReview": "Google review",
    "reviews.googleUser": "Google user",
    "club.passportIncluded": "Included with Club membership",
    "club.passportStep1": "Join the Club: your Passport is issued with your membership.",
    "club.passportStep2": "Travel with us: every trip or guided tour adds a stamp.",
    "club.passportStep3": "Collect stamps to unlock bigger discounts on your next trips and tours.",
    "club.passportCta": "Join the Club to get your Passport",
    "club.passportNoSeparate": "No separate registration: the Passport comes with your Club membership.",
    "club.passportImageAlt": "The Artchitectours Passport, included with Club membership",
    "club.formPassportNote":
      "Membership includes your Artchitectours Passport — no separate registration needed.",
    "club.successPassport":
      "Your Artchitectours Passport is included with your membership: we will send it to you by email with your welcome to the Club, and every trip or tour you book with us adds a stamp.",
    "club.alreadyRegistered":
      "This email address is already registered for the Architecture Trips Club, and your Artchitectours Passport comes with that membership. To have it sent again, write to info [at] artchitectours [dot] com.",
    "club.submitError":
      "We couldn't send your application. Please try again in a moment or write to info [at] artchitectours [dot] com.",
  },
  es: {
    "nextDepartures.empty": "En este momento no hay salidas programadas.",
    "nextDepartures.emptyTrips": "Ver todos nuestros viajes",
    "nextDepartures.emptyContact": "Consúltanos fechas",
    "nextDepartures.departure": "Próxima salida",
    "footer.contactForm": "Formulario de contacto",
    "footer.emailUs": "Escríbenos",
    "reviews.googleReview": "Opinión de Google",
    "reviews.googleUser": "Usuario de Google",
    "club.passportIncluded": "Incluido en la membresía del Club",
    "club.passportStep1": "Únete al Club: tu Pasaporte se emite con tu membresía.",
    "club.passportStep2": "Viaja con nosotros: cada viaje o visita guiada suma un sello.",
    "club.passportStep3":
      "Colecciona sellos para desbloquear mayores descuentos en tus próximos viajes y visitas.",
    "club.passportCta": "Únete al Club y consigue tu Pasaporte",
    "club.passportNoSeparate": "Sin inscripción aparte: el Pasaporte viene con tu membresía del Club.",
    "club.passportImageAlt": "El Pasaporte Artchitectours, incluido en la membresía del Club",
    "club.formPassportNote":
      "La membresía incluye tu Pasaporte Artchitectours: no hace falta inscribirse aparte.",
    "club.successPassport":
      "Tu Pasaporte Artchitectours está incluido en tu membresía: te lo enviaremos por email junto con tu bienvenida al Club, y cada viaje o visita que reserves con nosotros suma un sello.",
    "club.alreadyRegistered":
      "Esta dirección de email ya está registrada en el Architecture Trips Club, y tu Pasaporte Artchitectours va con esa membresía. Si quieres que te lo reenviemos, escribe a info [at] artchitectours [dot] com.",
    "club.submitError":
      "No hemos podido enviar tu solicitud. Inténtalo de nuevo en unos momentos o escribe a info [at] artchitectours [dot] com.",
  },
  fr: {
    "nextDepartures.empty": "Aucun départ n'est programmé pour le moment.",
    "nextDepartures.emptyTrips": "Voir tous nos voyages",
    "nextDepartures.emptyContact": "Demandez-nous les dates",
    "nextDepartures.departure": "Prochain départ",
    "footer.contactForm": "Formulaire de contact",
    "footer.emailUs": "Écrivez-nous",
    "reviews.googleReview": "Avis Google",
    "reviews.googleUser": "Utilisateur Google",
    "club.passportIncluded": "Inclus dans l'adhésion au Club",
    "club.passportStep1": "Rejoignez le Club : votre Passeport est délivré avec votre adhésion.",
    "club.passportStep2": "Voyagez avec nous : chaque voyage ou visite guidée ajoute un tampon.",
    "club.passportStep3":
      "Collectionnez les tampons pour débloquer de plus grandes réductions sur vos prochains voyages et visites.",
    "club.passportCta": "Rejoignez le Club pour obtenir votre Passeport",
    "club.passportNoSeparate":
      "Aucune inscription séparée : le Passeport est inclus dans votre adhésion au Club.",
    "club.passportImageAlt": "Le Passeport Artchitectours, inclus dans l'adhésion au Club",
    "club.formPassportNote":
      "L'adhésion inclut votre Passeport Artchitectours — aucune inscription séparée n'est nécessaire.",
    "club.successPassport":
      "Votre Passeport Artchitectours est inclus dans votre adhésion : nous vous l'enverrons par e-mail avec votre bienvenue au Club, et chaque voyage ou visite réservé avec nous ajoute un tampon.",
    "club.alreadyRegistered":
      "Cette adresse e-mail est déjà inscrite à l'Architecture Trips Club, et votre Passeport Artchitectours est lié à cette adhésion. Pour le recevoir à nouveau, écrivez à info [at] artchitectours [dot] com.",
    "club.submitError":
      "Nous n'avons pas pu envoyer votre demande. Réessayez dans un instant ou écrivez à info [at] artchitectours [dot] com.",
  },
};

// Client feedback 05/12: real / reduced / club prices (#2/#4).
const UI_DICTIONARY_0512: Record<SiteLanguage, Record<string, string>> = {
  en: {
    "price.club": "Club: {price}",
    "price.was": "Regular price:",
  },
  es: {
    "price.club": "Club: {price}",
    "price.was": "Precio normal:",
  },
  fr: {
    "price.club": "Club : {price}",
    "price.was": "Prix normal :",
  },
};

export function t(key: string, defaultText?: string): string {
  const lang = getSiteLang();
  return (
    UI_DICTIONARY[lang]?.[key] ??
    UI_DICTIONARY_0211[lang]?.[key] ??
    UI_DICTIONARY_2511[lang]?.[key] ??
    UI_DICTIONARY_0212[lang]?.[key] ??
    UI_DICTIONARY_0512[lang]?.[key] ??
    TRIP_LABELS[lang]?.[key] ??
    HOME_LABELS[lang]?.[key] ??
    PAGE_LABELS[lang]?.[key] ??
    FORM_LABELS[lang]?.[key] ??
    defaultText ??
    key
  );
}

/** `t()` with `{name}` placeholders: tf("trip.day", { n: 3 }) → "Day 3". */
export function tf(key: string, vars: Record<string, string | number> = {}): string {
  return t(key).replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m));
}

/** CMS language code of this site (ENG / ESP / FRA). */
export function cmsLang(): "ENG" | "ESP" | "FRA" {
  const lang = getSiteLang();
  return lang === "es" ? "ESP" : lang === "fr" ? "FRA" : "ENG";
}

/** Language name the backend expects on leads/inquiries ("English", "Spanish", "French"). */
export function siteLanguageName(): "English" | "Spanish" | "French" {
  const lang = getSiteLang();
  return lang === "es" ? "Spanish" : lang === "fr" ? "French" : "English";
}
