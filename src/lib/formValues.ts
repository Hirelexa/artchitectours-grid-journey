/**
 * Form values coming from CMS forms (06/12). The Spanish / French CMS copies
 * of the forms had their option VALUES machine translated, not only the
 * labels: the newsletter "subscribe" select sends "verdadero" / "vrai" instead
 * of "true", and the language select sends "Español" instead of "Spanish".
 * These helpers read such values the way the backend expects them.
 */
import { siteLanguageName } from "@/lib/i18n";

const YES = new Set(["true", "on", "yes", "y", "1", "si", "sí", "oui", "vrai", "verdadero", "sim"]);

/** A checkbox / yes-no select value: true for "true", "on", "yes", "sí",
 *  "oui", "verdadero", "vrai"… (any case); false otherwise. */
export function isYes(value: FormDataEntryValue | string | null | undefined): boolean {
  return YES.has(String(value ?? "").trim().toLowerCase());
}

const LANGUAGES: Array<[RegExp, string]> = [
  [/^(english|ingl[eé]s|anglais|ingl[eê]s|angl[eè]s|eng)$/i, "English"],
  [/^(spanish|espa[nñ]ol|castellano|espagnol|espanhol|castell[aà]|esp|spa)$/i, "Spanish"],
  [/^(french|franc[eé]s|fran[cç]ais|franc[eê]s|fra|fre)$/i, "French"],
  [/^(portuguese|portugu[eé]s|portugais|portugu[eê]s|por)$/i, "Portuguese"],
  [/^(catalan|catal[aà]n?|catal[aã]o)$/i, "Catalan"],
  [/^(italian|italiano|italien)$/i, "Italian"],
  [/^(german|alem[aá]n|allemand|deutsch)$/i, "German"],
];

/** The language name the backend expects ("English", "Spanish"…), from a
 *  form value in any of the site languages; the site's own language when
 *  the form has no language field. Unknown values are sent as typed. */
export function languageValue(value: FormDataEntryValue | string | null | undefined): string {
  const raw = String(value ?? "").trim();
  if (!raw) return siteLanguageName();
  for (const [re, name] of LANGUAGES) if (re.test(raw)) return name;
  return raw;
}
