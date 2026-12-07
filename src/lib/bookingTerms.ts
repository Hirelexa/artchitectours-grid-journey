/**
 * Booking-condition texts that come from the admin (Company & email settings →
 * Booking defaults, or a trip's own booking policy) in English, shown in the
 * site language (06/12 translation pass). Only the common phrasings are
 * translated — "More than 90 days", "65 to 90 days", "Between 90 and 60
 * days", "Less than 7 days", "15%", "15% of the price", "no charge"… — and
 * the default cancellation note; any other text is shown as typed.
 */
import { getSiteLang, type SiteLanguage } from "@/lib/i18n";

const W: Record<
  Exclude<SiteLanguage, "en">,
  {
    days: string;
    more: string;
    less: string;
    between: (a: string, b: string) => string;
    range: (a: string, b: string) => string;
    beforeDeparture: string;
    ofPrice: string;
    ofTotal: string;
    noCharge: string;
  }
> = {
  es: {
    days: "días",
    more: "Más de",
    less: "Menos de",
    between: (a, b) => `Entre ${a} y ${b}`,
    range: (a, b) => `De ${a} a ${b}`,
    beforeDeparture: "antes de la salida",
    ofPrice: "del precio",
    ofTotal: "del coste total",
    noCharge: "sin gastos",
  },
  fr: {
    days: "jours",
    more: "Plus de",
    less: "Moins de",
    between: (a, b) => `Entre ${a} et ${b}`,
    range: (a, b) => `De ${a} à ${b}`,
    beforeDeparture: "avant le départ",
    ofPrice: "du prix",
    ofTotal: "du coût total",
    noCharge: "sans frais",
  },
};

const DEFAULT_NOTE_EN =
  "*Once air tickets are issued, they will generate 100% of the expenses, unless the rate permits changes or full/partial refunds under service provider conditions.";
const DEFAULT_NOTE: Record<Exclude<SiteLanguage, "en">, string> = {
  es: "*Una vez emitidos los billetes de avión, generarán el 100 % de los gastos, salvo que la tarifa permita cambios o reembolsos totales o parciales según las condiciones del proveedor.",
  fr: "*Une fois les billets d'avion émis, ils entraînent 100 % de frais, sauf si le tarif permet des modifications ou des remboursements totaux ou partiels selon les conditions du prestataire.",
};

// Spanish and French write a (non-breaking) space before % and a decimal comma.
const pct = (n: string) => `${n.replace(".", ",")} %`;

/** A cancellation period, a charge or the cancellation note in the site language. */
export function localizeTermText(text: string, lang?: SiteLanguage): string;
export function localizeTermText(text: string | null | undefined, lang?: SiteLanguage): string | undefined;
export function localizeTermText(
  text: string | null | undefined,
  lang: SiteLanguage = getSiteLang(),
): string | undefined {
  if (text == null || lang === "en") return text ?? undefined;
  const w = W[lang];
  let s = text;
  if (s.trim() === DEFAULT_NOTE_EN) return DEFAULT_NOTE[lang];
  s = s.replace(/\bMore than (\d+) days?\b/gi, (_m, a) => `${w.more} ${a} ${w.days}`);
  s = s.replace(/\bLess than (\d+) days?\b/gi, (_m, a) => `${w.less} ${a} ${w.days}`);
  s = s.replace(/\bBetween (\d+) and (\d+) days?\b/gi, (_m, a, b) => `${w.between(a, b)} ${w.days}`);
  s = s.replace(/\b(\d+) (?:to|-|–) (\d+) days?\b/gi, (_m, a, b) => `${w.range(a, b)} ${w.days}`);
  s = s.replace(/\b(\d+) days? before (?:the )?departure\b/gi, (_m, a) => `${a} ${w.days} ${w.beforeDeparture}`);
  s = s.replace(/\bbefore (?:the )?departure\b/gi, w.beforeDeparture);
  s = s.replace(/(\d+(?:[.,]\d+)?)\s*%\s*of the(?: the)? price\b/gi, (_m, n) => `${pct(n)} ${w.ofPrice}`);
  s = s.replace(/(\d+(?:[.,]\d+)?)\s*%\s*of the(?: the)? total cost\b/gi, (_m, n) => `${pct(n)} ${w.ofTotal}`);
  s = s.replace(/^\s*no charge\s*\.?\s*$/i, w.noCharge.charAt(0).toUpperCase() + w.noCharge.slice(1));
  s = s.replace(/\bno charge\b/gi, w.noCharge);
  s = s.replace(/^(\d+(?:[.,]\d+)?)%$/, (_m, n) => pct(n));
  return s;
}
