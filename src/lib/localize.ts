/**
 * Language helpers for generated text (06/12 translation pass). Each
 * deployment has one language (getSiteLang(): en / es / fr); the English site
 * keeps exactly the text it showed before.
 *
 * - countLabel(6, "day") → "6 days" / "6 días" / "6 jours"
 * - localizeDuration("6 days") → "6 días"; "3+ days" → "3+ días"; any other
 *   text is returned unchanged.
 * - localizeCountry("Finland") → "Finlandia" / "Finlande"; "Oslo, Norway" →
 *   "Oslo, Noruega"; names it does not know (cities, regions) stay as they are.
 * - monthShort(0) → "JAN" / "ENE" / "JANV."; monthLong(0) → "January" /
 *   "enero" / "janvier".
 */
import { getSiteLang, type SiteLanguage } from "@/lib/i18n";

type Unit = "day" | "night" | "spot" | "trip" | "person" | "traveller" | "region" | "destination";

const UNITS: Record<Unit, Record<SiteLanguage, [string, string]>> = {
  day: { en: ["day", "days"], es: ["día", "días"], fr: ["jour", "jours"] },
  night: { en: ["night", "nights"], es: ["noche", "noches"], fr: ["nuit", "nuits"] },
  spot: { en: ["spot", "spots"], es: ["plaza", "plazas"], fr: ["place", "places"] },
  trip: { en: ["trip", "trips"], es: ["viaje", "viajes"], fr: ["voyage", "voyages"] },
  person: { en: ["person", "people"], es: ["persona", "personas"], fr: ["personne", "personnes"] },
  traveller: { en: ["traveller", "travellers"], es: ["viajero", "viajeros"], fr: ["voyageur", "voyageurs"] },
  region: { en: ["region", "regions"], es: ["región", "regiones"], fr: ["région", "régions"] },
  destination: {
    en: ["destination", "destinations"],
    es: ["destino", "destinos"],
    fr: ["destination", "destinations"],
  },
};

/** The unit word alone, singular for 1 (French also for 0). */
export function unitWord(n: number, unit: Unit, lang: SiteLanguage = getSiteLang()): string {
  const [one, many] = UNITS[unit][lang];
  return n === 1 || (lang === "fr" && n === 0) ? one : many;
}

/** "6 days" / "6 días" / "6 jours". */
export function countLabel(n: number, unit: Unit, lang: SiteLanguage = getSiteLang()): string {
  return `${n} ${unitWord(n, unit, lang)}`;
}

const DURATION_RE = /(\d+)(\s*\+)?\s*(days?|nights?|Days?|Nights?|DAYS?|NIGHTS?)\b/g;

/** English "N days" / "N+ days" / "N nights" inside a duration text, in the
 *  site language (same letter case as the original). Other text unchanged. */
export function localizeDuration(text: string, lang?: SiteLanguage): string;
export function localizeDuration(text: string | null | undefined, lang?: SiteLanguage): string | undefined;
export function localizeDuration(
  text: string | null | undefined,
  lang: SiteLanguage = getSiteLang(),
): string | undefined {
  if (text == null) return undefined;
  if (lang === "en") return text;
  return text.replace(DURATION_RE, (_m, num: string, plus: string | undefined, word: string) => {
    const unit: Unit = /^n/i.test(word) ? "night" : "day";
    let localized = unitWord(Number(num), unit, lang);
    if (word === word.toUpperCase()) localized = localized.toUpperCase();
    else if (word[0] === word[0].toUpperCase()) localized = localized[0].toUpperCase() + localized.slice(1);
    return `${num}${plus ? "+" : ""} ${localized}`;
  });
}

// English country names (as typed in the admin and the curated trip copy)
// → ISO 3166 code, translated with Intl.DisplayNames.
const COUNTRY_CODES: Record<string, string> = {
  afghanistan: "AF", albania: "AL", algeria: "DZ", andorra: "AD", argentina: "AR", armenia: "AM",
  australia: "AU", austria: "AT", azerbaijan: "AZ", bahrain: "BH", bangladesh: "BD", belgium: "BE",
  bhutan: "BT", bolivia: "BO", "bosnia and herzegovina": "BA", bosnia: "BA", botswana: "BW", brazil: "BR",
  bulgaria: "BG", cambodia: "KH", canada: "CA", chile: "CL", china: "CN", colombia: "CO",
  "costa rica": "CR", croatia: "HR", cuba: "CU", cyprus: "CY", "czech republic": "CZ", czechia: "CZ",
  denmark: "DK", "dominican republic": "DO", ecuador: "EC", egypt: "EG", estonia: "EE", ethiopia: "ET",
  finland: "FI", france: "FR", georgia: "GE", germany: "DE", greece: "GR", guatemala: "GT",
  "hong kong": "HK", hungary: "HU", iceland: "IS", india: "IN", indonesia: "ID", iran: "IR", iraq: "IQ",
  ireland: "IE", israel: "IL", italy: "IT", japan: "JP", jordan: "JO", kazakhstan: "KZ", kenya: "KE",
  "south korea": "KR", korea: "KR", kuwait: "KW", latvia: "LV", lebanon: "LB", lithuania: "LT",
  luxembourg: "LU", malaysia: "MY", malta: "MT", mexico: "MX", monaco: "MC", montenegro: "ME",
  morocco: "MA", myanmar: "MM", namibia: "NA", nepal: "NP", netherlands: "NL", "the netherlands": "NL",
  holland: "NL", "new zealand": "NZ", norway: "NO", oman: "OM", pakistan: "PK", panama: "PA",
  paraguay: "PY", peru: "PE", philippines: "PH", poland: "PL", portugal: "PT", qatar: "QA",
  romania: "RO", russia: "RU", "saudi arabia": "SA", senegal: "SN", serbia: "RS", singapore: "SG",
  slovakia: "SK", slovenia: "SI", "south africa": "ZA", spain: "ES", "sri lanka": "LK", sweden: "SE",
  switzerland: "CH", taiwan: "TW", tanzania: "TZ", thailand: "TH", tunisia: "TN", turkey: "TR",
  türkiye: "TR", ukraine: "UA", "united arab emirates": "AE", uae: "AE", "united kingdom": "GB",
  uk: "GB", "great britain": "GB", "united states": "US", "united states of america": "US", usa: "US",
  "u.s.a.": "US", us: "US", uruguay: "UY", uzbekistan: "UZ", venezuela: "VE", vietnam: "VN",
  "viet nam": "VN",
};
// Parts of a country that Intl does not name.
const SUBDIVISIONS: Record<string, Record<SiteLanguage, string>> = {
  scotland: { en: "Scotland", es: "Escocia", fr: "Écosse" },
  england: { en: "England", es: "Inglaterra", fr: "Angleterre" },
  wales: { en: "Wales", es: "Gales", fr: "Pays de Galles" },
  catalonia: { en: "Catalonia", es: "Cataluña", fr: "Catalogne" },
  // Intl's names for these are administrative ("RAE de Hong Kong (China)").
  "hong kong": { en: "Hong Kong", es: "Hong Kong", fr: "Hong Kong" },
  macau: { en: "Macau", es: "Macao", fr: "Macao" },
};

const displayNames: Partial<Record<SiteLanguage, Intl.DisplayNames | null>> = {};
function regionName(code: string, lang: SiteLanguage): string | undefined {
  if (!(lang in displayNames)) {
    try {
      displayNames[lang] = new Intl.DisplayNames([lang], { type: "region" });
    } catch {
      displayNames[lang] = null;
    }
  }
  try {
    return displayNames[lang]?.of(code) ?? undefined;
  } catch {
    return undefined;
  }
}

function localizeCountryPart(part: string, lang: SiteLanguage): string {
  const key = part.trim().toLowerCase();
  if (!key) return part;
  const sub = SUBDIVISIONS[key];
  if (sub) return part.replace(part.trim(), sub[lang]);
  const code = COUNTRY_CODES[key];
  if (!code) return part;
  const name = regionName(code, lang);
  if (!name) return part;
  const shown = part.trim() === part.trim().toUpperCase() && part.trim().length > 3 ? name.toUpperCase() : name;
  return part.replace(part.trim(), shown);
}

/** Country text in the site language: every part separated by ", ", " & ",
 *  " and ", " / ", " · " or " - " that is a known English country name is
 *  translated; anything else (cities, regions, already translated names)
 *  stays as it is. */
export function localizeCountry(text: string, lang?: SiteLanguage): string;
export function localizeCountry(text: string | null | undefined, lang?: SiteLanguage): string | undefined;
export function localizeCountry(
  text: string | null | undefined,
  lang: SiteLanguage = getSiteLang(),
): string | undefined {
  if (text == null) return undefined;
  if (lang === "en" || !text.trim()) return text;
  const whole = localizeCountryPart(text, lang);
  if (whole !== text) return whole;
  const joiner = lang === "es" ? " y " : " et ";
  return text
    .split(/(\s*,\s*|\s+&\s+|\s+and\s+|\s*\/\s*|\s+·\s+|\s+-\s+)/)
    .map((piece, i) => {
      if (i % 2 === 1) return /^\s*(&|and)\s*$/i.test(piece) ? joiner : piece;
      return localizeCountryPart(piece, lang);
    })
    .join("");
}

/** Month names in the site language (index 0 = January). */
export function monthLong(index: number, lang: SiteLanguage = getSiteLang()): string {
  const name = new Intl.DateTimeFormat(lang, { month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(2000, index, 1)),
  );
  return lang === "en" ? name : name.toLowerCase();
}

/** Upper-case short month as shown on calendar tiles: JAN / ENE / JANV. */
export function monthShort(index: number, lang: SiteLanguage = getSiteLang()): string {
  if (lang === "en") return ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"][index];
  const es = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];
  const fr = ["JANV.", "FÉVR.", "MARS", "AVR.", "MAI", "JUIN", "JUIL.", "AOÛT", "SEPT.", "OCT.", "NOV.", "DÉC."];
  return (lang === "es" ? es : fr)[index];
}
