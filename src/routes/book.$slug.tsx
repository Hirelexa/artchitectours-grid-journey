import { useState, useEffect } from "react";
import { createFileRoute, notFound, redirect, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { PayPalScriptProvider, PayPalButtons, FUNDING } from "@paypal/react-paypal-js";
import { PageFrame } from "@/components/site/PageFrame";
import { privateHead } from "@/lib/seo";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  fetchTrip,
  fetchPaymentMethods,
  createBooking,
  confirmPaypalOrder,
  validatePublicDiscount,
  PublicParticipant,
  PublicAddon,
  type BillingDetails,
} from "@/lib/api";
import { getToken, getUser, sendOtp, verifyOtp } from "@/lib/auth";
import { getSiteLang, t as siteT, tf as siteTf, type SiteLanguage } from "@/lib/i18n";
import { TRIP_LABELS } from "@/lib/labels/trip";
import { monthShort, unitWord } from "@/lib/localize";
import { localizeTermText } from "@/lib/bookingTerms";
import { displayDates } from "@/components/site/TripCard";
import { cleanRawMarkup } from "@/lib/sanitizeProgramText";
import { friendlyError } from "@/lib/friendlyError";
import { formatDateDMY } from "@/lib/dates";
import {
  balanceDueOn,
  bookingClosesOn as departureClosesOn,
  depositAllowed,
  isBookingClosed,
} from "@/lib/bookingWindow";
import { companyTodayISO } from "@/lib/nextDepartures";
import { scrollPageToTop } from "@/lib/scroll";
import { Check, ChevronUp, Globe, Ticket } from "lucide-react";
import { AddressFields, CountryField, type AddressKey } from "@/components/site/AddressFields";
import { LEGAL_NOTE_URL } from "@/lib/site";
import { ADDRESS_MAX, FIELD_MAX, clampTo, sameEmail } from "@/lib/travellerRules";

const PAYPAL_CLIENT_ID = import.meta.env.VITE_PAYPAL_CLIENT_ID as string;

type BookSearch = { date?: string; tourId?: string };

export const Route = createFileRoute("/book/$slug")({
  validateSearch: (search: Record<string, unknown>): BookSearch => ({
    date: typeof search.date === "string" ? search.date : undefined,
    tourId: typeof search.tourId === "string" ? search.tourId : undefined,
  }),
  loader: async ({ params }) => {
    const trip = await fetchTrip(params.slug);
    if (!trip) throw notFound();
    // Catalogue trips are offered on request and can never be booked online
    // (platform tests 25/11 #1.3): send the visitor to the trip page, where the
    // "Get my budget" enquiry is.
    if (trip.tripType === "catalogue") {
      throw redirect({ to: "/trips/$slug", params: { slug: trip.slug } });
    }
    // Admin → Payments → Payment methods: which methods to offer + the bank details.
    const paymentMethods = await fetchPaymentMethods();
    return { trip, paymentMethods };
  },
  head: ({ loaderData }) =>
    privateHead(
      loaderData
        ? siteTf("tp.book.title", { trip: loaderData.trip.destination })
        : siteT("tp.notFound", "Trip not found"),
    ),
  component: BookingPage,
  notFoundComponent: () => (
    <PageFrame>
      <div className="p-10 uppercase tracking-[0.22em] font-mono">
        {siteT("tp.notFound", "Trip not found")}
      </div>
    </PageFrame>
  ),
});

const FIELD_CLS =
  "border border-[var(--ink)] bg-[var(--paper)] px-3.5 py-3.5 text-sm md:text-base uppercase font-mono tracking-[0.05em] text-[var(--ink)] focus:outline-none focus:bg-[oklch(0.96_0.004_90)]";
const KICKER =
  "text-xs md:text-sm tracking-[0.14em] uppercase font-mono font-bold text-[var(--ink)]";

type FormLang = "EN" | "FR" | "ES" | "IT" | "NL" | "DE" | "PT";
type Currency = "EUR" | "USD" | "GBP";

const LANGUAGES: { code: FormLang; label: string }[] = [
  { code: "EN", label: "English" },
  { code: "FR", label: "Français" },
  { code: "ES", label: "Español" },
  { code: "IT", label: "Italiano" },
  { code: "NL", label: "Nederlands" },
  { code: "DE", label: "Deutsch" },
  { code: "PT", label: "Português" },
];

const CURRENCIES: { code: Currency; symbol: string; rate: number }[] = [
  { code: "EUR", symbol: "€", rate: 1.0 },
  { code: "USD", symbol: "$", rate: 1.08 },
  { code: "GBP", symbol: "£", rate: 0.85 },
];

// Form fields 01/12: labels of the fields added to match the old WeTravel
// checkout (nationality, preferred language, structured address, invoice
// details, consents). Every field is saved in its own database column.
const FIELDS_I18N: Record<string, Record<string, string>> = {
  EN: {
    homeAddress: "Home address",
    nationality: "Nationality",
    preferredLanguage: "Preferred language",
    optional: "optional",
    invoiceDetails: "Invoice details",
    invoiceHint: "The invoice is issued to the lead participant at the address above.",
    invoiceDifferent: "Invoice to a company or a different address",
    billingName: "Name or company",
    billingVat: "VAT / Tax ID",
    consents: "Booking conditions & privacy",
    acceptTerms: "I accept the booking conditions of this trip",
    acceptPrivacy: "I have read and accept the privacy policy",
    privacyPolicy: "privacy policy",
    newsletter: "I want to receive the Artchitectours newsletter",
    consentsRequired: "Please accept the booking conditions and the privacy policy to continue.",
  },
  ES: {
    homeAddress: "Dirección",
    nationality: "Nacionalidad",
    preferredLanguage: "Idioma preferido",
    optional: "opcional",
    invoiceDetails: "Datos de facturación",
    invoiceHint: "La factura se emite a nombre del participante principal con la dirección indicada.",
    invoiceDifferent: "Facturar a una empresa o a otra dirección",
    billingName: "Nombre o empresa",
    billingVat: "NIF / CIF",
    consents: "Condiciones de reserva y privacidad",
    acceptTerms: "Acepto las condiciones de reserva de este viaje",
    acceptPrivacy: "He leído y acepto la política de privacidad",
    privacyPolicy: "política de privacidad",
    newsletter: "Quiero recibir la newsletter de Artchitectours",
    consentsRequired: "Acepta las condiciones de reserva y la política de privacidad para continuar.",
  },
  FR: {
    homeAddress: "Adresse",
    nationality: "Nationalité",
    preferredLanguage: "Langue préférée",
    optional: "facultatif",
    invoiceDetails: "Facturation",
    invoiceHint: "La facture est émise au nom du participant principal, à l'adresse ci-dessus.",
    invoiceDifferent: "Facturer une entreprise ou une autre adresse",
    billingName: "Nom ou entreprise",
    billingVat: "N° TVA / identifiant fiscal",
    consents: "Conditions de réservation et confidentialité",
    acceptTerms: "J'accepte les conditions de réservation de ce voyage",
    acceptPrivacy: "J'ai lu et j'accepte la politique de confidentialité",
    privacyPolicy: "politique de confidentialité",
    newsletter: "Je souhaite recevoir la newsletter d'Artchitectours",
    consentsRequired: "Veuillez accepter les conditions de réservation et la politique de confidentialité.",
  },
  IT: {
    homeAddress: "Indirizzo",
    nationality: "Nazionalità",
    preferredLanguage: "Lingua preferita",
    optional: "facoltativo",
    invoiceDetails: "Dati di fatturazione",
    invoiceHint: "La fattura è intestata al partecipante principale all'indirizzo indicato.",
    invoiceDifferent: "Fatturare a un'azienda o a un altro indirizzo",
    billingName: "Nome o azienda",
    billingVat: "Partita IVA / codice fiscale",
    consents: "Condizioni di prenotazione e privacy",
    acceptTerms: "Accetto le condizioni di prenotazione di questo viaggio",
    acceptPrivacy: "Ho letto e accetto l'informativa sulla privacy",
    privacyPolicy: "informativa sulla privacy",
    newsletter: "Voglio ricevere la newsletter di Artchitectours",
    consentsRequired: "Accetta le condizioni di prenotazione e l'informativa sulla privacy per continuare.",
  },
  NL: {
    homeAddress: "Adres",
    nationality: "Nationaliteit",
    preferredLanguage: "Voorkeurstaal",
    optional: "optioneel",
    invoiceDetails: "Factuurgegevens",
    invoiceHint: "De factuur wordt opgesteld op naam van de hoofddeelnemer op het adres hierboven.",
    invoiceDifferent: "Factureren aan een bedrijf of een ander adres",
    billingName: "Naam of bedrijf",
    billingVat: "Btw-nummer",
    consents: "Boekingsvoorwaarden en privacy",
    acceptTerms: "Ik accepteer de boekingsvoorwaarden van deze reis",
    acceptPrivacy: "Ik heb het privacybeleid gelezen en ga ermee akkoord",
    privacyPolicy: "privacybeleid",
    newsletter: "Ik wil de nieuwsbrief van Artchitectours ontvangen",
    consentsRequired: "Accepteer de boekingsvoorwaarden en het privacybeleid om verder te gaan.",
  },
  DE: {
    homeAddress: "Adresse",
    nationality: "Staatsangehörigkeit",
    preferredLanguage: "Bevorzugte Sprache",
    optional: "optional",
    invoiceDetails: "Rechnungsdaten",
    invoiceHint: "Die Rechnung wird auf den Hauptteilnehmer an die obige Adresse ausgestellt.",
    invoiceDifferent: "Rechnung an eine Firma oder eine andere Adresse",
    billingName: "Name oder Firma",
    billingVat: "USt-IdNr. / Steuernummer",
    consents: "Buchungsbedingungen und Datenschutz",
    acceptTerms: "Ich akzeptiere die Buchungsbedingungen dieser Reise",
    acceptPrivacy: "Ich habe die Datenschutzerklärung gelesen und akzeptiere sie",
    privacyPolicy: "Datenschutzerklärung",
    newsletter: "Ich möchte den Newsletter von Artchitectours erhalten",
    consentsRequired: "Bitte akzeptieren Sie die Buchungsbedingungen und die Datenschutzerklärung.",
  },
  PT: {
    homeAddress: "Morada",
    nationality: "Nacionalidade",
    preferredLanguage: "Idioma preferido",
    optional: "opcional",
    invoiceDetails: "Dados de faturação",
    invoiceHint: "A fatura é emitida em nome do participante principal, na morada indicada.",
    invoiceDifferent: "Faturar a uma empresa ou a outra morada",
    billingName: "Nome ou empresa",
    billingVat: "NIF / número de contribuinte",
    consents: "Condições de reserva e privacidade",
    acceptTerms: "Aceito as condições de reserva desta viagem",
    acceptPrivacy: "Li e aceito a política de privacidade",
    privacyPolicy: "política de privacidade",
    newsletter: "Quero receber a newsletter da Artchitectours",
    consentsRequired: "Aceite as condições de reserva e a política de privacidade para continuar.",
  },
};

// Languages a traveller can choose for the trip / our communication.
const PREFERRED_LANGUAGES = ["English", "Spanish", "French", "Catalan", "Portuguese", "Italian", "German", "Dutch"];

const FORM_I18N: Record<FormLang, Record<string, string>> = {
  EN: {
    package: "01 / Select Package",
    participantInfo: "02 / Participant Information",
    addons: "03 / Select Add-ons",
    payment: "04 / Payment Method",
    selectPackage: "Select Package",
    travelers: "Travelers",
    totalPricePerPerson: "Total price per person [in double base]",
    deposit: "Deposit per person",
    availableUntil: "Available until Oct 1, 2026",
    totalPriceIncluded: "Total price per person with everything included above in a double room",
    readMore: "Read more",
    readLess: "Read less",
    paymentOptions: "Payment Options",
    payAmountDue: "Pay amount due",
    payFullAmount: "Pay full amount",
    buyerInfo: "Buyer information (Participant 1)",
    participantInformation: "Participant Information",
    firstName: "First Name",
    lastName: "Last Name",
    email: "Email",
    confirmEmail: "Confirm Email",
    vatPassport: "VAT / Passport Number",
    address: "Address",
    phoneNumber: "Phone number",
    dateOfBirth: "Date of birth",
    notesToOrganizer: "Notes to Organizer",
    yourAnswer: "Your Answer",
    selectDate: "Select a date",
    selectAddons: "Select Add-ons",
    paymentMethod: "Payment Method",
    yourBooking: "Your Booking",
    discountCode: "Discount code",
    apply: "Apply",
    tripTotal: "Trip Total",
    dueAtBooking: "Due at Booking",
    continue: "Continue",
    confirmBooking: "Confirm Booking",
    sendVerification: "Send Verification Code",
    verifyCode: "Verify Code",
    emailVerified: "Email Verified",
    depositDueAtBooking: "Deposit due at booking",
    firstPaymentDue: "1st payment due",
    finalPaymentDue: "Final payment due",
    autoChargeNotice: "We will automatically charge your payment method on the dates above.",
    back: "Back",
  },
  // ES / FR: the default form language on the Spanish / French sites (06/12) —
  // sentence case, tú (ES) / vous (FR), like the site's other labels.
  FR: {
    package: "01 / Choisir une formule",
    participantInfo: "02 / Informations du participant",
    addons: "03 / Sélectionner des options",
    payment: "04 / Moyen de paiement",
    selectPackage: "Choisir une formule",
    travelers: "Voyageurs",
    totalPricePerPerson: "Prix total par personne [base double]",
    deposit: "Acompte par personne",
    availableUntil: "Disponible jusqu'au 1er oct. 2026",
    totalPriceIncluded: "Prix total par personne tout compris en chambre double",
    readMore: "En savoir plus",
    readLess: "Réduire",
    paymentOptions: "Options de paiement",
    payAmountDue: "Payer l'acompte",
    payFullAmount: "Payer la totalité",
    buyerInfo: "Informations de l'acheteur (participant 1)",
    participantInformation: "Informations du participant",
    firstName: "Prénom",
    lastName: "Nom",
    email: "E-mail",
    confirmEmail: "Confirmer l'e-mail",
    vatPassport: "N° TVA / Passeport",
    address: "Adresse",
    phoneNumber: "Numéro de téléphone",
    dateOfBirth: "Date de naissance",
    notesToOrganizer: "Notes pour l'organisateur",
    yourAnswer: "Votre réponse",
    selectDate: "Sélectionnez une date",
    selectAddons: "Sélectionner des options",
    paymentMethod: "Moyen de paiement",
    yourBooking: "Votre réservation",
    discountCode: "Code de réduction",
    apply: "Appliquer",
    tripTotal: "Total du voyage",
    dueAtBooking: "À payer à la réservation",
    continue: "Continuer",
    confirmBooking: "Confirmer la réservation",
    sendVerification: "Envoyer le code",
    verifyCode: "Vérifier le code",
    emailVerified: "E-mail vérifié",
    depositDueAtBooking: "Acompte à payer à la réservation",
    firstPaymentDue: "1er versement dû le",
    finalPaymentDue: "Versement final dû le",
    autoChargeNotice:
      "Nous débiterons automatiquement votre moyen de paiement aux dates ci-dessus.",
    back: "Retour",
  },
  ES: {
    package: "01 / Selecciona un paquete",
    participantInfo: "02 / Datos del participante",
    addons: "03 / Selecciona extras",
    payment: "04 / Método de pago",
    selectPackage: "Selecciona un paquete",
    travelers: "Viajeros",
    totalPricePerPerson: "Precio total por persona [en base doble]",
    deposit: "Depósito por persona",
    availableUntil: "Disponible hasta el 1 oct. 2026",
    totalPriceIncluded: "Precio total por persona con todo incluido en habitación doble",
    readMore: "Leer más",
    readLess: "Leer menos",
    paymentOptions: "Opciones de pago",
    payAmountDue: "Pagar el depósito",
    payFullAmount: "Pagar el importe total",
    buyerInfo: "Datos del comprador (participante 1)",
    participantInformation: "Datos del participante",
    firstName: "Nombre",
    lastName: "Apellidos",
    email: "Correo electrónico",
    confirmEmail: "Confirmar correo electrónico",
    vatPassport: "Número de IVA / Pasaporte",
    address: "Dirección",
    phoneNumber: "Teléfono",
    dateOfBirth: "Fecha de nacimiento",
    notesToOrganizer: "Notas para el organizador",
    yourAnswer: "Tu respuesta",
    selectDate: "Selecciona una fecha",
    selectAddons: "Selecciona extras",
    paymentMethod: "Método de pago",
    yourBooking: "Tu reserva",
    discountCode: "Código de descuento",
    apply: "Aplicar",
    tripTotal: "Total del viaje",
    dueAtBooking: "A pagar al reservar",
    continue: "Continuar",
    confirmBooking: "Confirmar reserva",
    sendVerification: "Enviar código",
    verifyCode: "Verificar código",
    emailVerified: "Correo verificado",
    depositDueAtBooking: "Depósito a pagar al reservar",
    firstPaymentDue: "1.er pago el",
    finalPaymentDue: "Pago final el",
    autoChargeNotice: "Cargaremos automáticamente los pagos en tu método de pago en las fechas indicadas.",
    back: "Volver",
  },
  IT: {
    package: "01 / Seleziona Pacchetto",
    participantInfo: "02 / Informazioni Partecipante",
    addons: "03 / Seleziona Extra",
    payment: "04 / Metodo di Pagamento",
    selectPackage: "Seleziona Pacchetto",
    travelers: "Viaggiatori",
    totalPricePerPerson: "Prezzo totale a persona [in camera doppia]",
    deposit: "Deposito a persona",
    availableUntil: "Disponibile fino al 1 ott 2026",
    totalPriceIncluded: "Prezzo totale a persona tutto incluso in camera doppia",
    readMore: "Leggi di più",
    readLess: "Leggi di meno",
    paymentOptions: "Opzioni di Pagamento",
    payAmountDue: "Paga importo dovuto",
    payFullAmount: "Paga importo totale",
    buyerInfo: "Informazioni acquirente (Partecipante 1)",
    participantInformation: "Informazioni partecipante",
    firstName: "Nome",
    lastName: "Cognome",
    email: "Email",
    confirmEmail: "Conferma Email",
    vatPassport: "Numero P.IVA / Passaporto",
    address: "Indirizzo",
    phoneNumber: "Numero di telefono",
    dateOfBirth: "Data di nascita",
    notesToOrganizer: "Note per l'organizzatore",
    yourAnswer: "La tua risposta",
    selectDate: "Seleziona una data",
    selectAddons: "Seleziona extra",
    paymentMethod: "Metodo di Pagamento",
    yourBooking: "La tua Prenotazione",
    discountCode: "Codice sconto",
    apply: "Applica",
    tripTotal: "Totale Viaggio",
    dueAtBooking: "Dovuto alla prenotazione",
    continue: "Continua",
    confirmBooking: "Conferma Prenotazione",
    sendVerification: "Invia codice",
    verifyCode: "Verifica codice",
    emailVerified: "Email verificata",
    depositDueAtBooking: "Deposito dovuto alla prenotazione",
    firstPaymentDue: "1° pagamento entro il",
    finalPaymentDue: "Pagamento finale entro il",
    autoChargeNotice: "Addebiteremo automaticamente il metodo di pagamento nelle date indicate.",
    back: "Indietro",
  },
  NL: {
    package: "01 / Selecteer Pakket",
    participantInfo: "02 / Informatie Deelnemer",
    addons: "03 / Selecteer Extra's",
    payment: "04 / Betaalmethode",
    selectPackage: "Selecteer Pakket",
    travelers: "Reizigers",
    totalPricePerPerson: "Totale prijs per persoon [2-persoonskamer]",
    deposit: "Aanbetaling per persoon",
    availableUntil: "Beschikbaar tot 1 okt 2026",
    totalPriceIncluded: "Totale prijs per persoon inclusief alles op een tweepersoonskamer",
    readMore: "Lees meer",
    readLess: "Lees minder",
    paymentOptions: "Betalingsopties",
    payAmountDue: "Betaal verschuldigd bedrag",
    payFullAmount: "Betaal volledige bedrag",
    buyerInfo: "Koper informatie (Deelnemer 1)",
    participantInformation: "Informatie deelnemer",
    firstName: "Voornaam",
    lastName: "Achternaam",
    email: "E-mailadres",
    confirmEmail: "Bevestig e-mailadres",
    vatPassport: "Btw- / Paspoortnummer",
    address: "Adres",
    phoneNumber: "Telefoonnummer",
    dateOfBirth: "Geboortedatum",
    notesToOrganizer: "Opmerkingen voor organisator",
    yourAnswer: "Uw antwoord",
    selectDate: "Selecteer een datum",
    selectAddons: "Selecteer extra's",
    paymentMethod: "Betaalmethode",
    yourBooking: "Uw Boeking",
    discountCode: "Kortingscode",
    apply: "Toepassen",
    tripTotal: "Totaal Reis",
    dueAtBooking: "Verschuldigd bij boeking",
    continue: "Doorgaan",
    confirmBooking: "Boeking Bevestigen",
    sendVerification: "Stuur code",
    verifyCode: "Verifieer code",
    emailVerified: "E-mail geverifieerd",
    depositDueAtBooking: "Aanbetaling bij boeking",
    firstPaymentDue: "1e betaling verschuldigd",
    finalPaymentDue: "Laatste betaling verschuldigd",
    autoChargeNotice: "We schrijven het bedrag automatisch af op bovenstaande datums.",
    back: "Terug",
  },
  DE: {
    package: "01 / Paket Auswählen",
    participantInfo: "02 / Teilnehmerinformationen",
    addons: "03 / Zusatzleistungen Wählen",
    payment: "04 / Zahlungsmethode",
    selectPackage: "Paket auswählen",
    travelers: "Reisende",
    totalPricePerPerson: "Gesamtpreis pro Person [im Doppelzimmer]",
    deposit: "Anzahlung pro Person",
    availableUntil: "Verfügbar bis 1. Okt. 2026",
    totalPriceIncluded: "Gesamtpreis pro Person inklusive aller Leistungen im Doppelzimmer",
    readMore: "Mehr lesen",
    readLess: "Weniger lesen",
    paymentOptions: "Zahlungsoptionen",
    payAmountDue: "Fälligen Betrag zahlen",
    payFullAmount: "Gesamtbetrag zahlen",
    buyerInfo: "Käuferinformationen (Teilnehmer 1)",
    participantInformation: "Teilnehmerinformationen",
    firstName: "Vorname",
    lastName: "Nachname",
    email: "E-Mail-Adresse",
    confirmEmail: "E-Mail bestätigen",
    vatPassport: "USt-IdNr. / Passnummer",
    address: "Adresse",
    phoneNumber: "Telefonnummer",
    dateOfBirth: "Geburtsdatum",
    notesToOrganizer: "Hinweise an den Veranstalter",
    yourAnswer: "Ihre Antwort",
    selectDate: "Datum auswählen",
    selectAddons: "Zusatzleistungen wählen",
    paymentMethod: "Zahlungsmethode",
    yourBooking: "Ihre Buchung",
    discountCode: "Gutscheincode",
    apply: "Einlösen",
    tripTotal: "Gesamtsumme",
    dueAtBooking: "Bei Buchung fällig",
    continue: "Weiter",
    confirmBooking: "Buchung bestätigen",
    sendVerification: "Code senden",
    verifyCode: "Code prüfen",
    emailVerified: "E-Mail bestätigt",
    depositDueAtBooking: "Anzahlung bei Buchung",
    firstPaymentDue: "1. Zahlung fällig am",
    finalPaymentDue: "Restzahlung fällig am",
    autoChargeNotice: "Wir belasten Ihre Zahlungsmethode automatisch an den oben genannten Daten.",
    back: "Zurück",
  },
  PT: {
    package: "01 / Selecionar Pacote",
    participantInfo: "02 / Informações do Participante",
    addons: "03 / Selecionar Extras",
    payment: "04 / Método de Pagamento",
    selectPackage: "Selecionar Pacote",
    travelers: "Viajantes",
    totalPricePerPerson: "Preço total por pessoa [em quarto duplo]",
    deposit: "Depósito por pessoa",
    availableUntil: "Disponível até 1 de out. de 2026",
    totalPriceIncluded: "Preço total por pessoa com tudo incluído em quarto duplo",
    readMore: "Ler mais",
    readLess: "Ler menos",
    paymentOptions: "Opções de Pagamento",
    payAmountDue: "Pagar valor devido",
    payFullAmount: "Pagar valor total",
    buyerInfo: "Informações do comprador (Participante 1)",
    participantInformation: "Informações do participante",
    firstName: "Nome",
    lastName: "Sobrenome",
    email: "E-mail",
    confirmEmail: "Confirmar E-mail",
    vatPassport: "Nº de NIF / Passaporte",
    address: "Endereço",
    phoneNumber: "Número de telefone",
    dateOfBirth: "Data de nascimento",
    notesToOrganizer: "Notas para o organizador",
    yourAnswer: "Sua resposta",
    selectDate: "Selecione uma data",
    selectAddons: "Selecionar extras",
    paymentMethod: "Método de Pagamento",
    yourBooking: "Sua Reserva",
    discountCode: "Código de desconto",
    apply: "Aplicar",
    tripTotal: "Total da Viagem",
    dueAtBooking: "Devido na Reserva",
    continue: "Continuar",
    confirmBooking: "Confirmar Reserva",
    sendVerification: "Enviar código",
    verifyCode: "Verificar código",
    emailVerified: "E-mail verificado",
    depositDueAtBooking: "Depósito devido na reserva",
    firstPaymentDue: "1º pagamento devido em",
    finalPaymentDue: "Pagamento final devido em",
    autoChargeNotice: "Cobraremos automaticamente o seu método de pagamento nas datas acima.",
    back: "Voltar",
  },
};

// DD/MM/YYYY whatever the browser locale (client feedback 25/11 #2.4).
function formatDepartureDate(iso: string) {
  return formatDateDMY(iso);
}

// 06/12 translation pass: the form starts in the site's language (the Spanish /
// French sites used to open it in English) and its own language selector still
// switches it. Same value on the server and in the browser (build-time env).
function siteFormLang(): FormLang {
  const lang = getSiteLang();
  return lang === "es" ? "ES" : lang === "fr" ? "FR" : "EN";
}

const FORM_SITE_LANG: Partial<Record<FormLang, SiteLanguage>> = { EN: "en", ES: "es", FR: "fr" };

/**
 * A booking-page label (keys tp.* in lib/labels/trip.ts) in the form's
 * language when it is English, Spanish or French; for the other form
 * languages, in the site language. `{name}` placeholders are filled from `vars`.
 */
function formLabel(
  formLang: FormLang,
  key: string,
  en: string,
  vars?: Record<string, string | number>,
): string {
  const lang = FORM_SITE_LANG[formLang];
  const text = lang === "en" ? en : lang ? (TRIP_LABELS[lang][key] ?? en) : siteT(key, en);
  return vars
    ? text.replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m))
    : text;
}

/** A package schedule due date ("2026-12-01", "01/12/2026") as "YYYY-MM-DD", or null. */
function parsePlanDate(value?: string | null): string | null {
  const v = String(value ?? "").trim();
  const iso = v.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const dmy = v.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  return dmy ? `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}` : null;
}

function BookingPage() {
  return (
    <PayPalScriptProvider
      options={{ clientId: PAYPAL_CLIENT_ID, currency: "EUR", intent: "capture" }}
    >
      <BookingForm />
    </PayPalScriptProvider>
  );
}

function BookingForm() {
  const { trip, paymentMethods } = Route.useLoaderData();
  const { date: selectedDate, tourId: selectedTourId } = Route.useSearch();
  const navigate = useNavigate();
  const router = useRouter();

  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // PayPalButtons isn't SSR-safe — it needs the browser's document/window to
  // inject the SDK script and mount its iframe. On an SSR'd route it can
  // otherwise get stuck as a static, non-interactive placeholder after
  // hydration (renders fine, but clicking it does nothing). Delay mounting
  // it until after the first client-side render.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Form Language & Currency State
  const [formLang, setFormLang] = useState<FormLang>(siteFormLang);
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [showMoreInfo, setShowMoreInfo] = useState(false);
  const [currency, setCurrency] = useState<Currency>("EUR");

  const t = FORM_I18N[formLang] || FORM_I18N.EN;
  const tf = { ...FIELDS_I18N.EN, ...(FIELDS_I18N[formLang] || {}) };
  /** Label in the form's language — see formLabel(). */
  const L = (key: string, en: string, vars?: Record<string, string | number>) =>
    formLabel(formLang, key, en, vars);
  const formSiteLang = FORM_SITE_LANG[formLang] ?? getSiteLang();
  const colon = L("tp.colon", ":");
  const paymentUnavailableText = L(
    "tp.book.paymentUnavailable",
    "Online payment isn't available right now. Please contact us to complete this booking.",
  );
  const currObj = CURRENCIES.find((c) => c.code === currency) || CURRENCIES[0];

  // Wizard Step State
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [travelers, setTravelers] = useState(1);
  const [paymentAmountType, setPaymentAmountType] = useState<"deposit" | "full">("deposit");

  // Package Selection — real, DB-backed packages from the operator's Create Trip
  // wizard (trip.packages). No fake/preset package data.
  const packages = trip.packages ?? [];
  const [selectedPackageId, setSelectedPackageId] = useState<string | undefined>(packages[0]?.id);
  const selectedPackage = packages.find((p) => p.id === selectedPackageId) ?? packages[0];

  // Buyer Information
  const user = getUser();
  const [buyerFirstName, setBuyerFirstName] = useState(user?.first_name || "");
  const [buyerLastName, setBuyerLastName] = useState(user?.last_name || "");
  const [buyerEmail, setBuyerEmail] = useState(user?.email || "");
  const [buyerConfirmEmail, setBuyerConfirmEmail] = useState(user?.email || "");

  // Participants Information (1..travelers)
  const [participants, setParticipants] = useState<PublicParticipant[]>([
    {
      firstName: user?.first_name || "",
      lastName: user?.last_name || "",
      email: user?.email || "",
    },
  ]);

  // Form fields 01/12: invoice details + consents (own booking columns).
  const [invoiceDifferent, setInvoiceDifferent] = useState(false);
  const [billing, setBilling] = useState<BillingDetails>({});
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [subscribeNewsletter, setSubscribeNewsletter] = useState(false);
  const consentsOk = termsAccepted && privacyConsent;
  const billingAddress = {
    addressStreet: billing.billingStreet,
    addressNumber: billing.billingNumber,
    addressFloor: billing.billingFloor,
    postalCode: billing.billingPostalCode,
    city: billing.billingCity,
    province: billing.billingProvince,
    country: billing.billingCountry,
  };
  const BILLING_KEY: Record<AddressKey, keyof BillingDetails> = {
    addressStreet: "billingStreet",
    addressNumber: "billingNumber",
    addressFloor: "billingFloor",
    postalCode: "billingPostalCode",
    city: "billingCity",
    province: "billingProvince",
    country: "billingCountry",
  };

  // Add-ons & Discount Code State
  // Keyed by row index rather than name — two add-ons on the same trip can share
  // an identical name/description, and keying by name collapsed them into one
  // entry, so picking a quantity on one row visually applied it to every row
  // with the same name (though only one entry's price was ever counted).
  const [addonQuantities, setAddonQuantities] = useState<Record<number, number>>({});
  const [discountInput, setDiscountInput] = useState("");
  const [discountApplied, setDiscountApplied] = useState(0);
  const [discountMsg, setDiscountMsg] = useState<string | null>(null);
  const [appliedDiscountCode, setAppliedDiscountCode] = useState<string | null>(null);
  const [discountLoading, setDiscountLoading] = useState(false);

  // Payment Method State
  // "card" pays by credit/debit card without a PayPal account, via PayPal's card
  // funding source (PayPalButtons fundingSource={FUNDING.CARD}) — still processed
  // entirely through PayPal, not Stripe.
  type Method = "paypal" | "card" | "bank";
  const [paymentMethod, setPaymentMethod] = useState<Method>("card");

  // Methods switched on in Admin → Payments → Payment methods. "card" is PayPal's
  // card funding source, so it follows the PayPal switch. If the settings can't be
  // loaded every method stays visible (the booking endpoint still refuses one that
  // is switched off).
  const paypalAvailable = paymentMethods ? paymentMethods.paypal_enabled : true;
  const bankAvailable = paymentMethods ? paymentMethods.bank_transfer_enabled : true;
  const availableMethods: Method[] = [
    ...(paypalAvailable ? (["card", "paypal"] as Method[]) : []),
    ...(bankAvailable ? (["bank"] as Method[]) : []),
  ];
  const methodAvailable = availableMethods.includes(paymentMethod);
  useEffect(() => {
    if (!methodAvailable && availableMethods.length > 0) setPaymentMethod(availableMethods[0]);
  }, [methodAvailable, availableMethods.length]);

  // Sync travelers count with participants array
  useEffect(() => {
    setParticipants((prev) => {
      const next = [...prev];
      while (next.length < travelers) {
        next.push({ firstName: "", lastName: "", email: "" });
      }
      return next.slice(0, travelers);
    });
  }, [travelers]);

  // Keep Participant 1 synced with Buyer info
  useEffect(() => {
    setParticipants((prev) => {
      if (prev.length === 0) return prev;
      const copy = [...prev];
      copy[0] = {
        ...copy[0],
        firstName: buyerFirstName,
        lastName: buyerLastName,
        email: buyerEmail,
      };
      return copy;
    });
  }, [buyerFirstName, buyerLastName, buyerEmail]);

  // Price calculations — prefer the selected package's real price; only fall back
  // to the trip's headline price string when no packages are configured for this trip.
  const basePriceMatch = trip.price?.match(/[\d,.]+/);
  const basePriceEUR = selectedPackage
    ? selectedPackage.price
    : (basePriceMatch ? parseFloat(basePriceMatch[0].replace(/,/g, "")) : 0) || 0;

  // Real, DB-backed add-ons from the operator's Create Trip wizard — no preset/fake
  // fallback. An empty list means this trip genuinely has no add-ons configured.
  const availableAddonsList = (trip.addonsDetailed ?? []).map((a) => ({
    name: a.name,
    title: a.name,
    price: a.price,
    sub: a.description || "",
    limit: a.limit,
  }));

  const selectedAddons: PublicAddon[] = availableAddonsList
    .map((item, i) => ({ name: item.name, price: item.price, quantity: addonQuantities[i] || 0 }))
    .filter((a) => a.quantity > 0);

  const addonsTotalEUR = selectedAddons.reduce((sum, a) => sum + (a.price || 0) * a.quantity, 0);
  const rawTotalEUR = basePriceEUR * travelers + addonsTotalEUR;
  const tripTotalEUR = Math.max(0, rawTotalEUR - discountApplied);

  // Deposit per traveller: the package's own, else the amount the booking API
  // charges for packages without one (QA 12/12 #4 — this page used to show its
  // own 25 % / €100–300 guess, e.g. €300 while €500 was charged).
  const depositPerPerson =
    selectedPackage?.paymentPlan?.depositAmount != null &&
    selectedPackage.paymentPlan.depositAmount > 0
      ? selectedPackage.paymentPlan.depositAmount
      : selectedPackage?.depositAmount && selectedPackage.depositAmount > 0
        ? selectedPackage.depositAmount
        : (trip.defaultDepositPerTraveler ?? 500);

  const depositAmountEUR = Math.min(depositPerPerson * travelers, tripTotalEUR);
  const remainingAfterDepositEUR = Math.max(0, tripTotalEUR - depositAmountEUR);

  const now = Date.now();
  const departure =
    trip.departures?.find(
      (d) =>
        new Date(d.date).getTime() >= now &&
        ((selectedTourId && d.tourId === selectedTourId) ||
          (selectedDate && d.date === selectedDate)),
    ) ||
    // No departure chosen: the first one still open online (QA 12/12 #4).
    trip.departures?.find((d) => !isBookingClosed(d, trip.bookingLeadDays)) ||
    trip.departures?.[0];

  // QA 12/12 #4 — one rule with the API and the trip page (lib/bookingWindow):
  // closed from the day after departure − lead days, "today" in Europe/Madrid.
  const today = companyTodayISO();
  const leadDays = trip.bookingLeadDays ?? null;
  const bookingClosesOn = departure ? departureClosesOn(departure, leadDays) : null;
  const bookingClosed = !!departure && isBookingClosed(departure, leadDays, today);
  // The real schedule (the API's): deposit now, balance due balanceDueDays
  // before departure. Once that day has come there is nothing to pay "later":
  // no deposit option, the whole amount is due now.
  const balanceDueDate = departure ? balanceDueOn(departure, trip.balanceDueDays ?? 30) : null;
  const hasDepositPlan =
    depositAmountEUR > 0 &&
    remainingAfterDepositEUR > 0 &&
    depositAllowed(departure, trip.balanceDueDays ?? 30, today);

  const effectivePaymentAmountType = hasDepositPlan ? paymentAmountType : "full";
  // An admin package schedule, when a trip sends one, without the instalments
  // whose date has already passed (QA 12/12 #4).
  const upcomingPlanItems = (selectedPackage?.paymentPlan?.schedule ?? []).filter((item) => {
    const iso = parsePlanDate(item.dueDate);
    return !iso || iso >= today;
  });
  const amountDueEUR = effectivePaymentAmountType === "deposit" ? depositAmountEUR : tripTotalEUR;
  const effectivePayNowEUR = amountDueEUR;

  const fmt = (eurAmount: number) => {
    const val = eurAmount * currObj.rate;
    return `${currObj.symbol}${val.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
  };

  // Booking lead time (platform tests 25/11 #2.15): the backend refuses online
  // bookings closer to departure than the trip's booking policy — the page
  // says so on load and offers no way forward (QA 12/12 #4).
  const bookingClosedMessage = bookingClosed
    ? L(
        "tp.book.closed",
        "Online booking for this departure closed on {date} ({n} days before departure). Please contact us to check availability.",
        {
          date: formatDateDMY(bookingClosesOn ?? ""),
          n: leadDays ?? 0,
          days: unitWord(leadDays ?? 0, "day", formSiteLang),
        },
      )
    : null;

  const handleApplyDiscount = async () => {
    const code = discountInput.trim().toUpperCase();
    if (!code) return;
    setDiscountLoading(true);
    try {
      const result = await validatePublicDiscount(code, trip.slug);
      if (result.valid && result.type && result.value != null) {
        const amount =
          result.type === "percent" ? Math.round(rawTotalEUR * (result.value / 100)) : result.value;
        setDiscountApplied(amount);
        setAppliedDiscountCode(code);
        setDiscountMsg(
          result.type === "percent"
            ? L("tp.book.discountPercent", "{value}% discount applied!", { value: result.value })
            : L("tp.book.discountAmount", "€{value} discount applied!", { value: result.value }),
        );
      } else {
        setDiscountApplied(0);
        setAppliedDiscountCode(null);
        setDiscountMsg(result.message || L("tp.book.discountInvalid", "Invalid discount code."));
      }
    } catch {
      setDiscountApplied(0);
      setAppliedDiscountCode(null);
      setDiscountMsg(L("tp.book.discountError", "Could not validate discount code."));
    } finally {
      setDiscountLoading(false);
    }
  };

  function handleAddonQtyChange(index: number, quantity: number) {
    setAddonQuantities((prev) => ({ ...prev, [index]: quantity }));
  }

  function updateParticipant(index: number, field: keyof PublicParticipant, value: string) {
    setParticipants((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (bookingClosedMessage) {
      setError(bookingClosedMessage);
      return;
    }

    if (step === 2) {
      // 02/12: emails are unique ignoring case / blanks in the database, so
      // "Ana@x.com" and "ana@x.com " are the same address here too.
      if (!sameEmail(buyerEmail, buyerConfirmEmail)) {
        setError(L("tp.book.emailMismatch", "Buyer email and confirm email do not match."));
        return;
      }
    }

    if (step < 4) {
      setStep((s) => (s + 1) as 1 | 2 | 3 | 4);
      scrollPageToTop();
      return;
    }

    if (!methodAvailable) {
      setError(paymentUnavailableText);
      return;
    }

    if (!consentsOk) {
      setError(tf.consentsRequired);
      return;
    }

    if (paymentMethod === "paypal" || paymentMethod === "card") {
      // PayPal/card payment is driven entirely by the PayPalButtons widget
      // rendered below (its createOrder/onApprove callbacks do the booking +
      // capture) — ignore any other submit trigger (e.g. pressing Enter) here.
      return;
    }

    setSubmitting(true);
    try {
      await createBooking(buildBookingPayload("bank"));
      setSubmitted(true);
      scrollPageToTop();
    } catch (err) {
      setError(friendlyError(err, L("tp.book.error", "Something went wrong. Please try again.")));
    } finally {
      setSubmitting(false);
    }
  }

  function buildBookingPayload(method: Method) {
    const lead = participants[0];
    return {
      tripSlug: trip.slug,
      name: `${buyerFirstName} ${buyerLastName}`,
      email: buyerEmail.trim(),
      phone: lead?.phone || "",
      // Form fields 01/12: contact person, invoice details and consents.
      firstName: buyerFirstName,
      lastName: buyerLastName,
      country: lead?.country || undefined,
      ...(invoiceDifferent ? billing : {}),
      termsAccepted,
      privacyConsent,
      subscribeNewsletter,
      travelers,
      // Backend only distinguishes "bank" vs "paypal" — the "card" funding
      // source is a frontend PayPalButtons rendering choice, still captured
      // through the same PayPal order/capture flow.
      paymentMethod: (method === "bank" ? "bank" : "paypal") as "bank" | "paypal",
      tourId: departure?.tourId,
      departureDate: departure?.date ?? selectedDate,
      authToken: getToken() ?? undefined,
      participants,
      addons: selectedAddons.filter((a) => a.quantity > 0),
      paymentAmountType: effectivePaymentAmountType,
      packageId: selectedPackage?.id,
      discountCode: appliedDiscountCode ?? undefined,
      // Which site the customer booked from — recorded on the booking and shown
      // in the admin Payments page ("Spanish Booked Trip").
      language: getSiteLang(),
    };
  }

  const activeLangObj = LANGUAGES.find((l) => l.code === formLang) || LANGUAGES[0];

  return (
    <PageFrame
      showBackButton={false}
      marquee="coral"
      // The marquee is part of the page frame: always in the site language.
      marqueeMessage={siteTf("tp.book.marquee", {
        trip: trip.destination.toUpperCase(),
        dates: displayDates(trip.dates).toUpperCase(),
      })}
    >
      <div className="grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] border-b border-[var(--ink)] font-mono">
        {/* LEFT COLUMN: WIZARD STEPS */}
        <div className="p-6 md:p-10 border-b lg:border-b-0 lg:border-r border-[var(--ink)]">
          {submitted ? (
            <div className="flex flex-col gap-4 items-start">
              <span className="inline-block bg-[var(--coral)] text-[var(--paper)] border border-[var(--ink)] px-3 py-1 text-[10px] tracking-[0.22em] uppercase">
                {L("tp.book.received", "Request received")}
              </span>
              <h2 className="text-2xl md:text-3xl font-bold uppercase leading-[0.95]">
                {L("tp.book.almost", "Thanks — you're almost booked.")}
              </h2>
              <p className="text-sm leading-relaxed max-w-md">
                {L(
                  "tp.book.receivedText",
                  "We've received your details for {trip}. Our team will confirm availability against the {date} departure and follow up by email.",
                  {
                    trip: trip.destination,
                    date: departure
                      ? formatDepartureDate(departure.date)
                      : displayDates(trip.dates).toLowerCase(),
                  },
                )}
              </p>
              <div className="flex flex-wrap items-center gap-4 mt-2">
                <Link
                  to="/trips/$slug"
                  params={{ slug: trip.slug }}
                  className="bg-[var(--ink)] text-[var(--paper)] px-6 py-3 uppercase tracking-[0.05em] text-sm font-bold hover:bg-neutral-800 transition-colors"
                >
                  {L("tp.book.backTo", "Back to {trip}", { trip: trip.destination })}
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="grid gap-8">
              {bookingClosedMessage && (
                <div
                  role="alert"
                  data-testid="booking-closed"
                  className="border-2 border-[var(--ink)] bg-[var(--coral)] px-4 py-3 text-sm font-bold text-white"
                >
                  <p>{bookingClosedMessage}</p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    <Link
                      to="/contact"
                      hash="form"
                      className="bg-[var(--ink)] text-[var(--paper)] px-4 py-2 uppercase tracking-[0.05em] text-xs font-bold hover:bg-neutral-800"
                    >
                      {L("tp.contactUs", "Contact us")}
                    </Link>
                    <Link
                      to="/trips/$slug"
                      params={{ slug: trip.slug }}
                      className="border border-white px-4 py-2 uppercase tracking-[0.05em] text-xs font-bold hover:bg-white hover:text-[var(--ink)]"
                    >
                      {L("tp.book.closedBackToTrip", "Back to the trip")}
                    </Link>
                  </div>
                </div>
              )}
              {/* TOP HEADER: LANGUAGE DROPDOWN */}
              <div className="flex items-center justify-between border-b border-[var(--ink)] pb-4">
                <div className={KICKER}>
                  {step === 1
                    ? t.package
                    : step === 2
                      ? t.participantInfo
                      : step === 3
                        ? t.addons
                        : t.payment}
                </div>

                {/* ISOLATED FORM LANGUAGE SELECTOR */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setLangDropdownOpen((o) => !o)}
                    className="flex items-center gap-1.5 border border-[var(--ink)] bg-[var(--paper)] px-3 py-1.5 text-xs font-bold uppercase tracking-wider hover:bg-[oklch(0.96_0.004_90)] cursor-pointer"
                  >
                    <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{activeLangObj.code}</span>
                    <ChevronUp className="w-3 h-3" aria-hidden="true" />
                  </button>
                  {langDropdownOpen && (
                    <div className="absolute right-0 top-full mt-1 w-40 bg-[var(--paper)] border border-[var(--ink)] shadow-[4px_4px_0_0_var(--ink)] z-50 py-1">
                      {LANGUAGES.map((l) => (
                        <button
                          key={l.code}
                          type="button"
                          onClick={() => {
                            setFormLang(l.code);
                            setLangDropdownOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-[var(--coral)] hover:text-white uppercase font-bold ${
                            formLang === l.code ? "bg-[var(--coral)] text-white" : ""
                          }`}
                        >
                          <span>{l.label}</span>
                          <span className="opacity-60">{l.code}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* STEP 1: PACKAGE — nothing to choose or pay for a departure
                  that is closed online (QA 12/12 #4): the alert above says why. */}
              {step === 1 && !bookingClosed && (
                <div className="animate-in fade-in duration-300">
                  <div className="grid gap-6">
                    {packages.length > 0 && (
                      <div className="grid gap-3">
                        <div className={KICKER}>{t.package}</div>
                        {packages.map((pkg) => {
                          const active = pkg.id === selectedPackage?.id;
                          return (
                            <label
                              key={pkg.id}
                              className={
                                "flex items-start gap-3 p-4 border border-[var(--ink)] cursor-pointer transition-colors " +
                                (active
                                  ? "bg-[oklch(0.96_0.004_90)]"
                                  : "bg-[var(--paper)] hover:bg-[oklch(0.97_0.008_235)]")
                              }
                            >
                              <input
                                type="radio"
                                name="packageId"
                                checked={active}
                                onChange={() => setSelectedPackageId(pkg.id)}
                                className="accent-[var(--coral)] w-4 h-4 mt-0.5"
                              />
                              <div className="flex-1">
                                <div className="flex justify-between gap-3">
                                  <span className="uppercase tracking-[0.05em] font-bold text-sm">
                                    {pkg.name}
                                  </span>
                                  <span className="font-bold text-sm whitespace-nowrap">
                                    {/* Reduced price published: the real
                                        price struck through (client 05/12 #2). */}
                                    {pkg.originalPrice && pkg.originalPrice > pkg.price ? (
                                      <s className="mr-1.5 font-semibold text-[var(--ink)]/55">
                                        {fmt(pkg.originalPrice)}
                                      </s>
                                    ) : null}
                                    {fmt(pkg.price)}
                                  </span>
                                </div>
                                {pkg.description && (
                                  <div className="text-[var(--ink)]/80 text-sm mt-1 leading-relaxed">
                                    {pkg.description}
                                  </div>
                                )}
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    )}

                    <div className="border border-[var(--ink)] p-4 sm:p-6 bg-[oklch(0.98_0.002_90)]">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 border-b border-[var(--ink)] pb-4">
                        <label className="flex items-center gap-3">
                          <span className={KICKER}>{t.travelers}</span>
                          <select
                            value={travelers}
                            onChange={(e) => setTravelers(Number(e.target.value))}
                            className="border border-[var(--ink)] bg-[var(--paper)] px-3 py-2 text-sm font-mono font-bold min-w-[4.5rem] text-center focus:outline-none focus:bg-[oklch(0.96_0.004_90)] cursor-pointer shadow-sm"
                          >
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                              <option key={n} value={n}>
                                {n}
                              </option>
                            ))}
                          </select>
                        </label>
                        <div className="text-right">
                          <div className={KICKER}>{t.totalPricePerPerson}</div>
                          <div className="text-xl font-bold uppercase">{fmt(basePriceEUR)}</div>
                          {hasDepositPlan && (
                            <div className="text-sm font-semibold text-[var(--ink)]/80">
                              {t.deposit}
                              {colon} {fmt(depositPerPerson)}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="text-sm text-[var(--ink)]/85 space-y-1 mb-6 font-medium">
                        {bookingClosesOn && (
                          <div data-testid="booking-open-until">
                            {L("tp.book.openUntil", "Online booking open until {date}", {
                              date: formatDateDMY(bookingClosesOn),
                            })}
                          </div>
                        )}
                        <div>{t.totalPriceIncluded}</div>
                        {((trip.bookingConditions?.length ?? 0) > 0 ||
                          (trip.cancellation?.length ?? 0) > 0) && (
                          <button
                            type="button"
                            onClick={() => setShowMoreInfo((v) => !v)}
                            aria-expanded={showMoreInfo}
                            className="text-[var(--coral)] font-bold uppercase tracking-wider hover:underline cursor-pointer"
                          >
                            {showMoreInfo ? (t.readLess ?? "Read less") : t.readMore}
                          </button>
                        )}
                        {showMoreInfo && (
                          <div className="pt-3 space-y-4 normal-case font-normal text-[var(--ink)]">
                            {(trip.bookingConditions?.length ?? 0) > 0 && (
                              <div>
                                <div className="text-xs uppercase tracking-wider font-extrabold mb-1.5">
                                  {L("tp.bookingConditions", "Booking conditions")}
                                </div>
                                <ul className="space-y-1">
                                  {trip.bookingConditions!.map((item, i) => (
                                    <li key={i} className="text-sm leading-relaxed">
                                      {localizeTermText(cleanRawMarkup(item))}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                            {(trip.cancellation?.length ?? 0) > 0 && (
                              <div>
                                <div className="text-xs uppercase tracking-wider font-extrabold mb-1.5">
                                  {L("tp.cancellation", "Cancellation")}
                                </div>
                                <ul className="space-y-1">
                                  {trip.cancellation!.map((item, i) => (
                                    <li key={i} className="text-sm leading-relaxed">
                                      {localizeTermText(cleanRawMarkup(item))}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className={KICKER + " mb-3"}>{t.paymentOptions}</div>
                      <div className="grid gap-3">
                        <label
                          className={`flex items-center gap-3 p-3.5 border border-[var(--ink)] cursor-pointer transition-colors ${
                            effectivePaymentAmountType === "full"
                              ? "bg-[oklch(0.96_0.004_90)] border-2 border-[var(--coral)]"
                              : "bg-[var(--paper)] hover:bg-[oklch(0.97_0.008_235)]"
                          }`}
                        >
                          <input
                            type="radio"
                            name="paymentAmountType"
                            checked={effectivePaymentAmountType === "full"}
                            onChange={() => setPaymentAmountType("full")}
                            className="accent-[var(--coral)] w-4 h-4"
                          />
                          <div className="flex-1 text-sm md:text-base uppercase tracking-[0.05em] font-bold">
                            {t.payFullAmount} — {fmt(tripTotalEUR)}
                          </div>
                        </label>

                        {/* Deposit: only while the balance is not yet due (QA 12/12
                            #4) — the real schedule of the booking API: deposit now,
                            balance on its due date. The admin's package schedule
                            is shown instead when a trip sends one, without the
                            instalments whose date has already passed. */}
                        {hasDepositPlan && (
                          <label
                            className={`flex items-start gap-3 p-3.5 border border-[var(--ink)] cursor-pointer transition-colors ${
                              effectivePaymentAmountType === "deposit"
                                ? "bg-[oklch(0.96_0.004_90)] border-2 border-[var(--coral)]"
                                : "bg-[var(--paper)] hover:bg-[oklch(0.97_0.008_235)]"
                            }`}
                          >
                            <input
                              type="radio"
                              name="paymentAmountType"
                              checked={effectivePaymentAmountType === "deposit"}
                              onChange={() => setPaymentAmountType("deposit")}
                              className="accent-[var(--coral)] w-4 h-4 mt-1"
                            />
                            <div className="flex-1 text-xs uppercase tracking-[0.05em]">
                              <div className="font-bold text-sm md:text-base">
                                {t.payAmountDue} — {fmt(depositAmountEUR)}
                              </div>
                              <div className="mt-2 space-y-1.5 text-xs md:text-sm text-[var(--ink)]/90 font-medium border-t border-[var(--ink)]/15 pt-2">
                                {upcomingPlanItems.length ? (
                                  upcomingPlanItems.map((item, idx) => {
                                    const isDeposit =
                                      idx === 0 || item.name.toLowerCase().includes("deposit");
                                    const itemAmount = (item.amount || 0) * travelers;
                                    return (
                                      <div
                                        key={idx}
                                        className={`flex justify-between items-center ${isDeposit ? "font-bold" : ""}`}
                                      >
                                        <span>• {fmt(itemAmount)}</span>
                                        <span
                                          className={
                                            isDeposit ? "text-[var(--coral)]" : "opacity-80"
                                          }
                                        >
                                          {item.name} {item.dueDate ? `(${item.dueDate})` : ""}
                                        </span>
                                      </div>
                                    );
                                  })
                                ) : (
                                  <>
                                    <div className="flex justify-between items-center font-bold">
                                      <span>• {fmt(depositAmountEUR)}</span>
                                      <span className="text-[var(--coral)]">
                                        {t.depositDueAtBooking}
                                      </span>
                                    </div>
                                    <div
                                      className="flex justify-between items-center"
                                      data-testid="balance-due"
                                    >
                                      <span>• {fmt(remainingAfterDepositEUR)}</span>
                                      <span className="opacity-80">
                                        {balanceDueDate
                                          ? L("tp.book.balanceDueOn", "Balance due on {date}", {
                                              date: formatDateDMY(balanceDueDate),
                                            })
                                          : L("tp.book.balanceDue", "Balance due before departure")}
                                      </span>
                                    </div>
                                  </>
                                )}
                                <div className="italic text-[10px] text-[var(--muted-foreground)] pt-1">
                                  {L(
                                    "tp.book.balanceNotice",
                                    "We will email you the details to pay the balance before it is due.",
                                  )}
                                </div>
                              </div>
                            </div>
                          </label>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: PARTICIPANTS */}
              {step === 2 && (
                <div className="animate-in fade-in duration-300">
                  <div className="grid gap-6">
                    {/* BUYER INFORMATION */}
                    <div className="border border-[var(--ink)] p-4 bg-[oklch(0.98_0.002_90)] space-y-4">
                      <div className={KICKER}>{t.buyerInfo}</div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="grid gap-2">
                          <span className={KICKER}>
                            {t.firstName} <span className="text-[var(--coral)]">*</span>
                          </span>
                          <input
                            required
                            type="text"
                            value={buyerFirstName}
                            maxLength={FIELD_MAX.contactName}
                            onChange={(e) => setBuyerFirstName(e.target.value)}
                            className={FIELD_CLS}
                          />
                        </label>
                        <label className="grid gap-2">
                          <span className={KICKER}>
                            {t.lastName} <span className="text-[var(--coral)]">*</span>
                          </span>
                          <input
                            required
                            type="text"
                            value={buyerLastName}
                            maxLength={FIELD_MAX.contactName}
                            onChange={(e) => setBuyerLastName(e.target.value)}
                            className={FIELD_CLS}
                          />
                        </label>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="grid gap-2">
                          <span className={KICKER}>
                            {t.email} <span className="text-[var(--coral)]">*</span>
                          </span>
                          <input
                            required
                            type="email"
                            value={buyerEmail}
                            maxLength={FIELD_MAX.email}
                            onChange={(e) => setBuyerEmail(e.target.value)}
                            className={FIELD_CLS}
                          />
                        </label>
                        <label className="grid gap-2">
                          <span className={KICKER}>
                            {t.confirmEmail} <span className="text-[var(--coral)]">*</span>
                          </span>
                          <input
                            required
                            type="email"
                            value={buyerConfirmEmail}
                            maxLength={FIELD_MAX.email}
                            onChange={(e) => setBuyerConfirmEmail(e.target.value)}
                            className={FIELD_CLS}
                          />
                        </label>
                      </div>
                    </div>

                    {/* EACH PARTICIPANT FORM */}
                    {participants.map((p, idx) => (
                      <div key={idx} className="border border-[var(--ink)] bg-[var(--paper)]">
                        <div className="bg-[var(--ink)] text-[var(--paper)] px-4 py-2.5 text-xs font-bold uppercase tracking-[0.2em] flex items-center justify-between">
                          <span>
                            {L("tp.book.participant", "Participant {n}", { n: idx + 1 })}{" "}
                            {idx === 0 ? L("tp.book.lead", "(Lead)") : ""}
                          </span>
                          <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                        </div>
                        <div className="grid gap-4 p-4 sm:p-6">
                          <div className="grid gap-4 sm:grid-cols-2">
                            <label className="grid gap-2">
                              <span className={KICKER}>
                                {t.firstName} <span className="text-[var(--coral)]">*</span>
                              </span>
                              <input
                                required
                                type="text"
                                value={p.firstName}
                                maxLength={FIELD_MAX.contactName}
                                onChange={(e) =>
                                  updateParticipant(idx, "firstName", e.target.value)
                                }
                                className={FIELD_CLS}
                              />
                            </label>
                            <label className="grid gap-2">
                              <span className={KICKER}>
                                {t.lastName} <span className="text-[var(--coral)]">*</span>
                              </span>
                              <input
                                required
                                type="text"
                                value={p.lastName}
                                maxLength={FIELD_MAX.contactName}
                                onChange={(e) => updateParticipant(idx, "lastName", e.target.value)}
                                className={FIELD_CLS}
                              />
                            </label>

                            <div className="grid gap-2 sm:col-span-2">
                              <span className={KICKER}>
                                {t.email} <span className="text-[var(--coral)]">*</span>
                              </span>
                              <input
                                required
                                type="email"
                                value={p.email || ""}
                                maxLength={FIELD_MAX.email}
                                onChange={(e) => updateParticipant(idx, "email", e.target.value)}
                                className={FIELD_CLS}
                              />
                            </div>

                            <div className="grid gap-2">
                              <span className={KICKER}>
                                {L("tp.book.vatOptional", "VAT Number (Optional)")}
                              </span>
                              <input
                                type="text"
                                placeholder={t.yourAnswer}
                                value={p.vatNumber || ""}
                                maxLength={FIELD_MAX.vat}
                                onChange={(e) =>
                                  updateParticipant(idx, "vatNumber", e.target.value)
                                }
                                className={FIELD_CLS}
                              />
                            </div>

                            <label className="grid gap-2">
                              <span className={KICKER}>
                                {L("tp.book.passport", "Passport or DNI")}{" "}
                                <span className="text-[var(--coral)]">*</span>
                              </span>
                              <input
                                required
                                type="text"
                                placeholder={t.yourAnswer}
                                value={p.passportNumber || ""}
                                maxLength={FIELD_MAX.passport}
                                onChange={(e) =>
                                  updateParticipant(idx, "passportNumber", e.target.value)
                                }
                                className={FIELD_CLS}
                              />
                            </label>

                            <label className="grid gap-2 min-w-0">
                              <span className={KICKER}>
                                {tf.nationality} <span className="text-[var(--coral)]">*</span>
                              </span>
                              <CountryField
                                required
                                value={p.nationality || ""}
                                onChange={(v) => updateParticipant(idx, "nationality", v)}
                                lang={formLang}
                                className={FIELD_CLS + " cursor-pointer"}
                              />
                            </label>

                            <label className="grid gap-2 min-w-0">
                              <span className={KICKER}>
                                {tf.preferredLanguage}{" "}
                                <span className="normal-case tracking-normal text-[var(--ink)]/55">
                                  ({tf.optional})
                                </span>
                              </span>
                              <select
                                value={p.preferredLanguage || ""}
                                onChange={(e) =>
                                  updateParticipant(idx, "preferredLanguage", e.target.value)
                                }
                                className={FIELD_CLS + " cursor-pointer w-full min-w-0"}
                              >
                                <option value="">—</option>
                                {PREFERRED_LANGUAGES.map((l) => (
                                  <option key={l} value={l}>
                                    {L(`tp.lang.${l}`, l)}
                                  </option>
                                ))}
                              </select>
                            </label>

                            <div className="grid gap-2 min-w-0 sm:col-span-2">
                              <span className={KICKER}>{tf.homeAddress}</span>
                              <AddressFields
                                value={p}
                                onChange={(key, v) =>
                                  updateParticipant(idx, key, clampTo(v, ADDRESS_MAX[key]))
                                }
                                lang={formLang}
                                required
                                fieldClassName={FIELD_CLS}
                                labelClassName={KICKER}
                                idPrefix={`participant-${idx}`}
                              />
                            </div>

                            <label className="grid gap-2">
                              <span className={KICKER}>
                                {t.phoneNumber} <span className="text-[var(--coral)]">*</span>
                              </span>
                              <input
                                required
                                type="tel"
                                placeholder={t.yourAnswer}
                                value={p.phone || ""}
                                maxLength={FIELD_MAX.phone}
                                onChange={(e) => updateParticipant(idx, "phone", e.target.value)}
                                className={FIELD_CLS}
                              />
                            </label>

                            <div className="grid gap-2 sm:col-span-2">
                              <span className={KICKER}>
                                {t.dateOfBirth} <span className="text-[var(--coral)]">*</span>
                              </span>
                              <div className="grid grid-cols-3 gap-2">
                                <select
                                  required
                                  value={(p.dob || "").split("-")[2] || ""}
                                  onChange={(e) => {
                                    const parts = (p.dob || "").split("-");
                                    updateParticipant(
                                      idx,
                                      "dob",
                                      `${parts[0] || "1990"}-${parts[1] || "01"}-${e.target.value.padStart(2, "0")}`,
                                    );
                                  }}
                                  className={FIELD_CLS + " text-center cursor-pointer"}
                                >
                                  <option value="">{L("tp.book.day", "DAY")}</option>
                                  {Array.from({ length: 31 }, (_, i) =>
                                    String(i + 1).padStart(2, "0"),
                                  ).map((d) => (
                                    <option key={d} value={d}>
                                      {d}
                                    </option>
                                  ))}
                                </select>

                                <select
                                  required
                                  value={(p.dob || "").split("-")[1] || ""}
                                  onChange={(e) => {
                                    const parts = (p.dob || "").split("-");
                                    updateParticipant(
                                      idx,
                                      "dob",
                                      `${parts[0] || "1990"}-${e.target.value.padStart(2, "0")}-${parts[2] || "01"}`,
                                    );
                                  }}
                                  className={FIELD_CLS + " text-center cursor-pointer"}
                                >
                                  <option value="">{L("tp.book.month", "MONTH")}</option>
                                  {/* JAN … DEC (ENE … DIC / JANV. … DÉC.); values stay 01–12. */}
                                  {Array.from({ length: 12 }, (_, i) => ({
                                    num: String(i + 1).padStart(2, "0"),
                                    name: monthShort(i, formSiteLang),
                                  })).map((m) => (
                                    <option key={m.num} value={m.num}>
                                      {m.name}
                                    </option>
                                  ))}
                                </select>

                                <select
                                  required
                                  value={(p.dob || "").split("-")[0] || ""}
                                  onChange={(e) => {
                                    const parts = (p.dob || "").split("-");
                                    updateParticipant(
                                      idx,
                                      "dob",
                                      `${e.target.value}-${parts[1] || "01"}-${parts[2] || "01"}`,
                                    );
                                  }}
                                  className={FIELD_CLS + " text-center cursor-pointer"}
                                >
                                  <option value="">{L("tp.book.year", "YEAR")}</option>
                                  {Array.from({ length: 80 }, (_, i) => String(2010 - i)).map(
                                    (y) => (
                                      <option key={y} value={y}>
                                        {y}
                                      </option>
                                    ),
                                  )}
                                </select>
                              </div>
                            </div>

                            <label className="grid gap-2 sm:col-span-2">
                              <span className={KICKER}>{t.notesToOrganizer}</span>
                              <input
                                type="text"
                                placeholder={t.yourAnswer}
                                value={p.notes || ""}
                                maxLength={FIELD_MAX.notes}
                                onChange={(e) => updateParticipant(idx, "notes", e.target.value)}
                                className={FIELD_CLS}
                              />
                            </label>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 3: ADD-ONS */}
              {step === 3 && (
                <div className="animate-in fade-in duration-300">
                  <div className="grid gap-4">
                    {availableAddonsList.length === 0 && (
                      <div className="border border-[var(--ink)] p-4 bg-[oklch(0.98_0.002_90)] text-xs md:text-sm uppercase tracking-[0.05em] text-[var(--ink)]/70">
                        {L("tp.book.noAddons", "No add-ons available for this trip.")}
                      </div>
                    )}
                    {availableAddonsList.map((item, i) => {
                      const currentQ = addonQuantities[i] || 0;
                      const maxQ = Math.max(
                        item.limit != null ? item.limit * travelers : travelers,
                        5,
                      );
                      const cleanSub = item.sub
                        ? item.sub
                            .replace(new RegExp(`€\\s*${item.price}`, "gi"), "")
                            .replace(/^\s*[-–—]\s*/, "")
                            .trim()
                        : "";
                      return (
                        <div
                          key={i}
                          className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between border border-[var(--ink)] p-4 bg-[oklch(0.98_0.002_90)]"
                        >
                          <div className="space-y-1 flex-1">
                            <div className="font-bold text-sm md:text-base uppercase tracking-[0.04em]">
                              {item.name || item.title} — {fmt(item.price)}
                            </div>
                            {cleanSub && (
                              <div className="text-xs text-[var(--ink)]/70 leading-relaxed font-normal">
                                {cleanSub}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs uppercase font-mono font-bold">
                              {L("tp.book.qty", "Qty:")}
                            </span>
                            <select
                              value={currentQ}
                              onChange={(e) =>
                                setAddonQuantities((prev) => ({
                                  ...prev,
                                  [i]: Number(e.target.value),
                                }))
                              }
                              className="border border-[var(--ink)] bg-[var(--paper)] px-3 py-1.5 text-xs font-mono font-bold cursor-pointer"
                            >
                              {Array.from({ length: maxQ + 1 }, (_, q) => q).map((num) => (
                                <option key={num} value={num}>
                                  {num}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 4: PAYMENT */}
              {step === 4 && (
                <div className="animate-in fade-in duration-300 grid gap-4">
                  {/* Form fields 01/12: invoice details (bookings.billing_*) */}
                  <div className="grid gap-3 border border-[var(--ink)] p-4 bg-[var(--paper)]">
                    <div className={KICKER}>{tf.invoiceDetails}</div>
                    <p className="text-xs md:text-sm text-[var(--ink)]/75">{tf.invoiceHint}</p>
                    <label className="flex items-start gap-2 text-xs font-bold tracking-[0.06em] uppercase leading-snug cursor-pointer">
                      <input
                        type="checkbox"
                        checked={invoiceDifferent}
                        onChange={(e) => setInvoiceDifferent(e.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--coral)]"
                      />
                      <span>{tf.invoiceDifferent}</span>
                    </label>
                    {invoiceDifferent && (
                      <div className="grid gap-4 pt-1">
                        <div className="grid gap-4 sm:grid-cols-2">
                          <label className="grid gap-2">
                            <span className={KICKER}>
                              {tf.billingName} <span className="text-[var(--coral)]">*</span>
                            </span>
                            <input
                              required
                              type="text"
                              autoComplete="organization"
                              value={billing.billingName || ""}
                              maxLength={FIELD_MAX.billingName}
                              onChange={(e) => setBilling((b) => ({ ...b, billingName: e.target.value }))}
                              className={FIELD_CLS}
                            />
                          </label>
                          <label className="grid gap-2">
                            <span className={KICKER}>{tf.billingVat}</span>
                            <input
                              type="text"
                              value={billing.billingVatNumber || ""}
                              maxLength={FIELD_MAX.vat}
                              onChange={(e) =>
                                setBilling((b) => ({ ...b, billingVatNumber: e.target.value }))
                              }
                              className={FIELD_CLS}
                            />
                          </label>
                        </div>
                        <AddressFields
                          value={billingAddress}
                          onChange={(key, v) =>
                            setBilling((b) => ({ ...b, [BILLING_KEY[key]]: clampTo(v, ADDRESS_MAX[key]) }))
                          }
                          lang={formLang}
                          required
                          fieldClassName={FIELD_CLS}
                          labelClassName={KICKER}
                          idPrefix="billing"
                        />
                      </div>
                    )}
                  </div>

                  {/* Form fields 01/12: consents (bookings.terms_accepted_at / privacy_consent_at / newsletter_opt_in) */}
                  <div
                    className={`grid gap-3 border p-4 bg-[var(--paper)] ${error === tf.consentsRequired && !consentsOk ? "border-[var(--coral)]" : "border-[var(--ink)]"}`}
                  >
                    <div className={KICKER}>{tf.consents}</div>
                    <label className="flex items-start gap-2 text-xs font-bold tracking-[0.06em] uppercase leading-snug cursor-pointer">
                      <input
                        type="checkbox"
                        required
                        checked={termsAccepted}
                        onChange={(e) => setTermsAccepted(e.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--coral)]"
                      />
                      <span>{tf.acceptTerms} *</span>
                    </label>
                    <label className="flex items-start gap-2 text-xs font-bold tracking-[0.06em] uppercase leading-snug cursor-pointer">
                      <input
                        type="checkbox"
                        required
                        checked={privacyConsent}
                        onChange={(e) => setPrivacyConsent(e.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--coral)]"
                      />
                      <span>
                        {tf.acceptPrivacy} *{" "}
                        <a
                          href={LEGAL_NOTE_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline normal-case tracking-normal"
                        >
                          ({tf.privacyPolicy})
                        </a>
                      </span>
                    </label>
                    <label className="flex items-start gap-2 text-xs font-bold tracking-[0.06em] uppercase leading-snug cursor-pointer">
                      <input
                        type="checkbox"
                        checked={subscribeNewsletter}
                        onChange={(e) => setSubscribeNewsletter(e.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--coral)]"
                      />
                      <span>{tf.newsletter}</span>
                    </label>
                  </div>

                  <div className="grid gap-4 border border-[var(--ink)] p-4 bg-[oklch(0.98_0.002_90)]">
                    <div className={KICKER}>{t.paymentMethod}</div>
                    {amountDueEUR <= 0 ? (
                      // Pricing isn't set up for this trip yet (no packages configured, and
                      // no fallback price string) — opening PayPal here would create a
                      // booking with nothing to charge, so the popup would just open and
                      // immediately close with no useful error. Block it with a clear
                      // message instead.
                      <div className="p-4 border border-[var(--coral)] bg-[var(--paper)] text-sm text-[var(--coral)] font-bold">
                        {L(
                          "tp.book.noPricing",
                          "Pricing for this trip hasn't been set up yet, so online payment isn't available. Please contact us directly to complete this booking.",
                        )}
                      </div>
                    ) : (
                      <>
                        {availableMethods.length === 0 ? (
                          <div className="p-4 border border-[var(--coral)] bg-[var(--paper)] text-sm text-[var(--coral)] font-bold">
                            {paymentUnavailableText}
                          </div>
                        ) : (
                          <div
                            className="grid gap-3"
                            style={{ gridTemplateColumns: `repeat(${availableMethods.length}, minmax(0, 1fr))` }}
                          >
                            {availableMethods.map((m) => (
                              <button
                                key={m}
                                type="button"
                                onClick={() => setPaymentMethod(m)}
                                className={`p-3 text-xs md:text-sm font-bold uppercase tracking-wider border border-[var(--ink)] cursor-pointer transition-colors ${
                                  paymentMethod === m
                                    ? "bg-[var(--ink)] text-white"
                                    : "bg-[var(--paper)] hover:bg-neutral-100"
                                }`}
                              >
                                {m === "card"
                                  ? L("tp.book.card", "Credit / Debit Card")
                                  : m === "paypal"
                                    ? "PayPal"
                                    : L("tp.book.bank", "Bank Transfer")}
                              </button>
                            ))}
                          </div>
                        )}

                        {methodAvailable && (paymentMethod === "paypal" || paymentMethod === "card") && (
                          <div className="pt-3 space-y-3">
                            <p className="text-xs md:text-sm text-[var(--ink)]/85">
                              {paymentMethod === "card"
                                ? L(
                                    "tp.book.cardNote",
                                    "Pay securely by card — no PayPal account required. Processed by PayPal.",
                                  )
                                : L(
                                    "tp.book.paypalNote",
                                    "You'll be redirected to PayPal to complete your payment securely.",
                                  )}
                            </p>
                            {!consentsOk && (
                              <p className="text-xs font-bold text-[var(--coral)]">{tf.consentsRequired}</p>
                            )}
                            {mounted ? (
                              <PayPalButtons
                                fundingSource={
                                  paymentMethod === "card" ? FUNDING.CARD : FUNDING.PAYPAL
                                }
                                style={{ layout: "horizontal", height: 45 }}
                                disabled={submitting || !consentsOk}
                                forceReRender={[
                                  consentsOk,
                                  amountDueEUR,
                                  travelers,
                                  selectedPackage?.id,
                                  appliedDiscountCode,
                                  paymentMethod,
                                ]}
                                createOrder={async () => {
                                  setError(null);
                                  if (!consentsOk) {
                                    setError(tf.consentsRequired);
                                    throw new Error(tf.consentsRequired);
                                  }
                                  setSubmitting(true);
                                  try {
                                    const booking = await createBooking(
                                      buildBookingPayload(paymentMethod),
                                    );
                                    if (!booking.paypalOrderId) {
                                      throw new Error(
                                        L(
                                          "tp.book.paypalUnavailable",
                                          "Payment service unavailable. Please try bank transfer.",
                                        ),
                                      );
                                    }
                                    return booking.paypalOrderId;
                                  } catch (err) {
                                    setError(
                                      friendlyError(
                                        err,
                                        L("tp.book.error", "Something went wrong. Please try again."),
                                      ),
                                    );
                                    setSubmitting(false);
                                    throw err;
                                  }
                                }}
                                onApprove={async (data, actions) => {
                                  try {
                                    await confirmPaypalOrder(data.orderID);
                                    setSubmitted(true);
                                    scrollPageToTop();
                                  } catch (err) {
                                    const confirmFailed = L(
                                      "tp.book.confirmFailed",
                                      "Payment confirmation failed.",
                                    );
                                    const message =
                                      err instanceof Error ? err.message : confirmFailed;
                                    if (message.startsWith("INSTRUMENT_DECLINED")) {
                                      // PayPal declined this specific funding source — send the buyer
                                      // back into the PayPal flow to pick a different card/balance,
                                      // per PayPal's own guidance, instead of dead-ending on an error.
                                      setError(message.replace(/^INSTRUMENT_DECLINED:\s*/, ""));
                                      actions.restart();
                                      return;
                                    }
                                    setError(friendlyError(err, confirmFailed));
                                  } finally {
                                    setSubmitting(false);
                                  }
                                }}
                                onCancel={() => setSubmitting(false)}
                                onError={() => {
                                  // createOrder already set the specific reason (e.g. PayPal unreachable);
                                  // PayPal then calls onError too — don't overwrite it with the generic text.
                                  setError(
                                    (prev) =>
                                      prev ?? L("tp.book.paymentFailed", "Payment failed. Please try again."),
                                  );
                                  setSubmitting(false);
                                }}
                              />
                            ) : (
                              <div className="h-[45px] flex items-center justify-center border border-[var(--ink)]/20 text-xs text-[var(--ink)]/50">
                                {L("tp.book.loadingPayment", "Loading payment options…")}
                              </div>
                            )}
                          </div>
                        )}

                        {methodAvailable && paymentMethod === "bank" && (
                          <div className="pt-3 p-4 bg-[var(--paper)] border border-[var(--ink)] space-y-2 text-xs md:text-sm font-mono">
                            <div className="font-bold uppercase text-[var(--coral)] border-b border-[var(--ink)]/20 pb-2">
                              {L("tp.book.bankDetails", "Bank Account Details for Wire Transfer")}
                            </div>
                            {/* Bank details come only from Admin → Payments → Payment methods —
                                never a hardcoded fallback account. */}
                            {paymentMethods?.bank_details_configured ? (
                              <>
                                <div>
                                  <span className="font-bold">
                                    {L("tp.book.accountHolder", "Account Holder")}
                                    {colon}
                                  </span>{" "}
                                  {paymentMethods.bank_account_holder}
                                </div>
                                <div>
                                  <span className="font-bold">IBAN{colon}</span>{" "}
                                  <span className="break-all">{paymentMethods.bank_iban}</span>
                                </div>
                                {paymentMethods.bank_swift && (
                                  <div>
                                    <span className="font-bold">BIC / SWIFT{colon}</span>{" "}
                                    {paymentMethods.bank_swift}
                                  </div>
                                )}
                                {paymentMethods.bank_name && (
                                  <div>
                                    <span className="font-bold">
                                      {L("tp.book.bankName", "Bank Name")}
                                      {colon}
                                    </span>{" "}
                                    {paymentMethods.bank_name}
                                  </div>
                                )}
                                {paymentMethods.bank_transfer_instructions && (
                                  <p className="whitespace-pre-line pt-1">
                                    {paymentMethods.bank_transfer_instructions}
                                  </p>
                                )}
                              </>
                            ) : (
                              <p className="font-bold">
                                {L(
                                  "tp.book.bankByEmail",
                                  "Our team will send you the bank transfer details by email.",
                                )}
                              </p>
                            )}
                            <p className="text-[var(--ink)]/85 text-xs md:text-sm leading-relaxed pt-2 border-t border-gray-200 font-medium">
                              {L(
                                "tp.book.bankHold",
                                "We'll email wire instructions and a booking reference after you submit. Your spot is held for 48 hours pending transfer confirmation.",
                              )}
                            </p>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* DISCOUNT CODE BOX (LEFT COLUMN) — not for a closed departure (QA 12/12 #4) */}
              {!bookingClosed && (
                <div className="border border-[var(--ink)] bg-[oklch(0.98_0.002_90)] p-4 space-y-3 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className={`${KICKER} inline-flex items-center gap-1.5`}>
                      <Ticket className="w-4 h-4" aria-hidden="true" />
                      {t.discountCode}
                    </span>
                    {appliedDiscountCode && (
                      <span className="text-[10px] bg-emerald-700 text-white px-2.5 py-0.5 font-bold uppercase tracking-wide inline-flex items-center gap-1">
                        <Check className="w-3 h-3" strokeWidth={3} aria-hidden="true" />
                        {appliedDiscountCode} (-{fmt(discountApplied)})
                      </span>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder={L("tp.book.discountPlaceholder", "ENTER DISCOUNT OR PROMO CODE")}
                      value={discountInput}
                      onChange={(e) => setDiscountInput(e.target.value.toUpperCase())}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleApplyDiscount();
                        }
                      }}
                      className={
                        FIELD_CLS + " flex-1 py-2 text-xs md:text-sm uppercase font-mono font-bold"
                      }
                    />
                    <button
                      type="button"
                      onClick={handleApplyDiscount}
                      disabled={discountLoading || !discountInput.trim()}
                      className="border border-[var(--ink)] bg-[var(--coral)] text-white px-5 py-2 text-xs md:text-sm font-bold uppercase hover:bg-[var(--ink)] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                    >
                      {discountLoading ? "…" : t.apply}
                    </button>
                  </div>

                  {discountMsg && (
                    <div
                      className={`text-xs font-bold uppercase tracking-wide p-2.5 border ${
                        discountApplied > 0
                          ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                          : "bg-red-50 text-red-700 border-red-300"
                      }`}
                    >
                      {discountMsg}
                    </div>
                  )}
                </div>
              )}

              {error && (
                <div className="text-xs text-red-600 border border-red-600 px-3 py-2 uppercase font-bold">
                  {error}
                </div>
              )}

              <div className="flex gap-4 items-center">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    if (step > 1) {
                      setStep((s) => (s - 1) as 1 | 2 | 3 | 4);
                      // Back also starts at the top of the previous step (client 25/11 #2.14).
                      scrollPageToTop();
                    } else {
                      if (typeof window !== "undefined" && window.history.state?.idx > 0) {
                        router.history.back();
                      } else {
                        navigate({ to: "/trips/$slug", params: { slug: trip.slug } });
                      }
                    }
                  }}
                  className="border border-[var(--ink)] px-6 py-3 uppercase tracking-[0.05em] text-sm font-bold hover:bg-[oklch(0.97_0.008_235)] transition-colors cursor-pointer"
                >
                  {t.back}
                </button>
                {!(
                  step === 4 &&
                  (!methodAvailable || paymentMethod === "paypal" || paymentMethod === "card")
                ) && (
                  <button
                    type="submit"
                    disabled={submitting || bookingClosed}
                    title={bookingClosedMessage ?? undefined}
                    className="bg-[var(--ink)] text-[var(--paper)] px-8 py-3.5 text-sm uppercase font-bold tracking-[0.15em] border border-[var(--ink)] hover:bg-neutral-800 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-[var(--ink)]"
                  >
                    {submitting
                      ? L("tp.book.sending", "Sending...")
                      : step < 4
                        ? t.continue
                        : t.confirmBooking}{" "}
                    {!submitting && <span aria-hidden>→</span>}
                  </button>
                )}
              </div>
            </form>
          )}
        </div>

        {/* RIGHT COLUMN: NON-SCROLLING STICKY SUMMARY CARD */}
        <div className="sticky top-6 h-fit border border-[var(--ink)] bg-[var(--paper)]">
          {/* TRIP HERO IMAGE WITH TITLE OVERLAY */}
          <div className="relative aspect-[16/9] overflow-hidden border-b border-[var(--ink)]">
            <img src={trip.image} alt={trip.destination} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <h2 className="absolute bottom-3 left-4 right-4 text-xl md:text-2xl font-extrabold uppercase text-white drop-shadow-md leading-tight">
              {trip.destination}
            </h2>
          </div>

          <div className="p-5 flex flex-col gap-3.5 bg-[oklch(0.98_0.002_90)]">
            <Link
              to="/trips/$slug"
              params={{ slug: trip.slug }}
              className="text-xs md:text-sm tracking-[0.14em] uppercase hover:underline w-fit font-bold"
            >
              {L("tp.book.backToTrip", "← Back to trip")}
            </Link>

            <div className="flex items-center justify-between border-b border-[var(--ink)] pb-2.5">
              <div className={KICKER}>{t.yourBooking}</div>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as Currency)}
                className="border border-[var(--ink)] bg-[var(--paper)] px-2.5 py-1 text-xs font-bold uppercase cursor-pointer"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.symbol} {c.code}
                  </option>
                ))}
              </select>
            </div>

            {departure && (
              <div className="inline-flex items-center gap-2 w-fit bg-[var(--paleblue)] border border-[var(--ink)] px-2.5 py-1">
                <span className={KICKER}>{L("tp.book.departure", "Departure")}</span>
                <span className="text-xs font-bold uppercase">
                  {formatDepartureDate(departure.date)}
                </span>
              </div>
            )}

            <div className="flex justify-between items-end border-b border-[var(--ink)] pb-2.5">
              <div className={KICKER}>
                {L("tp.book.travelersX", "Travelers x {n}", { n: travelers })}
              </div>
              <div className="text-sm md:text-base font-bold uppercase">
                {fmt(basePriceEUR * travelers)}
              </div>
            </div>

            {selectedAddons.length > 0 && (
              <div className="flex flex-col gap-1.5 border-b border-[var(--ink)] pb-2.5">
                <div className={KICKER}>{L("tp.book.addons", "Add-ons")}</div>
                {selectedAddons.map((a, i) => (
                  <div key={i} className="flex justify-between items-start text-xs font-medium">
                    <span>
                      {a.name} (x{a.quantity})
                    </span>
                    <span className="font-bold">{fmt((a.price ?? 0) * a.quantity)}</span>
                  </div>
                ))}
              </div>
            )}

            {discountApplied > 0 && (
              <div className="flex justify-between items-center text-emerald-700 font-bold text-xs border-b border-[var(--ink)]/20 pb-2">
                <span>
                  {L("tp.book.discountLine", "Discount ({code}):", { code: appliedDiscountCode ?? "" })}
                </span>
                <span>-{fmt(discountApplied)}</span>
              </div>
            )}

            <div className="flex justify-between items-end border-b border-[var(--ink)] pb-2.5">
              <div className={KICKER}>{t.tripTotal}</div>
              <div className="text-xl md:text-2xl font-bold uppercase">{fmt(tripTotalEUR)}</div>
            </div>

            <div className="flex justify-between items-end bg-[var(--ink)] text-[var(--paper)] p-3.5 mt-1">
              <div className="text-xs tracking-[0.14em] uppercase flex items-center gap-2 font-bold">
                {t.dueAtBooking}
                <span className="w-3.5 h-3.5 rounded-full border border-[var(--paper)] inline-flex items-center justify-center text-[9px]">
                  i
                </span>
              </div>
              <div className="text-xl md:text-2xl font-extrabold uppercase">
                {fmt(amountDueEUR)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageFrame>
  );
}
