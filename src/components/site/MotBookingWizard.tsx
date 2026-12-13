import { friendlyError } from "@/lib/friendlyError";
function getRoomCapacity(roomType?: string | null, customCapacity?: number | null): number {
  if (typeof customCapacity === "number" && customCapacity > 0) return customCapacity;
  if (!roomType) return 2;
  const t = roomType.toLowerCase();
  if (
    t.includes("single") ||
    t.includes("individual") ||
    t.includes("1 pax") ||
    t.includes("1 person") ||
    t.includes("1 guest") ||
    t.includes("individuelle")
  ) {
    return 1;
  }
  if (
    t.includes("triple") ||
    t.includes("3 pax") ||
    t.includes("3 person") ||
    t.includes("3 guest") ||
    t.includes("tripla")
  ) {
    return 3;
  }
  if (
    t.includes("quad") ||
    t.includes("family") ||
    t.includes("4 pax") ||
    t.includes("4 person") ||
    t.includes("familial") ||
    t.includes("familiar")
  ) {
    return 4;
  }
  return 2;
}

import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, notFound, useNavigate, useRouter } from "@tanstack/react-router";
import { PayPalScriptProvider, PayPalButtons, FUNDING } from "@paypal/react-paypal-js";
import { PageFrame } from "@/components/site/PageFrame";
import { MotCalendarPicker } from "@/components/site/MotCalendarPicker";
import { DateInputDMY } from "@/components/site/DateInputDMY";
import { CountryField } from "@/components/site/AddressFields";
import { getToken, getUser } from "@/lib/auth";
import { addDaysISO, formatDateDMY, todayISO } from "@/lib/dates";
import { scrollElementToTop, scrollPageToTop } from "@/lib/scroll";
import {
  EMPTY_TRAVELLER,
  bedsFor,
  defaultRooms,
  firstError,
  roomsMatchTravellers,
  travellerMessages,
  validateGroupStep,
  validateTravellers,
  MAX_NAME,
  MAX_PASSPORT,
  MAX_PHONE,
  FIELD_MAX,
  PASSENGER_ADDRESS_MAX,
  type Rooms,
} from "@/lib/travellerRules";
import { CO2_MAX, CO2_MIN, parseCo2Amount } from "@/lib/co2Offset";
import { getSiteLang, t, tf } from "@/lib/i18n";
import { countLabel, unitWord } from "@/lib/localize";
import {
  MotBankPaymentStatus,
  bankReturnUrl,
  readBankBookingParam,
} from "@/components/site/MotBankPaymentStatus";
import {
  AlertCircle,
  Armchair,
  ArrowRight,
  Bed,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  Landmark,
  Leaf,
  Loader2,
  Luggage,
  Mail,
  MapIcon,
  MapPin,
  Plane,
  ShieldCheck,
  Star,
  Tag,
  TriangleAlert,
  Users,
  X,
  Zap,
} from "lucide-react";
import {
  fetchMotTrip,
  fetchPaymentMethods,
  type PublicPaymentMethods,
  type BankTransferSettings,
  fetchMotAvailableDates,
  computeAvailableDatesForTrip,
  searchMotHotels,
  searchMotFlights,
  searchMotAirports,
  requestMotQuote,
  createMotBooking,
  confirmMotPaypalPayment,
  retryMotPaypalOrder,
  type MotTrip,
  type MotQuoteResponse,
  type MotHotelResult,
  type MotFlightResult,
  type MotFlightSearchResult,
  type MotAirport,
  type MotFlightPaxInput,
  type MotCheckoutResponse,
  type MotCheckoutPayload,
} from "@/lib/api";

export const PAYPAL_CLIENT_ID = import.meta.env.VITE_PAYPAL_CLIENT_ID as string;

// Add-ons step / review copy in this site's language (06/12: t() keys hm.wz.*
// in lib/labels/home.ts; the English texts are unchanged).
const ADDONS_COPY = {
  insTitle: t("hm.wz.insTitle", "Travel insurance"),
  insBody: t(
    "hm.wz.insBody",
    "Read the insurance clauses (coverage, exclusions and claim conditions) before deciding whether to add insurance to your trip.",
  ),
  insLink: t("hm.wz.insLink", "Insurance Clauses (PDF)"),
  insHint: t("hm.wz.insHint", "Opens in a new tab — your booking progress stays here."),
  insOnRequest: t("hm.wz.insOnRequest", "Insurance clauses available on request."),
  opensNewTab: t("hm.wz.opensNewTab", "(opens in a new tab)"),
  co2Title: t("hm.wz.co2Title", "Save Carbon CO₂"),
  co2Promo: t(
    "hm.wz.co2Promo",
    "Offset the carbon footprint of your trip. Add a voluntary contribution — you choose the amount — towards carbon-offset projects.",
  ),
  co2AmountLabel: t("hm.wz.co2AmountLabel", "Your contribution"),
  reviewYes: (amount: string) => tf("hm.wz.reviewYes", { amount }),
  reviewNo: t("hm.wz.reviewNo", "Not added"),
  addForAll: (n: number) => tf("hm.wz.addForAll", { n }),
  addToBooking: t("hm.wz.addToBooking", "Add to booking"),
  edit: t("hm.wz.edit", "Edit"),
};

const SUMMARY_COPY = {
  title: t("hm.wz.sum.title", "Trip Summary"),
  noDatePicked: t("hm.wz.sum.noDate", "Select a start date to see full itinerary and pricing."),
  datesAndDuration: t("hm.wz.sum.dates", "Dates & Itinerary"),
  start: t("hm.wz.sum.start", "Start"),
  returnDate: t("hm.wz.sum.returnDate", "Return"),
  nights: (n: number) => countLabel(n, "night"),
  preNight: (d: string) =>
    tf("hm.wz.sum.preNight", { date: d || t("hm.wz.sum.datePending", "date pending") }),
  flexAdjust: (n: number) => tf("hm.wz.sum.flexAdjust", { n: n > 0 ? `+${n}` : n }),
  package: t("hm.wz.sum.package", "Package"),
  travellersAndRooms: t("hm.wz.sum.travellersRooms", "Travellers & Rooms"),
  peopleCount: (n: number) => countLabel(n, "person"),
  hotels: t("hm.wz.sum.hotels", "Hotels"),
  addons: t("hm.wz.sum.addons", "Add-ons & Options"),
  flights: t("hm.wz.sum.flights", "Flights"),
  ownFlights: t("hm.wz.sum.ownFlights", "Booking own flights"),
  recFlight: t("hm.wz.sum.recFlight", "Recommended flight"),
  arrangeFlight: t("hm.wz.sum.arrangeFlight", "Flight arrangement requested"),
  depart: t("hm.wz.sum.depart", "Depart"),
  return: t("hm.wz.sum.return", "Return"),
  priceBreakdown: t("hm.wz.sum.priceBreakdown", "Price breakdown"),
  subtotal: t("hm.wz.sum.subtotal", "Subtotal"),
  discount: t("hm.wz.sum.discount", "Discount"),
  grandTotal: t("hm.wz.sum.grandTotal", "Grand total"),
  dueNow: t("hm.wz.sum.dueNow", "Due now"),
  pending: t("hm.wz.sum.pending", "Pending"),
  schedule: t("hm.wz.sum.schedule", "Payment schedule"),
  thankYou: t("hm.wz.sum.thankYou", "Thank you"),
  bookingReceived: (ref: string) => tf("hm.wz.sum.received", { ref }),
  paidNow: t("hm.wz.sum.paidNow", "Paid now"),
  balanceToPay: t("hm.wz.sum.balanceToPay", "Balance to pay"),
  backToTrips: t("hm.wz.sum.backToTrips", "Back to trips"),
};

const PAYMENT_COPY = {
  card: t("hm.wz.pay.card", "Credit / Debit Card"),
  paypal: t("hm.wz.pay.paypal", "PayPal"),
  bank: t("hm.wz.pay.bank", "Bank Transfer"),
  cardDescription: t(
    "hm.wz.pay.cardDescription",
    "Pay securely by card — no PayPal account required. Processed securely via PayPal.",
  ),
  paypalDescription: t(
    "hm.wz.pay.paypalDescription",
    "You will be redirected to PayPal to complete your payment securely.",
  ),
  bankFullDescription: t(
    "hm.wz.pay.bankFull",
    "We will email official bank transfer instructions for the full amount once your reservation is submitted.",
  ),
  bankDepositDescription: t(
    "hm.wz.pay.bankDeposit",
    "We will email official bank transfer instructions for the deposit now, and a reminder before each upcoming installment.",
  ),
  bankDetailsTitle: t("hm.wz.pay.bankDetailsTitle", "Bank Account Details for Wire Transfer"),
  officialAccount: t("hm.wz.pay.officialAccount", "Official Receiving Account"),
  accountHolder: t("hm.wz.pay.accountHolder", "Account Holder"),
  bankName: t("hm.wz.pay.bankName", "Bank Name"),
  iban: t("hm.wz.pay.iban", "IBAN"),
  bicSwift: t("hm.wz.pay.bicSwift", "BIC / SWIFT"),
  bankNote: t(
    "hm.wz.pay.bankNote",
    "Please include your Booking Reference in the transfer description. Your reservation spot is held for 48 hours pending transfer confirmation.",
  ),
  bankDetailsByEmail: t(
    "hm.wz.pay.detailsByEmail",
    "Our team will send you the bank transfer details by email.",
  ),
  bankWireDescription: t(
    "hm.wz.pay.wireDescription",
    "Reserve now and pay by bank transfer. Your booking is confirmed once the transfer is received.",
  ),
  noPaymentMethods: t(
    "hm.wz.pay.none",
    "Online payment isn't available right now. Please contact us to complete this booking.",
  ),
  loadingPayment: t("hm.wz.pay.loading", "Loading payment options…"),
  processPayment: t("hm.wz.pay.processing", "Processing…"),
  reserveDue: (amount: string) => tf("hm.wz.pay.reserveDue", { amount }),
  wireInstructionsTitle: t("hm.wz.pay.wireTitle", "Wire Transfer Instructions"),
  wireReferenceNotice: (ref: string) => tf("hm.wz.pay.wireReference", { ref }),
  // Global Payments Open Banking (pay by bank), offered inside "Bank Transfer"
  bankInstant: t("hm.wz.pay.bankInstant", "Pay by bank now"),
  bankInstantTag: t("hm.wz.pay.bankInstantTag", "Instant · Secure"),
  bankWire: t("hm.wz.pay.bankWire", "Manual wire transfer"),
  bankInstantDescription: t(
    "hm.wz.pay.bankInstantDescription",
    "Pay directly from your bank account. You'll be redirected to choose your bank and approve the payment in your banking app — no card needed. Processed securely by Global Payments.",
  ),
  bankInstantPending: t(
    "hm.wz.pay.bankInstantPending",
    "Your booking is held as Pending Payment while your bank processes the transfer. It is confirmed, and your confirmation email sent, only once the payment is received.",
  ),
  bankInstantUnavailable: (ccy: string) => tf("hm.wz.pay.bankInstantUnavailable", { ccy }),
  continueToBank: (amount: string) => tf("hm.wz.pay.continueToBank", { amount }),
  redirectingToBank: t("hm.wz.pay.redirecting", "Redirecting to your bank…"),
};

// Global Payments Open Banking only settles EUR (SEPA) and GBP.
const BANK_INSTANT_CURRENCIES = new Set(["EUR", "GBP"]);

// Bank details exactly as entered in Admin → Payments → Payment methods.
function BankDetailsGrid({ settings }: { settings: PublicPaymentMethods }) {
  return (
    <div className="space-y-2">
      <div className="grid sm:grid-cols-2 gap-2 pb-2 border-b border-[var(--ink)]/10">
        <div>
          <span className="font-bold text-[var(--ink)]/70">{PAYMENT_COPY.accountHolder}:</span>{" "}
          <span className="font-bold">{settings.bank_account_holder}</span>
        </div>
        {settings.bank_name && (
          <div>
            <span className="font-bold text-[var(--ink)]/70">{PAYMENT_COPY.bankName}:</span>{" "}
            <span className="font-bold">{settings.bank_name}</span>
          </div>
        )}
        <div className="sm:col-span-2">
          <span className="font-bold text-[var(--ink)]/70">{PAYMENT_COPY.iban}:</span>{" "}
          <span className="font-bold tracking-wider break-all">{settings.bank_iban}</span>
        </div>
        {settings.bank_swift && (
          <div>
            <span className="font-bold text-[var(--ink)]/70">{PAYMENT_COPY.bicSwift}:</span>{" "}
            <span className="font-bold tracking-wider">{settings.bank_swift}</span>
          </div>
        )}
      </div>
      {settings.bank_transfer_instructions && (
        <p className="whitespace-pre-line text-[var(--ink)]/80">{settings.bank_transfer_instructions}</p>
      )}
    </div>
  );
}

function formatRoomSummary(r: { single: number; double: number; twin: number }) {
  const parts: string[] = [];
  if (r.single > 0) parts.push(tf("hm.wz.room.single", { n: r.single }));
  if (r.double > 0) parts.push(tf("hm.wz.room.double", { n: r.double }));
  if (r.twin > 0) parts.push(tf("hm.wz.room.twin", { n: r.twin }));
  return parts.length > 0 ? parts.join(", ") : t("hm.wz.room.standard", "Standard rooms");
}

// normalizeCabinClass() returns English class names that are also compared in
// the code (filters, badges); this shows one in the site language.
const CABIN_LABEL_KEYS: Record<string, string> = {
  "Low Cost": "hm.wz.cabin.lowCost",
  Economy: "hm.wz.cabin.economy",
  "Premium Economy": "hm.wz.cabin.premium",
  "Business Class": "hm.wz.cabin.business",
  "First Class": "hm.wz.cabin.first",
};
function cabinLabel(cabin: string): string {
  return CABIN_LABEL_KEYS[cabin] ? t(CABIN_LABEL_KEYS[cabin], cabin) : cabin;
}

// Payment-schedule status from the backend ("pending", "paid", …) in the site language.
function scheduleStatus(status: string): string {
  const key = status.trim().toLowerCase();
  return /^[a-z_]+$/.test(key) ? t(`hm.wz.status.${key}`, status) : status;
}

// "/person", "/night", … after an add-on price.
function pricingUnit(pricingType: string): string {
  const unit = pricingType.replace("PER_", "").toLowerCase();
  return t(`hm.wz.per.${unit}`, unit);
}

// "1 night" / "2 nights" where the English uses "nights" for anything above 1.
const nightsShort = (n: number) =>
  n > 1 ? tf("hm.wz.nightMany", { n }) : tf("hm.wz.nightOne", { n });
// "1 Traveler" / "2 Travelers" (plural above 1).
const travelerCount = (n: number) =>
  n > 1 ? tf("hm.wz.travelerCountMany", { n }) : tf("hm.wz.travelerCountOne", { n });

function getFlightSeatsAvailable(f: MotFlightResult): number {
  if (f.is_sold_out) return 0;
  if (
    typeof (f.available_seats ?? f.seats_available ?? f.seats_remaining ?? f.seats) === "number"
  ) {
    return Math.max(
      0,
      Number(f.available_seats ?? f.seats_available ?? f.seats_remaining ?? f.seats),
    );
  }
  const segs = (f.segments as Array<Record<string, unknown>>) || [];
  if (segs.length > 0 && typeof segs[0]?.available_seats === "number") {
    return Math.max(0, segs[0].available_seats as number);
  }
  return 9;
}

function normalizeCabinClass(cabin?: string | null, provider?: string | null): string {
  if (provider === "lowcost") return "Low Cost";
  if (!cabin) return "Economy";
  const c = cabin.trim().toUpperCase();
  if (
    c === "Y" ||
    c === "ECONOMY" ||
    c === "ECO" ||
    c === "COACH" ||
    c === "STANDARD" ||
    c === "TURISTA" ||
    ["T", "Q", "V", "K", "L", "M", "N", "O", "S", "X", "G", "H", "B", "U"].includes(c)
  ) {
    return "Economy";
  }
  if (
    c === "W" ||
    c === "PREMIUM" ||
    c === "PREMIUM_ECONOMY" ||
    c === "PREMIUM ECONOMY" ||
    c === "TURISTA PREMIUM" ||
    ["E", "A", "R", "W"].includes(c)
  ) {
    return "Premium Economy";
  }
  if (
    c === "C" ||
    c === "J" ||
    c === "BUSINESS" ||
    c === "BUS" ||
    c === "EJECUTIVA" ||
    c === "AFFAIRES" ||
    ["D", "Z", "I", "C", "J"].includes(c)
  ) {
    return "Business Class";
  }
  if (
    c === "F" ||
    c === "FIRST" ||
    c === "FIRST_CLASS" ||
    c === "PRIMERA" ||
    ["P", "F"].includes(c)
  ) {
    return "First Class";
  }
  return cabin;
}

function deduplicateFlights(list: MotFlightResult[]): MotFlightResult[] {
  const seen = new Set<string>();
  const out: MotFlightResult[] = [];
  for (const f of list) {
    const carrier = (f.airline || "").trim().toUpperCase();
    const fn = (f.flight_number || "").trim().toUpperCase();
    const dep = (f.departure_time || "").trim();
    const arr = (f.arrival_time || "").trim();
    const retDep = (f.return_departure_time || "").trim();
    const retArr = (f.return_arrival_time || "").trim();
    const orig = (f.origin || "").trim().toUpperCase();
    const dest = (f.destination || "").trim().toUpperCase();
    const stops = f.stops ?? 0;
    const cabin = normalizeCabinClass(f.cabin_class, f.provider);
    const bag = (f.baggage_included || "").trim();
    const price = Number(f.total_price ?? f.price ?? 0).toFixed(2);
    // Every leg's times, so multi-destination options that differ only on leg 3+ stay separate.
    const legTimes = flightLegs(f)
      .map((l) => `${l.dep}>${l.arr}`)
      .join(",");
    const key = `${carrier}|${fn}|${orig}|${dest}|${dep}|${arr}|${retDep}|${retArr}|${legTimes}|${stops}|${cabin}|${bag}|${price}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(f);
  }
  return out;
}

const BAGGAGE_COPY = {
  allowance: t("hm.wz.bag.allowance", "Baggage Allowance"),
  checkedBaggage: t("hm.wz.bag.checked", "Checked Baggage"),
  cabinOnly: t("hm.wz.bag.cabinOnly", "Cabin bag only (No checked bag included)"),
  pieces: (n: number) => tf(n > 1 ? "hm.wz.bag.piecesMany" : "hm.wz.bag.piecesOne", { n }),
  weight: (w: string) => tf("hm.wz.bag.weight", { w }),
  notSpecified: t("hm.wz.bag.notSpecified", "Baggage allowance not specified by airline"),
  legBaggage: (legNum: number, text: string) => tf("hm.wz.bag.leg", { n: legNum, text }),
  perLeg: t("hm.wz.bag.perLeg", "Baggage allowance per flight segment:"),
};

function parseBaggageString(raw: unknown, copy: typeof BAGGAGE_COPY = BAGGAGE_COPY): string | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "number") {
    if (raw === 0) return copy.cabinOnly;
    return copy.pieces(raw);
  }
  const str = String(raw).trim();
  if (!str) return null;

  const upper = str.toUpperCase();

  if (
    upper.includes("+") ||
    upper.includes("HAND LUGGAGE") ||
    upper.includes("CABIN BAG") ||
    upper.includes("EQUIPAJE DE MANO") ||
    upper.includes("BAGAGE CABINE")
  ) {
    return str;
  }

  if (
    upper === "0" ||
    upper === "0PC" ||
    upper === "0PCS" ||
    upper === "0 PC" ||
    upper === "0 PIECE" ||
    upper === "0 PIECES" ||
    upper === "0 BAG" ||
    upper === "0 BAGS" ||
    upper === "NO" ||
    upper === "NONE" ||
    upper === "NIL" ||
    upper.includes("CABIN ONLY") ||
    upper.includes("WITHOUT BAGGAGE") ||
    upper.includes("SIN EQUIPAJE") ||
    upper.includes("SANS BAGAGE")
  ) {
    return copy.cabinOnly;
  }

  const pcMatch = str.match(/^(\d+)\s*PC(S)?$/i);
  if (pcMatch) {
    const num = parseInt(pcMatch[1], 10);
    if (num === 0) return copy.cabinOnly;
    return copy.pieces(num);
  }

  const pieceMatch = str.match(
    /^(\d+)\s*(x\s*)?(checked\s+)?(piece|pieces|bag|bags|equipaje|equipajes|bagage|bagages)(\s*(included|inclus|incluido|facturado|en soute))?$/i,
  );
  if (pieceMatch) {
    const num = parseInt(pieceMatch[1], 10);
    if (num === 0) return copy.cabinOnly;
    return copy.pieces(num);
  }

  const weightMatch = str.match(/^(\d+\s*(kg|kilos|lbs|lb))$/i);
  if (weightMatch) {
    return copy.weight(weightMatch[1]);
  }

  return str;
}

function getSegmentBaggage(
  seg?: Record<string, unknown>,
  fallbackTopBaggage?: string | null,
  copy: typeof BAGGAGE_COPY = BAGGAGE_COPY,
): string | null {
  const raw =
    seg?.baggage_included ??
    seg?.baggage ??
    seg?.checked_baggage ??
    seg?.included_checked_bags ??
    seg?.baggage_allowance ??
    seg?.bags ??
    seg?.baggage_info ??
    fallbackTopBaggage;

  return parseBaggageString(raw, copy);
}

function getOverallBaggageSummary(
  f?: MotFlightResult | null,
  copy: typeof BAGGAGE_COPY = BAGGAGE_COPY,
): {
  summary: string;
  isPerSegment: boolean;
  segmentBaggage: string[];
} {
  if (!f) return { summary: copy.notSpecified, isPerSegment: false, segmentBaggage: [] };

  const segments = (f.segments as Array<Record<string, unknown>>) || [];
  const topRaw =
    f.baggage_included ??
    (f as any).baggage ??
    (f as any).checked_baggage ??
    (f as any).baggage_allowance;
  const topParsed = parseBaggageString(topRaw, copy);

  if (segments.length > 0) {
    const parsedSegments = segments.map(
      (seg) => getSegmentBaggage(seg, topRaw, copy) || topParsed || copy.notSpecified,
    );
    const first = parsedSegments[0];
    const allSame = parsedSegments.every((b) => b === first);

    if (allSame && first && first !== copy.notSpecified) {
      return { summary: first, isPerSegment: false, segmentBaggage: parsedSegments };
    } else if (parsedSegments.some((b) => b !== copy.notSpecified)) {
      const perLegStr = parsedSegments.map((b, i) => copy.legBaggage(i + 1, b)).join(" · ");
      return { summary: perLegStr, isPerSegment: true, segmentBaggage: parsedSegments };
    }
  }

  if (topParsed) {
    return { summary: topParsed, isPerSegment: false, segmentBaggage: [] };
  }

  return { summary: copy.notSpecified, isPerSegment: false, segmentBaggage: [] };
}

const STEPS = [
  "Package & dates",
  "Travellers",
  "Hotels",
  "Add-ons",
  "Flights",
  "Review",
  "Payment",
] as const;
// Step names as shown (STEPS stays English: it keys the stepper items).
const STEP_LABELS = [
  t("hm.wz.step.package", "Package & dates"),
  t("hm.wz.step.travellers", "Travellers"),
  t("hm.wz.step.hotels", "Hotels"),
  t("hm.wz.step.addons", "Add-ons"),
  t("hm.wz.step.flights", "Flights"),
  t("hm.wz.step.review", "Review"),
  t("hm.wz.step.payment", "Payment"),
];

type Traveller = {
  first_name: string;
  last_name: string;
  email?: string;
  phone?: string;
  passport_number?: string;
  // Form fields 01/12 (one mot_booking_passengers column each)
  date_of_birth?: string;
  nationality?: string;
  address_street?: string;
  address_number?: string;
  address_floor?: string;
  postal_code?: string;
  city?: string;
  province?: string;
  country?: string;
};

const clean = (v?: string) => (v ?? "").trim() || undefined;

function money(n: number, ccy: string) {
  return `${ccy} ${Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// Hotel bed configuration as set by the admin; never guessed. English: this
// text is also sent to the backend as the room type when the hotel has none.
const bedTypeEn = (type?: string | null) =>
  type === "SINGLE"
    ? "Single bed"
    : type === "DOUBLE"
      ? "Double bed"
      : type === "TWIN"
        ? "Twin beds"
        : type === "TRIPLE"
          ? "Triple room"
          : "Bed type not specified";

// Price-breakdown maths copy for this site's language.
const FORMULA_COPY = {
  travelers: (n: number) =>
    tf(Math.abs(n) === 1 ? "hm.wz.f.travelerOne" : "hm.wz.f.travelerMany", { n }),
  nights: (n: number) => `${n} ${unitWord(Math.abs(n), "night")}`,
  rooms: (n: number) => tf(n === 1 ? "hm.wz.f.roomOne" : "hm.wz.f.roomMany", { n }),
  passengers: (n: number) =>
    tf(n === 1 ? "hm.wz.f.passengerOne" : "hm.wz.f.passengerMany", { n }),
  infants: (n: number) => tf(n === 1 ? "hm.wz.f.infantOne" : "hm.wz.f.infantMany", { n }),
  fareFor: (total: string, who: string) => tf("hm.wz.f.fareFor", { total, who }),
  approxEach: (amount: string) => tf("hm.wz.f.approxEach", { amount }),
  // Shown to the customer, in the site language (see bedTypeEn).
  bedType: (type?: string | null) =>
    type === "SINGLE"
      ? t("hm.wz.bed.single", "Single bed")
      : type === "DOUBLE"
        ? t("hm.wz.bed.double", "Double bed")
        : type === "TWIN"
          ? t("hm.wz.bed.twin", "Twin beds")
          : type === "TRIPLE"
            ? t("hm.wz.bed.triple", "Triple room")
            : t("hm.wz.bed.unknown", "Bed type not specified"),
  flightServiceFee: t("hm.wz.f.flightServiceFee", "Flight Service Fee"),
  cardFee: (pct: number) => tf("hm.wz.f.cardFee", { pct }),
  cardFeeOnTotal: t("hm.wz.f.cardFeeOnTotal", "Charged on the total booking amount"),
  itineraries: t("hm.wz.f.itineraries", "Itineraries"),
  planDeposit: t("hm.wz.f.planDeposit", "Selected Payment Plan: Deposit today + Installments"),
  planFull: t("hm.wz.f.planFull", "Selected Payment Plan: Full payment today"),
  paymentOption: t("hm.wz.f.paymentOption", "Payment option"),
  depositTitle: t("hm.wz.f.depositTitle", "Deposit per person"),
  depositNow: (amount: string) => tf("hm.wz.f.depositNow", { amount }),
  depositFallback: t("hm.wz.f.depositFallback", "Pay a deposit now"),
  depositRest: t("hm.wz.f.depositRest", ", balance on the schedule."),
  fullTitle: t("hm.wz.f.fullTitle", "Full payment"),
  fullBody: t("hm.wz.f.fullBody", "Pay 100% of the trip now — nothing left to pay later."),
};

// "EUR 2,000.00 × 1 × 2 travelers = EUR 4,000.00". Each factor is [multiplier, label?].
// Returns null when the maths doesn't reproduce `expected` (the server's amount), so the
// displayed calculation can never contradict the quote.
function priceFormula(
  ccy: string,
  unit: number,
  factors: Array<[number, string?]>,
  expected?: number,
): string | null {
  const total = Math.round(factors.reduce((acc, [n]) => acc * n, unit) * 100) / 100;
  // Totals are in cents: the formula must reproduce the quoted amount exactly.
  if (expected !== undefined && Math.abs(total - expected) >= 0.005) return null;
  const parts = factors.map(([n, label]) => ` × ${label ?? n}`).join("");
  return `${money(unit, ccy)}${parts} = ${money(total, ccy)}`;
}

export interface MotBookingWizardProps {
  trip: MotTrip;
  availableDates?: string[];
  /** @deprecated Bank details now come from GET /public/settings/payment-methods
   *  (Admin → Payments → Payment methods), fetched by the wizard itself. */
  bankSettings?: BankTransferSettings;
  onBookingComplete?: (res: MotCheckoutResponse) => void;
  /**
   * Rendered inside the trip page (#customize on /make-your-own-trip/<slug>): a step
   * change scrolls to the top of the wizard, not to the top of the page.
   */
  embedded?: boolean;
}

/**
 * Insurance clauses link (QA 12/12 #3). The PDF is uploaded in Admin → Site
 * settings → Booking defaults and comes with the trip (insurance_clauses_url);
 * the link used to point at a blank placeholder file. Without a PDF: "available
 * on request" instead of a dead link. Opens in a new tab so the booking in
 * progress is never lost.
 */
function InsuranceClauses({ url }: { url?: string | null }) {
  if (!url) {
    return (
      <p className="text-sm text-[var(--ink)]/55 mt-2" data-testid="insurance-clauses-on-request">
        {ADDONS_COPY.insOnRequest}
      </p>
    );
  }
  return (
    <div className="mt-2">
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        type="application/pdf"
        data-testid="insurance-clauses-link"
        className="inline-flex items-center gap-2 text-base font-bold underline decoration-2 underline-offset-4 hover:text-[var(--coral)]"
      >
        <FileText className="w-5 h-5 shrink-0" aria-hidden />
        {ADDONS_COPY.insLink}
        <ExternalLink className="w-4 h-4 shrink-0" aria-hidden />
        <span className="sr-only">{ADDONS_COPY.opensNewTab}</span>
      </a>
      <p className="text-sm text-[var(--ink)]/50 mt-1">{ADDONS_COPY.insHint}</p>
    </div>
  );
}

export function MotBookingWizard({
  trip,
  availableDates = [],
  bankSettings,
  onBookingComplete,
  embedded = false,
}: MotBookingWizardProps) {
  return (
    <PayPalScriptProvider
      options={{ clientId: PAYPAL_CLIENT_ID, currency: trip?.currency || "EUR", intent: "capture" }}
    >
      <BookInner
        trip={trip}
        availableDates={availableDates}
        bankSettings={bankSettings}
        onBookingComplete={onBookingComplete}
        embedded={embedded}
      />
    </PayPalScriptProvider>
  );
}

function BookInner({
  trip,
  availableDates = [],
  onBookingComplete,
  embedded = false,
}: MotBookingWizardProps) {
  const navigate = useNavigate();
  const router = useRouter();
  const currentUser = getUser();

  const packages = trip.packages ?? [];
  // PayPalButtons isn't SSR-safe — it needs the browser's document/window to
  // inject the SDK script and mount its iframe. On an SSR'd route like this
  // one it can otherwise get stuck as a static, non-interactive placeholder
  // after hydration (renders fine, but clicking it does nothing). Delay
  // mounting it until after the first client-side render.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Booking created by the first PayPal createOrder call in this checkout
  // attempt. When PayPal restarts the button (e.g. a declined funding source),
  // reused so the retry issues a new order against the same booking instead
  // of createMotBooking creating a whole new duplicate booking row.
  const pendingBookingIdRef = useRef<string | null>(null);

  const [step, setStep] = useState(0);
  const [startDate, setStartDate] = useState("");
  const initialPax = trip.min_pax || 2;
  const [numPax, setNumPax] = useState(initialPax);
  // Raw text of the travellers box, so it can be cleared and retyped without snapping to the minimum.
  const [paxDraft, setPaxDraft] = useState(String(initialPax));
  const [rooms, setRooms] = useState<Rooms>(() => defaultRooms(initialPax));
  const [wantsPreNight, setWantsPreNight] = useState(false);
  const [preNightDate, setPreNightDate] = useState("");
  // Package-level selection: the chosen package's price becomes the per-person
  // land base. Auto-selects the only/first package so pricing is never ambiguous.
  const [packageId, setPackageId] = useState<string>(packages[0]?.id ?? "");
  const selectedPackage = packages.find((p) => p.id === packageId) ?? null;
  // Full payment now, or deposit-per-person now + the rest on the schedule.
  const [paymentPlan, setPaymentPlan] = useState<"deposit" | "full">("deposit");
  const depositPerPerson = selectedPackage?.deposit_amount ?? trip.deposit_per_person ?? 0;
  // Extend / reduce the trip by up to `duration_flex_days` nights.
  const flexNights = trip.duration_flex_days ?? 0;
  const [durationAdjust, setDurationAdjust] = useState(0);
  const perNightRate = trip.extra_night_land_price_per_person ?? 0;

  const [travellers, setTravellers] = useState<Traveller[]>(() => {
    const list: Traveller[] = Array.from({ length: trip.min_pax || 2 }, () => ({
      first_name: "",
      last_name: "",
    }));
    if (currentUser) {
      list[0] = {
        first_name: currentUser.first_name ?? "",
        last_name: currentUser.last_name ?? "",
        email: currentUser.email ?? "",
      };
    }
    return list;
  });
  // Traveller 1 IS the lead traveller / buyer — one record, so the two can never drift apart.
  // `travellers` keeps every entry ever typed; only the first `numPax` are active and submitted,
  // so lowering the group size and raising it again does not wipe what was already entered.
  const activeTravellers = Array.from(
    { length: numPax },
    (_, i) => travellers[i] ?? EMPTY_TRAVELLER,
  );
  const lead = activeTravellers[0];
  const leadName = `${lead.first_name} ${lead.last_name}`.trim();

  // Validation is shown for fields the customer has left, and for every field once they press Next.
  const [attempted, setAttempted] = useState<Record<number, boolean>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const [hotelResults, setHotelResults] = useState<Record<string, MotHotelResult[]>>({});
  const [selectedHotels, setSelectedHotels] = useState<Record<string, MotHotelResult>>({});
  const [selectedRoomQty, setSelectedRoomQty] = useState<Record<string, Record<string, number>>>(
    {},
  );
  // Self-arranged hotel accommodation days ("Book Your Hotel" option per travel day)
  const [selfBookedDays, setSelfBookedDays] = useState<Record<number, boolean>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const saved = localStorage.getItem(`mot_self_booked_${trip.slug}`);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const toggleDaySelfBooked = (dayNumber: number, selfBooked: boolean) => {
    setSelfBookedDays((prev) => {
      const next = { ...prev, [dayNumber]: selfBooked };
      try {
        localStorage.setItem(`mot_self_booked_${trip.slug}`, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // City stays duration and flexible adjustments
  const lastCity = trip.city_nights[trip.city_nights.length - 1]?.city;
  const nightsByCity = useMemo(
    () =>
      Object.fromEntries(
        trip.city_nights.map((c) => [
          c.city,
          Math.max(1, c.nights + (c.city === lastCity ? durationAdjust : 0)),
        ]),
      ),
    [trip.city_nights, lastCity, durationAdjust],
  );

  const totalNights = useMemo(
    () => Object.values(nightsByCity).reduce((sum, n) => sum + n, 0),
    [nightsByCity],
  );

  // Map each city stay to sequential itinerary travel days with exact dates
  const cityDaysMap = useMemo(() => {
    const map: Record<string, Array<{ dayNumber: number; dateStr: string; dayIndex: number }>> = {};
    let currentDay = 1;

    for (const c of trip.city_nights) {
      const nights = nightsByCity[c.city] ?? c.nights;
      map[c.city] = [];
      for (let i = 0; i < nights; i++) {
        // Local calendar arithmetic: `new Date("YYYY-MM-DD")` is UTC midnight and
        // showed the previous day west of Greenwich.
        const dateFormatted = formatDateDMY(addDaysISO(startDate, currentDay - 1));
        map[c.city].push({
          dayNumber: currentDay,
          dateStr: dateFormatted,
          dayIndex: i,
        });
        currentDay++;
      }
    }
    return map;
  }, [trip.city_nights, nightsByCity, startDate]);

  const getCityRooms = (city: string) => {
    const qtyMap = selectedRoomQty[city] ?? {};
    const list = hotelResults[city] ?? [];
    return Object.entries(qtyMap)
      .filter(([, q]) => q > 0)
      .map(([hotel_id, qty]) => {
        const h = list.find((item) => item.hotel_id === hotel_id) ?? {
          hotel_id,
          name: t("hm.wz.stdHotelRoom", "Standard Hotel Room"),
          room_type: "Double Room",
          price_per_night: 0,
        };
        const capacity = getRoomCapacity(h.room_type, (h as any).capacity);
        const nights = nightsByCity[city] ?? 1;
        const subtotal = (h.price_per_night || 0) * qty * nights;
        return {
          hotel: h,
          quantity: qty,
          capacity,
          totalCapacity: capacity * qty,
          nights,
          subtotal,
        };
      });
  };

  const getCityAccommodatedBeds = (city: string) => {
    return getCityRooms(city).reduce((sum, r) => sum + r.totalCapacity, 0);
  };

  const getCityTotalHotelPrice = (city: string) => {
    return getCityRooms(city).reduce((sum, r) => sum + r.subtotal, 0);
  };

  const setRoomQty = (city: string, hotel_id: string, qty: number) => {
    setSelectedRoomQty((prev) => ({
      ...prev,
      [city]: {
        ...(prev[city] ?? {}),
        [hotel_id]: Math.max(0, qty),
      },
    }));
  };
  const [hotelLoading, setHotelLoading] = useState<string | null>(null);

  // Every add-on is on/off (one checkbox). A ticked PER_PERSON add-on covers every traveller.
  const [addonQtyState, setAddonQty] = useState<Record<string, number>>(() =>
    Object.fromEntries(trip.addons.filter((a) => a.is_default).map((a) => [a.id, 1])),
  );
  // The add-on that carries the insurance clauses link (category INSURANCE in
  // Admin → Make Your Own Trip → Add-ons; QA 12/12 #3).
  const insuranceAddonId =
    trip.addons.find((a) => String(a.category || "").toUpperCase() === "INSURANCE")?.id ?? null;
  const allTravellerIndexes = () => Array.from({ length: numPax }, (_, i) => i);
  // How many of each add-on: every traveller for a ticked PER_PERSON add-on, 1 otherwise.
  const addonQty = useMemo<Record<string, number>>(() => {
    const out: Record<string, number> = {};
    for (const a of trip.addons) {
      if ((addonQtyState[a.id] ?? 0) > 0) out[a.id] = a.pricing_type === "PER_PERSON" ? numPax : 1;
    }
    return out;
  }, [addonQtyState, numPax, trip.addons]);

  // Optional voluntary "Save Carbon CO2" contribution. The text is kept as typed (`co2Draft`);
  // `co2Amount` is the validated number that goes to the quote, 0 when not selected/invalid.
  const [co2Enabled, setCo2Enabled] = useState(false);
  const [co2Draft, setCo2Draft] = useState("");
  const [co2Touched, setCo2Touched] = useState(false);
  const co2Min = trip.co2_min_amount ?? CO2_MIN;
  const co2Max = trip.co2_max_amount ?? CO2_MAX;
  const co2Parsed = co2Enabled ? parseCo2Amount(co2Draft, trip.currency, co2Min, co2Max) : null;
  const co2Amount = co2Parsed?.ok ? co2Parsed.amount : 0;

  // How the customer wants flights handled:
  //  own         – books their own, nothing to do here
  //  recommended – picks a live offer we book (adds the €80 + 2.5% fee)
  //  arrange     – sends requirements to our team to arrange manually
  const [flightMode, setFlightMode] = useState<"own" | "recommended" | "arrange">("own");
  const flightNeeded = flightMode !== "own";
  const [flightNotes, setFlightNotes] = useState("");
  const [flightFrom, setFlightFrom] = useState<MotAirport | null>(null);
  const [flightTo, setFlightTo] = useState<MotAirport | null>(null);
  const [flightDepart, setFlightDepart] = useState("");
  const [flightReturn, setFlightReturn] = useState("");
  const [flightOneWay, setFlightOneWay] = useState(false);
  const [flightDirectOnly, setFlightDirectOnly] = useState(false);
  const [flightLowCost, setFlightLowCost] = useState(false);
  const [flightTripType, setFlightTripType] = useState<"round_trip" | "one_way" | "multi_city">(
    "round_trip",
  );
  const [multiLegs, setMultiLegs] = useState<
    Array<{
      from: MotAirport | null;
      fromDraft: string;
      to: MotAirport | null;
      toDraft: string;
      departDate: string;
    }>
  >(() => [
    { from: null, fromDraft: "", to: null, toDraft: "", departDate: "" },
    { from: null, fromDraft: "", to: null, toDraft: "", departDate: "" },
  ]);

  const addMultiLeg = () => {
    setMultiLegs((prev) => {
      if (prev.length >= 6) return prev;
      const last = prev[prev.length - 1];
      // +3 calendar days (setDate + toISOString drifted a day across DST / west of UTC).
      const base = last?.departDate || startDate;
      const nextDate = addDaysISO(base, 3) || base;
      return [
        ...prev,
        {
          from: last?.to ?? null,
          fromDraft: last?.toDraft ?? last?.to?.iata ?? "",
          to: null,
          toDraft: "",
          departDate: nextDate,
        },
      ];
    });
  };

  // Multi-Destination: optional return flight from the last destination back to the first origin.
  const [multiReturn, setMultiReturn] = useState(false);
  const [multiReturnDate, setMultiReturnDate] = useState("");
  const multiReturnFrom = multiLegs[multiLegs.length - 1];
  const multiReturnTo = multiLegs[0];
  const toggleMultiReturn = (on: boolean) => {
    setMultiReturn(on);
    if (on && !multiReturnDate) {
      const base = multiLegs[multiLegs.length - 1]?.departDate || startDate;
      const next = addDaysISO(base, 3);
      if (next) setMultiReturnDate(next);
    }
  };

  const removeMultiLeg = (index: number) => {
    setMultiLegs((prev) => (prev.length > 2 ? prev.filter((_, i) => i !== index) : prev));
  };

  const updateMultiLeg = (index: number, key: string, val: any) => {
    setMultiLegs((prev) => prev.map((item, i) => (i === index ? { ...item, [key]: val } : item)));
  };
  const [flightPax, setFlightPax] = useState<MotFlightPaxInput>(() => ({
    adults: Math.max(1, initialPax),
    children: 0,
    youths: 0,
    infants: 0,
    adult_residents: 0,
    child_residents: 0,
    youth_residents: 0,
    infant_residents: 0,
  }));
  // raw text typed into the From/To pickers, kept so search still works even if
  // the airport-autocomplete lookup returns nothing (server offline / stale):
  // a bare 3-letter code is accepted as-is, a city name is resolved on submit.
  const [flightFromDraft, setFlightFromDraft] = useState("");
  const [flightToDraft, setFlightToDraft] = useState("");
  const [flightCabinPref, setFlightCabinPref] = useState<string>("ALL");
  const [flightSearch, setFlightSearch] = useState<MotFlightSearchResult | null>(null);
  const [selectedFlight, setSelectedFlight] = useState<MotFlightResult | null>(null);
  const [selectedCabinFilter, setSelectedCabinFilter] = useState<string>("ALL");
  const [expandedFlightId, setExpandedFlightId] = useState<string | null>(null);
  const [flightLoading, setFlightLoading] = useState(false);
  const [flightError, setFlightError] = useState<string | null>(null);

  // Turn "picked airport OR typed text" into a usable airport.
  const resolveAirport = async (
    picked: MotAirport | null,
    draft: string,
  ): Promise<MotAirport | null> => {
    if (picked) return picked;
    const t = (draft || "").trim();
    if (!t) return null;
    if (/^[a-z]{3}$/i.test(t)) return { iata: t.toUpperCase(), name: t.toUpperCase() };
    try {
      const list = await searchMotAirports(t);
      return list.find((a) => !a.is_train_or_bus) ?? list[0] ?? null;
    } catch {
      return null;
    }
  };

  // "To" defaults to the trip's first destination city; "Depart" to the trip start.
  // Trip names are often multi-city ("Marseille, Firminy & Ronchamp"), so try each
  // token until the airport lookup returns a hit.
  useEffect(() => {
    const raw = `${trip.destination || ""} ${trip.country || ""}`.trim();
    if (!raw) return;
    const tokens = raw
      .split(/[,/&]|\band\b/i)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2);
    const tries = tokens.length ? tokens : [raw];
    let cancelled = false;
    (async () => {
      for (const t of tries) {
        try {
          const list = await searchMotAirports(t);
          const pick =
            list.find((a) => !a.is_train_or_bus && (a.is_city || a.iata.length === 3)) ??
            list.find((a) => !a.is_train_or_bus) ??
            list[0];
          if (!cancelled && pick) {
            setFlightTo((cur) => cur ?? pick);
            return;
          }
        } catch {
          /* keep trying the next token */
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [trip.destination, trip.country]);

  useEffect(() => {
    setFlightPax((p) => ({ ...p, adults: Math.max(1, numPax) }));
  }, [numPax]);

  const [discountCode, setDiscountCode] = useState("");
  const [promotionPassword, setPromotionPassword] = useState("");
  const [newsletterOptIn, setNewsletterOptIn] = useState(false);
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [quote, setQuote] = useState<MotQuoteResponse | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);

  // "card" pays by credit/debit card without a PayPal account, via PayPal's card
  // funding source — still processed entirely through PayPal, not Stripe.
  const [paymentMethod, setPaymentMethod] = useState<"card" | "paypal" | "bank">("paypal");
  // cf261126 payments — Admin → Payments → Payment methods. "card" is PayPal's card
  // funding source (PayPal switch); "Bank Transfer" holds Open Banking and/or the
  // manual wire. Until the settings load (or if they can't) every method shows —
  // the checkout endpoint still refuses one that is switched off.
  const [paymentSettings, setPaymentSettings] = useState<PublicPaymentMethods | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    fetchPaymentMethods().then((pm) => {
      if (alive) setPaymentSettings(pm);
    });
    return () => {
      alive = false;
    };
  }, []);
  const paypalAvailable = paymentSettings ? paymentSettings.paypal_enabled : true;
  const openbankAvailable = paymentSettings ? paymentSettings.openbanking_enabled : true;
  const wireAvailable = paymentSettings ? paymentSettings.bank_transfer_enabled : true;
  const availableMethods = (["card", "paypal", "bank"] as const).filter((m) =>
    m === "bank" ? openbankAvailable || wireAvailable : paypalAvailable,
  );
  const methodAvailable = (availableMethods as readonly string[]).includes(paymentMethod);
  useEffect(() => {
    if (!methodAvailable && availableMethods.length > 0) setPaymentMethod(availableMethods[0]);
  }, [methodAvailable, availableMethods.length]);
  // Inside "Bank Transfer": instant pay-by-bank (Global Payments) or manual wire.
  const [bankMode, setBankMode] = useState<"instant" | "wire">("instant");
  // Booking whose Global Payments bank payment we're confirming — set when the
  // customer comes back from their bank (?bank_booking=…) or, on a non-https
  // origin (local dev), while the bank opens in a new tab.
  const [bankBookingId, setBankBookingId] = useState<string | null>(null);
  // The bank tab opened on a non-https (dev) origin — closed once the payment
  // settles, so the customer isn't left on GP's failed https:// return page.
  const bankTabRef = useRef<Window | null>(null);
  useEffect(() => {
    const id = readBankBookingParam();
    if (id) setBankBookingId(id);
  }, []);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<MotCheckoutResponse | null>(null);
  const [showFlightTicketModal, setShowFlightTicketModal] = useState(false);
  const [showTripTicketModal, setShowTripTicketModal] = useState(false);

  // Client feedback 25/11 #2.14: every step change (Next, Back, the review's "Edit"
  // links) and the confirmation screen start at the top of the wizard. The window is
  // the scroll container. Standalone /book page → top of the page; embedded in the
  // trip page (#customize) → top of the wizard. Focus moves to the step heading
  // (without scrolling) so keyboard and screen-reader users land there too.
  const wizardTopRef = useRef<HTMLDivElement>(null);
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const shownStep = useRef({ step, result });
  useEffect(() => {
    const prev = shownStep.current;
    if (prev.step === step && prev.result === result) return; // first render
    shownStep.current = { step, result };
    if (embedded) scrollElementToTop(wizardTopRef.current, 8);
    else scrollPageToTop();
    stepHeadingRef.current?.focus({ preventScroll: true });
  }, [step, result, embedded]);

  // If the group size changes and the chosen rooms no longer fit it, fall back to a matching layout.
  useEffect(() => {
    setRooms((r) => (roomsMatchTravellers(r, numPax) ? r : defaultRooms(numPax)));
  }, [numPax]);
  useEffect(() => setPaxDraft(String(numPax)), [numPax]);

  // Price-breakdown maths, mirroring the backend's compute_quote / _addon_line_total.
  // Totals always come from the quote; each formula is shown only when it reproduces
  // the quoted amount.
  const formulaCcy = quote?.breakdown.currency ?? trip.currency;
  const roomCount = rooms.single + rooms.double + rooms.twin;
  const addonNights = totalNights + (wantsPreNight ? 1 : 0);
  const addonLines = trip.addons
    .filter((a) => (addonQty[a.id] ?? 0) > 0)
    .map((a) => {
      const qty = addonQty[a.id] ?? 0;
      const unitFactor: [number, string?] = [qty];
      const factors: Array<[number, string?]> =
        a.pricing_type === "PER_NIGHT"
          ? [unitFactor, [addonNights, FORMULA_COPY.nights(addonNights)]]
          : a.pricing_type === "PER_ROOM"
            ? [unitFactor, [Math.max(roomCount, 1), FORMULA_COPY.rooms(Math.max(roomCount, 1))]]
            : a.pricing_type === "PER_BOOKING"
              ? [unitFactor]
              : [[qty, FORMULA_COPY.travelers(qty)]];
      const amount = Math.round(factors.reduce((acc, [n]) => acc * n, a.price ?? 0) * 100) / 100;
      return {
        id: a.id,
        title: a.title,
        qty,
        amount,
        formula: priceFormula(formulaCcy, a.price ?? 0, factors),
      };
    });
  // Per-add-on rows only when they add up to the quoted add-ons total.
  const addonLinesMatch =
    !!quote &&
    Math.abs(addonLines.reduce((s, l) => s + l.amount, 0) - (quote.breakdown.addons ?? 0)) <= 0.01;
  const hotelFormulas = trip.city_nights.flatMap((c) =>
    getCityRooms(c.city).map((r) => ({
      amount: (r.hotel.price_per_night || 0) * r.quantity * r.nights,
      text: (() => {
        const maths = priceFormula(formulaCcy, r.hotel.price_per_night || 0, [
          [r.quantity, FORMULA_COPY.rooms(r.quantity)],
          [r.nights, FORMULA_COPY.nights(r.nights)],
        ]);
        return maths
          ? `${r.hotel.name} · ${FORMULA_COPY.bedType(r.hotel.bed_type)}: ${maths}`
          : null;
      })(),
    })),
  );
  const flightServiceFee = trip.flight_service_fee ?? 80;
  const flightCardPct = trip.flight_card_fee_percent ?? 2.5;
  const breakdownFormulas = ((): Record<string, string[]> => {
    if (!quote) return {};
    const b = quote.breakdown;
    const landPp = selectedPackage?.price ?? trip.starting_price ?? 0;
    const one = (s: string | null) => (s ? [s] : []);
    // Card fee: a percentage of the booking total before the fee itself.
    const cardFee = b.card_fee ?? 0;
    const cardPct = b.card_fee_percent ?? flightCardPct;
    const cardBase = Math.round((b.grand_total - cardFee) * 100) / 100;
    const cardFeeMatches = Math.abs(Math.round(cardBase * cardPct) / 100 - cardFee) < 0.005;
    // Aramix prices the whole itinerary (every leg) per passenger; infants are extra on top.
    const pricedPax = (flightPax.adults || 0) + (flightPax.youths || 0) + (flightPax.children || 0);
    const flightInfants = flightPax.infants || 0;
    const farePp =
      Number(selectedFlight?.price_per_passenger ?? 0) || (pricedPax ? b.flights / pricedPax : 0);
    const flightWho =
      FORMULA_COPY.passengers(pricedPax) +
      (flightInfants ? ` + ${FORMULA_COPY.infants(flightInfants)}` : "");
    const flightFormula =
      !flightInfants && pricedPax > 0
        ? priceFormula(
            b.currency,
            farePp,
            [[pricedPax, FORMULA_COPY.passengers(pricedPax)]],
            b.flights,
          )
        : null;
    return {
      land: one(
        priceFormula(b.currency, landPp, [[1], [numPax, FORMULA_COPY.travelers(numPax)]], b.land),
      ),
      duration_adjust: one(
        priceFormula(
          b.currency,
          perNightRate,
          [
            [durationAdjust, FORMULA_COPY.nights(durationAdjust)],
            [numPax, FORMULA_COPY.travelers(numPax)],
          ],
          b.duration_adjust,
        ),
      ),
      hotels:
        Math.abs(hotelFormulas.reduce((s, h) => s + h.amount, 0) - b.hotels) <= 0.01
          ? hotelFormulas.flatMap((h) => (h.text ? [h.text] : []))
          : [],
      flights:
        b.flights > 0 && pricedPax > 0
          ? [
              flightFormula ??
                FORMULA_COPY.fareFor(money(b.flights, b.currency), flightWho) +
                  (flightInfants
                    ? ""
                    : FORMULA_COPY.approxEach(money(b.flights / pricedPax, b.currency))),
            ]
          : [],
      // Flight Service Fee: the per-traveller fee × everyone on the flight.
      flight_fees: one(
        priceFormula(
          b.currency,
          flightServiceFee,
          [[pricedPax + flightInfants, FORMULA_COPY.travelers(pricedPax + flightInfants)]],
          b.flight_fees,
        ),
      ),
      card_fee:
        cardFee > 0 && cardFeeMatches
          ? [
              `${cardPct}% × ${money(cardBase, b.currency)} = ${money(cardFee, b.currency)}`,
              `${money(cardBase, b.currency)} + ${money(cardFee, b.currency)} = ${money(b.grand_total, b.currency)}`,
            ]
          : [],
      addons: addonLinesMatch
        ? addonLines.flatMap((l) => (l.formula ? [`${l.title}: ${l.formula}`] : []))
        : [],
      pre_night: one(
        priceFormula(
          b.currency,
          trip.pre_night_price_per_person ?? 0,
          [
            [1, FORMULA_COPY.nights(1)],
            [numPax, FORMULA_COPY.travelers(numPax)],
          ],
          b.pre_night,
        ),
      ),
    };
  })();

  const calculatedSummary = useMemo(() => {
    if (!quote) return null;
    const b = quote.breakdown;
    const ccy = b.currency ?? trip.currency;
    const land = b.land ?? 0;
    const durationAdjustAmount = b.duration_adjust ?? 0;
    const hotels = b.hotels ?? 0;
    const flights = b.flights ?? 0;
    const flightFees = b.flight_fees ?? 0;
    const addons = b.addons ?? 0;
    const co2Offset = b.co2_offset ?? 0;
    const preNight = b.pre_night ?? 0;

    const subtotal =
      Math.round(
        (land +
          durationAdjustAmount +
          hotels +
          flights +
          flightFees +
          addons +
          co2Offset +
          preNight) *
          100,
      ) / 100;

    const discount = b.discount ?? 0;
    const discountedSubtotal = Math.max(0, Math.round((subtotal - discount) * 100) / 100);

    const isCard = paymentMethod === "card";
    const cardFeePercent = b.card_fee_percent ?? trip.flight_card_fee_percent ?? 2.5;
    const cardFee = isCard
      ? Math.round(discountedSubtotal * (cardFeePercent / 100) * 100) / 100
      : 0;

    const grandTotal = Math.round((discountedSubtotal + cardFee) * 100) / 100;

    const rawDepositRatio = b.grand_total > 0 && b.deposit ? b.deposit / b.grand_total : 0.2;

    const dueNow =
      paymentPlan === "full" ? grandTotal : Math.round(grandTotal * rawDepositRatio * 100) / 100;

    const pendingBalance =
      paymentPlan === "full" ? 0 : Math.round((grandTotal - dueNow) * 100) / 100;

    return {
      ccy,
      subtotal,
      discount,
      discountedSubtotal,
      isCard,
      cardFeePercent,
      cardFee,
      grandTotal,
      dueNow,
      pendingBalance,
    };
  }, [quote, paymentMethod, paymentPlan, trip.currency, trip.flight_card_fee_percent]);

  const standardReturnDate = useMemo(
    () => addDaysISO(startDate, totalNights),
    [startDate, totalNights],
  );

  useEffect(() => {
    if (startDate) {
      setFlightDepart((prev) => (!prev ? startDate : prev));
      setFlightReturn((prev) => (!prev || prev === flightDepart ? standardReturnDate : prev));
    }
  }, [startDate, standardReturnDate]);

  // live server quote
  const quoteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!startDate) return;
    if (quoteTimer.current) clearTimeout(quoteTimer.current);
    setQuoteLoading(true);
    quoteTimer.current = setTimeout(async () => {
      try {
        setQuoteError(null);
        const q = await requestMotQuote({
          slug: trip.slug,
          start_date: startDate,
          num_pax: numPax,
          room_selection: rooms,
          wants_pre_night: wantsPreNight,
          pre_night_date: wantsPreNight && preNightDate ? preNightDate : undefined,
          selected_addons: Object.entries(addonQty)
            .filter(([, q]) => q > 0)
            .map(([addon_id, quantity]) =>
              trip.addons.find((a) => a.id === addon_id)?.pricing_type === "PER_PERSON"
                ? { addon_id, quantity: 1, traveller_indexes: allTravellerIndexes() }
                : { addon_id, quantity },
            ),
          selected_hotels: trip.city_nights.flatMap((c) => {
            const rooms = getCityRooms(c.city);
            return rooms.flatMap((r) =>
              Array.from({ length: r.quantity }, () => ({
                city: c.city,
                hotel_id: r.hotel.hotel_id,
                name: r.hotel.name,
                room_type: r.hotel.room_type ?? bedTypeEn(r.hotel.bed_type),
                quantity: 1,
                capacity: r.capacity,
                nights: r.nights,
                price_per_night: r.hotel.price_per_night,
                image_url: r.hotel.image_url,
                stars: r.hotel.stars,
                board: r.hotel.board,
              })),
            );
          }),
          selected_flight: selectedFlight
            ? {
                offer_id: selectedFlight.offer_id ?? selectedFlight.flight_ref,
                provider: selectedFlight.provider,
                total_price: Number(selectedFlight.total_price ?? selectedFlight.price ?? 0),
                summary: `${selectedFlight.airline ?? ""} · ${flightRoute(selectedFlight)}`.trim(),
                airline: selectedFlight.airline,
                flight_number: selectedFlight.flight_number,
                departure_time: selectedFlight.departure_time,
                cabin_class: selectedFlight.cabin_class,
                segments: Array.isArray(selectedFlight.segments)
                  ? (selectedFlight.segments as Array<Record<string, unknown>>)
                  : undefined,
              }
            : null,
          flight_pax: selectedFlight ? flightPax : undefined,
          flight_needed: flightNeeded,
          flight_mode: flightMode,
          selected_package_id: packageId || undefined,
          duration_adjust_nights: durationAdjust || undefined,
          payment_plan: paymentPlan,
          payment_method: paymentMethod,
          discount_code: discountCode.trim() || undefined,
          promotion_password: promotionPassword.trim() || undefined,
          co2_offset_amount: co2Amount > 0 ? co2Amount : undefined,
        });
        setQuote(q);
        // A new quote invalidates any booking held for a PayPal retry — its
        // amount/currency may no longer match, so the next createOrder call
        // must start a fresh booking rather than reusing the stale one.
        pendingBookingIdRef.current = null;
      } catch (e) {
        setQuote(null);
        setQuoteError(friendlyError(e, t("hm.wz.err.price", "Could not price this trip.")));
      } finally {
        setQuoteLoading(false);
      }
    }, 350);
    return () => {
      if (quoteTimer.current) clearTimeout(quoteTimer.current);
    };
  }, [
    trip.slug,
    startDate,
    numPax,
    rooms,
    wantsPreNight,
    preNightDate,
    addonQty,
    selectedHotels,
    selectedRoomQty,
    selectedFlight,
    flightPax,
    flightNeeded,
    flightMode,
    packageId,
    durationAdjust,
    paymentPlan,
    paymentMethod,
    discountCode,
    promotionPassword,
    co2Amount,
    nightsByCity,
  ]);

  const loadHotels = async (city: string) => {
    if (!startDate) return;
    setHotelLoading(city);
    try {
      // The city's own nights: a later city checks in after the earlier stays.
      // Calendar-day arithmetic (adding 24 h and toISOString drifted across DST).
      const firstDay = cityDaysMap[city]?.[0]?.dayNumber ?? 1;
      const checkin = addDaysISO(startDate, firstDay - 1) || startDate;
      const checkout = addDaysISO(checkin, nightsByCity[city] ?? 1);
      const list = await searchMotHotels({
        slug: trip.slug,
        city,
        checkin,
        checkout,
        guests: numPax,
        rooms: Math.max(1, rooms.single + rooms.double + rooms.twin),
      });
      setHotelResults((p) => ({ ...p, [city]: list }));
      if (list && list.length > 0) {
        setSelectedRoomQty((prev) => {
          const existing = prev[city] ?? {};
          const hasSelected = Object.values(existing).some((q) => q > 0);
          if (!hasSelected) {
            const first = list[0];
            const cap = getRoomCapacity(first.room_type, (first as any).capacity);
            const needed = Math.max(1, Math.ceil(numPax / cap));
            return {
              ...prev,
              [city]: { [first.hotel_id]: needed },
            };
          }
          return prev;
        });
      }
    } catch {
      setHotelResults((p) => ({ ...p, [city]: [] }));
    } finally {
      setHotelLoading(null);
    }
  };

  const runFlightSearch = async () => {
    setFlightError(null);
    setSelectedFlight(null);

    let legsPayload: Array<{ origin: string; destination: string; departure_date: string }> = [];

    if (flightTripType === "multi_city") {
      if (multiLegs.length < 2) {
        setFlightError(
          t("hm.wz.err.minLegs", "Please specify at least 2 flight legs for multi-destination search."),
        );
        return;
      }
      for (let i = 0; i < multiLegs.length; i++) {
        const leg = multiLegs[i];
        const from = await resolveAirport(leg.from, leg.fromDraft);
        const to = await resolveAirport(leg.to, leg.toDraft);
        if (!from || !to || !leg.departDate) {
          setFlightError(
            !leg.departDate
              ? tf("hm.wz.err.legDate", { n: i + 1 })
              : !from
                ? tf("hm.wz.err.legFrom", { n: i + 1 })
                : tf("hm.wz.err.legTo", { n: i + 1 }),
          );
          return;
        }
        legsPayload.push({
          origin: from.iata,
          destination: to.iata,
          departure_date: leg.departDate,
        });
      }
      if (multiReturn) {
        if (!multiReturnDate) {
          setFlightError(t("hm.wz.err.returnDate", "Return flight: Pick a departure date."));
          return;
        }
        legsPayload.push({
          origin: legsPayload[legsPayload.length - 1].destination,
          destination: legsPayload[0].origin,
          departure_date: multiReturnDate,
        });
      }
    } else {
      const from = await resolveAirport(flightFrom, flightFromDraft);
      const to = await resolveAirport(flightTo, flightToDraft);
      if (!from || !to || !flightDepart) {
        setFlightError(
          !flightDepart
            ? t("hm.wz.err.date", "Pick a departure date.")
            : !from
              ? t("hm.wz.err.from", "Enter a valid From airport.")
              : t("hm.wz.err.to", "Enter a valid To airport."),
        );
        return;
      }
      if (from !== flightFrom) setFlightFrom(from);
      if (to !== flightTo) setFlightTo(to);
      legsPayload = [{ origin: from.iata, destination: to.iata, departure_date: flightDepart }];
    }

    const legsProblem = flightLegsProblem(legsPayload);
    if (legsProblem) {
      setFlightError(legsProblem);
      return;
    }
    if (
      flightTripType === "round_trip" &&
      flightReturn &&
      flightReturn < legsPayload[0].departure_date
    ) {
      setFlightError(t("hm.wz.err.returnBefore", "The return date is before the departure date."));
      return;
    }

    setFlightLoading(true);
    try {
      const res = await searchMotFlights({
        legs: legsPayload,
        pax: flightPax,
        return_date: flightTripType === "round_trip" && flightReturn ? flightReturn : undefined,
        one_way: flightTripType === "one_way",
        multi_destination: flightTripType === "multi_city",
        direct_only: flightDirectOnly,
        low_cost: flightLowCost,
        cabin_class:
          flightCabinPref !== "ALL"
            ? (flightCabinPref as "ECONOMY" | "PREMIUM_ECONOMY" | "BUSINESS" | "FIRST")
            : undefined,
      });
      const dedupFlights = deduplicateFlights(res.flights || []);
      const dedupAlternatives = deduplicateFlights(res.alternatives || []).filter(
        (alt) =>
          !dedupFlights.some(
            (f) =>
              (f.offer_id && f.offer_id === alt.offer_id) ||
              (f.airline === alt.airline &&
                f.flight_number === alt.flight_number &&
                f.departure_time === alt.departure_time),
          ),
      );
      setFlightSearch({
        ...res,
        flights: dedupFlights,
        alternatives: dedupAlternatives,
      });
      setSelectedCabinFilter("ALL");
      setExpandedFlightId(null);
    } catch (e) {
      setFlightSearch({ flights: [], alternatives: [], message: null, search_id: null });
      setFlightError(friendlyError(e, t("hm.wz.err.search", "Flight search failed.")));
    } finally {
      setFlightLoading(false);
    }
  };

  const availableCabins = useMemo(() => {
    if (!flightSearch) return [];
    const set = new Set<string>();
    for (const f of [...(flightSearch.flights || []), ...(flightSearch.alternatives || [])]) {
      set.add(normalizeCabinClass(f.cabin_class, f.provider));
    }
    return Array.from(set);
  }, [flightSearch]);

  const displayedFlights = useMemo(() => {
    if (!flightSearch?.flights) return [];
    if (selectedCabinFilter === "ALL") return flightSearch.flights;
    return flightSearch.flights.filter(
      (f) => normalizeCabinClass(f.cabin_class, f.provider) === selectedCabinFilter,
    );
  }, [flightSearch, selectedCabinFilter]);

  const displayedAlternatives = useMemo(() => {
    if (!flightSearch?.alternatives) return [];
    if (selectedCabinFilter === "ALL") return flightSearch.alternatives;
    return flightSearch.alternatives.filter(
      (f) => normalizeCabinClass(f.cabin_class, f.provider) === selectedCabinFilter,
    );
  }, [flightSearch, selectedCabinFilter]);

  const setPax = (k: keyof MotFlightPaxInput, v: number) =>
    setFlightPax((p) => {
      const next = { ...p, [k]: Math.max(0, v) };
      // residents can't exceed the head-count of their band
      next.adult_residents = Math.min(next.adult_residents ?? 0, next.adults);
      next.child_residents = Math.min(next.child_residents ?? 0, next.children ?? 0);
      next.youth_residents = Math.min(next.youth_residents ?? 0, next.youths ?? 0);
      next.infant_residents = Math.min(next.infant_residents ?? 0, next.infants ?? 0);
      if (next.adults < 1) next.adults = 1;
      return next;
    });

  const groupErrors = validateGroupStep({
    startDate,
    numPax,
    minPax: trip.min_pax,
    maxPax: trip.max_pax,
    rooms,
  });
  const travellerErrors = validateTravellers(activeTravellers);
  const addonErrors: Record<string, string> =
    co2Parsed && !co2Parsed.ok ? { co2: co2Parsed.error } : {};
  const stepErrorCount = (st: number) =>
    Object.keys(st === 0 ? groupErrors : st === 1 ? travellerErrors : st === 3 ? addonErrors : {})
      .length;

  const canNext = () => {
    if (step === 0) return stepErrorCount(0) === 0 && (packages.length === 0 || !!packageId);
    if (step === 1) return stepErrorCount(1) === 0;
    if (step === 3) return stepErrorCount(3) === 0;
    if (step === 2) {
      return trip.city_nights.every((c) => {
        const cDays = cityDaysMap[c.city] || [];
        const allSelf = cDays.length > 0 && cDays.every((d) => !!selfBookedDays[d.dayNumber]);
        return allSelf || getCityAccommodatedBeds(c.city) >= numPax;
      });
    }
    // "Please arrange flights for me" — the team needs at least a route and a
    // departure date to work from; everything else (return, notes) is optional.
    if (step === 5) return privacyConsent;
    if (step === 4 && flightMode === "arrange") return arrangeFlightProblem() === null;
    return true;
  };

  // "Please arrange flights for me" needs a route + date per leg; returns why Next is blocked.
  function arrangeFlightProblem(): string | null {
    if (flightTripType === "multi_city") {
      const incomplete = multiLegs.findIndex(
        (l) =>
          !(l.from?.iata || l.fromDraft.trim()) ||
          !(l.to?.iata || l.toDraft.trim()) ||
          !l.departDate,
      );
      if (incomplete >= 0) return tf("hm.wz.err.legIncomplete", { n: incomplete + 1 });
      if (multiReturn && !multiReturnDate)
        return t("hm.wz.err.returnIncomplete", "Return flight: enter a departure date.");
      return flightLegsProblem([
        ...multiLegs.map((l) => ({
          origin: l.from?.iata,
          destination: l.to?.iata,
          departure_date: l.departDate,
        })),
        ...(multiReturn
          ? [
              {
                origin: multiReturnFrom?.to?.iata,
                destination: multiReturnTo?.from?.iata,
                departure_date: multiReturnDate,
              },
            ]
          : []),
      ]);
    }
    const fromOk = !!(flightFrom?.iata || flightFromDraft.trim());
    const toOk = !!(flightTo?.iata || flightToDraft.trim());
    if (!fromOk || !toOk || !flightDepart)
      return t("hm.wz.err.arrangeIncomplete", "Enter From, To and a departure date to continue.");
    return null;
  }

  // Steps 1–2 validate on click and explain what is wrong (instead of a silently dead Next button).
  // The step-change effect above scrolls to the top of the new step.
  const goNext = () => {
    if (canNext()) {
      setStep((s) => s + 1);
      return;
    }
    setAttempted((a) => ({ ...a, [step]: true }));
    requestAnimationFrame(() => {
      const bad = document.querySelector<HTMLElement>('[aria-invalid="true"]');
      if (bad) bad.focus();
      else
        document
          .querySelector("[data-field-error]")
          ?.scrollIntoView({ block: "center", behavior: "smooth" });
    });
  };

  // "Please arrange flights for me" — turn everything the customer entered on the
  // form into a single tidy request the ops team receives on the booking.
  const composeAccommodationNotes = () => {
    const allDays = Object.values(cityDaysMap).flat();
    const selfDays = allDays.filter((d) => !!selfBookedDays[d.dayNumber]);
    if (selfDays.length === 0) return "";
    return `\n\nAccommodations (Book Your Hotel - Self Arranged):\n${selfDays.map((d) => `- Day ${d.dayNumber}${d.dateStr ? ` (${d.dateStr})` : ""}: Customer will arrange own accommodation`).join("\n")}`;
  };

  const composeFlightNotes = () => {
    if (flightMode === "arrange" && flightTripType === "multi_city") {
      const parts = multiLegs.map(
        (leg, idx) =>
          `Leg ${idx + 1}: ${leg.fromDraft || leg.from?.iata || "?"} → ${leg.toDraft || leg.to?.iata || "?"} on ${formatDateDMY(leg.departDate) || "TBD"}`,
      );
      if (multiReturn) {
        parts.push(
          `Return: ${multiReturnFrom?.toDraft || multiReturnFrom?.to?.iata || "?"} → ${multiReturnTo?.fromDraft || multiReturnTo?.from?.iata || "?"} on ${formatDateDMY(multiReturnDate) || "TBD"}`,
        );
      }
      return `Multi-Destination Flight Request (${parts.length} legs):\n${parts.join("\n")}${flightNotes ? `\n\nNotes: ${flightNotes}` : ""}`;
    }
    if (flightMode === "recommended" && !selectedFlight) return flightNotes.trim() || undefined;
    if (flightMode !== "arrange") return undefined;

    const from = flightFrom
      ? `${flightFrom.iata}${flightFrom.name && flightFrom.name !== flightFrom.iata ? ` (${flightFrom.name})` : ""}`
      : flightFromDraft.trim();
    const to = flightTo
      ? `${flightTo.iata}${flightTo.name && flightTo.name !== flightTo.iata ? ` (${flightTo.name})` : ""}`
      : flightToDraft.trim();

    const paxBits = [
      `${flightPax.adults} adult${flightPax.adults === 1 ? "" : "s"}${
        flightPax.adult_residents ? ` (${flightPax.adult_residents} resident)` : ""
      }`,
      flightPax.youths
        ? `${flightPax.youths} youth${flightPax.youth_residents ? ` (${flightPax.youth_residents} resident)` : ""}`
        : "",
      flightPax.children
        ? `${flightPax.children} child${flightPax.children === 1 ? "" : "ren"}${
            flightPax.child_residents ? ` (${flightPax.child_residents} resident)` : ""
          }`
        : "",
      flightPax.infants
        ? `${flightPax.infants} infant${flightPax.infants === 1 ? "" : "s"}${
            flightPax.infant_residents ? ` (${flightPax.infant_residents} resident)` : ""
          }`
        : "",
    ].filter(Boolean);

    const prefs = [
      flightOneWay ? "one way" : "return",
      flightDirectOnly ? "direct flights only" : "",
      flightLowCost ? "low-cost OK" : "full-service preferred",
    ].filter(Boolean);

    const lines = [
      "FLIGHT REQUEST — please arrange manually",
      `Route: ${from || "—"} → ${to || "—"}`,
      `Depart: ${formatDateDMY(flightDepart) || "—"}`,
      flightOneWay ? "" : `Return: ${formatDateDMY(flightReturn) || "—"}`,
      `Travellers: ${paxBits.join(", ")}`,
      `Preferences: ${prefs.join(", ")}`,
      flightNotes.trim() ? `Notes: ${flightNotes.trim()}` : "",
    ].filter(Boolean);

    return lines.join("\n");
  };

  function buildMotCheckoutPayload(
    method: "paypal" | "card" | "bank" | string,
  ): MotCheckoutPayload {
    if (!quote)
      throw new Error(
        t("hm.wz.err.quoteMissing", "Quote missing — please go back and review your trip."),
      );

    // Safety net: the Travellers step already blocks this, so it only fires if state was bypassed.
    const problems = validateTravellers(activeTravellers);
    if (Object.keys(problems).length > 0) {
      throw new Error(`${travellerMessages().submit}: ${firstError(problems)}`);
    }

    return {
      quote_id: quote.quote_id,
      buyer_name: leadName,
      buyer_email: (lead.email ?? "").trim(),
      buyer_phone: lead.phone?.trim() || undefined,
      passengers: activeTravellers.map((t) => ({
        first_name: t.first_name.trim(),
        last_name: t.last_name.trim(),
        email: t.email?.trim() || undefined,
        phone: t.phone?.trim() || undefined,
        passport_number: (t.passport_number ?? "").trim(),
        // Form fields 01/12
        date_of_birth: clean(t.date_of_birth),
        nationality: clean(t.nationality),
        address_street: clean(t.address_street),
        address_number: clean(t.address_number),
        address_floor: clean(t.address_floor),
        postal_code: clean(t.postal_code),
        city: clean(t.city),
        province: clean(t.province),
        country: clean(t.country),
      })),
      flight_notes:
        `${composeFlightNotes() || ""}${composeAccommodationNotes()}`.trim() || undefined,
      flight_mode: flightMode,
      payment_method: method,
      newsletter_subscribed: newsletterOptIn,
      privacy_consent: privacyConsent,
      // The one consent box covers the privacy policy AND the booking conditions.
      terms_accepted: privacyConsent,
      discount_code: discountCode.trim() || undefined,
      promotion_password: promotionPassword.trim() || undefined,
      language: getSiteLang(),
      authToken: getToken() ?? undefined,
    };
  }

  const submit = async () => {
    if (!quote) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const booking = await createMotBooking(buildMotCheckoutPayload("bank"));
      setResult(booking);
    } catch (e) {
      setSubmitError(friendlyError(e, t("hm.wz.err.generic", "Something went wrong.")));
    } finally {
      setSubmitting(false);
    }
  };

  // Global Payments Open Banking: create the booking + bank payment session, then
  // send the customer to their bank. The booking stays Pending Payment until the
  // backend confirms the payment with Global Payments (webhook / status lookup).
  const startBankPayment = async () => {
    if (!quote) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const booking = await createMotBooking({
        ...buildMotCheckoutPayload("openbank"),
        bank_return_url: bankReturnUrl(),
      });
      if (!booking.bank_redirect_url)
        throw new Error(
          t("hm.wz.err.bankUnavailable", "Bank payment unavailable. Please use the manual wire transfer."),
        );
      // Normal path (https site, or local dev with the return bridge): same tab —
      // the bank's "Return to merchant" brings the customer back to this trip.
      if (booking.bank_return_reachable !== false) {
        window.location.assign(booking.bank_redirect_url);
        return;
      }
      // http://localhost without the bridge: GP can't return here, so open the
      // bank in a new tab and confirm in this one by polling.
      const tab = window.open(booking.bank_redirect_url, "_blank");
      if (!tab) {
        window.location.assign(booking.bank_redirect_url);
        return;
      }
      bankTabRef.current = tab;
      setBankBookingId(booking.id);
      setSubmitting(false);
    } catch (e) {
      setSubmitError(friendlyError(e, t("hm.wz.err.generic", "Something went wrong.")));
      setSubmitting(false);
    }
  };

  const handleMotPaypalCreateOrder = async (): Promise<string> => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      // A retry after a declined funding source reuses the booking already
      // reserved on the first attempt, rather than creating a second one.
      if (pendingBookingIdRef.current) {
        const { paypal_order_id } = await retryMotPaypalOrder(pendingBookingIdRef.current);
        return paypal_order_id;
      }
      const booking = await createMotBooking(buildMotCheckoutPayload("paypal"));
      if (!booking.paypal_order_id) {
        throw new Error(
          t("hm.wz.err.paymentUnavailable", "Payment service unavailable. Please try bank transfer."),
        );
      }
      pendingBookingIdRef.current = booking.id;
      return booking.paypal_order_id;
    } catch (e) {
      setSubmitting(false);
      setSubmitError(friendlyError(e, t("hm.wz.err.generic", "Something went wrong.")));
      throw e;
    }
  };

  const handleMotPaypalApprove = async (orderId: string, actions: { restart: () => void }) => {
    try {
      // Looks up the booking by orderId alone on the backend — data.orderID
      // is all PayPalButtons' onApprove callback actually gives us, so this
      // doesn't depend on anything remembered client-side across the popup's
      // async round-trip (which could otherwise go stale across a remount).
      const confirmed = await confirmMotPaypalPayment(orderId);
      pendingBookingIdRef.current = null;
      setResult(confirmed);
    } catch (e) {
      const message = friendlyError(e, t("hm.wz.err.confirmFailed", "Payment confirmation failed."));
      if (message.startsWith("INSTRUMENT_DECLINED")) {
        // PayPal declined this specific funding source — send the buyer back
        // into the PayPal flow to pick a different card/balance, per PayPal's
        // own guidance, instead of dead-ending on a generic error. The booking
        // itself stays reserved, so the next createOrder call (above) reuses it.
        setSubmitError(message.replace(/^INSTRUMENT_DECLINED:\s*/, ""));
        actions.restart();
        return;
      }
      setSubmitError(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (bankBookingId && !result) {
    // Wizard state is still in memory only in the new-tab (dev) case — then hand
    // back to the full confirmation screen; after a same-tab return it isn't.
    const inMemory = !!quote;
    return (
      <MotBankPaymentStatus
        bookingId={bankBookingId}
        onPaid={inMemory ? (resp) => setResult(resp) : undefined}
        onSettled={() => {
          bankTabRef.current?.close();
          bankTabRef.current = null;
        }}
      />
    );
  }

  if (result) {
    const paidNow = (result.grand_total || 0) - (result.pending_balance || 0);
    const scheduleItems = result.schedule?.length ? result.schedule : (quote?.schedule ?? []);
    const breakdown = quote?.breakdown;

    return (
      <div className="w-full" ref={wizardTopRef}>
        <div className="max-w-2xl mx-auto px-5 md:px-8 py-12 md:py-16 font-mono">
          <div className="text-center mb-8">
            <h1
              ref={stepHeadingRef}
              tabIndex={-1}
              className="text-4xl md:text-5xl font-bold uppercase mb-3 tracking-tight outline-none"
            >
              {SUMMARY_COPY.thankYou}
            </h1>
            <p className="text-base text-[var(--ink)]/70">
              {SUMMARY_COPY.bookingReceived(result.reference || result.id)}
            </p>
          </div>

          {/* Email Dispatch Notification & Ticket Buttons */}
          <div className="border-2 border-[#185983] bg-[#E6F4FF] p-6 shadow-[5px_5px_0_0_#185983] space-y-4 mb-6">
            <div className="flex items-center gap-2 text-[#185983] font-bold uppercase text-sm md:text-base tracking-wider">
              <Mail className="w-5 h-5 text-[#185983] shrink-0" />
              <span>
                {t("hm.wz.done.docsTitle", "Separate Confirmation Documents Dispatched by Email")}
              </span>
            </div>
            <p className="text-xs md:text-sm text-[#185983]/90 leading-relaxed">
              {t(
                "hm.wz.done.docsIntro",
                "We have sent your official travel documents separately to your email address:",
              )}
            </p>
            <div className="grid sm:grid-cols-2 gap-3 pt-1">
              <div className="p-3 bg-white border border-[#185983]/30 rounded">
                <div className="font-bold text-xs uppercase text-[#185983] flex items-center gap-1.5 mb-1">
                  <Plane className="w-3.5 h-3.5" />
                  {t("hm.wz.done.flightDoc", "1. Flight Itinerary")}
                </div>
                <p className="text-[11px] text-[var(--ink)]/70 leading-normal">
                  {t(
                    "hm.wz.done.flightDocBody",
                    "Every flight leg, baggage rules and your fare breakdown. The airline confirms the booking reference (PNR) and issues e-tickets separately; seats are assigned at check-in.",
                  )}
                </p>
              </div>
              <div className="p-3 bg-white border border-[#047857]/30 rounded">
                <div className="font-bold text-xs uppercase text-[#047857] flex items-center gap-1.5 mb-1">
                  <FileText className="w-3.5 h-3.5" />
                  {t("hm.wz.done.tripDoc", "2. Tour Voucher & Itinerary")}
                </div>
                <p className="text-[11px] text-[var(--ink)]/70 leading-normal">
                  {t(
                    "hm.wz.done.tripDocBody",
                    "Day-by-day architectural program, hotel room vouchers, and payment schedule.",
                  )}
                </p>
              </div>
            </div>

            {/* Quick Interactive Modal Buttons */}
            <div className="flex flex-wrap gap-3 pt-3 border-t border-[#185983]/20">
              {selectedFlight && (
                <button
                  type="button"
                  onClick={() => setShowFlightTicketModal(true)}
                  className="px-4 py-2.5 bg-[#185983] text-white font-bold uppercase text-xs tracking-wider border-2 border-[var(--ink)] shadow-[3px_3px_0_0_var(--ink)] hover:bg-[#0f3c59] cursor-pointer flex items-center gap-2"
                >
                  <Plane className="w-4 h-4" />
                  {t("hm.wz.done.viewFlight", "View & Print Flight Itinerary")}
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowTripTicketModal(true)}
                className="px-4 py-2.5 bg-[#047857] text-white font-bold uppercase text-xs tracking-wider border-2 border-[var(--ink)] shadow-[3px_3px_0_0_var(--ink)] hover:bg-[#065f46] cursor-pointer flex items-center gap-2"
              >
                <FileText className="w-4 h-4" />
                {t("hm.wz.done.viewTrip", "View & Print Trip Voucher")}
              </button>
            </div>
          </div>

          <div className="border-2 border-[var(--ink)] shadow-[6px_6px_0_0_var(--ink)] p-6 md:p-8 bg-[var(--paper)] space-y-6">
            {/* Header: destination + trip title */}
            <div className="border-b-2 border-[var(--ink)] pb-4">
              <div className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--ink)]/60 mb-1">
                {trip.destination
                  ? `${trip.destination}${trip.country ? ` · ${trip.country}` : ""}`
                  : SUMMARY_COPY.title}
              </div>
              <div className="text-2xl font-bold uppercase leading-tight">{trip.title}</div>
            </div>

            {/* Structured details cards */}
            <div className="space-y-3">
              {/* Dates & Duration */}
              <div className="border border-[var(--ink)]/20 p-4 bg-white/50">
                <div className="text-xs font-bold uppercase tracking-[0.1em] text-[var(--ink)]/70 mb-2 flex items-center justify-between">
                  <span>{SUMMARY_COPY.datesAndDuration}</span>
                  {totalNights > 0 && (
                    <span className="text-[var(--ink)] font-bold">
                      {SUMMARY_COPY.nights(totalNights)}
                    </span>
                  )}
                </div>
                {startDate ? (
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-[var(--ink)]/70">{SUMMARY_COPY.start}:</span>
                      <span className="font-medium">{formatDateDMY(startDate)}</span>
                    </div>
                    {standardReturnDate && (
                      <div className="flex justify-between">
                        <span className="text-[var(--ink)]/70">{SUMMARY_COPY.returnDate}:</span>
                        <span className="font-medium">{formatDateDMY(standardReturnDate)}</span>
                      </div>
                    )}
                    {durationAdjust !== 0 && (
                      <div className="text-[var(--ink)]/70 text-xs">
                        {SUMMARY_COPY.flexAdjust(durationAdjust)}
                      </div>
                    )}
                    {wantsPreNight && (
                      <div className="text-[var(--ink)]/70 text-xs">
                        {SUMMARY_COPY.preNight(formatDateDMY(preNightDate))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-sm text-[var(--ink)]/50 italic">
                    {SUMMARY_COPY.noDatePicked}
                  </div>
                )}
              </div>

              {/* Package & Travellers & Rooms */}
              <div className="border border-[var(--ink)]/20 p-4 bg-white/50">
                <div className="text-xs font-bold uppercase tracking-[0.1em] text-[var(--ink)]/70 mb-2 flex items-center justify-between">
                  <span>
                    {t("hm.wz.sum.packageHeading", "Package & Travellers & Rooms")}
                  </span>
                  <span className="text-[var(--ink)] font-bold">
                    {SUMMARY_COPY.peopleCount(numPax)}
                  </span>
                </div>
                <div className="text-sm space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[var(--ink)]/70">{SUMMARY_COPY.package}:</span>
                    <span className="font-medium">{selectedPackage?.name || "—"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--ink)]/70">{t("hm.wz.rooms", "Rooms:")}</span>
                    <span className="font-medium">{formatRoomSummary(rooms)}</span>
                  </div>
                  {leadName && (
                    <div className="flex justify-between">
                      <span className="text-[var(--ink)]/70">{t("hm.wz.lead", "Lead:")}</span>
                      <span className="font-medium">{leadName}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Hotels */}
              {trip.city_nights && trip.city_nights.length > 0 && (
                <div className="border border-[var(--ink)]/20 p-4 bg-white/50">
                  <div className="text-xs font-bold uppercase tracking-[0.1em] text-[var(--ink)]/70 mb-2">
                    {SUMMARY_COPY.hotels}
                  </div>
                  <div className="space-y-2 text-sm">
                    {trip.city_nights.map((c) => {
                      const rooms = getCityRooms(c.city);
                      const cDays = cityDaysMap[c.city] || [];
                      const selfDaysInCity = cDays.filter((d) => !!selfBookedDays[d.dayNumber]);
                      const allSelfInCity =
                        cDays.length > 0 && selfDaysInCity.length === cDays.length;
                      const total = allSelfInCity ? 0 : getCityTotalHotelPrice(c.city);

                      return (
                        <div
                          key={c.city}
                          className="border-b border-[var(--ink)]/10 pb-1.5 last:border-b-0 last:pb-0"
                        >
                          <div className="flex justify-between items-start gap-2 font-semibold">
                            <span className="text-[var(--ink)]">{c.city}:</span>
                            <span className="font-bold text-xs">
                              {allSelfInCity
                                ? t("hm.wz.selfLodging", "Self-Arranged Lodging")
                                : rooms.length > 0
                                  ? money(total, trip.currency)
                                  : "—"}
                            </span>
                          </div>
                          {allSelfInCity ? (
                            <span className="text-[11px] text-[#047857] font-semibold block mt-0.5">
                              <Check className="inline w-3 h-3 align-[-1px] mr-1" strokeWidth={3} aria-hidden="true" />
                              {t("hm.wz.selfAllDays", "Self-arranged accommodation (All days)")}
                            </span>
                          ) : selfDaysInCity.length > 0 ? (
                            <span className="text-[11px] text-[#047857] font-semibold block mt-0.5">
                              {t("hm.wz.selfSome", "Self-arranged:")}{" "}
                              {selfDaysInCity.map((d) => tf("trip.day", { n: d.dayNumber })).join(", ")}
                            </span>
                          ) : null}
                          {selfDaysInCity.length > 0 && (
                            <div className="p-2.5 bg-[#ecfdf5] border border-[#047857]/40 space-y-1">
                              <div className="flex items-center gap-1.5 text-xs font-bold text-[#047857] uppercase tracking-wider">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                {t("hm.wz.bookYourHotelSelf", "Book Your Hotel (Self-Arranged Lodging)")}
                              </div>
                              <p className="text-[11px] text-[var(--ink)]/80">
                                {allSelfInCity
                                  ? t(
                                      "hm.wz.selfCityAll",
                                      "All days in this city will be arranged independently by the traveler.",
                                    )
                                  : t(
                                      "hm.wz.selfCityDays",
                                      "Customer will arrange own accommodation on: ",
                                    ) +
                                    selfDaysInCity
                                      .map(
                                        (d) =>
                                          `${tf("trip.day", { n: d.dayNumber })}${d.dateStr ? ` (${d.dateStr})` : ""}`,
                                      )
                                      .join(", ")}
                              </p>
                            </div>
                          )}

                          {rooms.length > 0 ? (
                            <div className="space-y-0.5 mt-1">
                              {rooms.map((r, ri) => (
                                <div
                                  key={ri}
                                  className="text-xs text-[var(--ink)]/70 flex justify-between"
                                >
                                  <span>
                                    {r.quantity}× {r.hotel.name} ·{" "}
                                    {FORMULA_COPY.bedType(r.hotel.bed_type)}
                                  </span>
                                  <span>{tf("hm.wz.bedsShort", { n: r.capacity * r.quantity })}</span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-[var(--ink)]/50 italic">
                              {t("hm.wz.selectionPending", "Selection pending")}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Add-ons & Options */}
              {((trip.addons && trip.addons.some((a) => (addonQty[a.id] ?? 0) > 0)) ||
                (co2Enabled && co2Amount > 0)) && (
                <div className="border border-[var(--ink)]/20 p-4 bg-white/50">
                  <div className="text-xs font-bold uppercase tracking-[0.1em] text-[var(--ink)]/70 mb-2">
                    {SUMMARY_COPY.addons}
                  </div>
                  <div className="space-y-1 text-sm">
                    {trip.addons
                      .filter((a) => (addonQty[a.id] ?? 0) > 0)
                      .map((a) => (
                        <div key={a.id} className="flex justify-between gap-2">
                          <span className="line-clamp-1">{(a as any).name || a.title}</span>
                          <span className="font-medium shrink-0">×{addonQty[a.id]}</span>
                        </div>
                      ))}
                    {co2Enabled && co2Amount > 0 && (
                      <div className="flex justify-between gap-2 text-[var(--ink)]">
                        <span className="line-clamp-1">{ADDONS_COPY.co2Title}</span>
                        <span className="font-medium shrink-0">
                          {money(co2Amount, result.currency || trip.currency)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Flights */}
              <div className="border border-[var(--ink)]/20 p-4 bg-white/50">
                <div className="text-xs font-bold uppercase tracking-[0.1em] text-[var(--ink)]/70 mb-2">
                  {SUMMARY_COPY.flights}
                </div>
                <div className="text-sm space-y-1">
                  {flightMode === "own" && (
                    <div className="text-[var(--ink)]/80">{SUMMARY_COPY.ownFlights}</div>
                  )}
                  {flightMode === "recommended" && (
                    <>
                      <div className="font-medium text-[var(--ink)]">
                        {selectedFlight
                          ? `${selectedFlight.airline} (${flightRoute(selectedFlight)})`
                          : SUMMARY_COPY.recFlight}
                      </div>
                      <div className="text-[var(--ink)]/70 flex justify-between">
                        <span>{SUMMARY_COPY.depart}:</span>
                        <span>{formatDateDMY(flightDepart || startDate) || "—"}</span>
                      </div>
                      {!flightOneWay && (
                        <div className="text-[var(--ink)]/70 flex justify-between">
                          <span>{SUMMARY_COPY.return}:</span>
                          <span>{formatDateDMY(flightReturn || standardReturnDate) || "—"}</span>
                        </div>
                      )}
                    </>
                  )}
                  {flightMode === "arrange" && (
                    <>
                      <div className="font-medium text-[var(--ink)]">
                        {SUMMARY_COPY.arrangeFlight}
                      </div>
                      <div className="text-[var(--ink)]/70 flex justify-between">
                        <span>{SUMMARY_COPY.depart}:</span>
                        <span>{formatDateDMY(flightDepart || startDate) || "—"}</span>
                      </div>
                      {!flightOneWay && (
                        <div className="text-[var(--ink)]/70 flex justify-between">
                          <span>{SUMMARY_COPY.return}:</span>
                          <span>{formatDateDMY(flightReturn || standardReturnDate) || "—"}</span>
                        </div>
                      )}
                      {flightNotes && (
                        <div className="text-[var(--ink)]/60 italic text-xs line-clamp-2 mt-1">
                          "{flightNotes}"
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Price Breakdown */}
            <div className="border-t-2 border-[var(--ink)] pt-4">
              <div className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--ink)]/70 mb-3">
                {SUMMARY_COPY.priceBreakdown}
              </div>
              {breakdown &&
                (() => {
                  const ccy = breakdown.currency || result.currency;
                  const subtotal =
                    Math.round(
                      ((breakdown.land || 0) +
                        (breakdown.duration_adjust || 0) +
                        (breakdown.hotels || 0) +
                        (breakdown.flights || 0) +
                        (breakdown.flight_fees || 0) +
                        (breakdown.addons || 0) +
                        (breakdown.co2_offset || 0) +
                        (breakdown.pre_night || 0)) *
                        100,
                    ) / 100;
                  const discount = breakdown.discount || 0;
                  const cardFee = breakdown.card_fee || 0;
                  const cardFeePct = breakdown.card_fee_percent ?? 2.5;

                  return (
                    <div className="space-y-1 mb-4 text-sm">
                      {(
                        [
                          [
                            selectedPackage
                              ? tf("hm.wz.landNamed", { name: selectedPackage.name })
                              : t("hm.wz.land", "Land"),
                            breakdown.land,
                            "land",
                          ],
                          [t("hm.wz.durationChange", "Duration change"), breakdown.duration_adjust, "duration_adjust"],
                          [SUMMARY_COPY.hotels, breakdown.hotels, "hotels"],
                          [SUMMARY_COPY.flights, breakdown.flights, "flights"],
                          [FORMULA_COPY.flightServiceFee, breakdown.flight_fees, "flight_fees"],
                          [STEP_LABELS[3], breakdown.addons, "addons"],
                          [ADDONS_COPY.co2Title, breakdown.co2_offset ?? 0, "co2_offset"],
                          [t("hm.wz.extraNight", "Extra night"), breakdown.pre_night, "pre_night"],
                        ] as const
                      )
                        .filter(([, v, key]) =>
                          ["duration_adjust", "flight_fees", "co2_offset"].includes(key)
                            ? Number(v || 0) !== 0
                            : true,
                        )
                        .map(([k, v, key]) => (
                          <div key={k} className="py-0.5">
                            <div className="flex justify-between">
                              <span className="text-[var(--ink)]/70">{k}</span>
                              <span>{money(v, ccy)}</span>
                            </div>
                            {breakdownFormulas[key]?.map((line) => (
                              <div key={line} className="text-xs text-[var(--ink)]/55 tabular-nums">
                                {line}
                              </div>
                            ))}
                          </div>
                        ))}

                      {/* Subtotal */}
                      <div className="flex justify-between font-bold border-t border-[var(--ink)]/20 pt-1 mt-1 text-[var(--ink)]">
                        <span>{SUMMARY_COPY.subtotal ?? "Subtotal"}</span>
                        <span>{money(subtotal, ccy)}</span>
                      </div>

                      {/* Discount */}
                      {discount > 0 && (
                        <div className="flex justify-between text-[#047857] font-semibold py-0.5">
                          <span>{SUMMARY_COPY.discount ?? "Discount"}</span>
                          <span>-{money(discount, ccy)}</span>
                        </div>
                      )}

                      {/* Card Fee */}
                      {cardFee > 0 && (
                        <div className="flex justify-between text-[var(--ink)]/80 py-0.5">
                          <span>{FORMULA_COPY.cardFee(cardFeePct)}</span>
                          <span>+{money(cardFee, ccy)}</span>
                        </div>
                      )}
                    </div>
                  );
                })()}
              <div className="flex justify-between font-bold border-t-2 border-[var(--ink)] pt-3 text-lg">
                <span>{SUMMARY_COPY.grandTotal}</span>
                <span>{money(result.grand_total, result.currency)}</span>
              </div>
              <div className="flex justify-between text-[var(--coral)] font-bold mt-1 text-base">
                <span>{SUMMARY_COPY.paidNow}</span>
                <span>{money(paidNow, result.currency)}</span>
              </div>
              <div className="flex justify-between text-[var(--ink)]/70 text-base mt-1">
                <span>{SUMMARY_COPY.balanceToPay}</span>
                <span>{money(result.pending_balance, result.currency)}</span>
              </div>
            </div>

            {/* Payment Schedule */}
            {scheduleItems.length > 0 && (
              <div className="border-t-2 border-[var(--ink)] pt-4">
                <div className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--ink)]/70 mb-3">
                  {SUMMARY_COPY.schedule}
                </div>
                <div className="space-y-2">
                  {scheduleItems.map((s, i) => (
                    <div
                      key={s.id ?? i}
                      className="flex justify-between items-center border-t border-[var(--ink)]/15 pt-2 text-sm"
                    >
                      <div>
                        <span className="font-medium">{s.name}</span>
                        <span className="text-[var(--ink)]/60 text-xs">
                          {s.due_date ? ` · ${formatDateDMY(s.due_date)}` : ""}
                          {s.status ? ` · ${scheduleStatus(s.status).toUpperCase()}` : ""}
                        </span>
                      </div>
                      <span className="font-bold">
                        {money(s.amount, s.currency || result.currency)}
                      </span>
                    </div>
                  ))}

                  {/* Bank Wire Instructions Card on Confirmation — details only from
                      Admin → Payments → Payment methods, never a hardcoded account. */}
                  {wireAvailable && (paymentMethod === "bank" || (result.pending_balance || 0) > 0) && (
                    <div className="border-t-2 border-[var(--ink)] pt-5 space-y-3">
                      <div className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--coral)] flex items-center justify-between">
                        <span>{PAYMENT_COPY.wireInstructionsTitle}</span>
                        {paymentSettings?.bank_details_configured && (
                          <span className="text-[10px] bg-[var(--paleblue)] text-[var(--ink)] px-2 py-0.5 border border-[var(--ink)]/20 font-bold">
                            {PAYMENT_COPY.officialAccount}
                          </span>
                        )}
                      </div>
                      <div className="p-4 bg-white border border-[var(--ink)]/20 text-xs space-y-2">
                        {paymentSettings?.bank_details_configured ? (
                          <BankDetailsGrid settings={paymentSettings} />
                        ) : (
                          <p className="font-bold">{PAYMENT_COPY.bankDetailsByEmail}</p>
                        )}
                        <p className="text-[11px] text-[var(--ink)]/80 font-bold">
                          {PAYMENT_COPY.wireReferenceNotice(result.reference || result.id)}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="text-center mt-10">
            <button
              type="button"
              className="border-2 border-[var(--ink)] px-8 py-4 text-base uppercase font-bold tracking-[0.16em] shadow-[4px_4px_0_0_var(--ink)] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0_0_var(--ink)] transition-all bg-[var(--paper)] cursor-pointer"
              onClick={() => navigate({ to: "/make-your-own-trip" })}
            >
              {SUMMARY_COPY.backToTrips}
            </button>
          </div>

          {/* Interactive Printable Modals */}
          <FlightTicketModal
            isOpen={showFlightTicketModal}
            onClose={() => setShowFlightTicketModal(false)}
            trip={trip}
            result={result}
            selectedFlight={selectedFlight}
            quote={quote}
            travellers={travellers}
            numPax={numPax}
            startDate={startDate}
            standardReturnDate={standardReturnDate}
            currency={trip.currency}
            lang={getSiteLang()}
          />
          <TripTicketModal
            isOpen={showTripTicketModal}
            onClose={() => setShowTripTicketModal(false)}
            trip={trip}
            result={result}
            quote={quote}
            travellers={travellers}
            numPax={numPax}
            startDate={startDate}
            standardReturnDate={standardReturnDate}
            rooms={rooms}
            selectedHotels={selectedHotels}
            selfBookedDays={selfBookedDays}
            addonQty={addonQty}
            paymentMethod={paymentMethod}
            currency={trip.currency}
            lang={getSiteLang()}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="w-full" ref={wizardTopRef} data-mot-wizard>
      <div className="w-full max-w-screen-2xl mx-auto px-5 md:px-10 lg:px-14 py-10 md:py-14 flex flex-col lg:flex-row gap-10 lg:gap-14 font-mono">
        {/* main column — min-w-0 so the calendar can shrink instead of pushing
            the summary panel below it */}
        <div className="min-w-0 lg:flex-1">
          <h1
            ref={stepHeadingRef}
            tabIndex={-1}
            className="text-3xl md:text-4xl font-bold uppercase mb-8 outline-none"
          >
            {t("hm.wz.heading", "Build your trip")}
          </h1>

          {/* stepper — completed steps can be reopened (the step change scrolls to the top) */}
          <ol className="flex flex-wrap gap-2.5 mb-10 text-sm md:text-base uppercase font-bold">
            {STEPS.map((s, i) => (
              <li
                key={s}
                aria-current={i === step ? "step" : undefined}
                className={`border-2 ${
                  i === step
                    ? "px-4 py-2.5 bg-[var(--coral)] text-white border-[var(--ink)] shadow-[3px_3px_0_0_var(--ink)]"
                    : i < step
                      ? "bg-[var(--paleblue)] border-[var(--ink)]"
                      : "px-4 py-2.5 border-[var(--ink)]/30 text-[var(--ink)]/40"
                }`}
              >
                {i < step ? (
                  <button
                    type="button"
                    onClick={() => setStep(i)}
                    className="px-4 py-2.5 uppercase font-bold cursor-pointer hover:underline underline-offset-4"
                  >
                    {i + 1}. {STEP_LABELS[i]}
                  </button>
                ) : (
                  <>
                    {i + 1}. {STEP_LABELS[i]}
                  </>
                )}
              </li>
            ))}
          </ol>

          {step === 0 && (
            <div className="space-y-6">
              {packages.length > 0 && (
                <div className="border-2 border-[var(--ink)] p-5 shadow-[4px_4px_0_0_var(--ink)]">
                  <label className="block text-base font-bold uppercase mb-3">
                    {t("hm.wz.choosePackage", "Choose a package")}
                  </label>
                  <div className="space-y-3">
                    {packages.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPackageId(p.id)}
                        className={`w-full text-left border-2 p-4 ${
                          packageId === p.id
                            ? "border-[var(--coral)] bg-[var(--paleblue)] shadow-[2px_2px_0_0_var(--ink)]"
                            : "border-[var(--ink)]/40"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-base font-bold uppercase">{p.name}</span>
                          <span className="text-base font-bold text-[var(--coral)]">
                            {money(p.price, p.currency ?? trip.currency)} {t("hm.wz.pp", "pp")}
                          </span>
                        </div>
                        {p.description && (
                          <div className="text-sm text-[var(--ink)]/60 mt-1">{p.description}</div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <MotCalendarPicker
                availableDates={availableDates}
                selectedDate={startDate}
                onSelectDate={setStartDate}
                startingPrice={Math.round(selectedPackage?.price ?? trip.starting_price)}
              />
              {attempted[0] && groupErrors.date && (
                <FieldError id="date" message={groupErrors.date} />
              )}
              {flexNights > 0 && (
                <div className="border-2 border-[var(--ink)] p-5 shadow-[4px_4px_0_0_var(--ink)]">
                  <label className="block text-base font-bold uppercase mb-2">
                    {t("hm.wz.flexTitle", "Extend or reduce the trip")}
                  </label>
                  <p className="text-sm text-[var(--ink)]/60 mb-3">
                    {tf(flexNights > 1 ? "hm.wz.flexUpToMany" : "hm.wz.flexUpToOne", {
                      n: flexNights,
                    })}
                    {perNightRate > 0
                      ? tf("hm.wz.flexRate", { price: money(perNightRate, trip.currency) })
                      : ""}
                    .
                  </p>
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => setDurationAdjust((v) => Math.max(-flexNights, v - 1))}
                      disabled={durationAdjust <= -flexNights}
                      className="w-11 h-11 border-2 border-[var(--ink)] text-xl font-bold disabled:opacity-30"
                    >
                      −
                    </button>
                    <span className="text-base font-bold uppercase min-w-[9rem] text-center">
                      {durationAdjust === 0
                        ? t("hm.wz.standardLength", "Standard length")
                        : `${durationAdjust > 0 ? "+" : ""}${durationAdjust} ${unitWord(
                            Math.abs(durationAdjust),
                            "night",
                          )}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDurationAdjust((v) => Math.min(flexNights, v + 1))}
                      disabled={durationAdjust >= flexNights}
                      className="w-11 h-11 border-2 border-[var(--ink)] text-xl font-bold disabled:opacity-30"
                    >
                      +
                    </button>
                  </div>
                </div>
              )}
              <div className="border-2 border-[var(--ink)] p-5 shadow-[4px_4px_0_0_var(--ink)] space-y-5">
                <div>
                  <label className="block text-base font-bold uppercase mb-2">
                    {tf("hm.wz.travellersRange", { min: trip.min_pax, max: trip.max_pax })}
                  </label>
                  <input
                    type="number"
                    min={trip.min_pax}
                    max={trip.max_pax}
                    value={paxDraft}
                    onChange={(e) => {
                      const v = e.target.value;
                      setPaxDraft(v);
                      const n = Number(v);
                      if (
                        v !== "" &&
                        Number.isInteger(n) &&
                        n >= trip.min_pax &&
                        n <= trip.max_pax
                      ) {
                        setNumPax(n);
                      }
                    }}
                    onBlur={() => {
                      // Out-of-range or empty text snaps back to a valid group size when the box is left.
                      const n = Number(paxDraft);
                      const fixed = Math.max(
                        trip.min_pax,
                        Math.min(trip.max_pax, paxDraft !== "" && Number.isInteger(n) ? n : numPax),
                      );
                      setNumPax(fixed);
                      setPaxDraft(String(fixed));
                    }}
                    aria-invalid={attempted[0] && groupErrors.pax ? true : undefined}
                    className={FIELD + " w-28"}
                  />
                  {attempted[0] && groupErrors.pax && (
                    <FieldError id="pax" message={groupErrors.pax} />
                  )}
                </div>
                <div>
                  <label className="block text-base font-bold uppercase mb-2">
                    {t("hm.wz.roomTypes", "Room types")}
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {(["single", "double", "twin"] as const).map((rt) => (
                      <label key={rt} className="text-xs uppercase font-bold text-[var(--ink)]/70">
                        {t(`hm.wz.rt.${rt}`, rt)}{" "}
                        <span className="font-normal normal-case">
                          {tf("hm.wz.sleeps", { n: rt === "single" ? 1 : 2 })}
                        </span>
                        <input
                          type="number"
                          min={0}
                          value={rooms[rt]}
                          onChange={(e) =>
                            setRooms((p) => ({
                              ...p,
                              [rt]: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          aria-invalid={groupErrors.rooms ? true : undefined}
                          aria-describedby="rooms-status"
                          className={(groupErrors.rooms ? FIELD_ERROR : FIELD) + " w-full mt-1"}
                        />
                      </label>
                    ))}
                  </div>
                  {groupErrors.rooms ? (
                    <FieldError id="rooms" message={groupErrors.rooms} statusId="rooms-status" />
                  ) : (
                    <p id="rooms-status" className="mt-2 text-sm text-[var(--ink)]/60">
                      {tf(numPax === 1 ? "hm.wz.roomsSleepOne" : "hm.wz.roomsSleepMany", {
                        beds: bedsFor(rooms),
                        n: numPax,
                      })}
                    </p>
                  )}
                </div>
                <label className="flex items-center gap-3 text-base font-bold uppercase">
                  <input
                    type="checkbox"
                    className="w-5 h-5"
                    checked={wantsPreNight}
                    onChange={(e) => setWantsPreNight(e.target.checked)}
                  />
                  {t("hm.wz.preNightLabel", "Extra night before the trip")}
                  {trip.pre_night_price_per_person
                    ? tf("hm.wz.preNightPrice", {
                        price: money(trip.pre_night_price_per_person, trip.currency),
                      })
                    : ""}
                </label>
                {wantsPreNight && (
                  <div>
                    <label
                      htmlFor="pre-night-date"
                      className="block text-xs font-bold uppercase mb-1 text-[var(--ink)]/70"
                    >
                      {t("hm.wz.preNightDate", "Extra night date (DD/MM/YYYY)")}
                    </label>
                    <DateInputDMY
                      id="pre-night-date"
                      value={preNightDate}
                      min={todayISO()}
                      onChange={setPreNightDate}
                      className="w-full sm:w-64"
                      inputClassName={FIELD}
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              {activeTravellers.map((trav, i) => {
                const err = (f: string) =>
                  attempted[1] || touched[`t${i}.${f}`] ? travellerErrors[`t${i}.${f}`] : undefined;
                const field = (
                  f: keyof Traveller,
                  label: string,
                  extra: Partial<Parameters<typeof TravellerField>[0]> = {},
                ) => (
                  <TravellerField
                    id={`t${i}-${f}`}
                    label={label}
                    value={trav[f] ?? ""}
                    error={err(f)}
                    onChange={(v) => updTrav(i, { [f]: v })}
                    onBlur={() => setTouched((p) => ({ ...p, [`t${i}.${f}`]: true }))}
                    {...extra}
                  />
                );
                return (
                  <div
                    key={i}
                    className="border-2 border-[var(--ink)] p-5 shadow-[4px_4px_0_0_var(--ink)] grid sm:grid-cols-2 gap-3"
                  >
                    <div className="sm:col-span-2 text-base font-bold uppercase tracking-[0.12em]">
                      {i === 0
                        ? t("hm.wz.trav.lead", "Traveller 1 — Lead traveller / buyer")
                        : tf("hm.wz.trav.n", { n: i + 1 })}
                    </div>
                    {field("first_name", t("hm.wz.trav.firstName", "First name"), {
                      required: true,
                      maxLength: MAX_NAME,
                      autoComplete: i === 0 ? "given-name" : "off",
                    })}
                    {field("last_name", t("hm.wz.trav.lastName", "Last name"), {
                      required: true,
                      maxLength: MAX_NAME,
                      autoComplete: i === 0 ? "family-name" : "off",
                    })}
                    {field(
                      "email",
                      i === 0
                        ? t("hm.wz.trav.email", "Email")
                        : t("hm.wz.trav.emailOptional", "Email (optional)"),
                      {
                      required: i === 0,
                      type: "email",
                      maxLength: FIELD_MAX.email,
                      autoComplete: i === 0 ? "email" : "off",
                      },
                    )}
                    {i === 0 &&
                      field("phone", t("hm.wz.trav.phoneOptional", "Phone (optional)"), {
                        type: "tel",
                        maxLength: MAX_PHONE,
                        autoComplete: "tel",
                      })}
                    {field("passport_number", t("hm.wz.trav.passport", "Passport / DNI"), {
                      required: true,
                      maxLength: MAX_PASSPORT,
                      autoComplete: "off",
                    })}
                    {/* Form fields 01/12: date of birth + nationality for every traveller */}
                    <div>
                      <label
                        htmlFor={`t${i}-date_of_birth`}
                        className="block mb-1 text-xs font-bold uppercase tracking-[0.1em] text-[var(--ink)]/70"
                      >
                        {t("hm.wz.trav.dob", "Date of birth (DD/MM/YYYY)")}
                      </label>
                      <DateInputDMY
                        id={`t${i}-date_of_birth`}
                        value={trav.date_of_birth ?? ""}
                        max={todayISO()}
                        invalid={!!err("date_of_birth")}
                        onChange={(v) => {
                          updTrav(i, { date_of_birth: v });
                          setTouched((p) => ({ ...p, [`t${i}.date_of_birth`]: true }));
                        }}
                        className="w-full"
                        inputClassName={(err("date_of_birth") ? FIELD_ERROR : FIELD) + " w-full"}
                      />
                      {err("date_of_birth") && (
                        <FieldError id={`t${i}-date_of_birth`} message={err("date_of_birth")!} />
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor={`t${i}-nationality`}
                        className="block mb-1 text-xs font-bold uppercase tracking-[0.1em] text-[var(--ink)]/70"
                      >
                        {t("hm.wz.trav.nationality", "Nationality")}
                      </label>
                      <CountryField
                        id={`t${i}-nationality`}
                        value={trav.nationality ?? ""}
                        onChange={(v) => updTrav(i, { nationality: v })}
                        lang={getSiteLang()}
                        className={FIELD + " w-full cursor-pointer"}
                      />
                    </div>
                    {i === 0 && (
                      <>
                        <div className="sm:col-span-2 pt-2 text-xs font-bold uppercase tracking-[0.12em] text-[var(--ink)]/80">
                          {t("hm.wz.trav.address", "Home address (used for the invoice)")}
                        </div>
                        {field("address_street", t("hm.wz.trav.street", "Street"), {
                          maxLength: PASSENGER_ADDRESS_MAX.address_street,
                          required: true,
                          autoComplete: "address-line1",
                        })}
                        {field("address_number", t("hm.wz.trav.number", "Number"), {
                          maxLength: PASSENGER_ADDRESS_MAX.address_number,
                          autoComplete: "address-line2",
                        })}
                        {field("address_floor", t("hm.wz.trav.floor", "Floor / door (optional)"), {
                          maxLength: PASSENGER_ADDRESS_MAX.address_floor,
                          autoComplete: "address-line3",
                        })}
                        {field("postal_code", t("hm.wz.trav.postalCode", "Postal code"), {
                          maxLength: PASSENGER_ADDRESS_MAX.postal_code,
                          required: true,
                          autoComplete: "postal-code",
                        })}
                        {field("city", t("hm.wz.trav.city", "City"), {
                          maxLength: PASSENGER_ADDRESS_MAX.city,
                          required: true,
                          autoComplete: "address-level2",
                        })}
                        {field("province", t("hm.wz.trav.province", "Province / state (optional)"), {
                          maxLength: PASSENGER_ADDRESS_MAX.province,
                          autoComplete: "address-level1",
                        })}
                        <div className="sm:col-span-2">
                          <label
                            htmlFor="t0-country"
                            className="block mb-1 text-xs font-bold uppercase tracking-[0.1em] text-[var(--ink)]/70"
                          >
                            {t("hm.wz.trav.country", "Country *")}
                          </label>
                          <CountryField
                            id="t0-country"
                            value={trav.country ?? ""}
                            onChange={(v) => {
                              updTrav(0, { country: v });
                              setTouched((p) => ({ ...p, "t0.country": true }));
                            }}
                            lang={getSiteLang()}
                            className={(err("country") ? FIELD_ERROR : FIELD) + " w-full cursor-pointer"}
                          />
                          {err("country") && <FieldError id="t0-country" message={err("country")!} />}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              {/* Hotel Step Hero */}
              <div className="border-2 border-[var(--ink)] bg-[var(--paleblue)] p-5 shadow-[4px_4px_0_0_var(--ink)]">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[var(--ink)] text-white text-[10px] font-bold uppercase tracking-[0.14em] mb-2">
                  <Building2 className="w-3.5 h-3.5 text-[#34d399]" />
                  {t("hm.wz.h.step", "Step 3 of 6 — Hotel & Room Selection")}
                </div>
                <h3 className="text-2xl font-bold uppercase tracking-wide text-[var(--ink)]">
                  {t("hm.wz.h.title", "Select Hotel Accommodations")}
                </h3>
                <p className="text-sm text-[var(--ink)]/75 mt-1 max-w-2xl">
                  {t(
                    "hm.wz.h.intro",
                    "Choose room configurations for each city stay. Ensure selected rooms accommodate all travelers in your party.",
                  )}
                </p>
                <div className="mt-3 flex items-center gap-2 text-xs font-bold text-[var(--ink)]">
                  <span className="px-2.5 py-1 bg-white border border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)]">
                    {tf(numPax > 1 ? "hm.wz.h.toAccommodateMany" : "hm.wz.h.toAccommodateOne", {
                      n: numPax,
                    })}
                  </span>
                </div>
              </div>

              {trip.city_nights.map((c) => {
                const cityRooms = getCityRooms(c.city);
                const accommodated = getCityAccommodatedBeds(c.city);
                const cDays = cityDaysMap[c.city] || [];
                const allDaysSelfBooked =
                  cDays.length > 0 && cDays.every((d) => !!selfBookedDays[d.dayNumber]);
                const selfDaysInCity = cDays.filter((d) => !!selfBookedDays[d.dayNumber]);
                const isShort = !allDaysSelfBooked && accommodated < numPax;
                const cityTotal = allDaysSelfBooked ? 0 : getCityTotalHotelPrice(c.city);
                const nights = nightsByCity[c.city] ?? 1;

                return (
                  <div
                    key={c.city}
                    className="border-2 border-[var(--ink)] bg-white p-5 shadow-[4px_4px_0_0_var(--ink)] space-y-4"
                  >
                    {/* City Header */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[var(--ink)]/10 pb-3">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-5 h-5 text-[var(--coral)] shrink-0" aria-hidden />
                        <div>
                          <h3 className="text-lg font-bold uppercase tracking-wider text-[var(--ink)]">
                            {c.city}
                          </h3>
                          <span className="text-xs text-[var(--ink)]/60 font-semibold">
                            {tf(nights > 1 ? "hm.wz.h.stayMany" : "hm.wz.h.stayOne", { n: nights })}{" "}
                            ·{" "}
                            {cDays[0]?.dateStr || formatDateDMY(startDate)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => loadHotels(c.city)}
                          className="border-2 border-[var(--ink)] px-3.5 py-1.5 text-xs uppercase font-bold bg-[var(--paper)] hover:bg-[var(--paleblue)] shadow-[2px_2px_0_0_var(--ink)] transition-all cursor-pointer"
                          disabled={hotelLoading === c.city}
                        >
                          {hotelLoading === c.city
                            ? t("hm.wz.h.searching", "Searching hotels…")
                            : hotelResults[c.city]
                              ? t("hm.wz.h.refresh", "Refresh options")
                              : t("hm.wz.h.find", "Find hotels")}
                        </button>
                      </div>
                    </div>

                    {/* Daily Accommodation Choice per Travel Day */}
                    <div className="border border-[var(--ink)]/20 bg-[var(--paper)]/50 p-3.5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs font-bold uppercase tracking-wider text-[var(--ink)] flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[var(--coral)]" />
                          {tf("hm.wz.h.dailyPref", { city: c.city })}
                        </div>
                        <span className="text-[11px] text-[var(--ink)]/60 font-medium">
                          {t(
                            "hm.wz.h.dailyHint",
                            'Select "Book Your Hotel" to arrange your own accommodation independently for any travel day',
                          )}
                        </span>
                      </div>

                      <div className="grid gap-2">
                        {cDays.map((d) => {
                          const isSelf = !!selfBookedDays[d.dayNumber];
                          return (
                            <div
                              key={d.dayNumber}
                              className={`p-2.5 border-2 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                                isSelf
                                  ? "border-[#047857] bg-[#ecfdf5] shadow-[2px_2px_0_0_#047857]"
                                  : "border-[var(--ink)]/25 bg-white"
                              }`}
                            >
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono font-bold text-[11px] uppercase px-2 py-0.5 bg-[var(--ink)] text-white">
                                  {tf("trip.day", { n: d.dayNumber })}
                                </span>
                                {d.dateStr && (
                                  <span className="text-xs font-bold text-[var(--ink)]">
                                    {d.dateStr}
                                  </span>
                                )}
                                <span className="text-[11px] text-[var(--ink)]/70">
                                  {isSelf
                                    ? t("hm.wz.h.dayCustomer", "— Customer will arrange own accommodation")
                                    : t("hm.wz.h.dayPackage", "— Package Hotel")}
                                </span>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <label
                                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border-2 cursor-pointer transition-all ${
                                    !isSelf
                                      ? "border-[var(--ink)] bg-[var(--paleblue)] text-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)]"
                                      : "border-[var(--ink)]/20 bg-white text-[var(--ink)]/60 hover:border-[var(--ink)]"
                                  }`}
                                >
                                  <input
                                    type="radio"
                                    name={`hotel_choice_day_${d.dayNumber}`}
                                    checked={!isSelf}
                                    onChange={() => toggleDaySelfBooked(d.dayNumber, false)}
                                    className="sr-only"
                                  />
                                  <Building2 className="w-3.5 h-3.5 text-[var(--coral)]" />
                                  {t("hm.wz.h.packageHotel", "Package Hotel")}
                                </label>

                                <label
                                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border-2 cursor-pointer transition-all ${
                                    isSelf
                                      ? "border-[#047857] bg-[#047857] text-white shadow-[2px_2px_0_0_var(--ink)]"
                                      : "border-[var(--ink)]/30 bg-white text-[var(--ink)]/80 hover:border-[var(--ink)]"
                                  }`}
                                >
                                  <input
                                    type="radio"
                                    name={`hotel_choice_day_${d.dayNumber}`}
                                    checked={isSelf}
                                    onChange={() => toggleDaySelfBooked(d.dayNumber, true)}
                                    className="sr-only"
                                  />
                                  <CheckCircle2
                                    className={`w-3.5 h-3.5 ${isSelf ? "text-white" : "text-[#047857]"}`}
                                  />
                                  {t("hm.wz.h.bookYourHotel", "Book Your Hotel")}
                                </label>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {allDaysSelfBooked ? (
                      <div className="p-3 border-2 border-[#047857] bg-[#ecfdf5] text-[#047857] flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" />
                          <span>{tf("hm.wz.h.allDaysSelf", { city: c.city })}</span>
                        </div>
                        <div className="text-sm font-bold text-[var(--ink)]">
                          {tf("hm.wz.h.cityTotal", { price: money(0, trip.currency) })}
                        </div>
                      </div>
                    ) : null}

                    {/* Live Traveler Capacity Status Banner */}
                    <div
                      className={`p-3 border-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold ${
                        isShort
                          ? "border-[var(--coral)] bg-[#fff5f5] text-[var(--coral)]"
                          : "border-[#047857] bg-[#ecfdf5] text-[#047857]"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {isShort ? (
                          <TriangleAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" />
                        )}
                        <span>
                          {isShort
                            ? tf(numPax - accommodated === 1 ? "hm.wz.h.shortOne" : "hm.wz.h.shortMany", {
                                a: accommodated,
                                n: numPax,
                                m: numPax - accommodated,
                              })
                            : accommodated === numPax
                              ? tf("hm.wz.h.allExact", { n: numPax, a: accommodated })
                              : tf("hm.wz.h.allMore", { n: numPax, a: accommodated })}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-[var(--ink)]">
                        {tf("hm.wz.h.cityTotal", { price: money(cityTotal, trip.currency) })}
                      </div>
                    </div>

                    {/* Room Options Grid */}
                    <div className="grid sm:grid-cols-2 gap-3.5 pt-1">
                      {(hotelResults[c.city] ?? []).map((h) => {
                        const qty = selectedRoomQty[c.city]?.[h.hotel_id] ?? 0;
                        const capacity = getRoomCapacity(h.room_type, (h as any).capacity);
                        const roomCost = (h.price_per_night || 0) * qty * nights;
                        const isSelected = qty > 0;

                        return (
                          <div
                            key={h.hotel_id}
                            className={`border-2 p-4 text-xs space-y-3 flex flex-col justify-between transition-all ${
                              isSelected
                                ? "border-[var(--coral)] bg-[var(--paleblue)]/30 shadow-[3px_3px_0_0_var(--ink)]"
                                : "border-[var(--ink)]/30 bg-white hover:border-[var(--ink)]"
                            }`}
                          >
                            <div className="space-y-1.5">
                              {/* Hotel photo — uploaded in Admin → MOT → Hotels */}
                              {h.image_url && (
                                <img
                                  src={h.image_url}
                                  alt={h.name}
                                  loading="lazy"
                                  className="w-full h-36 object-cover border border-[var(--ink)]/20 mb-1"
                                  onError={(e) => {
                                    e.currentTarget.style.display = "none";
                                  }}
                                />
                              )}
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="font-bold text-sm text-[var(--ink)] uppercase leading-snug">
                                    {h.name}
                                  </div>
                                  <div className="text-[11px] font-semibold text-[var(--ink)]/70">
                                    {FORMULA_COPY.bedType(h.bed_type)}
                                  </div>
                                </div>
                                {isSelected && (
                                  <span className="px-2 py-0.5 bg-[var(--coral)] text-white text-[9px] font-bold uppercase tracking-wider shrink-0">
                                    {tf("hm.wz.h.selectedQty", { n: qty })}
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-white border border-[var(--ink)]/30 text-[10px] font-bold text-[var(--ink)]">
                                  <Users className="w-3 h-3 text-[var(--coral)]" />
                                  {capacity === 1
                                    ? t("hm.wz.h.cap1", "1 Person")
                                    : capacity === 2
                                      ? t("hm.wz.h.cap2", "2 People (Double/Twin)")
                                      : capacity === 3
                                        ? t("hm.wz.h.cap3", "3 People (Triple)")
                                        : tf("hm.wz.h.capN", { n: capacity })}
                                </span>
                                {h.stars ? (
                                  <span
                                    className="px-1.5 py-0.5 bg-[#fef08a] border border-[var(--ink)]/20 text-[10px] font-bold text-[#854d0e] inline-flex items-center gap-px"
                                    aria-label={tf("hm.wz.h.stars", { n: h.stars })}
                                  >
                                    {Array.from({ length: h.stars }, (_, i) => (
                                      <Star key={i} className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                                    ))}
                                  </span>
                                ) : null}
                              </div>

                              <div className="pt-1 text-[11px] text-[var(--ink)]/80">
                                <span className="text-sm font-bold text-[var(--ink)]">
                                  {money(h.price_per_night, h.currency ?? trip.currency)}
                                </span>
                                <span className="text-[10px] text-[var(--ink)]/60 ml-1 font-semibold">
                                  {t("hm.wz.h.perRoomNight", "per room / night")}
                                </span>
                              </div>
                            </div>

                            {/* Quantity Controls & Subtotal */}
                            <div className="pt-2 border-t border-[var(--ink)]/15 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRoomQty(c.city, h.hotel_id, Math.max(0, qty - 1))
                                  }
                                  className="w-8 h-8 flex items-center justify-center border-2 border-[var(--ink)] bg-white font-bold text-sm hover:bg-[var(--paper)] disabled:opacity-30 cursor-pointer"
                                  disabled={qty === 0}
                                  aria-label={t("hm.wz.h.decrease", "Decrease room quantity")}
                                >
                                  -
                                </button>
                                <span className="w-8 text-center font-bold text-sm text-[var(--ink)]">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setRoomQty(c.city, h.hotel_id, qty + 1)}
                                  className="w-8 h-8 flex items-center justify-center border-2 border-[var(--ink)] bg-white font-bold text-sm hover:bg-[var(--paleblue)] cursor-pointer"
                                  aria-label={t("hm.wz.h.increase", "Increase room quantity")}
                                >
                                  +
                                </button>
                              </div>

                              <div className="text-right">
                                {qty > 0 ? (
                                  <div>
                                    <div className="text-[10px] text-[var(--ink)]/60 font-semibold">
                                      {tf(qty > 1 ? "hm.wz.h.roomsBedsMany" : "hm.wz.h.roomsBedsOne", {
                                        n: qty,
                                        beds: capacity * qty,
                                      })}
                                    </div>
                                    <div className="font-bold text-sm text-[var(--coral)]">
                                      {money(roomCost, h.currency ?? trip.currency)}
                                    </div>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const remaining = Math.max(
                                        1,
                                        Math.ceil((numPax - accommodated) / capacity),
                                      );
                                      setRoomQty(c.city, h.hotel_id, remaining);
                                    }}
                                    className="text-[11px] font-bold uppercase underline underline-offset-2 text-[var(--coral)] hover:text-[var(--ink)] cursor-pointer"
                                  >
                                    {t("hm.wz.h.selectRoom", "Select Room")}
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}

                      {!hotelResults[c.city] && (
                        <div className="p-6 bg-[var(--paper)]/40 border-2 border-dashed border-[var(--ink)]/30 text-center col-span-full space-y-2">
                          <p className="text-sm text-[var(--ink)]/60 font-medium">
                            {t(
                              "hm.wz.h.findHint",
                              "Click 'Find hotels' to load available room options for this destination.",
                            )}
                          </p>
                          <button
                            type="button"
                            onClick={() => loadHotels(c.city)}
                            className="border-2 border-[var(--ink)] px-4 py-2 text-xs uppercase font-bold bg-white shadow-[2px_2px_0_0_var(--ink)] hover:bg-[var(--paleblue)] cursor-pointer"
                          >
                            {t("hm.wz.h.find", "Find hotels")}
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Room Setup Breakdown Box */}
                    {cityRooms.length > 0 && (
                      <div className="p-3 bg-[var(--paper)]/60 border border-[var(--ink)]/20 space-y-2 text-xs">
                        <div className="font-bold uppercase tracking-wider text-[10px] text-[var(--ink)]/70">
                          {t("hm.wz.h.setupTitle", "Room Setup & Pricing Breakdown:")}
                        </div>
                        <div className="space-y-1">
                          {cityRooms.map((r, ri) => (
                            <div key={ri} className="flex justify-between items-center text-[11px]">
                              <span>
                                <strong>
                                  {r.quantity} × {r.hotel.name}
                                </strong>{" "}
                                {tf("hm.wz.h.roomCapacity", {
                                  type: r.hotel.room_type || t("hm.wz.h.room", "Room"),
                                  n: r.capacity * r.quantity,
                                })}
                              </span>
                              <span className="font-mono font-bold">
                                {money(r.hotel.price_per_night, trip.currency)} × {r.quantity} ×{" "}
                                {nights}n = {money(r.subtotal, trip.currency)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Independent Hotel Booking Callout */}
              <div className="border-2 border-dashed border-[var(--ink)]/40 bg-[var(--paper)] p-4 shadow-[2px_2px_0_0_var(--ink)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-bold uppercase tracking-wider text-[var(--ink)] flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-[var(--coral)]" />
                    {t("hm.wz.h.selfTitle", "Self-Arranged Accommodation")}
                  </div>
                  <p className="text-xs text-[var(--ink)]/70">
                    {t(
                      "hm.wz.h.selfHint",
                      'Use the "Book Your Hotel" radio option for any travel day above if you prefer to arrange your own lodging.',
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      const allDays = Object.values(cityDaysMap).flat();
                      const next: Record<number, boolean> = {};
                      allDays.forEach((d) => {
                        next[d.dayNumber] = true;
                      });
                      setSelfBookedDays(next);
                      try {
                        localStorage.setItem(`mot_self_booked_${trip.slug}`, JSON.stringify(next));
                      } catch {}
                    }}
                    className="border-2 border-[var(--ink)] px-3 py-1.5 text-xs uppercase font-bold bg-white hover:bg-[var(--paleblue)] shadow-[2px_2px_0_0_var(--ink)] cursor-pointer"
                  >
                    {t("hm.wz.h.selfAll", "Book Your Hotel For All Days")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelfBookedDays({});
                      try {
                        localStorage.removeItem(`mot_self_booked_${trip.slug}`);
                      } catch {}
                    }}
                    className="border-2 border-[var(--ink)] px-3 py-1.5 text-xs uppercase font-bold bg-white hover:bg-[var(--paper)] text-[var(--ink)]/70 shadow-[2px_2px_0_0_var(--ink)] cursor-pointer"
                  >
                    {t("hm.wz.h.reset", "Reset")}
                  </button>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              {/* QA 12/12 #3: one Travel Insurance card — the clauses sit in
                  the insurance add-on. A separate card only when a PDF exists
                  but this trip sells no insurance add-on. */}
              {!insuranceAddonId && trip.insurance_clauses_url && (
                <div className="border-2 border-[var(--ink)] p-4 shadow-[4px_4px_0_0_var(--ink)]">
                  <div className="text-base font-bold uppercase">{ADDONS_COPY.insTitle}</div>
                  <p className="text-base text-[var(--ink)]/60 mt-1">{ADDONS_COPY.insBody}</p>
                  <InsuranceClauses url={trip.insurance_clauses_url} />
                </div>
              )}
              {trip.addons.length === 0 && (
                <p className="text-base text-[var(--ink)]/60">
                  {t("hm.wz.a.none", "No add-ons for this trip.")}
                </p>
              )}
              {trip.addons.map((a) => (
                <div
                  key={a.id}
                  className="border-2 border-[var(--ink)] p-4 shadow-[4px_4px_0_0_var(--ink)] flex items-start justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="text-base font-bold uppercase">{a.title}</div>
                    <div className="text-base text-[var(--ink)]/60 mt-1">
                      {money(a.price, a.currency)}{" "}
                      <span className="text-[var(--ink)]/45">
                        /{pricingUnit(a.pricing_type)}
                      </span>
                    </div>
                    {a.description && (
                      <div className="text-base text-[var(--ink)]/55 mt-1">{a.description}</div>
                    )}
                    {a.id === insuranceAddonId && (
                      <div data-testid="insurance-addon-clauses">
                        <p className="text-sm text-[var(--ink)]/60 mt-2">{ADDONS_COPY.insBody}</p>
                        <InsuranceClauses url={trip.insurance_clauses_url} />
                      </div>
                    )}
                  </div>
                  <label className="shrink-0 flex items-center gap-2 text-sm font-bold uppercase cursor-pointer max-w-[14rem]">
                    <input
                      type="checkbox"
                      className="w-5 h-5 shrink-0"
                      checked={(addonQtyState[a.id] ?? 0) > 0}
                      onChange={(e) =>
                        setAddonQty((p) => ({ ...p, [a.id]: e.target.checked ? 1 : 0 }))
                      }
                    />
                    {a.pricing_type === "PER_PERSON"
                      ? ADDONS_COPY.addForAll(numPax)
                      : ADDONS_COPY.addToBooking}
                  </label>
                </div>
              ))}

              {/* Save Carbon CO2 — optional voluntary contribution, charged with the trip */}
              <div className="border-2 border-[var(--ink)] p-4 shadow-[4px_4px_0_0_var(--ink)]">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-5 h-5 mt-0.5 shrink-0"
                    checked={co2Enabled}
                    onChange={(e) => {
                      setCo2Enabled(e.target.checked);
                      if (!e.target.checked) setCo2Touched(false);
                    }}
                  />
                  <span className="min-w-0">
                    <span className="flex items-center gap-2 text-base font-bold uppercase">
                      <Leaf className="w-5 h-5 shrink-0" aria-hidden />
                      {ADDONS_COPY.co2Title}
                    </span>
                    <span className="block text-base text-[var(--ink)]/60 mt-1">
                      {ADDONS_COPY.co2Promo}
                    </span>
                  </span>
                </label>
                {co2Enabled && (
                  <div className="mt-4 sm:pl-8">
                    <label
                      htmlFor="co2-amount"
                      className="block mb-1 text-xs font-bold uppercase tracking-[0.1em] text-[var(--ink)]/70"
                    >
                      {ADDONS_COPY.co2AmountLabel} ({trip.currency}) *
                    </label>
                    <div className="flex items-stretch">
                      <span
                        aria-hidden
                        className="inline-flex items-center px-3.5 border-2 border-r-0 border-[var(--ink)] bg-[var(--paleblue)] text-base font-mono font-bold"
                      >
                        {trip.currency}
                      </span>
                      <input
                        id="co2-amount"
                        name="co2-amount"
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        placeholder="25.00"
                        value={co2Draft}
                        onChange={(e) => setCo2Draft(e.target.value)}
                        onBlur={() => setCo2Touched(true)}
                        aria-required
                        aria-invalid={
                          (attempted[3] || co2Touched) && addonErrors.co2 ? true : undefined
                        }
                        aria-describedby="co2-amount-help"
                        className={
                          ((attempted[3] || co2Touched) && addonErrors.co2 ? FIELD_ERROR : FIELD) +
                          " w-full sm:w-44"
                        }
                      />
                    </div>
                    {(attempted[3] || co2Touched) && addonErrors.co2 ? (
                      <FieldError
                        id="co2-amount"
                        message={addonErrors.co2}
                        statusId="co2-amount-help"
                      />
                    ) : (
                      <p id="co2-amount-help" className="mt-2 text-sm text-[var(--ink)]/60">
                        {tf("hm.wz.a.co2Range", {
                          min: money(co2Min, trip.currency),
                          max: money(co2Max, trip.currency),
                        })}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="space-y-3">
                {(
                  [
                    [
                      "own",
                      t("hm.wz.fl.ownTitle", "I'll arrange my own flights"),
                      t("hm.wz.fl.ownDesc", "Skip this step and continue."),
                    ],
                    [
                      "recommended",
                      t("hm.wz.fl.recTitle", "Select from recommended flights"),
                      tf("hm.wz.fl.recDesc", {
                        fee: money(trip.flight_service_fee ?? 80, trip.currency),
                      }),
                    ],
                    [
                      "arrange",
                      t("hm.wz.fl.arrangeTitle", "Please arrange flights for me"),
                      t("hm.wz.fl.arrangeDesc", "Tell us your requirements and our team will send options."),
                    ],
                  ] as const
                ).map(([mode, title, desc]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      setFlightMode(mode);
                      if (mode !== "recommended") {
                        setSelectedFlight(null);
                        setFlightSearch(null);
                      }
                    }}
                    className={`w-full text-left border-2 p-4 ${
                      flightMode === mode
                        ? "border-[var(--coral)] bg-[var(--paleblue)] shadow-[2px_2px_0_0_var(--ink)]"
                        : "border-[var(--ink)]/40"
                    }`}
                  >
                    <div className="text-base font-bold uppercase">{title}</div>
                    <div className="text-sm text-[var(--ink)]/60 mt-1">{desc}</div>
                  </button>
                ))}
              </div>

              {flightNeeded && (
                <div className="border-2 border-[var(--ink)] shadow-[4px_4px_0_0_var(--ink)]">
                  <div className="p-5 space-y-5">
                    {/* Trip Type Selector */}
                    <div className="flex flex-wrap items-center gap-3 border-b-2 border-[var(--ink)]/10 pb-4">
                      <span className="text-xs font-bold uppercase tracking-wider text-[var(--ink)]/70">
                        {t("hm.wz.fl.tripType", "Trip Type:")}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setFlightTripType("round_trip");
                            setFlightOneWay(false);
                          }}
                          className={`px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider border-2 transition-all cursor-pointer ${
                            flightTripType === "round_trip"
                              ? "border-[var(--coral)] bg-[var(--coral)] text-white shadow-[2px_2px_0_0_var(--ink)]"
                              : "border-[var(--ink)]/30 bg-white text-[var(--ink)] hover:border-[var(--ink)]"
                          }`}
                        >
                          {t("hm.wz.fl.roundTrip", "Round Trip")}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setFlightTripType("one_way");
                            setFlightOneWay(true);
                          }}
                          className={`px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider border-2 transition-all cursor-pointer ${
                            flightTripType === "one_way"
                              ? "border-[var(--coral)] bg-[var(--coral)] text-white shadow-[2px_2px_0_0_var(--ink)]"
                              : "border-[var(--ink)]/30 bg-white text-[var(--ink)] hover:border-[var(--ink)]"
                          }`}
                        >
                          {t("hm.wz.fl.oneWayTab", "One Way")}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setFlightTripType("multi_city");
                            setFlightOneWay(false);
                          }}
                          className={`px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider border-2 transition-all cursor-pointer ${
                            flightTripType === "multi_city"
                              ? "border-[var(--coral)] bg-[var(--coral)] text-white shadow-[2px_2px_0_0_var(--ink)]"
                              : "border-[var(--ink)]/30 bg-white text-[var(--ink)] hover:border-[var(--ink)]"
                          }`}
                        >
                          {t("hm.wz.fl.multi", "Multi-Destination")}
                        </button>
                      </div>
                    </div>

                    {flightTripType === "multi_city" ? (
                      <div className="space-y-4">
                        <div className="text-xs font-bold uppercase tracking-wider text-[var(--ink)]/70 flex items-center justify-between">
                          <span>{tf("hm.wz.fl.multiTitle", { n: multiLegs.length })}</span>
                          <span className="text-[11px] text-[var(--ink)]/50 font-semibold">
                            {t("hm.wz.fl.maxLegs", "Max 6 legs")}
                          </span>
                        </div>

                        {multiLegs.map((leg, idx) => (
                          <div
                            key={idx}
                            className="p-4 bg-[var(--paper)]/40 border-2 border-[var(--ink)]/20 space-y-3"
                          >
                            <div className="flex items-center justify-between border-b border-[var(--ink)]/10 pb-2">
                              <span className="font-bold text-xs uppercase tracking-wider text-[var(--ink)] flex items-center gap-1.5">
                                <Plane className="w-3.5 h-3.5 text-[var(--coral)]" />
                                {tf("hm.wz.fl.legN", { n: idx + 1 })}
                              </span>
                              {multiLegs.length > 2 && (
                                <button
                                  type="button"
                                  onClick={() => removeMultiLeg(idx)}
                                  className="text-[11px] font-bold text-red-600 hover:underline uppercase cursor-pointer"
                                >
                                  {t("hm.wz.fl.removeLeg", "Remove Leg")}
                                </button>
                              )}
                            </div>

                            <div className="grid sm:grid-cols-3 gap-3">
                              <AirportPicker
                                label={tf("hm.wz.fl.fromLeg", { n: idx + 1 })}
                                value={leg.from}
                                onChange={(val) => updateMultiLeg(idx, "from", val)}
                                onDraft={(val) => updateMultiLeg(idx, "fromDraft", val)}
                                placeholder={t("hm.wz.fl.originPh", "Origin airport or city")}
                              />
                              <AirportPicker
                                label={tf("hm.wz.fl.toLeg", { n: idx + 1 })}
                                value={leg.to}
                                onChange={(val) => updateMultiLeg(idx, "to", val)}
                                onDraft={(val) => updateMultiLeg(idx, "toDraft", val)}
                                placeholder={t("hm.wz.fl.destPh", "Destination airport or city")}
                              />
                              <div>
                                <label
                                  htmlFor={`leg-${idx}-date`}
                                  className="block text-xs font-bold uppercase mb-1 text-[var(--ink)]/70"
                                >
                                  {t("hm.wz.fl.departDate", "Departure date (DD/MM/YYYY)")}
                                </label>
                                <DateInputDMY
                                  id={`leg-${idx}-date`}
                                  value={leg.departDate}
                                  min={todayISO()}
                                  onChange={(iso) => updateMultiLeg(idx, "departDate", iso)}
                                  className="w-full"
                                  inputClassName={FIELD}
                                />
                              </div>
                            </div>
                          </div>
                        ))}

                        {multiLegs.length + (multiReturn ? 1 : 0) < 6 && (
                          <button
                            type="button"
                            onClick={addMultiLeg}
                            className="w-full sm:w-auto border-2 border-dashed border-[var(--ink)]/40 px-4 py-2.5 text-xs font-bold uppercase tracking-wider bg-white hover:bg-[var(--paleblue)]/40 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            {t("hm.wz.fl.addLeg", "+ Add Another Flight Leg")}
                          </button>
                        )}

                        {/* Return journey — appended as the final leg of the multi-segment search */}
                        <div className="p-4 bg-[var(--paper)]/40 border-2 border-[var(--ink)]/20 space-y-3">
                          <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider cursor-pointer">
                            <input
                              type="checkbox"
                              checked={multiReturn}
                              disabled={!multiReturn && multiLegs.length >= 6}
                              onChange={(e) => toggleMultiReturn(e.target.checked)}
                              className="w-4 h-4 accent-[var(--coral)]"
                            />
                            <Plane
                              className="w-3.5 h-3.5 text-[var(--coral)] rotate-180"
                              aria-hidden
                            />
                            {t("hm.wz.fl.addReturn", "Add return flight")}
                            {multiReturnTo?.from?.iata || multiReturnTo?.fromDraft
                              ? tf("hm.wz.fl.returnTo", {
                                  code: multiReturnTo.from?.iata || multiReturnTo.fromDraft,
                                })
                              : t("hm.wz.fl.returnToStart", " to your starting airport")}
                          </label>
                          {!multiReturn && multiLegs.length >= 6 && (
                            <p className="text-[11px] text-[var(--ink)]/60">
                              {t(
                                "hm.wz.fl.removeForReturn",
                                "Remove a leg to add a return flight (max 6 flights in total).",
                              )}
                            </p>
                          )}
                          {multiReturn && (
                            <div className="grid sm:grid-cols-3 gap-3 items-end">
                              <div>
                                <span className="block text-xs font-bold uppercase mb-1 text-[var(--ink)]/70">
                                  {t("hm.wz.fl.fromReturn", "From (return)")}
                                </span>
                                <span className="block border-2 border-[var(--ink)]/20 bg-white px-3 py-2 text-sm font-bold">
                                  {multiReturnFrom?.to?.iata ||
                                    multiReturnFrom?.toDraft ||
                                    t("hm.wz.fl.lastDest", "Last destination")}
                                </span>
                              </div>
                              <div>
                                <span className="block text-xs font-bold uppercase mb-1 text-[var(--ink)]/70">
                                  {t("hm.wz.fl.toReturn", "To (return)")}
                                </span>
                                <span className="block border-2 border-[var(--ink)]/20 bg-white px-3 py-2 text-sm font-bold">
                                  {multiReturnTo?.from?.iata ||
                                    multiReturnTo?.fromDraft ||
                                    t("hm.wz.fl.startAirport", "Starting airport")}
                                </span>
                              </div>
                              <div>
                                <label
                                  htmlFor="multi-return-date"
                                  className="block text-xs font-bold uppercase mb-1 text-[var(--ink)]/70"
                                >
                                  {t("hm.wz.fl.returnDate", "Return date (DD/MM/YYYY)")}
                                </label>
                                <DateInputDMY
                                  id="multi-return-date"
                                  value={multiReturnDate}
                                  min={multiReturnFrom?.departDate || todayISO()}
                                  onChange={setMultiReturnDate}
                                  className="w-full"
                                  inputClassName={FIELD}
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="grid sm:grid-cols-2 gap-4">
                        <AirportPicker
                          label={t("hm.wz.fl.from", "From")}
                          value={flightFrom}
                          onChange={setFlightFrom}
                          onDraft={setFlightFromDraft}
                          placeholder={t("hm.wz.fl.cityPh", "City or 3-letter code")}
                        />
                        <AirportPicker
                          label={tf("hm.wz.fl.toPlace", {
                            place:
                              trip.destination ??
                              trip.country ??
                              t("hm.wz.fl.destinationWord", "destination"),
                          })}
                          value={flightTo}
                          onChange={setFlightTo}
                          onDraft={setFlightToDraft}
                          placeholder={t("hm.wz.fl.destAirportPh", "Destination airport")}
                        />
                        <div>
                          <label
                            htmlFor="flight-depart-date"
                            className="block text-xs font-bold uppercase mb-1 text-[var(--ink)]/70"
                          >
                            {t("hm.wz.fl.departDate", "Departure date (DD/MM/YYYY)")}
                          </label>
                          <DateInputDMY
                            id="flight-depart-date"
                            value={flightDepart}
                            min={todayISO()}
                            onChange={setFlightDepart}
                            className="w-full"
                            inputClassName={FIELD}
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="flight-return-date"
                            className="block text-xs font-bold uppercase mb-1 text-[var(--ink)]/70"
                          >
                            {t("hm.wz.fl.returnDate", "Return date (DD/MM/YYYY)")}
                          </label>
                          <DateInputDMY
                            id="flight-return-date"
                            value={flightReturn}
                            min={flightDepart || todayISO()}
                            disabled={flightOneWay}
                            onChange={setFlightReturn}
                            className="w-full"
                            inputClassName={FIELD}
                          />
                        </div>
                      </div>
                    )}

                    {/* passengers */}
                    <div>
                      {numPax > 1 && (
                        <div className="bg-[var(--paleblue)]/60 border border-[var(--ink)]/20 p-2.5 mb-3 text-xs flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-bold">{t("hm.wz.fl.party", "Trip Party:")} </span>
                            <span>{tf("hm.wz.fl.partyTotal", { n: numPax })}</span>
                            <span className="text-[var(--ink)]/70 block sm:inline sm:ml-1">
                              {(flightPax.adults || 0) +
                                (flightPax.youths || 0) +
                                (flightPax.children || 0) ===
                              numPax
                                ? t("hm.wz.fl.forAll", "Booking flights for all travelers.")
                                : tf("hm.wz.fl.forSome", {
                                    x:
                                      (flightPax.adults || 0) +
                                      (flightPax.youths || 0) +
                                      (flightPax.children || 0),
                                    n: numPax,
                                    m:
                                      numPax -
                                      ((flightPax.adults || 0) +
                                        (flightPax.youths || 0) +
                                        (flightPax.children || 0)),
                                  })}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setFlightPax((p) => ({
                                ...p,
                                adults: numPax,
                                youths: 0,
                                children: 0,
                                infants: 0,
                              }))
                            }
                            className="text-[11px] font-bold underline hover:text-[var(--coral)] cursor-pointer"
                          >
                            {tf("hm.wz.fl.resetAll", { n: numPax })}
                          </button>
                        </div>
                      )}
                      <div className="text-xs font-bold uppercase mb-2 tracking-[0.12em] text-[var(--ink)]/70">
                        {t("hm.wz.fl.paxTitle", "Number of flight passengers")}
                      </div>
                      <div className="grid sm:grid-cols-2 gap-2">
                        <PaxRow
                          label={t("hm.wz.fl.adults", "Adults")}
                          count={flightPax.adults}
                          residents={flightPax.adult_residents ?? 0}
                          onCount={(v) => setPax("adults", v)}
                          onRes={(v) => setPax("adult_residents", v)}
                          min={1}
                        />
                        <PaxRow
                          label={t("hm.wz.fl.youth", "Youth")}
                          count={flightPax.youths ?? 0}
                          residents={flightPax.youth_residents ?? 0}
                          onCount={(v) => setPax("youths", v)}
                          onRes={(v) => setPax("youth_residents", v)}
                        />
                        <PaxRow
                          label={t("hm.wz.fl.children", "Children")}
                          count={flightPax.children ?? 0}
                          residents={flightPax.child_residents ?? 0}
                          onCount={(v) => setPax("children", v)}
                          onRes={(v) => setPax("child_residents", v)}
                        />
                        <PaxRow
                          label={t("hm.wz.fl.infants", "Infants")}
                          count={flightPax.infants ?? 0}
                          residents={flightPax.infant_residents ?? 0}
                          onCount={(v) => setPax("infants", v)}
                          onRes={(v) => setPax("infant_residents", v)}
                        />
                      </div>
                      <p className="text-[11px] text-[var(--ink)]/45 mt-1">
                        {t(
                          "hm.wz.fl.residentNote",
                          "Resident discounts are verified at booking and apply only on resident routes (Canaries, Balearics, Ceuta & Melilla).",
                        )}
                      </p>
                    </div>

                    {/* characteristics + rates */}
                    <div className="flex flex-wrap items-center gap-4 text-sm font-bold uppercase mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-[var(--ink)]/70">
                          {t("hm.wz.fl.cabinClass", "Cabin Class:")}
                        </span>
                        <select
                          id="flight-cabin-pref"
                          value={flightCabinPref}
                          onChange={(e) => setFlightCabinPref(e.target.value)}
                          className="border-2 border-[var(--ink)] bg-white px-2.5 py-1 text-xs font-bold uppercase shadow-[2px_2px_0_0_var(--ink)]"
                        >
                          <option value="ALL">{t("hm.wz.cabin.any", "Any Cabin")}</option>
                          <option value="ECONOMY">{cabinLabel("Economy")}</option>
                          <option value="PREMIUM_ECONOMY">{cabinLabel("Premium Economy")}</option>
                          <option value="BUSINESS">{cabinLabel("Business Class")}</option>
                          <option value="FIRST">{cabinLabel("First Class")}</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-bold uppercase">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          className="w-4 h-4"
                          checked={flightOneWay}
                          onChange={(e) => {
                            setFlightOneWay(e.target.checked);
                            setFlightTripType(e.target.checked ? "one_way" : "round_trip");
                          }}
                        />
                        {t("hm.wz.fl.oneWay", "One way")}
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          className="w-4 h-4"
                          checked={flightDirectOnly}
                          onChange={(e) => setFlightDirectOnly(e.target.checked)}
                        />
                        {t("hm.wz.fl.directOnly", "Only direct flights")}
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          className="w-4 h-4"
                          checked={flightLowCost}
                          onChange={(e) => setFlightLowCost(e.target.checked)}
                        />
                        {t("hm.wz.fl.lowCost", "Low cost")}
                      </label>
                    </div>

                    {flightMode === "recommended" && (
                      <button
                        type="button"
                        onClick={runFlightSearch}
                        disabled={flightLoading}
                        className="bg-[var(--coral)] text-white border-2 border-[var(--ink)] px-6 py-3 text-base uppercase font-bold shadow-[3px_3px_0_0_var(--ink)] disabled:opacity-50"
                      >
                        {flightLoading
                          ? t("hm.wz.fl.searching", "Searching…")
                          : t("hm.wz.fl.search", "Search flights")}
                      </button>
                    )}

                    {flightError && (
                      <div className="text-sm text-[var(--coral)] font-bold">{flightError}</div>
                    )}

                    {flightMode === "recommended" && selectedFlight && (
                      <div className="border-2 border-[var(--ink)]/30 p-3 text-sm bg-white">
                        <div className="font-bold flex items-center justify-between">
                          <span>
                            {t("hm.wz.fl.selected", "Selected flight:")} {selectedFlight.airline} (
                            {selectedFlight.flight_number || t("hm.wz.fl.flight", "Flight")})
                          </span>
                          <span className="text-[var(--coral)]">
                            {money(
                              Number(selectedFlight.total_price ?? selectedFlight.price ?? 0),
                              selectedFlight.currency ?? trip.currency,
                            )}
                          </span>
                        </div>
                        <div className="text-xs text-[var(--ink)]/70 mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                          <span className="flex items-center gap-1 font-semibold text-[var(--coral)]">
                            <Luggage className="w-3.5 h-3.5 shrink-0" aria-hidden />
                            <strong>{BAGGAGE_COPY.allowance}:</strong>{" "}
                            {getOverallBaggageSummary(selectedFlight, BAGGAGE_COPY).summary}
                          </span>
                          <span>
                            <strong>{t("hm.wz.fl.passengers", "Passengers:")}</strong>{" "}
                            {(flightPax.adults || 0) +
                              (flightPax.youths || 0) +
                              (flightPax.children || 0)}{" "}
                            {unitWord(
                              (flightPax.adults || 0) +
                                (flightPax.youths || 0) +
                                (flightPax.children || 0),
                              "person",
                            )}
                            {numPax >
                              (flightPax.adults || 0) +
                                (flightPax.youths || 0) +
                                (flightPax.children || 0) && (
                              <span className="text-amber-700 ml-1">
                                {tf("hm.wz.fl.withoutFlights", {
                                  n:
                                    numPax -
                                    ((flightPax.adults || 0) +
                                      (flightPax.youths || 0) +
                                      (flightPax.children || 0)),
                                })}
                              </span>
                            )}
                          </span>
                          <span>
                            {tf("hm.wz.fl.feeNote", {
                              fee: money(trip.flight_service_fee ?? 80, trip.currency),
                            })}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* results */}
                    {flightMode === "recommended" && flightSearch && !flightLoading && (
                      <div className="space-y-4 pt-1">
                        {/* Cabin class filter tabs if multiple cabins exist */}
                        {availableCabins.length > 1 && (
                          <div className="flex flex-wrap items-center gap-2 pb-1">
                            <span className="text-xs font-bold uppercase tracking-wider text-[var(--ink)]/60 mr-1">
                              {t("hm.wz.fl.cabin", "Cabin:")}
                            </span>
                            <button
                              type="button"
                              onClick={() => setSelectedCabinFilter("ALL")}
                              className={`px-3 py-1 text-xs font-bold uppercase border-2 transition-colors ${
                                selectedCabinFilter === "ALL"
                                  ? "border-[var(--coral)] bg-[var(--coral)] text-white shadow-[2px_2px_0_0_var(--ink)]"
                                  : "border-[var(--ink)]/30 bg-white hover:border-[var(--ink)]"
                              }`}
                            >
                              {tf("hm.wz.fl.allCabins", {
                                n: flightSearch.flights.length + flightSearch.alternatives.length,
                              })}
                            </button>
                            {availableCabins.map((cabin) => {
                              const count = [
                                ...flightSearch.flights,
                                ...flightSearch.alternatives,
                              ].filter(
                                (f) => normalizeCabinClass(f.cabin_class, f.provider) === cabin,
                              ).length;
                              return (
                                <button
                                  key={cabin}
                                  type="button"
                                  onClick={() => setSelectedCabinFilter(cabin)}
                                  className={`px-3 py-1 text-xs font-bold uppercase border-2 transition-colors ${
                                    selectedCabinFilter === cabin
                                      ? "border-[var(--coral)] bg-[var(--coral)] text-white shadow-[2px_2px_0_0_var(--ink)]"
                                      : "border-[var(--ink)]/30 bg-white hover:border-[var(--ink)]"
                                  }`}
                                >
                                  {cabinLabel(cabin)} ({count})
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {displayedFlights.length > 0 && (
                          <div className="space-y-3">
                            <div className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--ink)]/70">
                              {tf(
                                displayedFlights.length > 1
                                  ? "hm.wz.fl.availableMany"
                                  : "hm.wz.fl.availableOne",
                                { n: displayedFlights.length },
                              )}
                            </div>
                            {displayedFlights.map((f) => {
                              const id =
                                f.offer_id ??
                                f.flight_ref ??
                                `${f.airline}-${f.flight_number}-${f.departure_time}`;
                              return (
                                <FlightCard
                                  key={id}
                                  f={f}
                                  ccy={trip.currency}
                                  numPax={numPax}
                                  selected={selectedFlight?.offer_id === f.offer_id}
                                  onSelect={() =>
                                    setSelectedFlight(
                                      selectedFlight?.offer_id === f.offer_id ? null : f,
                                    )
                                  }
                                  isExpanded={expandedFlightId === id}
                                  onToggleExpand={() =>
                                    setExpandedFlightId((cur) => (cur === id ? null : id))
                                  }
                                  isMultiCity={flightTripType === "multi_city"}
                                />
                              );
                            })}
                          </div>
                        )}

                        {displayedFlights.length === 0 && displayedAlternatives.length > 0 && (
                          <div className="space-y-3">
                            <div className="text-sm text-[var(--coral)] font-bold">
                              {t(
                                "hm.wz.fl.alternatives",
                                "No flights match your exact criteria. Alternative options:",
                              )}
                            </div>
                            {displayedAlternatives.map((f) => {
                              const id =
                                f.offer_id ??
                                f.flight_ref ??
                                `${f.airline}-${f.flight_number}-${f.departure_time}`;
                              return (
                                <FlightCard
                                  key={id}
                                  f={f}
                                  ccy={trip.currency}
                                  numPax={numPax}
                                  selected={selectedFlight?.offer_id === f.offer_id}
                                  onSelect={() =>
                                    setSelectedFlight(
                                      selectedFlight?.offer_id === f.offer_id ? null : f,
                                    )
                                  }
                                  isExpanded={expandedFlightId === id}
                                  onToggleExpand={() =>
                                    setExpandedFlightId((cur) => (cur === id ? null : id))
                                  }
                                  isMultiCity={flightTripType === "multi_city"}
                                />
                              );
                            })}
                          </div>
                        )}

                        {displayedFlights.length === 0 && displayedAlternatives.length === 0 && (
                          <div className="border-2 border-[var(--ink)]/30 p-4 text-base text-[var(--ink)]/70">
                            {flightSearch.message ??
                              t("hm.wz.fl.noneFound", "No flights available for the selected criteria.")}{" "}
                            {t(
                              "hm.wz.fl.noneTip",
                              "Try different dates, nearby airports, or turn off “Only direct flights”.",
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    <textarea
                      rows={2}
                      placeholder={
                        flightMode === "arrange"
                          ? t(
                              "hm.wz.fl.notesArrange",
                              "Tell us your ideal times, airports, airline preferences, baggage needs…",
                            )
                          : t(
                              "hm.wz.fl.notesRec",
                              "Prefer to have us book it? Tell us your ideal times / airports and we'll send options.",
                            )
                      }
                      value={flightNotes}
                      onChange={(e) => setFlightNotes(e.target.value)}
                      className={FIELD + " w-full h-auto py-2"}
                    />
                    {flightMode === "arrange" && (
                      <p className="text-xs text-[var(--ink)]/50">
                        {t(
                          "hm.wz.fl.notPriced",
                          "Your flight isn't priced now — our team will confirm options and cost separately after your reservation.",
                        )}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 5 && (
            <div className="space-y-6">
              {/* Review Step Hero Header */}
              <div className="border-2 border-[var(--ink)] bg-[var(--paleblue)] p-6 shadow-[5px_5px_0_0_var(--ink)]">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[var(--ink)] text-white text-[10px] font-bold uppercase tracking-[0.14em]">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#34d399]" />
                      {t("hm.wz.r.step", "Step 5 of 6 — Final Review")}
                    </div>
                    <h3 className="text-2xl font-bold uppercase tracking-wide text-[var(--ink)] pt-1">
                      {t("hm.wz.r.title", "Order Summary & Final Review")}
                    </h3>
                    <p className="text-sm text-[var(--ink)]/75 max-w-2xl">
                      {t(
                        "hm.wz.r.intro",
                        "Please review all your trip details, travelers, accommodations, flights, and price breakdown before proceeding to payment.",
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap md:flex-col items-start md:items-end gap-2 text-xs font-bold shrink-0">
                    <span className="px-3 py-1 bg-white border border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)] uppercase">
                      {tf(numPax > 1 ? "hm.wz.r.travNightsMany" : "hm.wz.r.travNightsOne", {
                        n: numPax,
                        nights: totalNights,
                      })}
                    </span>
                    <span className="px-3 py-1 bg-[var(--coral)] text-white border border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)] uppercase">
                      {paymentPlan === "full"
                        ? t("hm.wz.r.fullPayment", "100% Full Payment")
                        : t("hm.wz.r.depositPlan", "Deposit Plan")}
                    </span>
                  </div>
                </div>

                {/* Quick checklist pills */}
                <div className="mt-5 pt-4 border-t border-[var(--ink)]/20 flex flex-wrap items-center gap-2 text-[11px] font-bold text-[var(--ink)]/80">
                  <span className="inline-flex items-center gap-1 bg-white/80 px-2.5 py-1 border border-[var(--ink)]/20">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#047857]" /> {SUMMARY_COPY.datesAndDuration}
                  </span>
                  <span className="inline-flex items-center gap-1 bg-white/80 px-2.5 py-1 border border-[var(--ink)]/20">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#047857]" />{" "}
                    {t("hm.wz.r.travRooms", "Travelers & Rooms")}
                  </span>
                  <span className="inline-flex items-center gap-1 bg-white/80 px-2.5 py-1 border border-[var(--ink)]/20">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#047857]" /> {SUMMARY_COPY.hotels}
                  </span>
                  <span className="inline-flex items-center gap-1 bg-white/80 px-2.5 py-1 border border-[var(--ink)]/20">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#047857]" /> {SUMMARY_COPY.flights}
                  </span>
                  <span className="inline-flex items-center gap-1 bg-white/80 px-2.5 py-1 border border-[var(--ink)]/20">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#047857]" />{" "}
                    {t("hm.wz.r.addonsCo2", "Add-ons & CO₂")}
                  </span>
                </div>
              </div>

              {/* 1. Dates & Itinerary Card */}
              <div className="border-2 border-[var(--ink)] bg-white p-5 shadow-[4px_4px_0_0_var(--ink)] space-y-4">
                <div className="flex items-center justify-between border-b-2 border-[var(--ink)]/10 pb-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-[var(--coral)] shrink-0" aria-hidden />
                    <h4 className="text-base font-bold uppercase tracking-wider text-[var(--ink)]">
                      {t("hm.wz.r.itinerary", "Trip Itinerary & Travel Dates")}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(0)}
                    className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider underline underline-offset-4 text-[var(--coral)] hover:text-[var(--ink)]"
                  >
                    {ADDONS_COPY.edit}
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                  <div className="p-3 bg-[var(--paper)]/50 border border-[var(--ink)]/10 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-[var(--ink)]/60 block">
                      {t("hm.wz.r.destination", "Destination")}
                    </span>
                    <span className="font-bold text-sm text-[var(--ink)] block line-clamp-1">
                      {trip.destination || trip.title}
                    </span>
                    <span className="text-[11px] text-[var(--ink)]/70">{trip.country}</span>
                  </div>

                  <div className="p-3 bg-[var(--paper)]/50 border border-[var(--ink)]/10 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-[var(--ink)]/60 block">
                      {t("hm.wz.r.packageTier", "Package Tier")}
                    </span>
                    <span className="font-bold text-sm text-[var(--ink)] block line-clamp-1">
                      {selectedPackage?.name || t("hm.wz.r.standard", "Standard")}
                    </span>
                    {selectedPackage?.price_per_person && (
                      <span className="text-[11px] text-[var(--ink)]/70">
                        {money(
                          (selectedPackage as any)?.price_per_person ?? selectedPackage?.price,
                          trip.currency,
                        )}{" "}
                        {t("hm.wz.r.perPerson", "/ person")}
                      </span>
                    )}
                  </div>

                  <div className="p-3 bg-[var(--paper)]/50 border border-[var(--ink)]/10 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-[var(--ink)]/60 block">
                      {t("hm.wz.r.datesDuration", "Dates & Total Duration")}
                    </span>
                    <div className="font-bold text-sm text-[var(--ink)]">
                      {formatDateDMY(startDate) || "—"} → {formatDateDMY(standardReturnDate) || "—"}
                    </div>
                    <span className="text-[11px] text-[var(--coral)] font-semibold">
                      {tf("hm.wz.r.nightsTotal", { n: totalNights })}
                    </span>
                  </div>

                  <div className="p-3 bg-[var(--paper)]/50 border border-[var(--ink)]/10 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-[var(--ink)]/60 block">
                      {t("hm.wz.r.groupSize", "Group Size")}
                    </span>
                    <span className="font-bold text-sm text-[var(--ink)] block">
                      {travelerCount(numPax)}
                    </span>
                    <span className="text-[11px] text-[var(--ink)]/70">
                      {formatRoomSummary(rooms)}
                    </span>
                  </div>
                </div>

                {/* Cities breakdown tags & notes */}
                <div className="pt-2 border-t border-[var(--ink)]/10 flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold uppercase tracking-wider text-[10px] text-[var(--ink)]/60">
                    {t("hm.wz.r.cityStays", "City Stays:")}
                  </span>
                  {(trip.city_nights || []).map((c) => (
                    <span
                      key={c.city}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-[var(--paleblue)]/60 border border-[var(--ink)]/20 text-[11px] font-semibold"
                    >
                      <MapPin className="w-3 h-3 text-[var(--coral)]" />
                      {tf(c.nights > 1 ? "hm.wz.r.cityNightMany" : "hm.wz.r.cityNightOne", {
                        city: c.city,
                        n: c.nights,
                      })}
                    </span>
                  ))}
                </div>

                {wantsPreNight && (
                  <div className="p-2.5 bg-[#fefce8] border border-[#fef08a] text-xs text-[#854d0e] font-medium flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#ca8a04] shrink-0" />
                    <span>{tf("hm.wz.r.preNight", { date: preNightDate })}</span>
                  </div>
                )}
                {durationAdjust !== 0 && (
                  <div className="p-2.5 bg-[var(--paleblue)]/40 border border-[var(--ink)]/20 text-xs text-[var(--ink)]/80 font-medium flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[var(--coral)] shrink-0" />
                    <span>{tf("hm.wz.r.durationAdjusted", { n: durationAdjust })}</span>
                  </div>
                )}
              </div>

              {/* 2. Travelers Roster & Room Allocation Card */}
              <div className="border-2 border-[var(--ink)] bg-white p-5 shadow-[4px_4px_0_0_var(--ink)] space-y-4">
                <div className="flex items-center justify-between border-b-2 border-[var(--ink)]/10 pb-3">
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-[var(--coral)] shrink-0" aria-hidden />
                    <h4 className="text-base font-bold uppercase tracking-wider text-[var(--ink)]">
                      {t("hm.wz.r.roster", "Travelers Roster & Room Allocation")}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider underline underline-offset-4 text-[var(--coral)] hover:text-[var(--ink)]"
                  >
                    {ADDONS_COPY.edit}
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  {activeTravellers.map((trav, idx) => {
                    const isLead = idx === 0;
                    return (
                      <div
                        key={idx}
                        className={`p-3.5 border-2 ${isLead ? "border-[var(--ink)] bg-[var(--paleblue)]/20" : "border-[var(--ink)]/20 bg-[var(--paper)]/30"} space-y-2`}
                      >
                        <div className="flex items-center justify-between gap-2 border-b border-[var(--ink)]/10 pb-1.5">
                          <span className="font-bold uppercase tracking-wider text-[11px] text-[var(--ink)]">
                            {isLead ? (
                              <>
                                <Star className="inline w-3 h-3 align-[-1px] mr-1 fill-current" aria-hidden="true" />
                                {t("hm.wz.r.leadBuyer", "Lead Traveler / Buyer")}
                              </>
                            ) : (
                              tf("hm.wz.r.travelerN", { n: idx + 1 })
                            )}
                          </span>
                          {isLead && (
                            <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-widest bg-[var(--coral)] text-white">
                              {t("hm.wz.r.primaryContact", "Primary Contact")}
                            </span>
                          )}
                        </div>

                        <div className="space-y-1">
                          <div className="font-bold text-sm text-[var(--ink)]">
                            {trav.first_name || trav.last_name
                              ? `${trav.first_name} ${trav.last_name}`.trim()
                              : t("hm.wz.r.namePending", "Name pending")}
                          </div>
                          {trav.email && (
                            <div className="text-[11px] text-[var(--ink)]/70 flex items-center gap-1.5">
                              <span className="font-semibold">{t("hm.wz.r.email", "Email:")}</span>{" "}
                              {trav.email}
                            </div>
                          )}
                          {trav.phone && (
                            <div className="text-[11px] text-[var(--ink)]/70 flex items-center gap-1.5">
                              <span className="font-semibold">{t("hm.wz.r.phone", "Phone:")}</span>{" "}
                              {trav.phone}
                            </div>
                          )}
                          {trav.passport_number && (
                            <div className="text-[11px] text-[var(--ink)]/70 flex items-center gap-1.5">
                              <span className="font-semibold">
                                {t("hm.wz.r.passport", "Passport / ID:")}
                              </span>{" "}
                              {trav.passport_number}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="p-3 bg-[var(--paper)]/60 border border-[var(--ink)]/20 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <Bed className="w-4 h-4 text-[var(--coral)] shrink-0" />
                    <span className="font-bold uppercase tracking-wider text-[var(--ink)]">
                      {t("hm.wz.r.roomSetup", "Room Setup:")}
                    </span>
                    <span className="font-medium text-[var(--ink)]/80">
                      {formatRoomSummary(rooms)}
                    </span>
                  </div>
                  <span className="text-[11px] text-[var(--ink)]/60 font-semibold">
                    {tf("hm.wz.r.totalBeds", { n: bedsFor(rooms) })}
                  </span>
                </div>
              </div>

              {/* 3. Accommodations & Stays Card */}
              {trip.city_nights && trip.city_nights.length > 0 && (
                <div className="border-2 border-[var(--ink)] bg-white p-5 shadow-[4px_4px_0_0_var(--ink)] space-y-4">
                  <div className="flex items-center justify-between border-b-2 border-[var(--ink)]/10 pb-3">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-5 h-5 text-[var(--coral)] shrink-0" aria-hidden />
                      <h4 className="text-base font-bold uppercase tracking-wider text-[var(--ink)]">
                        {t("hm.wz.r.accommodations", "Accommodations & Stays")}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider underline underline-offset-4 text-[var(--coral)] hover:text-[var(--ink)]"
                    >
                      {ADDONS_COPY.edit}
                    </button>
                  </div>

                  <div className="space-y-3 text-xs">
                    {trip.city_nights.map((c) => {
                      const rooms = getCityRooms(c.city);
                      const beds = getCityAccommodatedBeds(c.city);
                      const nights = nightsByCity[c.city] ?? 1;
                      const cDays = cityDaysMap[c.city] || [];
                      const selfDaysInCity = cDays.filter((d) => !!selfBookedDays[d.dayNumber]);
                      const allSelfInCity =
                        cDays.length > 0 && selfDaysInCity.length === cDays.length;
                      const cityTotal = allSelfInCity ? 0 : getCityTotalHotelPrice(c.city);

                      return (
                        <div
                          key={c.city}
                          className="p-3.5 bg-[var(--paper)]/40 border border-[var(--ink)]/15 space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ink)]/10 pb-2">
                            <div className="flex items-center gap-2">
                              <span className="font-bold uppercase text-sm text-[var(--ink)]">
                                {c.city}
                              </span>
                              <span className="px-2 py-0.5 bg-[var(--paleblue)] text-[10px] font-bold border border-[var(--ink)]/20">
                                {nightsShort(nights)}
                              </span>
                              <span className="px-2 py-0.5 bg-white text-[10px] font-semibold border border-[var(--ink)]/20">
                                {allSelfInCity
                                  ? t("hm.wz.selfLodging", "Self-Arranged Lodging")
                                  : tf("hm.wz.r.bedsPax", { beds, n: numPax })}
                              </span>
                            </div>
                            <span className="font-bold text-[var(--coral)] text-sm">
                              {allSelfInCity
                                ? t("hm.wz.selfLodging", "Self-Arranged Lodging")
                                : rooms.length > 0
                                  ? money(cityTotal, trip.currency)
                                  : t("hm.wz.r.stdHotel", "Standard program hotel included")}
                            </span>
                          </div>

                          {selfDaysInCity.length > 0 && (
                            <div className="p-2.5 bg-[#ecfdf5] border border-[#047857]/40 space-y-1">
                              <div className="flex items-center gap-1.5 text-xs font-bold text-[#047857] uppercase tracking-wider">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                {t("hm.wz.bookYourHotelSelf", "Book Your Hotel (Self-Arranged Lodging)")}
                              </div>
                              <p className="text-[11px] text-[var(--ink)]/80">
                                {allSelfInCity
                                  ? t(
                                      "hm.wz.selfCityAll",
                                      "All days in this city will be arranged independently by the traveler.",
                                    )
                                  : t(
                                      "hm.wz.selfCityDays",
                                      "Customer will arrange own accommodation on: ",
                                    ) +
                                    selfDaysInCity
                                      .map(
                                        (d) =>
                                          `${tf("trip.day", { n: d.dayNumber })}${d.dateStr ? ` (${d.dateStr})` : ""}`,
                                      )
                                      .join(", ")}
                              </p>
                            </div>
                          )}

                          {rooms.length > 0 ? (
                            <div className="space-y-2 pt-1 text-[11px]">
                              {rooms.map((r, ri) => (
                                <div
                                  key={ri}
                                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 p-2 bg-white border border-[var(--ink)]/10"
                                >
                                  <div>
                                    <span className="font-bold text-sm text-[var(--ink)] block">
                                      {r.quantity} × {r.hotel.name} ·{" "}
                                      {FORMULA_COPY.bedType(r.hotel.bed_type)}
                                    </span>
                                    <span className="text-[var(--ink)]/60 text-[11px]">
                                      {tf("hm.wz.r.capacity", {
                                        cap: r.capacity,
                                        beds: r.capacity * r.quantity,
                                        price: money(r.hotel.price_per_night, trip.currency),
                                      })}
                                    </span>
                                  </div>
                                  <span className="font-bold text-xs text-[var(--ink)]">
                                    {money(r.subtotal, trip.currency)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="text-[11px] text-[var(--ink)]/50 italic">
                              {t("hm.wz.r.stdHotel", "Standard program hotel included")}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 4. Flights Breakdown Card */}
              <div className="border-2 border-[var(--ink)] bg-white p-5 shadow-[4px_4px_0_0_var(--ink)] space-y-4">
                <div className="flex items-center justify-between border-b-2 border-[var(--ink)]/10 pb-3">
                  <div className="flex items-center gap-2">
                    <Plane className="w-5 h-5 text-[var(--coral)] shrink-0" aria-hidden />
                    <h4 className="text-base font-bold uppercase tracking-wider text-[var(--ink)]">
                      {t("hm.wz.r.flights", "Flight Arrangements")}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider underline underline-offset-4 text-[var(--coral)] hover:text-[var(--ink)]"
                  >
                    {ADDONS_COPY.edit}
                  </button>
                </div>

                {flightMode === "own" && (
                  <div className="text-xs text-[var(--ink)]/80 p-4 bg-[var(--paper)]/60 border-2 border-[var(--ink)]/20 space-y-1">
                    <div className="font-bold text-sm text-[var(--ink)] uppercase flex items-center gap-1.5">
                      <Plane className="w-4 h-4 text-[var(--coral)]" />
                      {t("hm.wz.r.ownFlights", "Customer Managing Own Flights")}
                    </div>
                    <p className="text-[11px] text-[var(--ink)]/70">
                      {tf("hm.wz.r.ownFlightsBody", { date: formatDateDMY(startDate) })}
                    </p>
                  </div>
                )}

                {flightMode === "recommended" && selectedFlight && (
                  <div className="border-2 border-[var(--ink)]/20 p-4 bg-[var(--paper)]/40 text-xs space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ink)]/10 pb-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-base uppercase text-[var(--ink)]">
                          {selectedFlight.airline}
                        </span>
                        {selectedFlight.flight_number && (
                          <span className="text-xs font-semibold text-[var(--ink)]/70">
                            · {selectedFlight.flight_number}
                          </span>
                        )}
                        {selectedFlight.cabin_class && (
                          <span className="px-2 py-0.5 font-bold text-[10px] bg-[var(--ink)] text-white tracking-wider">
                            {getSiteLang() === "en"
                              ? selectedFlight.cabin_class
                              : cabinLabel(
                                  normalizeCabinClass(selectedFlight.cabin_class, selectedFlight.provider),
                                )}
                          </span>
                        )}
                        {typeof selectedFlight.stops === "number" && (
                          <span className="px-1.5 py-0.5 font-bold text-[10px] bg-[var(--paleblue)] border border-[var(--ink)]/30">
                            {selectedFlight.stops === 0
                              ? t("hm.wz.nonStop", "Non-stop direct")
                              : tf("hm.wz.stopsN", { n: selectedFlight.stops })}
                          </span>
                        )}
                      </div>
                      <span className="font-bold text-base text-[var(--coral)]">
                        {money(
                          Number(selectedFlight.total_price ?? selectedFlight.price ?? 0),
                          selectedFlight.currency ?? trip.currency,
                        )}
                      </span>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3 text-xs">
                      {flightLegs(selectedFlight).map((leg, i, legs) => (
                        <div
                          key={i}
                          className="p-2.5 bg-white border border-[var(--ink)]/10 space-y-1"
                        >
                          <span className="text-[10px] uppercase font-bold text-[var(--ink)]/50 block">
                            {flightLegLabel(legs, i, flightTripType === "multi_city", {
                              outbound: t("hm.wz.leg.outboundFlight", "Outbound Flight"),
                              returnLeg: t("hm.wz.leg.returnFlight", "Return Flight"),
                              flight: t("hm.wz.fl.flight", "Flight"),
                            })}
                            :
                          </span>
                          <div className="font-bold text-sm text-[var(--ink)]">
                            {leg.origin} → {leg.destination}
                          </div>
                          <div className="font-bold text-sm text-[var(--ink)]">
                            {fmtDT(leg.dep)} → {fmtDT(leg.arr)}
                          </div>
                          {leg.duration && (
                            <div className="text-[11px] text-[var(--ink)]/60">
                              {tf("hm.wz.duration", { d: leg.duration })}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-[var(--ink)]/10 text-[11px] text-[var(--ink)]/70 flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span className="flex items-center gap-1 font-semibold text-[var(--ink)]/90">
                        <Luggage className="w-3.5 h-3.5 text-[var(--coral)] shrink-0" aria-hidden />
                        <strong>{BAGGAGE_COPY.allowance}:</strong>{" "}
                        {getOverallBaggageSummary(selectedFlight, BAGGAGE_COPY).summary}
                      </span>
                      <span>
                        <strong>{t("hm.wz.r.serviceFee", "Service Fee:")}</strong>{" "}
                        {money(trip.flight_service_fee ?? 80, trip.currency)}
                      </span>
                    </div>
                  </div>
                )}

                {flightMode === "arrange" && (
                  <div className="border-2 border-[var(--ink)]/20 p-4 bg-[var(--paper)]/40 text-xs space-y-2">
                    <div className="font-bold text-sm uppercase text-[var(--ink)]">
                      {t("hm.wz.r.arrangeTitle", "Flight Booking Service Requested")}
                    </div>
                    <p className="text-[11px] text-[var(--ink)]/70">
                      {t(
                        "hm.wz.r.arrangeBody",
                        "Our flight concierge team will search options according to your preferences and provide a personalized quote after reservation.",
                      )}
                    </p>
                    <pre className="text-xs text-[var(--ink)]/80 whitespace-pre-wrap font-mono bg-white p-3 border border-[var(--ink)]/20">
                      {composeFlightNotes() ?? "—"}
                    </pre>
                  </div>
                )}
              </div>

              {/* 5. Add-ons & Carbon CO2 Card */}
              {((trip.addons && trip.addons.some((a) => (addonQty[a.id] ?? 0) > 0)) ||
                (co2Enabled && co2Amount > 0)) && (
                <div className="border-2 border-[var(--ink)] bg-white p-5 shadow-[4px_4px_0_0_var(--ink)] space-y-4">
                  <div className="flex items-center justify-between border-b-2 border-[var(--ink)]/10 pb-3">
                    <div className="flex items-center gap-2">
                      <Leaf className="w-5 h-5 text-[var(--coral)] shrink-0" aria-hidden />
                      <h4 className="text-base font-bold uppercase tracking-wider text-[var(--ink)]">
                        {t("hm.wz.r.addonsTitle", "Add-ons, Insurance & Eco-Contribution")}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider underline underline-offset-4 text-[var(--coral)] hover:text-[var(--ink)]"
                    >
                      {ADDONS_COPY.edit}
                    </button>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    {(trip.addons || [])
                      .filter((a) => (addonQty[a.id] ?? 0) > 0)
                      .map((a) => {
                        const line = addonLines.find((l) => l.id === a.id);
                        const total = line?.amount ?? 0;
                        return (
                          <div
                            key={a.id}
                            className="flex items-center justify-between p-3 bg-[var(--paper)]/40 border border-[var(--ink)]/15"
                          >
                            <div>
                              <span className="font-bold text-sm text-[var(--ink)] block">
                                {(a as any).name || a.title}
                              </span>
                              {a.description && (
                                <span className="text-[11px] text-[var(--ink)]/60 line-clamp-1">
                                  {a.description}
                                </span>
                              )}
                              {line?.formula && (
                                <span className="text-[11px] text-[var(--ink)]/60 block tabular-nums">
                                  {line.formula}
                                </span>
                              )}
                            </div>
                            <span className="font-bold text-sm text-[var(--ink)]">
                              {money(total, trip.currency)}
                            </span>
                          </div>
                        );
                      })}

                    {co2Enabled && co2Amount > 0 && (
                      <div className="flex items-center justify-between p-3 bg-[#ecfdf5] border border-[#a7f3d0]">
                        <div className="flex items-center gap-2">
                          <Leaf className="w-4 h-4 text-[#047857] shrink-0" />
                          <div>
                            <span className="font-bold text-sm text-[#047857] block">
                              {t("hm.wz.r.co2Long", "Save Carbon CO₂ (Voluntary Climate Contribution)")}
                            </span>
                            <span className="text-[11px] text-[#047857]/80">
                              {t(
                                "hm.wz.r.co2Body",
                                "Your contribution directly supports certified carbon mitigation and climate projects.",
                              )}
                            </span>
                          </div>
                        </div>
                        <span className="font-bold text-sm text-[#047857]">
                          {money(co2Amount, trip.currency)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 6. Master Price Breakdown & Cart Table */}
              <div className="border-2 border-[var(--ink)] bg-white p-5 shadow-[4px_4px_0_0_var(--ink)] space-y-4">
                <div className="flex items-center justify-between border-b-2 border-[var(--ink)]/10 pb-3">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-[var(--coral)] shrink-0" aria-hidden />
                    <h4 className="text-base font-bold uppercase tracking-wider text-[var(--ink)]">
                      {t("hm.wz.r.cartTitle", "Itemized Price Breakdown & Cart Summary")}
                    </h4>
                  </div>
                  <span className="text-xs font-bold text-[var(--ink)]/60 uppercase">
                    {tf("hm.wz.r.currency", { c: quote?.breakdown.currency ?? trip.currency })}
                  </span>
                </div>

                {quoteLoading && !quote ? (
                  <div className="p-8 text-center text-sm text-[var(--ink)]/60 font-medium">
                    {t("hm.wz.r.calculating", "Calculating final quote breakdown…")}
                  </div>
                ) : quote ? (
                  <div className="space-y-4">
                    {(() => {
                      const cartRows = (
                        [
                          {
                            label: selectedPackage
                              ? tf("hm.wz.landNamed", { name: selectedPackage.name })
                              : t("hm.wz.r.landBase", "Land Base Program"),
                            meta: tf(numPax > 1 ? "hm.wz.r.travNightsMany" : "hm.wz.r.travNightsOne", {
                              n: numPax,
                              nights: totalNights,
                            }),
                            quantity: numPax,
                            amount: quote.breakdown.land,
                            formulas: breakdownFormulas.land,
                          },
                          ...(quote.breakdown.duration_adjust
                            ? [
                                {
                                  label: t("hm.wz.r.durationAdjustment", "Trip Duration Adjustment"),
                                  meta: tf("hm.wz.r.adjustNight", {
                                    n: durationAdjust > 0 ? `+${durationAdjust}` : durationAdjust,
                                  }),
                                  quantity: 1,
                                  amount: quote.breakdown.duration_adjust,
                                  formulas: breakdownFormulas.duration_adjust,
                                },
                              ]
                            : []),
                          ...(quote.breakdown.hotels
                            ? [
                                {
                                  label: t("hm.wz.r.hotelAccommodations", "Hotel Accommodations"),
                                  meta: Object.keys(selectedHotels).length
                                    ? Object.keys(selectedHotels).join(", ")
                                    : undefined,
                                  quantity: Object.keys(selectedHotels).length || 1,
                                  amount: quote.breakdown.hotels,
                                  formulas: breakdownFormulas.hotels,
                                },
                              ]
                            : []),
                          ...(quote.breakdown.flights
                            ? [
                                {
                                  label: selectedFlight
                                    ? `${selectedFlight.airline} — ${
                                        (flightPax.adults || 0) +
                                          (flightPax.youths || 0) +
                                          (flightPax.children || 0) ===
                                        numPax
                                          ? tf("hm.wz.r.allTravelers", { n: numPax })
                                          : tf("hm.wz.r.someTravelers", {
                                              x:
                                                (flightPax.adults || 0) +
                                                (flightPax.youths || 0) +
                                                (flightPax.children || 0),
                                              n: numPax,
                                            })
                                      }`
                                    : t("hm.wz.r.flights", "Flight Arrangements"),
                                  meta: selectedFlight
                                    ? `${cabinLabel(normalizeCabinClass(selectedFlight.cabin_class, selectedFlight.provider))} · ${flightRoute(selectedFlight)}`
                                    : undefined,
                                  details: [
                                    ...flightLegs(selectedFlight).map((leg, i, legs) =>
                                      [
                                        `${flightLegLabel(legs, i, flightTripType === "multi_city", { outbound: t("hm.wz.leg.outbound", "Outbound"), returnLeg: t("hm.wz.leg.return", "Return"), flight: t("hm.wz.fl.flight", "Flight") })}: ${leg.origin} → ${leg.destination}`,
                                        leg.dep
                                          ? `${fmtDT(leg.dep)}${leg.arr ? ` → ${fmtDT(leg.arr)}` : ""}`
                                          : "",
                                        leg.flightNumber ?? "",
                                        leg.duration ?? "",
                                      ]
                                        .filter(Boolean)
                                        .join(" · "),
                                    ),
                                    `${BAGGAGE_COPY.allowance}: ${getOverallBaggageSummary(selectedFlight, BAGGAGE_COPY).summary}`,
                                  ],
                                  quantity:
                                    (flightPax.adults || 0) +
                                    (flightPax.youths || 0) +
                                    (flightPax.children || 0),
                                  amount: quote.breakdown.flights,
                                  formulas: breakdownFormulas.flights,
                                },
                              ]
                            : []),
                          ...(quote.breakdown.flight_fees
                            ? [
                                {
                                  label: FORMULA_COPY.flightServiceFee,
                                  meta: undefined,
                                  quantity:
                                    (flightPax.adults || 0) +
                                    (flightPax.youths || 0) +
                                    (flightPax.children || 0) +
                                    (flightPax.infants || 0),
                                  amount: quote.breakdown.flight_fees,
                                  formulas: breakdownFormulas.flight_fees,
                                },
                              ]
                            : []),
                          // One row per add-on, by name (the id stays internal), when the
                          // lines reproduce the quoted total; otherwise a single summed row.
                          ...(quote.breakdown.addons
                            ? addonLinesMatch
                              ? addonLines.map((l) => ({
                                  label: l.title,
                                  meta: FORMULA_COPY.itineraries,
                                  quantity: l.qty,
                                  amount: l.amount,
                                  formulas: l.formula ? [l.formula] : [],
                                }))
                              : [
                                  {
                                    label: FORMULA_COPY.itineraries,
                                    meta: addonLines
                                      .map((l) => `${l.title} (×${l.qty})`)
                                      .join(", "),
                                    quantity: addonLines.reduce((s, l) => s + l.qty, 0) || 1,
                                    amount: quote.breakdown.addons,
                                  },
                                ]
                            : []),
                          ...(quote.breakdown.co2_offset
                            ? [
                                {
                                  label: t("hm.wz.r.co2Long", "Save Carbon CO₂ (Voluntary Climate Contribution)"),
                                  meta: undefined,
                                  quantity: 1,
                                  amount: quote.breakdown.co2_offset,
                                },
                              ]
                            : []),
                          ...(quote.breakdown.pre_night
                            ? [
                                {
                                  label: t("hm.wz.r.extraPreNight", "Extra Pre-Departure Night"),
                                  meta: preNightDate || undefined,
                                  quantity: 1,
                                  amount: quote.breakdown.pre_night,
                                  formulas: breakdownFormulas.pre_night,
                                },
                              ]
                            : []),
                        ] as Array<{
                          label: string;
                          meta?: string;
                          details?: string[];
                          quantity: number;
                          amount: number;
                          formulas?: string[];
                        }>
                      ).filter((item) => Number(item.amount || 0) !== 0);

                      return (
                        <div className="border-2 border-[var(--ink)] overflow-x-auto">
                          <table className="w-full text-left text-xs sm:text-sm min-w-[360px]">
                            <thead className="bg-[var(--ink)] text-white text-[11px] uppercase tracking-wider">
                              <tr>
                                <th className="p-3">{t("hm.wz.r.colDescription", "Description / Service")}</th>
                                <th className="p-3 text-center">{t("hm.wz.r.colQty", "Qty / Pax")}</th>
                                <th className="p-3 text-right">{t("hm.wz.r.colAmount", "Amount")}</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--ink)]/10 bg-white">
                              {cartRows.map((item, i) => (
                                <tr
                                  key={i}
                                  className="hover:bg-[var(--paleblue)]/20 transition-colors"
                                >
                                  <td className="p-3 font-medium text-[var(--ink)]">
                                    <span className="font-bold">{item.label}</span>
                                    {item.meta && (
                                      <span className="text-xs text-[var(--ink)]/60 block mt-0.5">
                                        {item.meta}
                                      </span>
                                    )}
                                    {item.details?.map((line, di) => (
                                      <span
                                        key={di}
                                        className="text-[11px] text-[var(--ink)]/60 block mt-0.5 tabular-nums"
                                      >
                                        {line}
                                      </span>
                                    ))}
                                    {item.formulas?.map((line) => (
                                      <span
                                        key={line}
                                        className="text-xs text-[var(--ink)]/80 font-semibold block mt-0.5 tabular-nums"
                                      >
                                        {line}
                                      </span>
                                    ))}
                                  </td>
                                  <td className="p-3 text-center text-[var(--ink)]/70 font-semibold">
                                    {item.quantity ? `×${item.quantity}` : "—"}
                                  </td>
                                  <td className="p-3 text-right font-bold text-[var(--ink)] text-sm">
                                    {money(item.amount, quote.breakdown.currency)}
                                  </td>
                                </tr>
                              ))}

                              {/* 1. Subtotal Row */}
                              <tr className="bg-[var(--paper)]/60 font-bold border-t-2 border-[var(--ink)]/30 text-[var(--ink)]">
                                <td className="p-3 font-bold">
                                  {SUMMARY_COPY.subtotal ?? "Subtotal"}
                                </td>
                                <td className="p-3 text-center font-bold">—</td>
                                <td className="p-3 text-right font-bold text-sm">
                                  {money(
                                    calculatedSummary?.subtotal ?? 0,
                                    quote.breakdown.currency,
                                  )}
                                </td>
                              </tr>

                              {/* 2. Discount Row (if discount > 0) */}
                              {(calculatedSummary?.discount ?? 0) > 0 && (
                                <tr className="bg-[#ecfdf5] text-[#047857]">
                                  <td className="p-3 font-bold">
                                    <span className="inline-flex items-center gap-1">
                                      <Tag className="w-3.5 h-3.5" />
                                      {SUMMARY_COPY.discount ?? "Discount"} (
                                      {discountCode.trim().toUpperCase()})
                                    </span>
                                  </td>
                                  <td className="p-3 text-center font-bold">—</td>
                                  <td className="p-3 text-right font-bold text-sm">
                                    -
                                    {money(
                                      calculatedSummary?.discount ?? 0,
                                      quote.breakdown.currency,
                                    )}
                                  </td>
                                </tr>
                              )}

                              {/* 3. Card fee row — ONLY when paymentMethod === "card" */}
                              {calculatedSummary?.isCard &&
                                (calculatedSummary?.cardFee ?? 0) > 0 && (
                                  <tr className="hover:bg-[var(--paleblue)]/20 transition-colors">
                                    <td className="p-3 font-medium text-[var(--ink)]">
                                      <span className="font-bold">
                                        {FORMULA_COPY.cardFee(calculatedSummary.cardFeePercent)}
                                      </span>
                                      <span className="text-xs text-[var(--ink)]/60 block mt-0.5">
                                        {FORMULA_COPY.cardFeeOnTotal}
                                      </span>
                                      <span className="text-xs text-[var(--ink)]/80 font-semibold block mt-0.5 tabular-nums">
                                        {calculatedSummary.cardFeePercent}% ×{" "}
                                        {money(
                                          calculatedSummary.discountedSubtotal,
                                          quote.breakdown.currency,
                                        )}{" "}
                                        ={" "}
                                        {money(calculatedSummary.cardFee, quote.breakdown.currency)}
                                      </span>
                                    </td>
                                    <td className="p-3 text-center text-[var(--ink)]/70 font-semibold">
                                      —
                                    </td>
                                    <td className="p-3 text-right font-bold text-[var(--ink)] text-sm">
                                      +{money(calculatedSummary.cardFee, quote.breakdown.currency)}
                                    </td>
                                  </tr>
                                )}
                            </tbody>
                            <tfoot className="bg-[var(--paper)] font-bold border-t-2 border-[var(--ink)]">
                              <tr>
                                <td
                                  colSpan={2}
                                  className="p-4 text-base uppercase text-[var(--ink)]"
                                >
                                  {SUMMARY_COPY.grandTotal}
                                </td>
                                <td className="p-4 text-right text-xl font-bold text-[var(--coral)]">
                                  {money(
                                    calculatedSummary?.grandTotal ?? quote.breakdown.grand_total,
                                    quote.breakdown.currency,
                                  )}
                                </td>
                              </tr>
                            </tfoot>
                          </table>
                        </div>
                      );
                    })()}

                    {/* Milestone Payment Schedule Card */}
                    <div className="p-5 bg-[var(--paleblue)] border-2 border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)] space-y-3 text-xs">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--ink)]/20 pb-2.5">
                        <span className="font-bold uppercase tracking-wider text-sm text-[var(--ink)] flex items-center gap-1.5">
                          <CreditCard className="w-4 h-4 text-[var(--coral)]" />
                          {paymentPlan === "full"
                            ? FORMULA_COPY.planFull
                            : FORMULA_COPY.planDeposit}
                        </span>
                        <div className="text-right">
                          <span className="text-[10px] uppercase font-bold text-[var(--ink)]/60 block">
                            {t("hm.wz.r.dueToday", "Due Today to Confirm Booking:")}
                          </span>
                          <span className="font-bold text-lg text-[var(--coral)]">
                            {money(
                              calculatedSummary?.dueNow ?? quote.breakdown.due_now,
                              quote.breakdown.currency,
                            )}
                          </span>
                        </div>
                      </div>

                      {/* Payment option — chosen here on Review; the Payment step just collects the payment.
                          Radio-style cards: pointer + hover lift, filled radio and coral border when selected. */}
                      <div className="bg-white border-2 border-[var(--ink)] p-4 sm:p-5 shadow-[4px_4px_0_0_var(--ink)]">
                        <div
                          id="payment-option-label"
                          className="text-sm font-bold uppercase tracking-wider mb-3"
                        >
                          {FORMULA_COPY.paymentOption}
                        </div>
                        <div
                          role="radiogroup"
                          aria-labelledby="payment-option-label"
                          className="grid sm:grid-cols-2 gap-3"
                        >
                          {[
                            {
                              key: "deposit" as const,
                              title: FORMULA_COPY.depositTitle,
                              body: `${
                                depositPerPerson > 0
                                  ? FORMULA_COPY.depositNow(money(depositPerPerson, trip.currency))
                                  : FORMULA_COPY.depositFallback
                              }${FORMULA_COPY.depositRest}`,
                            },
                            {
                              key: "full" as const,
                              title: FORMULA_COPY.fullTitle,
                              body: FORMULA_COPY.fullBody,
                            },
                          ].map((opt) => {
                            const selected = paymentPlan === opt.key;
                            return (
                              <button
                                key={opt.key}
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                onClick={() => setPaymentPlan(opt.key)}
                                className={`group w-full text-left border-2 p-4 flex items-start gap-3 cursor-pointer transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--coral)] focus-visible:ring-offset-2 ${
                                  selected
                                    ? "border-[var(--coral)] bg-[var(--paleblue)]/50 shadow-[3px_3px_0_0_var(--ink)]"
                                    : "border-[var(--ink)]/30 bg-white hover:border-[var(--ink)] hover:shadow-[3px_3px_0_0_var(--ink)] hover:-translate-x-px hover:-translate-y-px"
                                }`}
                              >
                                <span
                                  aria-hidden
                                  className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                                    selected
                                      ? "border-[var(--coral)]"
                                      : "border-[var(--ink)]/40 group-hover:border-[var(--ink)]"
                                  }`}
                                >
                                  {selected && (
                                    <span className="w-2.5 h-2.5 rounded-full bg-[var(--coral)]" />
                                  )}
                                </span>
                                <span className="min-w-0">
                                  <span
                                    className={`block text-sm font-bold uppercase ${selected ? "text-[var(--coral)]" : "text-[var(--ink)]"}`}
                                  >
                                    {opt.title}
                                  </span>
                                  <span className="block text-sm text-[var(--ink)]/70 mt-1 leading-snug">
                                    {opt.body}
                                  </span>
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {paymentPlan === "deposit" && (quote.breakdown.pending_balance ?? 0) > 0 && (
                        <div className="space-y-1 pt-1">
                          <div className="flex justify-between text-xs text-[var(--ink)]/90 font-semibold">
                            <span>{t("hm.wz.r.remaining", "Remaining Balance (Due before departure):")}</span>
                            <span className="text-sm font-bold text-[var(--ink)]">
                              {money(
                                quote.breakdown.pending_balance ?? 0,
                                quote.breakdown.currency,
                              )}
                            </span>
                          </div>
                          <p className="text-[11px] text-[var(--ink)]/60">
                            {t(
                              "hm.wz.r.reminders",
                              "We will send payment reminders with detailed instructions before each installment deadline.",
                            )}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                ) : null}
              </div>

              {/* 7A. Discount Code / Voucher Card */}
              <div className="border-2 border-[var(--ink)] bg-white p-5 shadow-[4px_4px_0_0_var(--ink)] space-y-3">
                <div className="flex items-center gap-2 text-base font-bold uppercase tracking-[0.12em] text-[var(--ink)]">
                  <Tag className="w-5 h-5 text-[var(--coral)] shrink-0" aria-hidden />
                  {t("hm.wz.r.discountTitle", "Discount Code / Voucher")}
                </div>
                <p className="text-xs text-[var(--ink)]/70">
                  {t(
                    "hm.wz.r.discountIntro",
                    "If you have a promotional discount voucher, seasonal campaign coupon, or gift code, enter it below.",
                  )}
                </p>
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                  <input
                    value={discountCode}
                    placeholder={t("hm.wz.r.discountPh", "DISCOUNT / VOUCHER CODE")}
                    onChange={(e) => setDiscountCode(e.target.value)}
                    className={FIELD + " w-full sm:w-80 uppercase font-bold tracking-wider"}
                  />
                  {discountCode.trim() && quoteLoading && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink)]/70 bg-[var(--paleblue)]/40 px-3 py-2 border border-[var(--ink)]/20">
                      <Loader2 className="w-4 h-4 shrink-0 animate-spin text-[var(--ink)]/60" />
                      {t("hm.wz.r.discountChecking", "Verifying discount code…")}
                    </span>
                  )}
                  {discountCode.trim() && !quoteLoading && quote?.discount_code_valid === true && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#047857] bg-[#ecfdf5] px-3 py-2 border border-[#a7f3d0]">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      {quote.discount_code_message ||
                        t("hm.wz.r.discountOk", "Discount code verified and applied to your total")}
                    </span>
                  )}
                  {discountCode.trim() &&
                    !quoteLoading &&
                    quote &&
                    quote.discount_code_valid === false && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#b91c1c] bg-[#fef2f2] px-3 py-2 border border-[#fecaca]">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        {quote.discount_code_message ||
                          t("hm.wz.r.discountBad", "Invalid discount code")}
                      </span>
                    )}
                </div>
              </div>

              {/* 7B. Promotion Passport – Artchitectours Card */}
              <div className="border-2 border-[var(--ink)] bg-white p-5 shadow-[4px_4px_0_0_var(--ink)] space-y-3">
                <div className="flex items-center gap-2 text-base font-bold uppercase tracking-[0.12em] text-[var(--ink)]">
                  <ShieldCheck className="w-5 h-5 text-[var(--coral)] shrink-0" aria-hidden />
                  {t("hm.wz.r.passportTitle", "Promotion Passport – Artchitectours")}
                </div>
                <p className="text-xs text-[var(--ink)]/70">
                  {t(
                    "hm.wz.r.passportIntro",
                    "If you are booking as part of an institutional group, architect college / association, university delegation, or private corporate program, enter your private Artchitectours promotion passport here.",
                  )}
                </p>
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                  <input
                    value={promotionPassword}
                    placeholder={t("hm.wz.r.passportPh", "PROMOTION PASSPORT")}
                    onChange={(e) => setPromotionPassword(e.target.value)}
                    className={FIELD + " w-full sm:w-80 uppercase font-bold tracking-wider"}
                  />
                  {promotionPassword.trim() && quoteLoading && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink)]/70 bg-[var(--paleblue)]/40 px-3 py-2 border border-[var(--ink)]/20">
                      <Loader2 className="w-4 h-4 shrink-0 animate-spin text-[var(--ink)]/60" />
                      {t("hm.wz.r.passportChecking", "Verifying promotion passport…")}
                    </span>
                  )}
                  {promotionPassword.trim() &&
                    !quoteLoading &&
                    quote?.promotion_password_valid === true && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#047857] bg-[#ecfdf5] px-3 py-2 border border-[#a7f3d0]">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        {quote.promotion_password_message ||
                          t(
                            "hm.wz.r.passportOk",
                            "Promotion passport verified for private / institutional access",
                          )}
                      </span>
                    )}
                  {promotionPassword.trim() &&
                    !quoteLoading &&
                    quote &&
                    quote.promotion_password_valid === false && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#b91c1c] bg-[#fef2f2] px-3 py-2 border border-[#fecaca]">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        {quote.promotion_password_message ||
                          t("hm.wz.r.passportBad", "Invalid promotion passport")}
                      </span>
                    )}
                </div>
              </div>

              {/* 8. Newsletter Subscription Opt-in Card */}
              <div className="border-2 border-[var(--ink)] bg-white p-5 shadow-[4px_4px_0_0_var(--ink)] space-y-3">
                <div className="flex items-center gap-2 text-base font-bold uppercase tracking-[0.12em] text-[var(--ink)]">
                  <Mail className="w-5 h-5 text-[var(--coral)] shrink-0" aria-hidden />
                  {t("hm.wz.r.newsletterTitle", "Artchitectours Newsletter")}
                </div>
                <label className="flex items-start gap-3.5 cursor-pointer p-3 bg-[var(--paper)]/40 border border-[var(--ink)]/15 hover:bg-[var(--paleblue)]/20 transition-colors">
                  <input
                    type="checkbox"
                    checked={newsletterOptIn}
                    onChange={(e) => setNewsletterOptIn(e.target.checked)}
                    className="w-5 h-5 mt-0.5 accent-[var(--coral)] rounded-none border-2 border-[var(--ink)] cursor-pointer shrink-0"
                  />
                  <div className="space-y-1">
                    <span className="text-sm font-semibold text-[var(--ink)] leading-snug block">
                      {t(
                        "hm.wz.r.newsletterBody",
                        "Subscribe to the Artchitectours newsletter to receive curated architectural itineraries, private tour invitations, and seasonal subscriber offers.",
                      )}
                    </span>
                    <span className="text-[11px] text-[var(--ink)]/60 block">
                      {t(
                        "hm.wz.r.newsletterNote",
                        "You can unsubscribe at any time with one click in the footer of any email.",
                      )}
                    </span>
                  </div>
                </label>
              </div>

              {/* 9. Personal Data & Privacy Consent Card (Required) */}
              <div
                className={`border-2 ${attempted[5] && !privacyConsent ? "border-[var(--coral)] bg-[#fff5f5]" : "border-[var(--ink)] bg-white"} p-5 shadow-[4px_4px_0_0_var(--ink)] space-y-3`}
              >
                <div className="flex items-center justify-between gap-2 border-b border-[var(--ink)]/10 pb-2">
                  <div className="flex items-center gap-2 text-base font-bold uppercase tracking-[0.12em] text-[var(--ink)]">
                    <ShieldCheck className="w-5 h-5 text-[var(--coral)] shrink-0" aria-hidden />
                    {t("hm.wz.r.privacyTitle", "Personal Data Protection & Booking Terms")}
                  </div>
                  <span className="px-2 py-0.5 bg-[var(--coral)] text-white text-[10px] font-bold uppercase tracking-wider">
                    {t("hm.wz.r.required", "Required")}
                  </span>
                </div>

                <label
                  className={`flex items-start gap-3.5 cursor-pointer p-3.5 border-2 ${attempted[5] && !privacyConsent ? "border-[var(--coral)] bg-white" : "border-[var(--ink)]/20 bg-[var(--paper)]/50"} hover:bg-[var(--paleblue)]/20 transition-colors`}
                >
                  <input
                    type="checkbox"
                    checked={privacyConsent}
                    onChange={(e) => setPrivacyConsent(e.target.checked)}
                    aria-invalid={attempted[5] && !privacyConsent}
                    className="w-5 h-5 mt-0.5 accent-[var(--coral)] rounded-none border-2 border-[var(--ink)] cursor-pointer shrink-0"
                  />
                  <div className="space-y-1">
                    <span className="text-sm font-bold text-[var(--ink)] leading-snug block">
                      {t(
                        "hm.wz.r.privacyConsent",
                        "I agree to the processing of my personal data in accordance with the Privacy Policy and General Booking Conditions of Artchitectours.",
                      )}
                    </span>
                    <span className="text-[11px] text-[var(--ink)]/60 block">
                      {t(
                        "hm.wz.r.privacyNote",
                        "Your data is stored securely and used solely for the fulfillment of your travel reservation.",
                      )}
                    </span>
                  </div>
                </label>

                {attempted[5] && !privacyConsent && (
                  <p
                    role="alert"
                    className="text-xs font-bold text-[var(--coral)] flex items-center gap-1.5 pt-1"
                  >
                    <TriangleAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {t(
                        "hm.wz.r.privacyError",
                        "Please accept the Personal Data processing consent and Booking Terms to proceed to Payment.",
                      )}
                    </span>
                  </p>
                )}
              </div>

              {/* 10. Trust & Safe Checkout Guarantee Banner */}
              <div className="border-2 border-[var(--ink)]/30 bg-[var(--paper)]/50 p-4 text-xs space-y-2">
                <span className="text-[10px] uppercase font-bold text-[var(--ink)]/60 tracking-wider block">
                  {t("hm.wz.r.guarantees", "Booking Guarantees & Safe Checkout")}
                </span>
                <div className="grid sm:grid-cols-3 gap-3 text-[11px] text-[var(--ink)]/80">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#047857] shrink-0" />
                    <span>{t("hm.wz.r.ssl", "256-Bit SSL Encrypted & Secure Checkout")}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-[var(--coral)] shrink-0" />
                    <span>
                      {t("hm.wz.r.registered", "Official Registered Tour Operator & Travel Agency Guarantee")}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-[var(--ink)] shrink-0" />
                    <span>
                      {t("hm.wz.r.concierge", "Dedicated Travel Concierge Assigned Upon Confirmation")}
                    </span>
                  </div>
                </div>
              </div>

              {quote?.warnings && quote.warnings.length > 0 && (
                <div className="space-y-2">
                  {quote.warnings.map((w, i) => (
                    <div
                      key={i}
                      className="p-3 bg-[#fffbeb] border border-[#fde68a] text-sm text-[#b45309] font-bold flex items-start gap-2"
                    >
                      <TriangleAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {step === 6 && (
            <div className="space-y-6">
              {/* Payment Method Selector */}
              {availableMethods.length === 0 && (
                <div
                  role="alert"
                  className="p-4 bg-[#fff5f5] border-2 border-[var(--coral)] text-sm text-[var(--coral)] font-bold"
                >
                  {PAYMENT_COPY.noPaymentMethods}
                </div>
              )}
              <div className="flex flex-wrap gap-3">
                {availableMethods.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentMethod(m)}
                    className={`border-2 border-[var(--ink)] px-5 py-3 text-base uppercase font-bold transition-all cursor-pointer ${
                      paymentMethod === m
                        ? "bg-[var(--coral)] text-white shadow-[3px_3px_0_0_var(--ink)] -translate-x-0.5 -translate-y-0.5"
                        : "bg-white text-[var(--ink)] hover:bg-[var(--paleblue)]/40 shadow-[1px_1px_0_0_var(--ink)]"
                    }`}
                  >
                    {m === "card"
                      ? PAYMENT_COPY.card
                      : m === "paypal"
                        ? PAYMENT_COPY.paypal
                        : PAYMENT_COPY.bank}
                  </button>
                ))}
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="p-4 bg-[#fff5f5] border-2 border-[var(--coral)] text-sm text-[var(--coral)] font-bold flex items-center gap-2"
                >
                  <TriangleAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{submitError}</span>
                </div>
              )}

              {/* Card Container */}
              {methodAvailable && paymentMethod === "card" && (
                <div className="border-2 border-[var(--ink)] bg-white p-6 shadow-[4px_4px_0_0_var(--ink)] space-y-4">
                  <div className="flex items-center gap-2 text-base font-bold uppercase tracking-wider text-[var(--ink)] border-b border-[var(--ink)]/10 pb-3">
                    <CreditCard className="w-5 h-5 text-[var(--coral)] shrink-0" aria-hidden />
                    <span>{PAYMENT_COPY.card}</span>
                  </div>

                  <p className="text-sm text-[var(--ink)]/80">{PAYMENT_COPY.cardDescription}</p>

                  <div className="pt-2">
                    {mounted ? (
                      <PayPalButtons
                        fundingSource={FUNDING.CARD}
                        style={{ layout: "vertical", height: 48 }}
                        disabled={submitting || !quote || quoteLoading}
                        forceReRender={[calculatedSummary?.dueNow, paymentMethod, trip?.currency]}
                        createOrder={handleMotPaypalCreateOrder}
                        onApprove={async (data, actions) =>
                          handleMotPaypalApprove(data.orderID, actions)
                        }
                        onCancel={() => setSubmitting(false)}
                        onError={() => {
                          setSubmitError(
                            (prev) =>
                              prev ?? t("hm.wz.err.paymentFailed", "Payment failed. Please try again."),
                          );
                          setSubmitting(false);
                        }}
                      />
                    ) : (
                      <div className="h-[48px] flex items-center justify-center border-2 border-[var(--ink)]/20 text-sm text-[var(--ink)]/50">
                        {PAYMENT_COPY.loadingPayment}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* PayPal Container */}
              {methodAvailable && paymentMethod === "paypal" && (
                <div className="border-2 border-[var(--ink)] bg-white p-6 shadow-[4px_4px_0_0_var(--ink)] space-y-4">
                  <div className="flex items-center gap-2 text-base font-bold uppercase tracking-wider text-[var(--ink)] border-b border-[var(--ink)]/10 pb-3">
                    <CreditCard className="w-5 h-5 text-[var(--coral)] shrink-0" aria-hidden />
                    <span>{PAYMENT_COPY.paypal}</span>
                  </div>

                  <p className="text-sm text-[var(--ink)]/80">{PAYMENT_COPY.paypalDescription}</p>

                  <div className="pt-2">
                    {mounted ? (
                      <PayPalButtons
                        fundingSource={FUNDING.PAYPAL}
                        style={{ layout: "horizontal", height: 48 }}
                        disabled={submitting || !quote || quoteLoading}
                        forceReRender={[calculatedSummary?.dueNow, paymentMethod, trip?.currency]}
                        createOrder={handleMotPaypalCreateOrder}
                        onApprove={async (data, actions) =>
                          handleMotPaypalApprove(data.orderID, actions)
                        }
                        onCancel={() => setSubmitting(false)}
                        onError={() => {
                          setSubmitError(
                            (prev) =>
                              prev ?? t("hm.wz.err.paymentFailed", "Payment failed. Please try again."),
                          );
                          setSubmitting(false);
                        }}
                      />
                    ) : (
                      <div className="h-[48px] flex items-center justify-center border-2 border-[var(--ink)]/20 text-sm text-[var(--ink)]/50">
                        {PAYMENT_COPY.loadingPayment}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Bank Transfer Container */}
              {methodAvailable &&
                paymentMethod === "bank" &&
                (() => {
                  const bankCcy = (
                    quote?.breakdown.currency ||
                    trip.currency ||
                    "EUR"
                  ).toUpperCase();
                  const instantAvailable = BANK_INSTANT_CURRENCIES.has(bankCcy);
                  return (
                    <div className="space-y-4">
                      {openbankAvailable && wireAvailable && !instantAvailable && (
                        <p className="text-xs text-[var(--ink)]/70">
                          {PAYMENT_COPY.bankInstantUnavailable(bankCcy)}
                        </p>
                      )}

                      {openbankAvailable && (
                      <div className="p-6 bg-white border-2 border-[var(--ink)] shadow-[4px_4px_0_0_var(--ink)] space-y-4">
                        <div className="flex items-center gap-2 text-base font-bold uppercase tracking-wider text-[var(--ink)] border-b border-[var(--ink)]/10 pb-3">
                          <ShieldCheck
                            className="w-5 h-5 text-[var(--coral)] shrink-0"
                            aria-hidden
                          />
                          <span>{PAYMENT_COPY.bankInstant}</span>
                        </div>
                        <p className="text-sm text-[var(--ink)]/80">
                          {PAYMENT_COPY.bankInstantDescription}
                        </p>
                        <p className="text-xs text-[var(--ink)]/65 flex gap-2">
                          <Clock className="w-4 h-4 shrink-0 mt-0.5" aria-hidden />
                          <span>{PAYMENT_COPY.bankInstantPending}</span>
                        </p>
                        <button
                          type="button"
                          disabled={submitting || !quote || quoteLoading || !instantAvailable}
                          onClick={startBankPayment}
                          className="w-full sm:w-auto bg-[var(--coral)] text-white border-2 border-[var(--ink)] shadow-[4px_4px_0_0_var(--ink)] px-8 py-4 text-base uppercase font-bold tracking-[0.16em] disabled:opacity-50 hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0_0_var(--ink)] transition-all cursor-pointer"
                        >
                          {submitting
                            ? PAYMENT_COPY.redirectingToBank
                            : quote
                              ? PAYMENT_COPY.continueToBank(
                                  money(quote.breakdown.due_now, quote.breakdown.currency),
                                )
                              : "…"}
                        </button>
                      </div>
                      )}

                      {/* Manual wire transfer (Admin → Payments → Payment methods → Bank transfer) */}
                      {wireAvailable && (
                        <div className="p-6 bg-white border-2 border-[var(--ink)] shadow-[4px_4px_0_0_var(--ink)] space-y-4">
                          <div className="flex items-center gap-2 text-base font-bold uppercase tracking-wider text-[var(--ink)] border-b border-[var(--ink)]/10 pb-3">
                            <Landmark className="w-5 h-5 text-[var(--coral)] shrink-0" aria-hidden />
                            <span>{PAYMENT_COPY.bankWire}</span>
                          </div>
                          <p className="text-sm text-[var(--ink)]/80">
                            {PAYMENT_COPY.bankWireDescription}
                          </p>
                          <div className="p-4 bg-[var(--paper)] border border-[var(--ink)]/20 text-xs space-y-2">
                            <div className="font-bold uppercase tracking-[0.1em] text-[var(--ink)]/70">
                              {PAYMENT_COPY.bankDetailsTitle}
                            </div>
                            {paymentSettings?.bank_details_configured ? (
                              <BankDetailsGrid settings={paymentSettings} />
                            ) : (
                              <p className="font-bold">{PAYMENT_COPY.bankDetailsByEmail}</p>
                            )}
                            <p className="text-[11px] text-[var(--ink)]/70">{PAYMENT_COPY.bankNote}</p>
                          </div>
                          <button
                            type="button"
                            disabled={submitting || !quote || quoteLoading}
                            onClick={submit}
                            className="w-full sm:w-auto bg-[var(--ink)] text-white border-2 border-[var(--ink)] shadow-[4px_4px_0_0_var(--coral)] px-8 py-4 text-base uppercase font-bold tracking-[0.16em] disabled:opacity-50 hover:translate-x-0.5 hover:translate-y-0.5 transition-all cursor-pointer"
                          >
                            {submitting
                              ? PAYMENT_COPY.processPayment
                              : quote
                                ? PAYMENT_COPY.reserveDue(
                                    money(quote.breakdown.due_now, quote.breakdown.currency),
                                  )
                                : "…"}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()}
            </div>
          )}

          {(step === 0 || step === 1 || step === 3) &&
            attempted[step] &&
            stepErrorCount(step) > 0 && (
              <p role="alert" className="mt-6 text-base text-[var(--coral)] font-bold">
                {travellerMessages().summary(stepErrorCount(step))}
              </p>
            )}

          {step === 4 && flightMode === "arrange" && arrangeFlightProblem() && (
            <p role="status" className="mt-6 text-base text-[var(--coral)] font-bold">
              {arrangeFlightProblem()}
            </p>
          )}

          {/* nav */}
          <div className="flex justify-between mt-10">
            <button
              type="button"
              onClick={() => {
                if (step > 0) {
                  setStep((s) => Math.max(0, s - 1));
                } else {
                  if (typeof window !== "undefined" && window.history.state?.idx > 0) {
                    router.history.back();
                  } else {
                    navigate({ to: `/make-your-own-trip/${trip.slug}` });
                  }
                }
              }}
              className="border-2 border-[var(--ink)] px-6 py-3 uppercase text-base font-bold shadow-[3px_3px_0_0_var(--ink)] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[1px_1px_0_0_var(--ink)] transition-all cursor-pointer"
            >
              {t("back", "Back")}
            </button>
            {step < STEPS.length - 1 && (
              <button
                type="button"
                disabled={step >= 2 && step !== 3 && !canNext()}
                onClick={goNext}
                className="border-2 border-[var(--ink)] px-6 py-3 uppercase text-base font-bold shadow-[3px_3px_0_0_var(--ink)] disabled:opacity-30 hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[1px_1px_0_0_var(--ink)] transition-all"
              >
                {t("hm.wz.next", "Next")}
              </button>
            )}
          </div>
        </div>

        {/* summary panel */}
        <aside className="w-full lg:w-[420px] lg:shrink-0 border-2 border-[var(--ink)] shadow-[5px_5px_0_0_var(--ink)] p-6 h-max lg:sticky lg:top-6 lg:self-start text-base bg-[var(--paper)]">
          <div className="border-b-2 border-[var(--ink)] pb-4 mb-4">
            <div className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--ink)]/60 mb-1">
              {trip.destination
                ? `${trip.destination}${trip.country ? ` · ${trip.country}` : ""}`
                : SUMMARY_COPY.title}
            </div>
            <div className="text-lg font-bold uppercase leading-tight">{trip.title}</div>
          </div>

          <div className="space-y-3 mb-5 text-sm">
            {/* Dates & Duration */}
            <div className="border border-[var(--ink)]/20 p-3 bg-white/40">
              <div className="text-xs font-bold uppercase tracking-[0.1em] text-[var(--ink)]/70 mb-1 flex items-center justify-between">
                <span>{SUMMARY_COPY.datesAndDuration}</span>
                {totalNights > 0 && (
                  <span className="text-[var(--ink)]">{SUMMARY_COPY.nights(totalNights)}</span>
                )}
              </div>
              {startDate ? (
                <div className="space-y-0.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[var(--ink)]/70">{SUMMARY_COPY.start}:</span>
                    <span className="font-medium">{formatDateDMY(startDate)}</span>
                  </div>
                  {standardReturnDate && (
                    <div className="flex justify-between">
                      <span className="text-[var(--ink)]/70">{SUMMARY_COPY.returnDate}:</span>
                      <span className="font-medium">{formatDateDMY(standardReturnDate)}</span>
                    </div>
                  )}
                  {durationAdjust !== 0 && (
                    <div className="text-[var(--ink)]/70 text-[11px]">
                      {SUMMARY_COPY.flexAdjust(durationAdjust)}
                    </div>
                  )}
                  {wantsPreNight && (
                    <div className="text-[var(--ink)]/70 text-[11px]">
                      {SUMMARY_COPY.preNight(formatDateDMY(preNightDate))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-xs text-[var(--ink)]/50 italic">
                  {SUMMARY_COPY.noDatePicked}
                </div>
              )}
            </div>

            {/* Package & Travellers */}
            <div className="border border-[var(--ink)]/20 p-3 bg-white/40">
              <div className="text-xs font-bold uppercase tracking-[0.1em] text-[var(--ink)]/70 mb-1 flex items-center justify-between">
                <span>
                  {t("hm.wz.sum.packageHeading", "Package & Travellers & Rooms")}
                </span>
                <span className="text-[var(--ink)]">{SUMMARY_COPY.peopleCount(numPax)}</span>
              </div>
              <div className="text-xs space-y-0.5">
                <div className="flex justify-between">
                  <span className="text-[var(--ink)]/70">{SUMMARY_COPY.package}:</span>
                  <span className="font-medium">{selectedPackage?.name || "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--ink)]/70">{t("hm.wz.rooms", "Rooms:")}</span>
                  <span className="font-medium">{formatRoomSummary(rooms)}</span>
                </div>
                {leadName && (
                  <div className="flex justify-between">
                    <span className="text-[var(--ink)]/70">{t("hm.wz.lead", "Lead:")}</span>
                    <span className="font-medium truncate max-w-[180px]">{leadName}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Hotels */}
            {(trip as any).cities && (trip as any).cities.length > 0 && (
              <div className="border border-[var(--ink)]/20 p-3 bg-white/40">
                <div className="text-xs font-bold uppercase tracking-[0.1em] text-[var(--ink)]/70 mb-1">
                  {SUMMARY_COPY.hotels}
                </div>
                <div className="space-y-1 text-xs">
                  {(trip as any).cities.map((c: any) => {
                    const h = selectedHotels[c.name];
                    return (
                      <div key={c.name} className="flex justify-between items-start gap-2">
                        <span className="text-[var(--ink)]/70 shrink-0">{c.name}:</span>
                        <span className="font-medium text-right line-clamp-1">
                          {h ? h.name : t("hm.wz.selectionPending", "Selection pending")}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Add-ons & Options */}
            {((trip.addons && trip.addons.some((a) => (addonQty[a.id] ?? 0) > 0)) ||
              (co2Enabled && co2Amount > 0)) && (
              <div className="border border-[var(--ink)]/20 p-3 bg-white/40">
                <div className="text-xs font-bold uppercase tracking-[0.1em] text-[var(--ink)]/70 mb-1">
                  {SUMMARY_COPY.addons}
                </div>
                <div className="space-y-1 text-xs">
                  {trip.addons
                    .filter((a) => (addonQty[a.id] ?? 0) > 0)
                    .map((a) => (
                      <div key={a.id} className="flex justify-between gap-2">
                        <span className="line-clamp-1">{(a as any).name || a.title}</span>
                        <span className="font-medium shrink-0">×{addonQty[a.id]}</span>
                      </div>
                    ))}
                  {co2Enabled && co2Amount > 0 && (
                    <div className="flex justify-between gap-2 text-[var(--ink)]">
                      <span className="line-clamp-1">{ADDONS_COPY.co2Title}</span>
                      <span className="font-medium shrink-0">
                        {money(co2Amount, trip.currency)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Flights */}
            <div className="border border-[var(--ink)]/20 p-3 bg-white/40">
              <div className="text-xs font-bold uppercase tracking-[0.1em] text-[var(--ink)]/70 mb-1">
                {SUMMARY_COPY.flights}
              </div>
              <div className="text-xs space-y-0.5">
                {flightMode === "own" && (
                  <div className="text-[var(--ink)]/80">{SUMMARY_COPY.ownFlights}</div>
                )}
                {flightMode === "recommended" && (
                  <>
                    <div className="font-medium text-[var(--ink)]">
                      {selectedFlight
                        ? `${selectedFlight.airline} (${flightRoute(selectedFlight)})`
                        : SUMMARY_COPY.recFlight}
                    </div>
                    <div className="text-[var(--ink)]/70 flex justify-between">
                      <span>{SUMMARY_COPY.depart}:</span>
                      <span>{formatDateDMY(flightDepart || startDate) || "—"}</span>
                    </div>
                    {!flightOneWay && (
                      <div className="text-[var(--ink)]/70 flex justify-between">
                        <span>{SUMMARY_COPY.return}:</span>
                        <span>{formatDateDMY(flightReturn || standardReturnDate) || "—"}</span>
                      </div>
                    )}
                    {selectedFlight && (
                      <div className="text-[var(--ink)]/80 flex items-center gap-1 mt-1 text-[11px] font-medium">
                        <Luggage className="w-3.5 h-3.5 text-[var(--coral)] shrink-0" aria-hidden />
                        <span>
                          {getOverallBaggageSummary(selectedFlight, BAGGAGE_COPY).summary}
                        </span>
                      </div>
                    )}
                  </>
                )}
                {flightMode === "arrange" && (
                  <>
                    <div className="font-medium text-[var(--ink)]">
                      {SUMMARY_COPY.arrangeFlight}
                    </div>
                    <div className="text-[var(--ink)]/70 flex justify-between">
                      <span>{SUMMARY_COPY.depart}:</span>
                      <span>{formatDateDMY(flightDepart || startDate) || "—"}</span>
                    </div>
                    {!flightOneWay && (
                      <div className="text-[var(--ink)]/70 flex justify-between">
                        <span>{SUMMARY_COPY.return}:</span>
                        <span>{formatDateDMY(flightReturn || standardReturnDate) || "—"}</span>
                      </div>
                    )}
                    {flightNotes && (
                      <div className="text-[var(--ink)]/60 italic text-[11px] line-clamp-2 mt-1">
                        "{flightNotes}"
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          {quoteError && <div className="text-[var(--coral)] font-bold mb-3">{quoteError}</div>}
          {quoteLoading && !quote && (
            <div className="text-xs text-[var(--ink)]/60 italic py-2 animate-pulse">
              {t("hm.wz.calculatingPricing", "Calculating pricing...")}
            </div>
          )}
          {quote && (
            <div className="border-t-2 border-[var(--ink)] pt-3">
              <div className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--ink)]/70 mb-2">
                {SUMMARY_COPY.priceBreakdown}
              </div>
              {(
                [
                  [
                    selectedPackage
                      ? tf("hm.wz.landNamed", { name: selectedPackage.name })
                      : t("hm.wz.land", "Land"),
                    quote.breakdown.land,
                    "land",
                  ],
                  [t("hm.wz.durationChange", "Duration change"), quote.breakdown.duration_adjust, "duration_adjust"],
                  [SUMMARY_COPY.hotels, quote.breakdown.hotels, "hotels"],
                  [SUMMARY_COPY.flights, quote.breakdown.flights, "flights"],
                  [FORMULA_COPY.flightServiceFee, quote.breakdown.flight_fees, "flight_fees"],
                  [STEP_LABELS[3], quote.breakdown.addons, "addons"],
                  [ADDONS_COPY.co2Title, quote.breakdown.co2_offset ?? 0, "co2_offset"],
                  [t("hm.wz.extraNight", "Extra night"), quote.breakdown.pre_night, "pre_night"],
                ] as const
              )
                .filter(([, v, key]) =>
                  ["duration_adjust", "flight_fees", "co2_offset"].includes(key)
                    ? Number(v || 0) !== 0
                    : true,
                )
                .map(([k, v, key]) => (
                  <div key={k} className="py-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-[var(--ink)]/60">{k}</span>
                      <span>{money(v, quote.breakdown.currency)}</span>
                    </div>
                    {breakdownFormulas[key]?.map((line) => (
                      <div key={line} className="text-xs text-[var(--ink)]/55 tabular-nums">
                        {line}
                      </div>
                    ))}
                  </div>
                ))}

              {/* 1. Subtotal */}
              <div className="flex justify-between font-bold border-t border-[var(--ink)]/20 pt-2 mt-2 text-sm text-[var(--ink)]">
                <span>{SUMMARY_COPY.subtotal ?? "Subtotal"}</span>
                <span>{money(calculatedSummary?.subtotal ?? 0, quote.breakdown.currency)}</span>
              </div>

              {/* 2. Discount */}
              {(calculatedSummary?.discount ?? 0) > 0 && (
                <div className="flex justify-between text-[#047857] font-semibold py-1 text-sm">
                  <span>
                    {SUMMARY_COPY.discount ?? "Discount"}{" "}
                    {discountCode.trim() ? `(${discountCode.trim().toUpperCase()})` : ""}
                  </span>
                  <span>-{money(calculatedSummary?.discount ?? 0, quote.breakdown.currency)}</span>
                </div>
              )}

              {/* 3. Card Fee — ONLY if paymentMethod === "card" */}
              {calculatedSummary?.isCard && (calculatedSummary?.cardFee ?? 0) > 0 && (
                <div className="flex justify-between text-[var(--ink)]/80 py-1 text-sm">
                  <span>{FORMULA_COPY.cardFee(calculatedSummary.cardFeePercent)}</span>
                  <span>+{money(calculatedSummary.cardFee, quote.breakdown.currency)}</span>
                </div>
              )}

              {/* 4. Grand Total */}
              <div className="flex justify-between font-bold border-t-2 border-[var(--ink)] mt-2 pt-2 text-base">
                <span>{SUMMARY_COPY.grandTotal}</span>
                <span>
                  {money(
                    calculatedSummary?.grandTotal ?? quote.breakdown.grand_total,
                    quote.breakdown.currency,
                  )}
                </span>
              </div>

              {/* 5. Due Now */}
              <div className="flex justify-between text-[var(--coral)] font-bold mt-1 text-sm">
                <span>{SUMMARY_COPY.dueNow}</span>
                <span>
                  {money(
                    calculatedSummary?.dueNow ?? quote.breakdown.due_now,
                    quote.breakdown.currency,
                  )}
                </span>
              </div>

              {/* 6. Pending Balance */}
              {(calculatedSummary?.pendingBalance ?? quote.breakdown.pending_balance) > 0 && (
                <div className="flex justify-between text-[var(--ink)]/60 text-sm">
                  <span>{SUMMARY_COPY.pending}</span>
                  <span>
                    {money(
                      calculatedSummary?.pendingBalance ?? quote.breakdown.pending_balance,
                      quote.breakdown.currency,
                    )}
                  </span>
                </div>
              )}

              <div className="mt-4 border-t border-[var(--ink)]/20 pt-3">
                <div className="font-bold uppercase mb-2 tracking-[0.12em] text-xs">
                  {SUMMARY_COPY.schedule}
                </div>
                {quote.schedule.map((s, i) => (
                  <div key={i} className="flex justify-between py-1 text-xs">
                    <span className="text-[var(--ink)]/60">
                      {s.name}
                      {s.due_date ? ` · ${formatDateDMY(s.due_date)}` : ""}
                    </span>
                    <span>{money(s.amount, s.currency)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );

  function updTrav(i: number, patch: Partial<Traveller>) {
    setTravellers((prev) => {
      const next = [...prev];
      while (next.length <= i) next.push({ ...EMPTY_TRAVELLER });
      next[i] = { ...next[i], ...patch };
      return next;
    });
  }
}

const FIELD =
  "h-12 px-3.5 border-2 border-[var(--ink)] bg-white text-base font-mono outline-none focus:shadow-[2px_2px_0_0_var(--ink)]";
const FIELD_ERROR = FIELD.replace("border-[var(--ink)]", "border-[var(--coral)]");

function FieldError({ id, message, statusId }: { id: string; message: string; statusId?: string }) {
  return (
    <p
      id={statusId ?? `${id}-error`}
      role="alert"
      data-field-error
      className="mt-2 text-sm font-bold text-[var(--coral)]"
    >
      {message}
    </p>
  );
}

function TravellerField({
  id,
  label,
  value,
  error,
  onChange,
  onBlur,
  required,
  type = "text",
  maxLength,
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  error?: string;
  onChange: (v: string) => void;
  onBlur: () => void;
  required?: boolean;
  type?: string;
  maxLength?: number;
  autoComplete?: string;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="block mb-1 text-xs font-bold uppercase tracking-[0.1em] text-[var(--ink)]/70"
      >
        {label}
        {required ? " *" : ""}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        maxLength={maxLength}
        autoComplete={autoComplete}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        className={(error ? FIELD_ERROR : FIELD) + " w-full"}
      />
      {error && <FieldError id={id} message={error} />}
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-[var(--ink)]/60">{k}</span>
      <span className="font-bold">{v}</span>
    </div>
  );
}

function PaxRow({
  label,
  count,
  residents,
  onCount,
  onRes,
  min = 0,
  max = 50,
  labels,
}: {
  label: string;
  count: number;
  residents: number;
  onCount: (v: number) => void;
  onRes: (v: number) => void;
  min?: number;
  max?: number;
  labels?: { residents?: string };
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-2 border-[var(--ink)]/30 p-3 bg-white">
      <div className="flex items-center justify-between sm:justify-start gap-3 min-w-[110px]">
        <span className="text-xs font-bold uppercase tracking-wider">{label}</span>
        <div className="flex items-center">
          <button
            type="button"
            disabled={count <= min}
            onClick={() => onCount(Math.max(min, count - 1))}
            className="w-8 h-8 flex items-center justify-center border-2 border-[var(--ink)] bg-[var(--paleblue)] font-bold text-lg disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[var(--coral)] hover:text-white transition-colors"
            aria-label={tf("hm.wz.decrease", { label })}
          >
            -
          </button>
          <input
            type="number"
            min={min}
            max={max}
            value={count}
            onChange={(e) => onCount(Math.max(min, Math.min(max, Number(e.target.value) || 0)))}
            className="w-12 h-8 px-1 text-center border-y-2 border-[var(--ink)] bg-white font-bold text-sm"
          />
          <button
            type="button"
            disabled={count >= max}
            onClick={() => onCount(Math.min(max, count + 1))}
            className="w-8 h-8 flex items-center justify-center border-2 border-[var(--ink)] bg-[var(--paleblue)] font-bold text-lg disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[var(--coral)] hover:text-white transition-colors"
            aria-label={tf("hm.wz.increase", { label })}
          >
            +
          </button>
        </div>
      </div>
      <div className="flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-[var(--ink)]/10">
        <span className="text-[11px] uppercase tracking-wider text-[var(--ink)]/60">
          {labels?.residents ?? t("hm.wz.residents", "Residents")}
        </span>
        <div className="flex items-center">
          <button
            type="button"
            disabled={residents <= 0}
            onClick={() => onRes(Math.max(0, residents - 1))}
            className="w-7 h-7 flex items-center justify-center border-2 border-[var(--ink)] bg-[var(--paleblue)] font-bold text-base disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[var(--coral)] hover:text-white transition-colors"
            aria-label={tf("hm.wz.decreaseResidents", { label })}
          >
            -
          </button>
          <input
            type="number"
            min={0}
            max={count}
            value={residents}
            onChange={(e) => onRes(Math.max(0, Math.min(count, Number(e.target.value) || 0)))}
            className="w-10 h-7 px-1 text-center border-y-2 border-[var(--ink)] bg-white text-xs font-bold"
          />
          <button
            type="button"
            disabled={residents >= count}
            onClick={() => onRes(Math.min(count, residents + 1))}
            className="w-7 h-7 flex items-center justify-center border-2 border-[var(--ink)] bg-[var(--paleblue)] font-bold text-base disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[var(--coral)] hover:text-white transition-colors"
            aria-label={tf("hm.wz.increaseResidents", { label })}
          >
            +
          </button>
        </div>
      </div>
    </div>
  );
}

function AirportPicker({
  label,
  value,
  onChange,
  onDraft,
  placeholder,
}: {
  label: string;
  value: MotAirport | null;
  onChange: (a: MotAirport | null) => void;
  onDraft?: (s: string) => void;
  placeholder?: string;
}) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [opts, setOpts] = useState<MotAirport[]>([]);
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const optsRef = useRef<MotAirport[]>([]);
  optsRef.current = opts;

  const setText = (s: string) => {
    setQ(s);
    onDraft?.(s);
  };
  const pickAirport = (a: MotAirport | null) => {
    onChange(a);
    setQ("");
    onDraft?.("");
  };

  // If the user typed a city/code and tabbed away without picking a row,
  // resolve it so "type + Search" works even when the lookup returns nothing.
  const resolveTyped = async () => {
    const text = q.trim();
    if (!text || value) return;
    const upper = text.toUpperCase();
    let list = optsRef.current;
    if (!list.length) {
      try {
        list = await searchMotAirports(text);
      } catch {
        list = [];
      }
    }
    const pick =
      list.find((a) => a.iata === upper) ?? list.find((a) => !a.is_train_or_bus) ?? list[0];
    if (pick) {
      pickAirport(pick);
    } else if (/^[a-z]{3}$/i.test(text)) {
      pickAirport({ iata: upper, name: upper });
    }
  };

  useEffect(() => {
    if (!open) return;
    if (timer.current) clearTimeout(timer.current);
    if (q.trim().length < 2) {
      setOpts([]);
      return;
    }
    timer.current = setTimeout(async () => {
      setLoading(true);
      try {
        setOpts(await searchMotAirports(q));
      } catch {
        setOpts([]);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [q, open]);

  return (
    <div className="relative">
      <label className="block text-xs font-bold uppercase mb-1 text-[var(--ink)]/70">{label}</label>
      {value && !open ? (
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            setText("");
          }}
          className={FIELD + " w-full flex items-center justify-between text-left"}
        >
          <span className="truncate">
            <span className="font-bold">{value.iata}</span>
            {value.name && value.name !== value.iata ? (
              <span className="text-[var(--ink)]/60"> · {value.name}</span>
            ) : null}
          </span>
          <span className="text-[var(--ink)]/40 text-xs">{t("hm.wz.ap.change", "change")}</span>
        </button>
      ) : (
        <input
          autoFocus={open}
          value={q}
          placeholder={placeholder ?? t("hm.wz.fl.cityPh", "City or 3-letter code")}
          onChange={(e) => setText(e.target.value)}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void resolveTyped().then(() => setOpen(false));
            }
          }}
          onBlur={() =>
            setTimeout(() => {
              setOpen(false);
              void resolveTyped();
            }, 150)
          }
          className={FIELD + " w-full"}
        />
      )}
      {open && q.trim().length >= 2 && (
        <ul className="absolute z-20 left-0 right-0 mt-1 max-h-64 overflow-auto bg-white border-2 border-[var(--ink)] shadow-[4px_4px_0_0_var(--ink)]">
          {loading && (
            <li className="px-3 py-2 text-sm text-[var(--ink)]/50">
              {t("hm.wz.fl.searching", "Searching…")}
            </li>
          )}
          {!loading && opts.length === 0 && (
            <li className="px-3 py-2 text-sm text-[var(--ink)]/50">
              {/^[a-z]{3}$/i.test(q.trim())
                ? tf("hm.wz.ap.pressEnter", { code: q.trim().toUpperCase() })
                : t("hm.wz.ap.noMatches", "No matches — try a 3-letter airport code (e.g. MAD)")}
            </li>
          )}
          {opts.map((a) => (
            <li key={a.iata}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  pickAirport(a);
                  setOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-sm hover:bg-[var(--paleblue)]"
              >
                <span className="font-bold">{a.iata}</span>{" "}
                <span className="text-[var(--ink)]/70">{(a as any).name || a.title}</span>
                {a.country ? <span className="text-[var(--ink)]/40"> · {a.country}</span> : null}
                {a.is_train_or_bus ? (
                  <span className="text-[var(--ink)]/40">{t("hm.wz.ap.railBus", " · rail/bus")}</span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Flight times: "DD/MM/YYYY HH:MM" (24 h) with the airport's wall clock kept.
function fmtDT(v?: string | null) {
  if (!v) return "";
  const trimmed = String(v).trim();
  if (!trimmed) return "";

  const m = /^(\d{2})\/(\d{2})\/(\d{4})[ T](\d{2}):(\d{2})/.exec(trimmed);
  if (m) return `${m[1]}/${m[2]}/${m[3]} ${m[4]}:${m[5]}`;

  const isoTime = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(trimmed);
  if (isoTime) return `${isoTime[3]}/${isoTime[2]}/${isoTime[1]} ${isoTime[4]}:${isoTime[5]}`;

  const ymd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (ymd) return `${ymd[3]}/${ymd[2]}/${ymd[1]}`;

  const mdy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (mdy) {
    const [, month, day, year] = mdy;
    return `${day.padStart(2, "0")}/${month.padStart(2, "0")}/${year}`;
  }

  const d = new Date(trimmed);
  if (isNaN(d.getTime())) return trimmed;
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, "0");
  const mins = String(d.getMinutes()).padStart(2, "0");
  return `${day}/${month}/${year} ${hours}:${mins}`;
}

type FlightLegView = {
  origin: string;
  destination: string;
  dep: string;
  arr: string;
  duration?: string;
  flightNumber?: string;
};

// Every leg of a flight result (a multi-destination offer carries 2–6 in `segments`);
// falls back to the flat outbound / return fields for older result shapes.
function flightLegs(f?: MotFlightResult | null): FlightLegView[] {
  if (!f) return [];
  const segs = Array.isArray(f.segments) ? (f.segments as Array<Record<string, unknown>>) : [];
  if (segs.length) {
    return segs.map((seg) => ({
      origin: String(seg.origin ?? ""),
      destination: String(seg.destination ?? ""),
      dep: String(seg.departure_dt ?? seg.departure_time ?? ""),
      arr: String(seg.arrival_dt ?? seg.arrival_time ?? ""),
      duration: seg.duration ? String(seg.duration) : undefined,
      flightNumber: seg.flight_number ? String(seg.flight_number) : undefined,
    }));
  }
  const legs: FlightLegView[] = [
    {
      origin: f.origin ?? "",
      destination: f.destination ?? "",
      dep: f.departure_time ?? "",
      arr: f.arrival_time ?? "",
      duration: f.duration,
      flightNumber: f.flight_number,
    },
  ];
  if (f.return_departure_time) {
    legs.push({
      origin: f.destination ?? "",
      destination: f.origin ?? "",
      dep: f.return_departure_time,
      arr: f.return_arrival_time ?? "",
    });
  }
  return legs;
}

// "MAD → CDG → FCO → MAD"; a gap between legs (open jaw) is shown as " / ".
function flightRoute(f?: MotFlightResult | null): string {
  const legs = flightLegs(f);
  if (!legs.length) return "";
  let route = legs[0].origin || "?";
  let at = legs[0].origin;
  for (const leg of legs) {
    if (leg.origin !== at) route += ` / ${leg.origin || "?"}`;
    route += ` → ${leg.destination || "?"}`;
    at = leg.destination;
  }
  return route;
}

// "Outbound" / "Return" for a plain round trip, otherwise "Flight 1", "Flight 2", …
function flightLegLabel(
  legs: FlightLegView[],
  i: number,
  isMulti: boolean,
  words: { outbound: string; returnLeg: string; flight: string },
): string {
  const isRoundTrip =
    !isMulti &&
    legs.length === 2 &&
    legs[1].origin === legs[0].destination &&
    legs[1].destination === legs[0].origin;
  if (!isMulti && legs.length === 1) return words.outbound;
  if (isRoundTrip) return i === 0 ? words.outbound : words.returnLeg;
  const isFinalReturn =
    i > 0 &&
    i === legs.length - 1 &&
    !!legs[0].origin &&
    legs[i].destination === legs[0].origin &&
    legs[i].origin !== legs[0].origin;
  if (isMulti && isFinalReturn) return words.returnLeg;
  return `${words.flight} ${i + 1}`;
}

// Leg dates must be today or later and in order; a leg can't start and end at the same airport.
function flightLegsProblem(
  legs: Array<{ origin?: string; destination?: string; departure_date: string }>,
): string | null {
  const today = todayISO();
  for (let i = 0; i < legs.length; i++) {
    const leg = legs[i];
    const label = legs.length > 1 ? tf("hm.wz.err.legPrefix", { n: i + 1 }) : "";
    if (leg.departure_date < today)
      return `${label}${t("hm.wz.err.datePast", "The departure date is in the past.")}`;
    if (leg.origin && leg.destination && leg.origin === leg.destination)
      return `${label}${t("hm.wz.err.sameAirport", "From and To are the same airport.")}`;
    if (i > 0 && leg.departure_date < legs[i - 1].departure_date)
      return tf("hm.wz.err.legOrder", { n: i + 1, prev: i });
  }
  return null;
}

// One journey — outbound, return or a multi-city leg — in the flight card's View Details
// drawer. Every journey gets the same detail, including the per-flight Segment Breakdown.
function JourneyDetails({
  seg,
  title,
  returning,
  fallback,
  flightRaw,
}: {
  seg?: Record<string, unknown>;
  title: string;
  returning?: boolean;
  fallback: {
    origin?: string;
    destination?: string;
    dep?: string | null;
    arr?: string | null;
    airline?: string;
    flightNumber?: string;
    duration?: string;
    stops?: number;
  };
  flightRaw?: MotFlightResult;
}) {
  const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
  const subLegs = Array.isArray(seg?.legs) ? (seg?.legs as Array<Record<string, unknown>>) : [];
  const origin = str(seg?.origin ?? seg?.origin_airport) || fallback.origin || "";
  const destination =
    str(seg?.destination ?? seg?.destination_airport) || fallback.destination || "";
  const dep = str(seg?.departure_dt ?? seg?.departure_time) || fallback.dep || "";
  const arr = str(seg?.arrival_dt ?? seg?.arrival_time) || fallback.arr || "";
  const carrier = str(seg?.marketing_carrier ?? seg?.airline) || fallback.airline || "";
  const fltNum = str(seg?.flight_number) || fallback.flightNumber || "";
  const operating = str(seg?.operating_carrier);
  const duration = str(seg?.duration) || fallback.duration || "";
  const rawStops = seg?.stops;
  const stops =
    typeof rawStops === "number"
      ? rawStops
      : typeof rawStops === "string" && rawStops.trim() !== ""
        ? parseInt(rawStops, 10)
        : subLegs.length
          ? subLegs.length - 1
          : fallback.stops;

  return (
    <div className="border border-[var(--ink)]/20 p-3 bg-white space-y-2">
      <div className="font-bold uppercase tracking-wider text-[var(--ink)] flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5">
          <Plane
            className={`w-4 h-4 text-[var(--coral)]${returning ? " rotate-180" : ""}`}
            aria-hidden
          />
          {title} {origin && destination ? `· ${origin} → ${destination}` : ""}
        </span>
        {duration && (
          <span className="text-[11px] text-[var(--ink)]/60 font-medium">
            {tf("hm.wz.duration", { d: duration })}
          </span>
        )}
      </div>

      <div className="grid sm:grid-cols-2 gap-2 text-xs pt-1">
        <div>
          <span className="text-[var(--ink)]/50 block text-[10px] uppercase font-bold">
            {t("hm.wz.j.departure", "Departure")}
          </span>
          <span className="font-semibold text-sm">{fmtDT(dep)}</span>
          {origin && <span className="block text-[var(--ink)]/70">{origin}</span>}
        </div>
        <div>
          <span className="text-[var(--ink)]/50 block text-[10px] uppercase font-bold">
            {t("hm.wz.j.arrival", "Arrival")}
          </span>
          <span className="font-semibold text-sm">{fmtDT(arr)}</span>
          {destination && <span className="block text-[var(--ink)]/70">{destination}</span>}
        </div>
      </div>

      <div className="pt-2 border-t border-[var(--ink)]/10 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[var(--ink)]/70">
        {carrier && (
          <span>
            <strong>{t("hm.wz.j.airline", "Airline:")}</strong> {carrier}
          </span>
        )}
        {fltNum && (
          <span>
            <strong>{t("hm.wz.j.flightNumber", "Flight Number:")}</strong> {fltNum}
          </span>
        )}
        {operating && operating !== carrier && (
          <span>
            <strong>{t("hm.wz.j.operatedBy", "Operated by:")}</strong> {operating}
          </span>
        )}
        {stops !== undefined && !isNaN(stops) && (
          <span>
            <strong>{t("hm.wz.j.stops", "Stops:")}</strong>{" "}
            {stops === 0 ? t("hm.wz.nonStop", "Non-stop direct") : tf("hm.wz.stopsN", { n: stops })}
          </span>
        )}
        {(() => {
          const topRaw =
            flightRaw?.baggage_included ??
            (flightRaw as any)?.baggage ??
            (flightRaw as any)?.checked_baggage ??
            (flightRaw as any)?.baggage_allowance;
          const segBaggage =
            getSegmentBaggage(seg, topRaw, BAGGAGE_COPY) ||
            (flightRaw ? getOverallBaggageSummary(flightRaw, BAGGAGE_COPY).summary : null);
          if (!segBaggage) return null;
          return (
            <span className="flex items-center gap-1 font-semibold text-[var(--ink)]/90">
              <Luggage className="w-3.5 h-3.5 text-[var(--coral)] shrink-0" aria-hidden />
              <strong>{BAGGAGE_COPY.allowance}:</strong> {segBaggage}
            </span>
          );
        })()}
      </div>

      {subLegs.length > 0 && (
        <div className="mt-2 pt-2 border-t border-[var(--ink)]/10 space-y-1">
          <span className="font-bold text-[10px] uppercase tracking-wider text-[var(--ink)]/60 block">
            {t("hm.wz.j.segments", "Segment Breakdown:")}
          </span>
          {subLegs.map((sub, sIdx) => {
            const subCarrier = str(sub.marketing_carrier) || carrier;
            const subOperating = str(sub.operating_carrier);
            const topRaw = flightRaw?.baggage_included ?? (flightRaw as any)?.baggage;
            const subBaggage = getSegmentBaggage(sub, topRaw, BAGGAGE_COPY);
            return (
              <div
                key={sIdx}
                className="pl-2 border-l-2 border-[var(--coral)] text-[11px] py-0.5 space-y-0.5"
              >
                <div>
                  {tf("hm.wz.j.segmentN", { n: sIdx + 1 })} {str(sub.origin)} (
                  {fmtDT(str(sub.departure_dt ?? sub.departure_time))}) → {str(sub.destination)} (
                  {fmtDT(str(sub.arrival_dt ?? sub.arrival_time))}) · {subCarrier}{" "}
                  {str(sub.flight_number)}
                  {subOperating && subOperating !== subCarrier
                    ? tf("hm.wz.j.operatedByName", { name: subOperating })
                    : ""}
                </div>
                {subBaggage && (
                  <div className="text-[10px] font-semibold text-[var(--ink)]/80 flex items-center gap-1">
                    <Luggage className="w-3 h-3 text-[var(--coral)] shrink-0" aria-hidden />
                    <span>{subBaggage}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function FlightCard({
  f,
  ccy,
  numPax = 1,
  selected,
  onSelect,
  isExpanded,
  onToggleExpand,
  isMultiCity,
}: {
  f: MotFlightResult;
  ccy: string;
  numPax?: number;
  selected: boolean;
  onSelect: () => void;
  isExpanded: boolean;
  onToggleExpand: () => void;
  isMultiCity?: boolean;
}) {
  const price = Number(f.total_price ?? f.price ?? 0);
  const cabinNormalized = normalizeCabinClass(f.cabin_class, f.provider);
  const isLowCost = f.provider === "lowcost" || cabinNormalized === "Low Cost";
  const isBusiness = cabinNormalized === "Business Class";
  const isPremium = cabinNormalized === "Premium Economy";

  const segments = (f.segments as Array<Record<string, unknown>>) || [];
  const isMultiLeg = Boolean(
    isMultiCity ||
    f.multi_destination ||
    segments.length > 2 ||
    (segments.length >= 2 && isMultiCity),
  );

  const seatsAvailable = getFlightSeatsAvailable(f);
  const isSoldOut = Boolean(f.is_sold_out || seatsAvailable <= 0);
  const notEnoughSeats = isSoldOut || seatsAvailable < numPax;

  return (
    <div
      className={`border-2 transition-colors ${
        selected
          ? "border-[var(--coral)] bg-[var(--paleblue)] shadow-[3px_3px_0_0_var(--ink)]"
          : isSoldOut
            ? "border-[var(--ink)]/20 bg-gray-50/70 opacity-80"
            : "border-[var(--ink)]/40 bg-white hover:border-[var(--ink)]"
      }`}
    >
      <div className="p-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-base font-bold uppercase">{f.airline}</span>
              {f.flight_number && f.flight_number !== f.airline && (
                <span className="text-sm font-semibold text-[var(--ink)]/70">
                  · {f.flight_number}
                </span>
              )}
              {isLowCost && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 border border-[var(--ink)] bg-[var(--ink)] text-white tracking-wider">
                  {t("hm.wz.fc.lowCost", "LOW COST")}
                </span>
              )}
              {isBusiness && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 border border-[var(--coral)] bg-[var(--coral)] text-white tracking-wider">
                  {t("hm.wz.fc.business", "BUSINESS")}
                </span>
              )}
              {isPremium && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 border border-[#2563eb] bg-[#2563eb] text-white tracking-wider">
                  {t("hm.wz.fc.premium", "PREMIUM ECONOMY")}
                </span>
              )}

              <span
                className={`text-[10px] font-bold px-2 py-0.5 border tracking-wider inline-flex items-center gap-1 ${
                  isSoldOut
                    ? "bg-red-100 text-red-800 border-red-400 font-extrabold shadow-[1px_1px_0_0_var(--ink)]"
                    : notEnoughSeats
                      ? "bg-amber-100 text-amber-900 border-amber-400 font-extrabold shadow-[1px_1px_0_0_var(--ink)]"
                      : seatsAvailable <= 3
                        ? "bg-amber-100 text-amber-900 border-amber-400 font-extrabold shadow-[1px_1px_0_0_var(--ink)]"
                        : "bg-emerald-50 text-emerald-800 border-emerald-400 font-bold shadow-[1px_1px_0_0_var(--ink)]"
                }`}
              >
                {isSoldOut ? (
                  <>
                    <X className="w-3 h-3" strokeWidth={3} aria-hidden="true" />
                    {t("hm.wz.fc.soldOut", "Sold Out")}
                  </>
                ) : notEnoughSeats ? (
                  <>
                    <TriangleAlert className="w-3 h-3" aria-hidden="true" />
                    {tf(seatsAvailable === 1 ? "hm.wz.fc.onlyNeedOne" : "hm.wz.fc.onlyNeedMany", {
                      n: seatsAvailable,
                      m: numPax,
                    })}
                  </>
                ) : seatsAvailable <= 3 ? (
                  <>
                    <Zap className="w-3 h-3" aria-hidden="true" />
                    {tf(seatsAvailable === 1 ? "hm.wz.fc.onlyOne" : "hm.wz.fc.onlyMany", {
                      n: seatsAvailable,
                    })}
                  </>
                ) : (
                  <>
                    <Check className="w-3 h-3" strokeWidth={3} aria-hidden="true" />
                    {tf("hm.wz.fc.seatsAvailable", { n: seatsAvailable })}
                  </>
                )}
              </span>
              {f.is_fare_families && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 border border-indigo-300 bg-indigo-50 text-indigo-800 tracking-wider">
                  {t("hm.wz.fc.fareUpgrades", "Fare Upgrades Available")}
                </span>
              )}
            </div>

            {isMultiLeg && segments.length > 0 ? (
              <div className="mt-2 space-y-1.5 border-l-2 border-[var(--coral)] pl-2.5 my-1">
                {segments.map((seg, idx) => {
                  const orig = String(
                    seg.origin || seg.origin_airport || (idx === 0 ? f.origin : ""),
                  );
                  const dest = String(
                    seg.destination || seg.destination_airport || (idx === 0 ? f.destination : ""),
                  );
                  const dep = String(
                    seg.departure_time || seg.departure_dt || (idx === 0 ? f.departure_time : ""),
                  );
                  const arr = String(
                    seg.arrival_time || seg.arrival_dt || (idx === 0 ? f.arrival_time : ""),
                  );
                  const dur = String(seg.duration || (idx === 0 ? f.duration : ""));
                  const stops =
                    typeof seg.stops === "number"
                      ? seg.stops
                      : typeof seg.stops === "string"
                        ? parseInt(seg.stops, 10)
                        : idx === 0
                          ? f.stops
                          : undefined;
                  return (
                    <div
                      key={idx}
                      className="text-xs font-medium text-[var(--ink)]/90 flex flex-wrap items-center gap-x-2"
                    >
                      <span className="font-bold text-[var(--coral)] text-[11px] uppercase tracking-wide">
                        {tf("hm.wz.fc.legN", { n: idx + 1 })}
                      </span>
                      {orig && dest && (
                        <span className="font-bold">
                          {orig} → {dest}
                        </span>
                      )}
                      <span>
                        {fmtDT(dep)}
                        {arr ? ` → ${fmtDT(arr)}` : ""}
                      </span>
                      {dur && <span className="text-[var(--ink)]/60">({dur})</span>}
                      {typeof stops === "number" && !isNaN(stops) && (
                        <span
                          className={`text-[10px] px-1.5 py-0.2 font-bold ${
                            stops === 0
                              ? "bg-[#ecfdf5] text-[#047857] border border-[#a7f3d0]"
                              : "bg-[#fffbeb] text-[#b45309] border border-[#fde68a]"
                          }`}
                        >
                          {stops === 0
                            ? t("hm.wz.fc.direct", "Direct")
                            : tf(stops > 1 ? "hm.wz.fc.stopMany" : "hm.wz.fc.stopOne", { n: stops })}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <>
                {/* Outbound schedule */}
                <div className="text-sm font-medium text-[var(--ink)]/90 mt-1 flex flex-wrap items-center gap-x-2">
                  <Plane className="w-3.5 h-3.5 text-[var(--coral)] shrink-0 inline" aria-hidden />
                  <span>
                    {fmtDT(f.departure_time)} → {fmtDT(f.arrival_time)}
                  </span>
                  {f.duration && <span className="text-[var(--ink)]/60">({f.duration})</span>}
                  {typeof f.stops === "number" && (
                    <span
                      className={`text-xs px-1.5 py-0.5 font-bold ${
                        f.stops === 0
                          ? "bg-[#ecfdf5] text-[#047857] border border-[#a7f3d0]"
                          : "bg-[#fffbeb] text-[#b45309] border border-[#fde68a]"
                      }`}
                    >
                      {f.stops === 0
                        ? t("hm.wz.fc.direct", "Direct")
                        : tf(f.stops > 1 ? "hm.wz.fc.stopMany" : "hm.wz.fc.stopOne", { n: f.stops })}
                    </span>
                  )}
                </div>

                {/* Return schedule */}
                {f.return_departure_time && (
                  <div className="text-sm font-medium text-[var(--ink)]/90 mt-1 flex flex-wrap items-center gap-x-2">
                    <Plane
                      className="w-3.5 h-3.5 text-[var(--coral)] rotate-180 shrink-0 inline"
                      aria-hidden
                    />
                    <span>
                      {t("hm.wz.fc.return", "Return")} {fmtDT(f.return_departure_time)}
                      {f.return_arrival_time ? ` → ${fmtDT(f.return_arrival_time)}` : ""}
                    </span>
                  </div>
                )}
              </>
            )}

            {/* Cabin & Baggage summary */}
            <div className="text-xs text-[var(--ink)]/70 mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-semibold">{cabinLabel(cabinNormalized)}</span>
              <span className="flex items-center gap-1">
                <Luggage className="w-3.5 h-3.5 text-[var(--coral)] shrink-0 inline" aria-hidden />
                <span className="font-medium text-[var(--ink)]/90">
                  {getOverallBaggageSummary(f, BAGGAGE_COPY).summary}
                </span>
              </span>
            </div>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[var(--ink)]/10">
            <div className="text-left sm:text-right">
              <div className="text-lg font-bold text-[var(--coral)]">
                {money(price, f.currency ?? ccy)}
              </div>
              {f.price_per_passenger ? (
                <div className="text-[11px] text-[var(--ink)]/50">
                  {money(Number(f.price_per_passenger), f.currency ?? ccy)}
                  {t("hm.wz.fc.perPax", "/pax")}
                </div>
              ) : null}
            </div>

            <button
              type="button"
              disabled={notEnoughSeats}
              onClick={onSelect}
              className={`px-4 py-1.5 text-xs font-bold uppercase tracking-wider border-2 border-[var(--ink)] transition-colors ${
                notEnoughSeats
                  ? "bg-gray-200 text-gray-400 border-gray-300 cursor-not-allowed"
                  : selected
                    ? "bg-[var(--coral)] text-white shadow-[2px_2px_0_0_var(--ink)]"
                    : "bg-white hover:bg-[var(--paleblue)] text-[var(--ink)]"
              }`}
            >
              {isSoldOut
                ? t("hm.wz.fc.soldOut", "Sold Out")
                : notEnoughSeats
                  ? t("hm.wz.fc.noSeats", "No Seats")
                  : selected
                    ? t("hm.wz.fc.selected", "Selected")
                    : t("hm.wz.fc.select", "Select")}
            </button>
          </div>
        </div>

        {/* Expand / Collapse toggle */}
        <div className="mt-3 pt-2 border-t border-[var(--ink)]/10 flex items-center justify-between">
          <button
            type="button"
            onClick={onToggleExpand}
            className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[var(--ink)]/70 hover:text-[var(--ink)]"
          >
            {isExpanded ? (
              <>
                <span>{t("hm.wz.fc.hideDetails", "Hide flight details")}</span>
                <ChevronUp className="w-3.5 h-3.5" aria-hidden />
              </>
            ) : (
              <>
                <span>{t("hm.wz.fc.viewDetails", "View flight details")}</span>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Expanded Details Drawer */}
      {isExpanded && (
        <div className="p-4 bg-[var(--paper)] border-t-2 border-[var(--ink)]/20 text-xs space-y-3">
          {(segments.length
            ? segments
            : f.return_departure_time
              ? [undefined, undefined]
              : [undefined]
          ).map((seg, idx) => {
            const isReturn = !isMultiLeg && idx === 1;
            return (
              <JourneyDetails
                key={idx}
                seg={seg}
                returning={isReturn}
                flightRaw={f}
                title={
                  isMultiLeg
                    ? tf("hm.wz.j.legN", { n: idx + 1 })
                    : isReturn
                      ? t("hm.wz.j.returnJourney", "Return Journey")
                      : t("hm.wz.j.outboundJourney", "Outbound Journey")
                }
                fallback={
                  idx === 0
                    ? {
                        origin: f.origin,
                        destination: f.destination,
                        dep: f.departure_time,
                        arr: f.arrival_time,
                        airline: f.airline,
                        flightNumber: f.flight_number,
                        duration: f.duration,
                        stops: f.stops,
                      }
                    : isReturn
                      ? {
                          origin: f.destination,
                          destination: f.origin,
                          dep: f.return_departure_time,
                          arr: f.return_arrival_time,
                          airline: f.airline,
                        }
                      : { airline: f.airline }
                }
              />
            );
          })}

          {/* Seat Map & Availability Grid (BookMyShow style) */}
          <div className="border-2 border-[var(--ink)]/30 p-3 bg-white space-y-2.5">
            <div className="flex items-center justify-between border-b border-[var(--ink)]/10 pb-2">
              <span className="font-bold uppercase text-[11px] text-[var(--ink)] flex items-center gap-1.5">
                <Armchair className="w-3.5 h-3.5" aria-hidden="true" />
                {tf(seatsAvailable === 1 ? "hm.wz.fc.seatMapOne" : "hm.wz.fc.seatMapMany", {
                  n: seatsAvailable,
                  cabin: cabinLabel(cabinNormalized),
                })}
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 border ${
                  isSoldOut || notEnoughSeats
                    ? "text-red-700 bg-red-50 border-red-200"
                    : "text-emerald-700 bg-emerald-50 border-emerald-200"
                }`}
              >
                {isSoldOut
                  ? t("hm.wz.fc.fullyBooked", "Flight Fully Booked")
                  : notEnoughSeats
                    ? tf("hm.wz.fc.insufficient", { n: numPax })
                    : t("hm.wz.fc.adjacent", "Guaranteed Adjacent Seating")}
              </span>
            </div>

            <div className="bg-[var(--sand)]/20 p-3 border border-[var(--ink)]/10 rounded">
              <div className="text-[11px] text-[var(--ink)]/70 mb-2 flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 bg-emerald-500 rounded-sm border border-[var(--ink)] inline-block"></span>{" "}
                  {tf("hm.wz.fc.available", { n: seatsAvailable })}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 bg-[var(--coral)] rounded-sm border border-[var(--ink)] inline-block"></span>{" "}
                  {tf("hm.wz.fc.yourGroup", { n: notEnoughSeats ? 0 : numPax })}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 bg-gray-300 rounded-sm border border-gray-400 inline-block"></span>{" "}
                  {t("hm.wz.fc.occupied", "Occupied / Booked")}
                </span>
              </div>

              {/* Visual Seat Row */}
              <div className="flex items-center justify-center gap-1 sm:gap-2 py-2 overflow-x-auto">
                {["A", "B", "C"].map((seatLetter, idx) => {
                  const occupiedSeats = Math.max(0, 6 - Math.min(6, seatsAvailable));
                  const isOccupied = idx < occupiedSeats;
                  const availableIdx = idx - occupiedSeats;
                  const isPaxSelected =
                    !isOccupied && availableIdx >= 0 && availableIdx < numPax && !notEnoughSeats;
                  const isFree = !isOccupied && !isPaxSelected;

                  return (
                    <div
                      key={"12" + seatLetter}
                      className={`w-9 h-10 sm:w-11 sm:h-12 border-2 flex flex-col items-center justify-center text-[10px] font-bold transition-all shadow-[1px_1px_0_0_var(--ink)] ${
                        isPaxSelected
                          ? "bg-[var(--coral)] text-white border-[var(--ink)] scale-105"
                          : isFree
                            ? "bg-emerald-100 text-emerald-900 border-emerald-500 hover:bg-emerald-200"
                            : "bg-gray-200 text-gray-400 border-gray-300 opacity-60"
                      }`}
                      title={tf("hm.wz.fc.seatTitle", {
                        seat: `12${seatLetter}`,
                        state: isPaxSelected
                          ? t("hm.wz.fc.assigned", "Assigned to your party")
                          : isFree
                            ? t("hm.wz.fc.availableState", "Available")
                            : t("hm.wz.fc.occupied", "Occupied / Booked"),
                      })}
                    >
                      <span>12{seatLetter}</span>
                      <span className="text-[8px] opacity-80">
                        {isPaxSelected
                          ? t("hm.wz.fc.seatPax", "Pax")
                          : isFree
                            ? t("hm.wz.fc.seatFree", "Free")
                            : t("hm.wz.fc.seatOcc", "Occ.")}
                      </span>
                    </div>
                  );
                })}
                <div className="w-4 sm:w-6 text-center text-[9px] font-mono font-bold text-[var(--ink)]/40 uppercase">
                  {t("hm.wz.fc.aisle", "Aisle")}
                </div>
                {["D", "E", "F"].map((seatLetter, idx) => {
                  const globalIdx = idx + 3;
                  const occupiedSeats = Math.max(0, 6 - Math.min(6, seatsAvailable));
                  const isOccupied = globalIdx < occupiedSeats;
                  const availableIdx = globalIdx - occupiedSeats;
                  const isPaxSelected =
                    !isOccupied && availableIdx >= 0 && availableIdx < numPax && !notEnoughSeats;
                  const isFree = !isOccupied && !isPaxSelected;

                  return (
                    <div
                      key={"12" + seatLetter}
                      className={`w-9 h-10 sm:w-11 sm:h-12 border-2 flex flex-col items-center justify-center text-[10px] font-bold transition-all shadow-[1px_1px_0_0_var(--ink)] ${
                        isPaxSelected
                          ? "bg-[var(--coral)] text-white border-[var(--ink)] scale-105"
                          : isFree
                            ? "bg-emerald-100 text-emerald-900 border-emerald-500 hover:bg-emerald-200"
                            : "bg-gray-200 text-gray-400 border-gray-300 opacity-60"
                      }`}
                      title={tf("hm.wz.fc.seatTitle", {
                        seat: `12${seatLetter}`,
                        state: isPaxSelected
                          ? t("hm.wz.fc.assigned", "Assigned to your party")
                          : isFree
                            ? t("hm.wz.fc.availableState", "Available")
                            : t("hm.wz.fc.occupied", "Occupied / Booked"),
                      })}
                    >
                      <span>12{seatLetter}</span>
                      <span className="text-[8px] opacity-80">
                        {isPaxSelected
                          ? t("hm.wz.fc.seatPax", "Pax")
                          : isFree
                            ? t("hm.wz.fc.seatFree", "Free")
                            : t("hm.wz.fc.seatOcc", "Occ.")}
                      </span>
                    </div>
                  );
                })}
              </div>
              <p className="text-[10px] text-[var(--ink)]/60 text-center mt-2">
                {notEnoughSeats
                  ? tf("hm.wz.fc.notEnough", { n: seatsAvailable, m: numPax })
                  : tf("hm.wz.fc.adjacentNote", { n: numPax })}
              </p>
            </div>
          </div>

          {/* Baggage & Fare Policy info */}
          <div className="grid sm:grid-cols-2 gap-2 text-[11px]">
            <div className="p-2.5 bg-white border border-[var(--ink)]/20">
              <span className="font-bold uppercase text-[10px] text-[var(--ink)]/60 block mb-1">
                {BAGGAGE_COPY.allowance}
              </span>
              <div className="flex items-center gap-1.5 font-medium text-[var(--ink)]/90">
                <Luggage className="w-3.5 h-3.5 text-[var(--coral)] shrink-0" aria-hidden />
                <span>{getOverallBaggageSummary(f, BAGGAGE_COPY).summary}</span>
              </div>
            </div>

            <div className="p-2.5 bg-white border border-[var(--ink)]/20">
              <span className="font-bold uppercase text-[10px] text-[var(--ink)]/60 block mb-1">
                {t("hm.wz.fc.fareCabin", "Fare & Cabin Class")}
              </span>
              <div className="font-medium text-[var(--ink)]/90">
                <span>{cabinLabel(cabinNormalized)}</span>
                {f.provider && (
                  <span className="text-[var(--ink)]/50 ml-1.5">
                    (
                    {f.provider === "lowcost"
                      ? t("hm.wz.fc.lowCostCarrier", "Low Cost Carrier")
                      : f.provider === "ndc"
                        ? t("hm.wz.fc.ndc", "NDC Direct Connect")
                        : t("hm.wz.fc.gds", "Standard GDS")}
                    )
                  </span>
                )}
              </div>
              {f.ticket_issue_date_limit && (
                <div className="text-[10px] text-[var(--ink)]/50 mt-1">
                  {tf("hm.wz.fc.ticketLimit", { d: fmtDT(f.ticket_issue_date_limit) })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function downloadTicketAsPdf(elementId: string, title: string) {
  const elem = document.getElementById(elementId);
  if (!elem) return;

  // Open a clean, isolated popup window for printing/saving as PDF
  const printWindow = window.open("", "_blank", "width=900,height=950,top=50,left=50");
  if (!printWindow) {
    window.print();
    return;
  }

  // Clone element and expand all scroll containers so the FULL content is rendered in the PDF
  const clone = elem.cloneNode(true) as HTMLElement;
  clone.style.maxHeight = "none";
  clone.style.overflow = "visible";

  const scrollContainers = clone.querySelectorAll('.overflow-y-auto, [class*="max-h-"]');
  scrollContainers.forEach((el) => {
    (el as HTMLElement).style.maxHeight = "none";
    (el as HTMLElement).style.overflow = "visible";
  });

  printWindow.document.open();
  printWindow.document.write(`<!DOCTYPE html>
<html lang="${getSiteLang()}">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <link href="https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;600;700&family=Arvo:wght@400;700&display=swap" rel="stylesheet">
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    @page {
      size: A4 portrait;
      margin: 10mm;
    }
    * {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      box-sizing: border-box;
    }
    html, body {
      background: #ffffff !important;
      margin: 0 !important;
      padding: 16px !important;
      font-family: 'Open Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      color: #111827 !important;
    }
    .ticket-wrapper {
      width: 100% !important;
      max-width: 800px !important;
      margin: 0 auto !important;
      border: 3px solid #111827 !important;
      background: #ffffff !important;
      box-shadow: 6px 6px 0 0 #111827 !important;
    }
    .overflow-y-auto {
      max-height: none !important;
      overflow: visible !important;
    }
    @media print {
      body {
        padding: 0 !important;
        background: #ffffff !important;
      }
      .ticket-wrapper {
        border: 2px solid #111827 !important;
        box-shadow: none !important;
        max-width: 100% !important;
      }
      .no-print {
        display: none !important;
      }
    }
  </style>
</head>
<body>
  <div class="no-print max-w-[800px] mx-auto mb-4 flex justify-between items-center bg-blue-50 p-3 border-2 border-[#185983] text-sm text-[#185983] font-mono">
    <span><strong>${t("hm.wz.print.opening", "Print Dialog Opening…")}</strong> ${t("hm.wz.print.hint", 'Select "Save as PDF" to download this document.')}</span>
    <button onclick="window.print()" style="padding: 6px 16px; background: #185983; color: white; font-weight: bold; border: 2px solid #111827; cursor: pointer;">${t("hm.wz.print.button", "Print / Save as PDF")}</button>
  </div>
  <div class="ticket-wrapper font-mono">
    ${clone.innerHTML}
  </div>
  <script>
    window.addEventListener('load', function() {
      setTimeout(function() {
        window.focus();
        window.print();
      }, 300);
    });
  </script>
</body>
</html>`);
  printWindow.document.close();
}

function FlightTicketModal({
  isOpen,
  onClose,
  trip,
  result,
  selectedFlight,
  quote,
  travellers,
  numPax,
  startDate,
  standardReturnDate,
  currency = "EUR",
  lang = "en",
}: {
  isOpen: boolean;
  onClose: () => void;
  trip: MotTrip;
  result: MotCheckoutResponse;
  selectedFlight: MotFlightResult | null;
  quote: MotQuoteResponse | null;
  travellers: Array<{
    first_name?: string;
    last_name?: string;
    email?: string;
    passport_number?: string;
    phone?: string;
  }>;
  numPax: number;
  startDate: string;
  standardReturnDate: string;
  currency?: string;
  lang?: string;
}) {
  if (!isOpen) return null;

  const legs = flightLegs(selectedFlight);
  const isMultiLeg =
    legs.length > 2 || (legs.length === 2 && legs[1].origin !== legs[0].destination);
  const flightPrice =
    quote?.breakdown?.flights ?? Number(selectedFlight?.total_price ?? selectedFlight?.price ?? 0);
  // Flight Service Fee (per passenger). The card fee is charged on the whole booking, not the flight.
  const flightFeesTotal = quote?.breakdown?.flight_fees ?? 0;
  const totalFlightPaid = Math.round((flightPrice + flightFeesTotal) * 100) / 100;

  const copy = {
    en: {
      title: "Flight Itinerary & Booking Summary",
      iataNotice: "Servivuelo / Aramix flight reservation",
      status: "Reservation requested",
      pnrLabel: "Airline Booking Ref (PNR)",
      pnrPending: "Pending airline confirmation",
      tktRef: "Booking Reference",
      paxCount: "Passengers",
      outbound: "Outbound Flight",
      returnLeg: "Return Flight",
      flightWord: "Flight",
      depart: "Depart",
      arrive: "Arrive",
      cabin: "Cabin Class",
      disclaimer:
        "This is your flight itinerary, not a boarding pass. The airline confirms the booking reference (PNR) and issues the e-tickets once the reservation is ticketed; seats are assigned at check-in.",
      passengersTitle: "Passengers",
      paxName: "Passenger Name",
      docId: "Passport / ID",
      seat: "Seat",
      seatPending: "Assigned at check-in",
      tktNum: "E-ticket",
      tktPending: "Issued after confirmation",
      baggage: "Baggage Allowance",
      baggageDesc: "See fare rules",
      fareBreakdown: "Flight Fare & Fees",
      baseFare: "Base Airfare & Airline Taxes",
      serviceFee: "Flight Booking Service Fee",
      cardFee: "Card Commission",
      totalPaid: "Total for Flights",
      checkinTitle: "Important Flight & Airport Check-in Instructions",
      checkin1: "Online check-in opens 24 to 48 hours before scheduled departure.",
      checkin2:
        "Please arrive at the airport at least 3 hours before international departure with your valid passport / travel documents.",
      checkin3:
        "Seats and boarding passes are issued by the airline at online or airport check-in.",
      downloadPdfBtn: "Download Itinerary (PDF)",
      closeBtn: "Close",
    },
    fr: {
      title: "Itinéraire de Vol & Récapitulatif",
      iataNotice: "Réservation de vol Servivuelo / Aramix",
      status: "Réservation demandée",
      pnrLabel: "Réf. Compagnie Aérienne (PNR)",
      pnrPending: "En attente de confirmation",
      tktRef: "Référence de Réservation",
      paxCount: "Passagers",
      outbound: "Vol Aller",
      returnLeg: "Vol Retour",
      flightWord: "Vol",
      depart: "Départ",
      arrive: "Arrivée",
      cabin: "Classe de Cabine",
      disclaimer:
        "Ceci est votre itinéraire de vol, pas une carte d'embarquement. La compagnie confirme la référence (PNR) et émet les billets électroniques une fois la réservation émise ; les sièges sont attribués à l'enregistrement.",
      passengersTitle: "Passagers",
      paxName: "Nom du Passager",
      docId: "Passeport / CNI",
      seat: "Siège",
      seatPending: "Attribué à l'enregistrement",
      tktNum: "Billet électronique",
      tktPending: "Émis après confirmation",
      baggage: "Franchise Bagages",
      baggageDesc: "Voir les conditions tarifaires",
      fareBreakdown: "Tarif Aérien & Frais",
      baseFare: "Tarif de Base & Taxes Aériennes",
      serviceFee: "Frais de Service de Réservation",
      cardFee: "Commission Carte Bancaire",
      totalPaid: "Total des Vols",
      checkinTitle: "Instructions Importantes pour l'Enregistrement",
      checkin1: "L'enregistrement en ligne ouvre 24 à 48 heures avant le départ.",
      checkin2:
        "Présentez-vous à l'aéroport au moins 3 heures avant le départ avec un passeport valide.",
      checkin3:
        "Les sièges et cartes d'embarquement sont délivrés par la compagnie lors de l'enregistrement.",
      downloadPdfBtn: "Télécharger l'Itinéraire (PDF)",
      closeBtn: "Fermer",
    },
    es: {
      title: "Itinerario de Vuelo y Resumen de Reserva",
      iataNotice: "Reserva de vuelo Servivuelo / Aramix",
      status: "Reserva solicitada",
      pnrLabel: "Ref. Aerolínea (PNR)",
      pnrPending: "Pendiente de confirmación",
      tktRef: "Referencia de Reserva",
      paxCount: "Pasajeros",
      outbound: "Vuelo de Ida",
      returnLeg: "Vuelo de Vuelta",
      flightWord: "Vuelo",
      depart: "Salida",
      arrive: "Llegada",
      cabin: "Clase de Cabina",
      disclaimer:
        "Este es tu itinerario de vuelo, no una tarjeta de embarque. La aerolínea confirma la referencia (PNR) y emite los billetes electrónicos cuando se emite la reserva; los asientos se asignan en el check-in.",
      passengersTitle: "Pasajeros",
      paxName: "Nombre del Pasajero",
      docId: "Pasaporte / DNI",
      seat: "Asiento",
      seatPending: "Se asigna en el check-in",
      tktNum: "Billete electrónico",
      tktPending: "Se emite tras la confirmación",
      baggage: "Franquicia de Equipaje",
      baggageDesc: "Ver condiciones de la tarifa",
      fareBreakdown: "Tarifa Aérea y Gastos",
      baseFare: "Tarifa Aérea Base y Tasas",
      serviceFee: "Gastos de Gestión de Vuelo",
      cardFee: "Comisión de Tarjeta",
      totalPaid: "Total de Vuelos",
      checkinTitle: "Instrucciones Importantes de Facturación y Aeropuerto",
      checkin1: "La facturación online se abre 24 a 48 horas antes de la salida programada.",
      checkin2:
        "Preséntate en el aeropuerto al menos 3 horas antes de la salida internacional con pasaporte en regla.",
      checkin3:
        "La aerolínea asigna asientos y tarjetas de embarque en el check-in online o en el aeropuerto.",
      downloadPdfBtn: "Descargar Itinerario (PDF)",
      closeBtn: "Cerrar",
    },
  }[lang === "fr" ? "fr" : lang === "es" ? "es" : "en"];

  const handleDownloadPdf = () => {
    downloadTicketAsPdf("flight-ticket-print-area", copy.title);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 flex items-center justify-center p-3 sm:p-6 backdrop-blur-sm">
      <div className="relative bg-white border-4 border-[var(--ink)] shadow-[10px_10px_0_0_var(--ink)] w-full max-w-3xl overflow-hidden font-mono text-[var(--ink)]">
        {/* Printable Ticket Container with unique ID */}
        <div id="flight-ticket-print-area" className="bg-white">
          {/* Header stripe */}
          <div className="bg-[var(--ink)] text-white p-5 flex flex-wrap items-center justify-between gap-3 border-b-4 border-[var(--ink)]">
            <div>
              <div className="text-[10px] uppercase font-bold tracking-[0.2em] text-gray-300">
                {copy.iataNotice}
              </div>
              <h2 className="text-xl sm:text-2xl font-bold uppercase tracking-wide mt-1 text-white flex items-center gap-2">
                <Plane className="w-5 h-5 shrink-0" aria-hidden="true" />
                {copy.title}
              </h2>
            </div>
            <div className="bg-black text-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider border-2 border-white shadow-[2px_2px_0_0_#000]">
              {copy.status}
            </div>
          </div>

          {/* PNR and Booking Ref Header Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 bg-[#f8fafc] border-b-2 border-[var(--ink)] text-center divide-x-2 divide-[var(--ink)]">
            <div className="p-3">
              <span className="block text-[10px] uppercase font-bold text-[var(--ink)]/60">
                {copy.pnrLabel}
              </span>
              <span className="text-xs font-bold text-[var(--ink)]">{copy.pnrPending}</span>
            </div>
            <div className="p-3">
              <span className="block text-[10px] uppercase font-bold text-[var(--ink)]/60">
                {copy.tktRef}
              </span>
              <span className="text-sm font-bold truncate">#{result.reference || result.id}</span>
            </div>
            <div className="p-3">
              <span className="block text-[10px] uppercase font-bold text-[var(--ink)]/60">
                {copy.cabin}
              </span>
              <span className="text-sm font-bold text-[var(--ink)]">
                {cabinLabel(normalizeCabinClass(selectedFlight?.cabin_class, selectedFlight?.provider))}
              </span>
            </div>
            <div className="p-3">
              <span className="block text-[10px] uppercase font-bold text-[var(--ink)]/60">
                {copy.paxCount}
              </span>
              <span className="text-sm font-bold">{numPax}</span>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-6 max-h-[68vh] overflow-y-auto">
            <p className="p-3 bg-gray-50 border-2 border-[var(--ink)] text-xs text-[var(--ink)] font-medium">
              {copy.disclaimer}
            </p>

            {/* Flight legs — every leg of a multi-destination itinerary */}
            <div className="space-y-4">
              {legs.map((leg, i) => (
                <div
                  key={i}
                  className="border-2 border-[var(--ink)] bg-white p-4 shadow-[3px_3px_0_0_var(--ink)]"
                >
                  <div className="flex justify-between items-center border-b border-[var(--ink)]/15 pb-2 mb-3 text-xs font-bold uppercase text-[var(--ink)] gap-2">
                    <span>
                      {flightLegLabel(legs, i, isMultiLeg, {
                        outbound: copy.outbound,
                        returnLeg: copy.returnLeg,
                        flight: copy.flightWord,
                      })}{" "}
                      · {selectedFlight?.airline}
                      {leg.flightNumber ? ` (${leg.flightNumber})` : ""}
                    </span>
                    {leg.duration && <span>{leg.duration}</span>}
                  </div>
                  <div className="grid grid-cols-3 items-center text-center">
                    <div className="text-left">
                      <span className="text-2xl font-bold text-[var(--ink)]">{leg.origin}</span>
                      <span className="block text-xs text-[var(--ink)]/70">
                        {copy.depart}: {fmtDT(leg.dep)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-[var(--ink)]/50" aria-hidden="true">
                      <ArrowRight className="w-3.5 h-3.5" />
                      <ArrowRight className="w-3.5 h-3.5" />
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-right">
                      <span className="text-2xl font-bold text-[var(--ink)]">
                        {leg.destination}
                      </span>
                      <span className="block text-xs text-[var(--ink)]/70">
                        {copy.arrive}: {fmtDT(leg.arr)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Passengers — seats and ticket numbers come from the airline, never invented here */}
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--ink)] mb-2 flex items-center gap-2">
                <Users className="w-4 h-4" /> {copy.passengersTitle}
              </h3>
              <div className="border-2 border-[var(--ink)] overflow-x-auto bg-white shadow-[3px_3px_0_0_var(--ink)]">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[var(--ink)] text-white uppercase text-[10px] tracking-wider border-b-2 border-[var(--ink)]">
                      <th className="p-2.5">{copy.paxName}</th>
                      <th className="p-2.5">{copy.docId}</th>
                      <th className="p-2.5 text-center">{copy.seat}</th>
                      <th className="p-2.5 text-right">{copy.tktNum}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--ink)]/15">
                    {Array.from({ length: numPax }).map((_, i) => {
                      const trav = travellers[i];
                      const pName = trav
                        ? `${trav.first_name || ""} ${trav.last_name || ""}`.trim() ||
                          `${copy.paxName} ${i + 1}`
                        : `${copy.paxName} ${i + 1}`;
                      return (
                        <tr key={i} className="hover:bg-[#f8fafc]">
                          <td className="p-2.5 font-bold">{pName}</td>
                          <td className="p-2.5 text-[var(--ink)]/70">
                            {trav?.passport_number || "—"}
                          </td>
                          <td className="p-2.5 text-center text-[var(--ink)] font-bold">
                            {copy.seatPending}
                          </td>
                          <td className="p-2.5 text-right text-[var(--ink)]/60">{copy.tktPending}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Baggage Info — the fare's own rule */}
            <div className="p-3 bg-gray-100 border-2 border-[var(--ink)] text-xs flex items-center justify-between">
              <div>
                <span className="font-bold uppercase text-[var(--ink)] block">{copy.baggage}:</span>
                <span className="text-[var(--ink)] font-semibold">
                  {getOverallBaggageSummary(selectedFlight, BAGGAGE_COPY).summary}
                </span>
              </div>
              <Luggage className="w-6 h-6 text-[var(--ink)]" />
            </div>

            {/* Fare Summary — mirrors the quote (fees already include the card commission) */}
            <div className="border-2 border-[var(--ink)] p-4 bg-[#f8fafc] text-xs space-y-1.5">
              <div className="font-bold uppercase tracking-wider text-[var(--ink)]/70 mb-2">
                {copy.fareBreakdown}
              </div>
              <div className="flex justify-between">
                <span>{copy.baseFare}</span>
                <span className="font-bold">{money(flightPrice, currency)}</span>
              </div>
              {flightFeesTotal > 0 && (
                <div className="flex justify-between">
                  <span>{copy.serviceFee}</span>
                  <span className="font-bold">{money(flightFeesTotal, currency)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold border-t-2 border-[var(--ink)] pt-2 text-[var(--ink)]">
                <span>{copy.totalPaid}</span>
                <span>{money(totalFlightPaid, currency)}</span>
              </div>
            </div>

            {/* Check-in Instructions */}
            <div className="p-3 bg-gray-50 border-2 border-[var(--ink)] text-xs text-[var(--ink)] font-medium space-y-1">
              <div className="font-bold uppercase">{copy.checkinTitle}</div>
              <p>• {copy.checkin1}</p>
              <p>• {copy.checkin2}</p>
              <p>• {copy.checkin3}</p>
            </div>
          </div>
        </div>

        {/* Modal Actions — Single Dedicated Download PDF Button */}
        <div className="p-4 bg-[#f1f5f9] border-t-2 border-[var(--ink)] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="px-6 py-3 bg-[var(--ink)] text-white font-bold uppercase text-xs md:text-sm tracking-wider border-2 border-[var(--ink)] shadow-[3px_3px_0_0_var(--ink)] hover:bg-black cursor-pointer flex items-center gap-2"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            {copy.downloadPdfBtn}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-white text-[var(--ink)] font-bold uppercase text-xs tracking-wider border-2 border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)] hover:bg-[#f8fafc] cursor-pointer"
          >
            {copy.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
}

function TripTicketModal({
  isOpen,
  onClose,
  trip,
  result,
  quote,
  travellers,
  numPax,
  startDate,
  standardReturnDate,
  rooms,
  selectedHotels,
  selfBookedDays = {},
  addonQty,
  paymentMethod,
  currency = "EUR",
  lang = "en",
}: {
  isOpen: boolean;
  onClose: () => void;
  trip: MotTrip;
  result: MotCheckoutResponse;
  quote: MotQuoteResponse | null;
  travellers: Array<{
    first_name?: string;
    last_name?: string;
    email?: string;
    passport_number?: string;
    phone?: string;
  }>;
  numPax: number;
  startDate: string;
  standardReturnDate: string;
  rooms: Rooms;
  selectedHotels: Record<string, MotHotelResult>;
  selfBookedDays?: Record<number, boolean>;
  addonQty: Record<string, number>;
  paymentMethod: string;
  currency?: string;
  lang?: string;
}) {
  if (!isOpen) return null;

  const leadName = travellers[0]
    ? `${travellers[0].first_name || ""} ${travellers[0].last_name || ""}`.trim()
    : t("hm.wz.v.leadFallback", "Lead Traveler");
  const breakdown = quote?.breakdown;
  const scheduleItems = result.schedule?.length ? result.schedule : (quote?.schedule ?? []);
  const paidNow = (result.grand_total || 0) - (result.pending_balance || 0);
  const refCode = result.reference || result.id;

  const copy = {
    en: {
      title: "Official Trip Ticket & Tour Voucher",
      agencyNotice: "Artchitectours Official Architectural Travel Voucher",
      status: "CONFIRMED RESERVATION",
      refLabel: "Voucher Reference",
      tripTitle: "Trip Name",
      destination: "Destination",
      dates: "Tour Dates",
      duration: "Duration",
      leadPax: "Lead Traveler",
      partySize: "Group Size",
      hotelSection: "Hotel Accommodations & Room Vouchers",
      roomConfig: "Room Configurations",
      addonsSection: "Included Add-ons & Architectural Excursions",
      financialSection: "Financial Voucher & Payment Breakdown",
      grandTotal: "Grand Total",
      paidAmount: "Paid Amount (Confirmed)",
      balanceDue: "Remaining Balance",
      scheduleTitle: "Payment Installment Schedule",
      contactTitle: "Artchitectours Concierge & Emergency Support",
      contactDesc:
        "Our architectural concierge is available 24/7 during your trip: info@artchitectours.com | +34 932 720 000",
      downloadPdfBtn: "Download Tour Voucher (PDF)",
      closeBtn: "Close",
    },
    fr: {
      title: "Bon de Voyage Officiel & Billet de Séjour",
      agencyNotice: "Bon de Voyage Architectural Officiel Artchitectours",
      status: "RÉSERVATION CONFIRMÉE",
      refLabel: "Référence du Bon",
      tripTitle: "Nom du Séjour",
      destination: "Destination",
      dates: "Dates du Voyage",
      duration: "Durée",
      leadPax: "Voyageur Principal",
      partySize: "Taille du Groupe",
      hotelSection: "Hébergements Hôteliers & Bons de Chambre",
      roomConfig: "Configuration des Chambres",
      addonsSection: "Options Incluses & Excursions d'Architecture",
      financialSection: "Bilan Financier & Paiements",
      grandTotal: "Total Général",
      paidAmount: "Montant Payé (Confirmé)",
      balanceDue: "Solde Restant",
      scheduleTitle: "Échéancier des Paiements",
      contactTitle: "Conciergerie & Assistance 24/7 Artchitectours",
      contactDesc:
        "Notre conciergerie est à votre disposition 24/7 pendant votre voyage : info@artchitectours.com | +34 932 720 000",
      downloadPdfBtn: "Télécharger le Bon de Voyage (PDF)",
      closeBtn: "Fermer",
    },
    es: {
      title: "Bono de Viaje Oficial y Billete de Itinerario",
      agencyNotice: "Bono Oficial de Viaje Arquitectónico Artchitectours",
      status: "RESERVA CONFIRMADA",
      refLabel: "Referencia del Bono",
      tripTitle: "Nombre del Viaje",
      destination: "Destino",
      dates: "Fechas del Viaje",
      duration: "Duración",
      leadPax: "Viajero Principal",
      partySize: "Tamaño del Grupo",
      hotelSection: "Alojamientos Hoteleros y Bonos de Habitación",
      roomConfig: "Configuración de Habitaciones",
      addonsSection: "Servicios Adicionales y Excursiones de Arquitectura",
      financialSection: "Desglose Financiero y Pagos",
      grandTotal: "Total General",
      paidAmount: "Importe Pagado (Confirmado)",
      balanceDue: "Saldo Pendiente",
      scheduleTitle: "Calendario de Pagos",
      contactTitle: "Conserjería y Asistencia 24/7 Artchitectours",
      contactDesc:
        "Nuestra conserjería especializada está a tu disposición 24/7 durante el viaje: info@artchitectours.com | +34 932 720 000",
      downloadPdfBtn: "Descargar Bono de Viaje (PDF)",
      closeBtn: "Cerrar",
    },
  }[lang === "fr" ? "fr" : lang === "es" ? "es" : "en"];

  const handleDownloadPdf = () => {
    downloadTicketAsPdf("trip-voucher-print-area", copy.title);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 flex items-center justify-center p-3 sm:p-6 backdrop-blur-sm">
      <div className="relative bg-white border-4 border-[var(--ink)] shadow-[10px_10px_0_0_var(--ink)] w-full max-w-3xl overflow-hidden font-mono text-[var(--ink)]">
        {/* Printable Voucher Container with unique ID */}
        <div id="trip-voucher-print-area" className="bg-white">
          {/* Top Tour Voucher Banner */}
          <div className="bg-[var(--ink)] text-white p-5 flex flex-wrap items-center justify-between gap-3 border-b-4 border-[var(--ink)]">
            <div>
              <div className="text-[10px] uppercase font-bold tracking-[0.2em] text-gray-300">
                {copy.agencyNotice}
              </div>
              <h2 className="text-xl sm:text-2xl font-bold uppercase tracking-wide mt-1 text-white flex items-center gap-2">
                <MapIcon className="w-5 h-5 shrink-0" aria-hidden="true" />
                {copy.title}
              </h2>
            </div>
            <div className="bg-black text-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider border-2 border-white shadow-[2px_2px_0_0_#000]">
              <Check className="inline w-3.5 h-3.5 align-[-2px] mr-1" strokeWidth={3} aria-hidden="true" />
              {copy.status}
            </div>
          </div>

          {/* Voucher Reference and Details Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 bg-[#f1f5f9] border-b-2 border-[var(--ink)] text-center divide-x-2 divide-[var(--ink)]">
            <div className="p-3">
              <span className="block text-[10px] uppercase font-bold text-[var(--ink)]/60">
                {copy.refLabel}
              </span>
              <span className="text-base font-bold text-[var(--ink)] tracking-wider">
                #{result.reference || result.id}
              </span>
            </div>
            <div className="p-3">
              <span className="block text-[10px] uppercase font-bold text-[var(--ink)]/60">
                {copy.destination}
              </span>
              <span className="text-sm font-bold truncate">
                {trip.destination || "Artchitectours"}
              </span>
            </div>
            <div className="p-3">
              <span className="block text-[10px] uppercase font-bold text-[var(--ink)]/60">
                {copy.partySize}
              </span>
              <span className="text-sm font-bold">
                {travelerCount(numPax)}
              </span>
            </div>
            <div className="p-3">
              <span className="block text-[10px] uppercase font-bold text-[var(--ink)]/60">
                {copy.leadPax}
              </span>
              <span className="text-sm font-bold truncate">{leadName}</span>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-6 max-h-[68vh] overflow-y-auto">
            {/* Trip Overview */}
            <div className="border-2 border-[var(--ink)] bg-[#f8fafc] p-4 shadow-[3px_3px_0_0_var(--ink)] space-y-2 text-xs">
              <div className="text-base font-bold uppercase text-[var(--ink)]">{trip.title}</div>
              <div className="grid sm:grid-cols-2 gap-2 text-[var(--ink)]/80">
                <div>
                  <strong>{copy.dates}:</strong> {formatDateDMY(startDate)}{" "}
                  <ArrowRight className="inline w-3.5 h-3.5 align-[-2px]" aria-label={t("hm.wz.v.to", "to")} />{" "}
                  {formatDateDMY(standardReturnDate)}
                </div>
                <div>
                  <strong>{copy.roomConfig}:</strong>{" "}
                  {tf("hm.wz.v.roomConfig", { s: rooms.single, d: rooms.double, t: rooms.twin })}
                </div>
              </div>
            </div>

            {/* Hotel Accommodations */}
            {trip.city_nights && trip.city_nights.length > 0 && (
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--ink)] mb-2 flex items-center gap-2">
                  <Building2 className="w-4 h-4" /> {copy.hotelSection}
                </h3>
                <div className="border-2 border-[var(--ink)] bg-white p-4 shadow-[3px_3px_0_0_var(--ink)] space-y-3">
                  {trip.city_nights.map((c) => {
                    const h = selectedHotels[c.city];
                    return (
                      <div
                        key={c.city}
                        className="border-b border-[var(--ink)]/15 pb-2 last:border-b-0 last:pb-0 text-xs"
                      >
                        <div className="flex justify-between items-center font-bold text-sm">
                          <span>
                            {tf("hm.wz.v.cityNights", {
                              city: c.city,
                              n: c.nights || 1,
                              nights: unitWord(c.nights || 1, "night"),
                            })}
                          </span>
                          <span className="text-[var(--ink)]">
                            {h ? h.name : t("hm.wz.v.hotelPartner", "Curated Hotel Partner")}
                          </span>
                        </div>
                        <div className="text-[var(--ink)]/70 mt-0.5">
                          {tf("hm.wz.v.roomLine", {
                            room: h?.room_type || t("hm.wz.v.stdRoom", "Standard Architectural Room"),
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Add-ons & Excursions */}
            {trip.addons && trip.addons.some((a) => (addonQty[a.id] ?? 0) > 0) && (
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--ink)] mb-2 flex items-center gap-2">
                  <Tag className="w-4 h-4" /> {copy.addonsSection}
                </h3>
                <div className="border-2 border-[var(--ink)] bg-white p-4 shadow-[3px_3px_0_0_var(--ink)] space-y-1.5 text-xs">
                  {trip.addons
                    .filter((a) => (addonQty[a.id] ?? 0) > 0)
                    .map((a) => (
                      <div
                        key={a.id}
                        className="flex justify-between py-1 border-b border-[var(--ink)]/10 last:border-b-0"
                      >
                        <span className="font-semibold">• {(a as any).name || a.title}</span>
                        <span className="font-bold">{tf("hm.wz.v.qty", { n: addonQty[a.id] })}</span>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Financial Breakdown */}
            <div className="border-2 border-[var(--ink)] p-4 bg-[#f8fafc] text-xs space-y-2">
              <div className="font-bold uppercase tracking-wider text-[var(--ink)]/70 mb-2">
                {copy.financialSection}
              </div>
              <div className="flex justify-between">
                <span>{copy.grandTotal}</span>
                <span className="font-bold">
                  {result.grand_total.toFixed(2)} {result.currency || currency}
                </span>
              </div>
              <div className="flex justify-between text-[var(--ink)] font-bold">
                <span>{copy.paidAmount}</span>
                <span>
                  {paidNow.toFixed(2)} {result.currency || currency}
                </span>
              </div>
              <div className="flex justify-between text-[var(--ink)]/70">
                <span>{copy.balanceDue}</span>
                <span className="font-bold">
                  {result.pending_balance.toFixed(2)} {result.currency || currency}
                </span>
              </div>

              {scheduleItems.length > 0 && (
                <div className="border-t border-[var(--ink)]/15 pt-2 mt-2 space-y-1">
                  <span className="font-bold uppercase text-[10px] text-[var(--ink)]/60 block">
                    {copy.scheduleTitle}
                  </span>
                  {scheduleItems.map((s, idx) => (
                    <div key={idx} className="flex justify-between text-[11px]">
                      <span>
                        {s.name} {s.due_date ? `(${formatDateDMY(s.due_date)})` : ""}
                      </span>
                      <span className="font-bold">
                        {Number(s.amount).toFixed(2)} {s.currency || currency}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Concierge & Support Contact */}
            <div className="p-3 bg-gray-50 border-2 border-[var(--ink)] text-xs text-[var(--ink)] space-y-1">
              <div className="font-bold uppercase flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" /> {copy.contactTitle}
              </div>
              <p>{copy.contactDesc}</p>
            </div>

            {/* QR Code / Security Stamp */}
            <div className="flex items-center justify-between border-2 border-dashed border-[var(--ink)] p-3 bg-white">
              <div className="text-[10px] text-[var(--ink)]/70 uppercase">
                <span className="font-bold block text-xs text-[var(--ink)]">
                  {t("hm.wz.v.stamp", "Artchitectours Voucher Stamp")}
                </span>
                {tf("hm.wz.v.stampLine", { ref: result.reference || result.id })}
              </div>
              <div className="w-12 h-12 bg-[var(--paleblue)] border-2 border-[var(--ink)] flex items-center justify-center font-bold text-[10px]">
                QR
              </div>
            </div>
          </div>
        </div>

        {/* Modal Actions — Single Dedicated Download PDF Button */}
        <div className="p-4 bg-[#f1f5f9] border-t-2 border-[var(--ink)] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="px-6 py-3 bg-[var(--ink)] text-white font-bold uppercase text-xs md:text-sm tracking-wider border-2 border-[var(--ink)] shadow-[3px_3px_0_0_var(--ink)] hover:bg-black cursor-pointer flex items-center gap-2"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            {copy.downloadPdfBtn}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-white text-[var(--ink)] font-bold uppercase text-xs tracking-wider border-2 border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)] hover:bg-[#f8fafc] cursor-pointer"
          >
            {copy.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
