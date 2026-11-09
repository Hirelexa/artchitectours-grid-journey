import { useState, useEffect } from "react";
import { breadcrumbJsonLd, buildHead, graphJsonLd } from "@/lib/seo";
import { LEGAL_NOTE_URL } from "@/lib/site";
import { track } from "@/lib/analytics";
import { createFileRoute } from "@tanstack/react-router";
import { Facebook, Instagram, Youtube, Mail, Star, MapPin } from "lucide-react";
import img from "@/assets/trip-copenhagen.jpg";
import brasilia from "@/assets/trip-brasilia.jpg";
import passportCover from "@/assets/contact-passport.jpg";
import newsletterCover from "@/assets/contact-newsletter.jpg";
import { PageFrame } from "@/components/site/PageFrame";
import { HeroLayout } from "@/components/site/HeroLayout";
import { CTAButton } from "@/components/site/CTAButton";
import {
  createInquiry,
  subscribeNewsletter,
  fetchCmsPage,
  getCmsSection,
  fetchCmsForm,
  parseCmsOption,
  type CmsFormField,
} from "@/lib/api";

const fieldLabelClass =
  "text-xs md:text-sm font-bold tracking-[0.14em] uppercase text-[var(--ink)]";
const sectionLabelClass =
  "text-xs md:text-sm font-extrabold tracking-[0.16em] uppercase text-[var(--ink)]";
const fieldClass =
  "border border-[var(--ink)] bg-[var(--paper)] px-4 py-3.5 text-[15px] uppercase tracking-[0.05em] text-[var(--ink)] focus:outline-none focus:bg-[var(--paleblue)]";

const SOCIAL_ICONS: Record<string, typeof Facebook> = {
  facebook: Facebook,
  "google reviews": MapPin,
  instagram: Instagram,
  youtube: Youtube,
  email: Mail,
};

const DEFAULT_CONTACT_INFO = [
  "Email · info@artchitectours.com",
  "Skype · Artchitectourstravel",
  "Spain · +34 935 196 690",
  "U.S. · +1 646 741 2375",
  "U.K. · +44 203 318 2153",
  "France · +33 184 886 993",
  "Mexico · +52 554 161 4970",
  "Brazil · +55 113 958 8474",
  "Headquarters · Barcelona · ES",
  "Mon–Fri · 9:30am–6pm CET",
  "Response within 24/48 hours, Mon–Fri.",
];
const DEFAULT_SOCIAL = [
  { label: "Facebook", href: "https://www.facebook.com/artchitectourstravel" },
  {
    label: "Google Reviews",
    href: "https://www.google.com/maps/search/?api=1&query=Artchitectours",
  },
  { label: "Instagram", href: "https://www.instagram.com/artchitectours/" },
  { label: "Youtube", href: "https://www.youtube.com/user/artchitectoursEsp" },
  { label: "Email", href: "mailto:info@artchitectours.com" },
];
const DEFAULT_WORLDWIDE_LINKS = [
  { label: "Spain", href: "https://artchitectours.es" },
  { label: "France", href: "https://artchitectours.fr" },
  { label: "Catalonia", href: "https://artchitectours.cat" },
  { label: "Brazil", href: "https://artchitectours.com.br" },
];

// Flag for a localised-site link, matched loosely on the label text.
const SITE_FLAGS: [RegExp, string][] = [
  [/engl|global/i, "🌐"],
  [/spa|españa|espana/i, "🇪🇸"],
  [/fran/i, "🇫🇷"],
  [/catal/i, "🔶"],
  [/bra[sz]il/i, "🇧🇷"],
  [/ital/i, "🇮🇹"],
  [/portug/i, "🇵🇹"],
];
function siteFlag(label: string): string {
  for (const [re, flag] of SITE_FLAGS) if (re.test(label)) return flag;
  return "🌐";
}
const DEFAULT_PASSPORT_TRIPS: [string, string][] = [
  ["From 2 trips", "5% off"],
  ["From 3–4 trips", "10% off"],
  ["From 5–6 trips", "15% off"],
  ["From 7–8 trips", "20% off"],
];
const DEFAULT_PASSPORT_VISITS: [string, string][] = [
  ["From 2 visits", "10% off"],
  ["From 3–4 visits", "20% off"],
  ["From 5–6 visits", "25% off"],
  ["From 7–8 visits", "Free tour"],
];

type ContactGroups = {
  emails: { label: string; value: string; href: string }[];
  phones: { label: string; value: string; href: string }[];
  other: { label: string; value: string }[];
  notes: string[];
};

/**
 * The CMS stores the contact block as "Label · value" lines (Admin → Content →
 * Contact → Info). Group them so the page can lay them out as cards instead of
 * one long cramped column: e-mail/Skype, phones per country, office details.
 */
function groupContactLines(lines: string[]): ContactGroups {
  const groups: ContactGroups = { emails: [], phones: [], other: [], notes: [] };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const sep = line.indexOf("·");
    if (sep === -1) {
      groups.notes.push(line);
      continue;
    }
    const label = line.slice(0, sep).trim();
    const value = line.slice(sep + 1).trim();
    if (/@/.test(value)) {
      groups.emails.push({ label, value, href: `mailto:${value}` });
    } else if (/skype/i.test(label)) {
      groups.emails.push({ label, value, href: `skype:${value}?chat` });
    } else if (/^\+?[\d\s().-]{7,}$/.test(value)) {
      groups.phones.push({ label, value, href: `tel:${value.replace(/[^\d+]/g, "")}` });
    } else {
      groups.other.push({ label, value });
    }
  }
  return groups;
}

/** Repairs UTF-8 text that was stored double-encoded in the CMS ("LÃºdica" -> "Lúdica"). */
function fixMojibake(text: string): string {
  if (!/[\u00C2\u00C3][\u0080-\u00BF]/.test(text)) return text;
  try {
    return decodeURIComponent(escape(text));
  } catch {
    return text;
  }
}

/**
 * Renders a CMS "content" form block (e.g. the first-layer privacy information)
 * as text. Markdown links are turned into real links; a link labelled as the
 * legal notice / privacy policy always points to the published legal note.
 */
function CmsContentBlock({ field }: { field: CmsFormField }) {
  const lines = (field.options ?? []).map((l) => fixMojibake(l)).filter(Boolean);
  if (!lines.length) return null;
  return (
    <div className="text-xs md:text-sm leading-relaxed normal-case tracking-normal space-y-1 border-t border-[var(--ink)]/20 pt-3">
      {lines.map((line, i) => {
        const parts = line.split(/(\[[^\]]+\]\([^)]+\))/g);
        return (
          <p key={i}>
            {parts.map((part, j) => {
              const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
              if (!m) return <span key={j}>{part}</span>;
              const href = /legal|privacy|privacidad|aviso/i.test(m[1]) ? LEGAL_NOTE_URL : m[2];
              return (
                <a key={j} href={href} className="underline font-bold">
                  {m[1]}
                </a>
              );
            })}
          </p>
        );
      })}
    </div>
  );
}

function PrivacyNotice({ purpose }: { purpose: string }) {
  return (
    <p className="text-xs md:text-sm leading-relaxed text-[var(--ink)] normal-case tracking-normal">
      Artchitectours uses the details you send only to {purpose}. Newsletter subscription is
      optional and never preselected. See the{" "}
      <a href={LEGAL_NOTE_URL} className="underline font-bold">
        legal note and privacy information
      </a>
      .
    </p>
  );
}

export const Route = createFileRoute("/contact")({
  loader: async () => {
    const [cmsPage, contactForm, newsletterForm, passportForm] = await Promise.all([
      fetchCmsPage("contact"),
      fetchCmsForm("contact"),
      fetchCmsForm("newsletter"),
      fetchCmsForm("passport"),
    ]);
    return { cmsPage, contactForm, newsletterForm, passportForm };
  },
  head: () =>
    buildHead({
      title: "Contact Artchitectours: Plan Your Architecture Trip",
      description:
        "Contact Artchitectours to plan an architecture trip for your group, ask about a departure, subscribe to the newsletter or join the Artchitectours Passport.",
      path: "/contact",
      jsonLd: graphJsonLd([breadcrumbJsonLd([{ name: "Contact", path: "/contact" }])]),
    }),
  component: ContactPage,
});

function ContactPage() {
  const {
    cmsPage,
    contactForm: initialContactForm,
    newsletterForm: initialNewsletterForm,
    passportForm: initialPassportForm,
  } = Route.useLoaderData();
  const [contactForm, setContactForm] = useState(initialContactForm);
  const [newsletterForm, setNewsletterForm] = useState(initialNewsletterForm);
  const [passportForm, setPassportForm] = useState(initialPassportForm);
  const [contactFormLang, setContactFormLang] = useState("ENG");
  const [newsletterFormLang, setNewsletterFormLang] = useState("ENG");
  const [passportFormLang, setPassportFormLang] = useState("ENG");

  useEffect(() => {
    if (contactFormLang === "ENG") {
      setContactForm(initialContactForm);
      return;
    }
    fetchCmsForm("contact", contactFormLang).then((res) => {
      if (res) setContactForm(res);
    });
  }, [contactFormLang, initialContactForm]);

  useEffect(() => {
    if (newsletterFormLang === "ENG") {
      setNewsletterForm(initialNewsletterForm);
      return;
    }
    fetchCmsForm("newsletter", newsletterFormLang).then((res) => {
      if (res) setNewsletterForm(res);
    });
  }, [newsletterFormLang, initialNewsletterForm]);

  useEffect(() => {
    if (passportFormLang === "ENG") {
      setPassportForm(initialPassportForm);
      return;
    }
    fetchCmsForm("passport", passportFormLang).then((res) => {
      if (res) setPassportForm(res);
    });
  }, [passportFormLang, initialPassportForm]);

  const heroCms = getCmsSection(cmsPage, "hero");
  const heroTitleText = heroCms?.title || "Say hello.\nStart planning.";
  const heroImage = heroCms?.imageUrl || img;

  const infoCms = getCmsSection(cmsPage, "info");
  const formHeading = infoCms?.title || "Tell us about your trip";
  const formIntro =
    infoCms?.body ||
    "Do you want to receive information about one of our services or destinations? Contact us!";
  const contactInfoLines = infoCms?.subtitle ? infoCms.subtitle.split("\n") : DEFAULT_CONTACT_INFO;
  const contactGroups = groupContactLines(contactInfoLines.map(fixMojibake));

  const socialCms = getCmsSection(cmsPage, "social");
  const socialLinks = (
    socialCms?.items?.length
      ? socialCms.items.map((i) => ({ label: i.title || "", href: i.linkUrl || "#" }))
      : DEFAULT_SOCIAL
  ).filter((s) => !/tripadvisor/i.test(s.label));

  const worldwideCms = getCmsSection(cmsPage, "worldwide");
  const worldwideCaption = worldwideCms?.subtitle || "Also on the ground in Brazil";
  const worldwideHeading = worldwideCms?.title || "Local sites, everywhere we go";
  const worldwideImage = worldwideCms?.imageUrl || brasilia;
  const worldwideLinks = worldwideCms?.items?.length
    ? worldwideCms.items.map((i) => ({ label: i.title || "", href: i.linkUrl || "#" }))
    : DEFAULT_WORLDWIDE_LINKS;

  const passportCms = getCmsSection(cmsPage, "passport");
  const passportIntro =
    passportCms?.body ||
    "Artchitectours wants to reward your loyalty — thank you for trusting us. Every trip or guided tour booked earns you a visa in your digital passport (delivered as a PDF); collect them to unlock better discounts on what comes next.";
  const passportImage = passportCms?.imageUrl || passportCover;
  const passportTripsCms = getCmsSection(cmsPage, "passport_trips");
  const passportTrips = passportTripsCms?.items?.length
    ? passportTripsCms.items.map((i) => [i.title || "", i.body || ""] as [string, string])
    : DEFAULT_PASSPORT_TRIPS;
  const passportVisitsCms = getCmsSection(cmsPage, "passport_visits");
  const passportVisits = passportVisitsCms?.items?.length
    ? passportVisitsCms.items.map((i) => [i.title || "", i.body || ""] as [string, string])
    : DEFAULT_PASSPORT_VISITS;

  const newsletterCms = getCmsSection(cmsPage, "newsletter");
  const newsletterHeading = newsletterCms?.title || "Newsletter Subscription";
  const newsletterIntro =
    newsletterCms?.subtitle || "Subscribe to our Newsletter to receive our last news and updates";

  const [inquirySubmitting, setInquirySubmitting] = useState(false);
  const [inquirySent, setInquirySent] = useState(false);
  const [inquiryError, setInquiryError] = useState<string | null>(null);

  const [newsletterSubmitting, setNewsletterSubmitting] = useState(false);
  const [newsletterSent, setNewsletterSent] = useState(false);
  const [newsletterError, setNewsletterError] = useState<string | null>(null);

  const [passportSubmitting, setPassportSubmitting] = useState(false);
  const [passportSent, setPassportSent] = useState(false);
  const [passportError, setPassportError] = useState<string | null>(null);

  const KNOWN_INQUIRY_FIELDS = [
    "firstName",
    "lastName",
    "email",
    "phone",
    "destination",
    "groupSize",
    "inquiryType",
    "message",
    "language",
    "subscribeNewsletter",
  ];

  // Admin-added fields outside the fixed set above have nowhere else to go in
  // the backend's inquiry schema, so they're appended to the message as a
  // labeled note rather than silently dropped.
  function collectExtraFieldNotes(
    form: FormData,
    fields: CmsFormField[] | undefined,
    known: string[],
  ): string[] {
    if (!fields) return [];
    const notes: string[] = [];
    for (const f of fields) {
      if (known.includes(f.name)) continue;
      const v = form.get(f.name);
      if (v) notes.push(`${f.label}: ${v}`);
    }
    return notes;
  }

  async function handleInquirySubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    setInquiryError(null);
    setInquirySubmitting(true);
    const form = new FormData(formEl);
    const extraNotes = collectExtraFieldNotes(form, contactForm?.fields, KNOWN_INQUIRY_FIELDS);
    let message = String(form.get("message") ?? "");
    if (extraNotes.length)
      message = message ? `${message}\n\n${extraNotes.join("\n")}` : extraNotes.join("\n");
    try {
      await createInquiry({
        firstName: String(form.get("firstName") ?? ""),
        lastName: String(form.get("lastName") ?? ""),
        email: String(form.get("email") ?? ""),
        phone: String(form.get("phone") ?? ""),
        destination: String(form.get("destination") ?? "") || undefined,
        groupSize: form.get("groupSize") ? Number(form.get("groupSize")) : undefined,
        inquiryType: String(form.get("inquiryType") ?? ""),
        message,
        language: String(form.get("language") ?? "English"),
        subscribeNewsletter:
          form.get("subscribeNewsletter") === "on" || form.get("subscribeNewsletter") === "true",
      });
      setInquirySent(true);
      // SEO-21: a lead is counted only after the server confirmed the submission (no PII sent).
      track("generate_lead", { form: "contact" });
      formEl.reset();
    } catch (err) {
      setInquiryError(
        err instanceof Error ? err.message : "Something went wrong. Please try again.",
      );
      track("form_error", { form: "contact" });
    } finally {
      setInquirySubmitting(false);
    }
  }

  async function handleNewsletterSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    setNewsletterError(null);
    setNewsletterSubmitting(true);
    const form = new FormData(formEl);
    const extraNotes = collectExtraFieldNotes(form, newsletterForm?.fields, KNOWN_INQUIRY_FIELDS);
    let message = String(form.get("message") ?? "");
    if (extraNotes.length)
      message = message ? `${message}\n\n${extraNotes.join("\n")}` : extraNotes.join("\n");
    try {
      await subscribeNewsletter({
        email: String(form.get("email") ?? ""),
        firstName: String(form.get("firstName") ?? ""),
        lastName: String(form.get("lastName") ?? ""),
        phone: String(form.get("phone") ?? "") || undefined,
        destination: String(form.get("destination") ?? ""),
        groupSize: Number(form.get("groupSize") ?? "1"),
        inquiryType: String(form.get("inquiryType") ?? "Newsletter Subscription"),
        message,
        subscribeNewsletter: form.get("subscribeNewsletter") === "true",
        language: String(form.get("language") ?? "English"),
      });
      setNewsletterSent(true);
      track("generate_lead", { form: "newsletter" });
      formEl.reset();
    } catch (err) {
      setNewsletterError(
        err instanceof Error ? err.message : "Something went wrong. Please try again.",
      );
      track("form_error", { form: "newsletter" });
    } finally {
      setNewsletterSubmitting(false);
    }
  }

  async function handlePassportSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    setPassportError(null);
    setPassportSubmitting(true);
    const form = new FormData(formEl);
    const extraNotes = collectExtraFieldNotes(form, passportForm?.fields, KNOWN_INQUIRY_FIELDS);
    let message = `Artchitectours Passport Program Registration\nCountry: ${form.get("country") || form.get("destination") || ""}\nInterested in: ${form.get("interestedIn") || ""}`;
    if (extraNotes.length) message = `${message}\n\n${extraNotes.join("\n")}`;
    try {
      await createInquiry({
        firstName: String(form.get("firstName") ?? ""),
        lastName: String(form.get("lastName") ?? ""),
        email: String(form.get("email") ?? ""),
        phone: String(form.get("phone") ?? ""),
        destination: String(form.get("country") ?? form.get("destination") ?? ""),
        inquiryType: "Passport Registration",
        message,
        language: String(form.get("language") ?? "English"),
        subscribeNewsletter: form.get("subscribeNewsletter") === "true",
      });
      setPassportSent(true);
      track("generate_lead", { form: "passport" });
      formEl.reset();
    } catch (err) {
      setPassportError(
        err instanceof Error ? err.message : "Something went wrong. Please try again.",
      );
      track("form_error", { form: "passport" });
    } finally {
      setPassportSubmitting(false);
    }
  }

  function renderDynamicField(
    f: CmsFormField,
    disabled: boolean,
    onLanguageChange?: (code: string) => void,
    currentLang?: string,
  ) {
    if (f.name === "interestedIn" || f.label.toLowerCase().includes("interested")) {
      return (
        <label key={f.name} className="grid gap-2">
          <span className={fieldLabelClass}>
            {f.label}
            {f.required ? " *" : ""}
          </span>
          <input
            type="text"
            name={f.name}
            required={f.required}
            disabled={disabled}
            placeholder="e.g. Tours, Trips, Custom Itineraries"
            className={fieldClass}
          />
        </label>
      );
    }
    if (f.fieldType === "content") {
      return <CmsContentBlock key={f.name} field={f} />;
    }
    if (f.fieldType === "checkbox") {
      // Marketing consent is never mandatory (SEO-20), whatever the CMS flag says.
      return (
        <label
          key={f.name}
          className="flex items-center gap-2 text-xs tracking-[0.22em] uppercase pb-3"
        >
          <input
            type="checkbox"
            name={f.name}
            disabled={disabled}
            className="h-5 w-5 accent-[var(--coral)]"
          />
          {f.label}
        </label>
      );
    }
    if (f.fieldType === "textarea") {
      return (
        <label key={f.name} className="grid gap-2">
          <span className={fieldLabelClass}>
            {f.label}
            {f.required ? " *" : ""}
          </span>
          <textarea
            name={f.name}
            required={f.required}
            disabled={disabled}
            rows={5}
            className={fieldClass}
          />
        </label>
      );
    }
    if (f.fieldType === "select") {
      const opts = (f.options || []).map(parseCmsOption);
      let selectValue = undefined;
      if (f.name === "language" && currentLang) {
        const matchOpt = opts.find((o) => {
          const oValLower = o.value.toLowerCase();
          if (currentLang === "ESP") return oValLower.includes("spa") || oValLower.includes("esp");
          if (currentLang === "FRA") return oValLower.includes("fre") || oValLower.includes("fra");
          if (currentLang === "PORT") return oValLower.includes("por");
          if (currentLang === "CAT") return oValLower.includes("cat");
          return oValLower.includes("eng") || oValLower.includes("english");
        });
        selectValue = matchOpt ? matchOpt.value : undefined;
      }
      return (
        <label key={f.name} className="grid gap-2">
          <span className={fieldLabelClass}>
            {f.label}
            {f.required ? " *" : ""}
          </span>
          <select
            name={f.name}
            required={f.required}
            disabled={disabled}
            value={selectValue}
            defaultValue={selectValue === undefined ? "" : undefined}
            onChange={(e) => {
              if (f.name === "language") {
                const val = e.target.value;
                const valLower = val.toLowerCase();
                let code = "ENG";
                if (valLower.includes("spa") || valLower.includes("esp")) {
                  code = "ESP";
                } else if (valLower.includes("fre") || valLower.includes("fra")) {
                  code = "FRA";
                } else if (valLower.includes("por")) {
                  code = "PORT";
                } else if (valLower.includes("cat")) {
                  code = "CAT";
                }
                onLanguageChange?.(code);
              }
            }}
            className={fieldClass}
          >
            <option value="" disabled>
              Select an option
            </option>
            {opts.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      );
    }
    return (
      <label key={f.name} className="grid gap-2">
        <span className={fieldLabelClass}>
          {f.label}
          {f.required ? " *" : ""}
        </span>
        <input
          type={f.fieldType}
          name={f.name}
          required={f.required}
          disabled={disabled}
          className={fieldClass}
        />
      </label>
    );
  }

  return (
    <PageFrame>
      <section
        id="form"
        className="grid grid-cols-1 lg:grid-cols-[1fr_1.2fr] border-b border-[var(--ink)]"
      >
        <div className="p-6 md:p-10 border-b lg:border-b-0 lg:border-r border-[var(--ink)]">
          <div className="text-xs md:text-sm font-bold tracking-[0.14em] uppercase text-[var(--ink)]/80 mb-3">
            Get in touch
          </div>
          <h1 className="text-3xl md:text-5xl font-bold uppercase leading-[0.95]">{formHeading}</h1>
          <p className="mt-4 text-base md:text-lg leading-relaxed max-w-xl text-[var(--ink)]/85 font-medium">
            {formIntro}
          </p>
          {/* Contact details as grouped cards (was one long cramped column). */}
          <div className="mt-8 grid gap-6">
            {contactGroups.emails.length > 0 && (
              <div className="grid gap-2">
                <div className={sectionLabelClass}>Write to us</div>
                {contactGroups.emails.map((e) => (
                  <a
                    key={e.label + e.value}
                    href={e.href}
                    className="group flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border border-[var(--ink)] bg-[var(--paper)] px-4 py-3 hover:bg-[var(--paleblue)] transition-colors"
                  >
                    <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--ink)]/70">
                      {e.label}
                    </span>
                    <span className="text-base md:text-lg font-bold break-all group-hover:underline">
                      {e.value}
                    </span>
                  </a>
                ))}
              </div>
            )}

            {contactGroups.phones.length > 0 && (
              <div className="grid gap-2">
                <div className={sectionLabelClass}>Call us</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 border-t border-l border-[var(--ink)]">
                  {contactGroups.phones.map((ph) => (
                    <a
                      key={ph.label + ph.value}
                      href={ph.href}
                      className="flex flex-col gap-0.5 border-r border-b border-[var(--ink)] bg-[var(--paper)] px-4 py-3 hover:bg-[var(--paleblue)] transition-colors"
                    >
                      <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--ink)]/70">
                        {ph.label}
                      </span>
                      <span className="text-[15px] md:text-base font-bold tracking-[0.04em] whitespace-nowrap">
                        {ph.value}
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {(contactGroups.other.length > 0 || contactGroups.notes.length > 0) && (
              <div className="grid gap-2 border border-[var(--ink)] bg-[var(--paleblue)]/40 px-4 py-4">
                <div className={sectionLabelClass}>Office</div>
                <dl className="grid gap-1.5">
                  {contactGroups.other.map((o) => (
                    <div
                      key={o.label + o.value}
                      className="flex flex-wrap gap-x-2 text-sm md:text-[15px]"
                    >
                      <dt className="font-bold uppercase tracking-[0.1em]">{o.label}</dt>
                      <dd className="text-[var(--ink)]/85">{o.value}</dd>
                    </div>
                  ))}
                </dl>
                {contactGroups.notes.map((n) => (
                  <p key={n} className="text-sm text-[var(--ink)]/80">
                    {n}
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>

        <form className="p-6 md:p-10 grid gap-4" onSubmit={handleInquirySubmit}>
          {contactForm?.fields?.length ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {contactForm.fields
                  .filter(
                    (f) => !["textarea", "select", "checkbox", "content"].includes(f.fieldType),
                  )
                  .map((f) =>
                    renderDynamicField(f, inquirySubmitting, setContactFormLang, contactFormLang),
                  )}
              </div>
              {contactForm.fields
                .filter((f) => f.fieldType === "select")
                .map((f) =>
                  renderDynamicField(f, inquirySubmitting, setContactFormLang, contactFormLang),
                )}
              {contactForm.fields
                .filter((f) => f.fieldType === "textarea")
                .map((f) =>
                  renderDynamicField(f, inquirySubmitting, setContactFormLang, contactFormLang),
                )}
              {contactForm.fields.some((f) => f.fieldType === "checkbox") && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                  {contactForm.fields
                    .filter((f) => f.fieldType === "checkbox")
                    .map((f) =>
                      renderDynamicField(f, inquirySubmitting, setContactFormLang, contactFormLang),
                    )}
                </div>
              )}
              {contactForm.fields
                .filter((f) => f.fieldType === "content")
                .map((f) => renderDynamicField(f, inquirySubmitting))}
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { label: "First name", type: "text", name: "firstName" },
                  { label: "Last name", type: "text", name: "lastName" },
                  { label: "Email", type: "email", name: "email" },
                  { label: "Phone", type: "tel", name: "phone" },
                  { label: "Destination", type: "text", name: "destination" },
                  { label: "Group size", type: "number", name: "groupSize" },
                ].map((f) => (
                  <label key={f.name} className="grid gap-2">
                    <span className={fieldLabelClass}>{f.label}</span>
                    <input type={f.type} name={f.name} className={fieldClass} />
                  </label>
                ))}
              </div>

              <label className="grid gap-2">
                <span className={fieldLabelClass}>Inquiry type</span>
                <select name="inquiryType" defaultValue="" className={fieldClass}>
                  <option value="" disabled>
                    Select an option
                  </option>
                  {[
                    "Tours",
                    "Conferences",
                    "Trips",
                    "Events",
                    "Presentations / Workshops",
                    "Collaboration",
                    "Other",
                  ].map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </label>

              <label className="grid gap-2">
                <span className={fieldLabelClass}>Message</span>
                <textarea rows={5} name="message" className={fieldClass} />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <label className="grid gap-2">
                  <span className={fieldLabelClass}>Language</span>
                  <select name="language" defaultValue="English" className={fieldClass}>
                    {["English", "French", "Spanish", "Portuguese"].map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex items-center gap-2 text-xs md:text-sm font-bold tracking-[0.14em] uppercase pb-3">
                  <input
                    type="checkbox"
                    name="subscribeNewsletter"
                    className="h-5 w-5 accent-[var(--coral)]"
                  />
                  Subscribe to newsletter
                </label>
              </div>
            </>
          )}

          {inquiryError && (
            <div className="text-sm text-red-600 border border-red-600 px-3 py-2 font-bold uppercase">
              {inquiryError}
            </div>
          )}
          {inquirySent && (
            <div className="text-sm text-[var(--coral-ink)] border border-[var(--coral)] px-3 py-2 uppercase tracking-[0.1em] font-bold">
              Thanks — we've received your enquiry.
            </div>
          )}

          {!contactForm?.fields?.some((f) => f.fieldType === "content" && f.options?.length) && (
            <PrivacyNotice purpose="answer your enquiry" />
          )}
          <CTAButton disabled={inquirySubmitting}>
            {inquirySubmitting ? "Sending..." : "Send Enquiry"}
          </CTAButton>
        </form>
      </section>

      <section id="social" className="border-b border-[var(--ink)]">
        <div className="px-6 md:px-10 pt-8 pb-2">
          <div className="text-xs md:text-sm font-bold tracking-[0.14em] uppercase text-[var(--ink)]/80 mb-3">
            Follow along
          </div>
          <h2 className="text-2xl md:text-4xl font-bold uppercase leading-[0.95]">
            Find us everywhere
          </h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 border-t border-[var(--ink)] mt-6">
          {socialLinks.map((s) => {
            const Icon = SOCIAL_ICONS[s.label.toLowerCase()] || Mail;
            return (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noreferrer"
                className="group flex flex-col items-center justify-center gap-3 p-6 md:p-8 border-[var(--ink)] border-r border-b sm:border-b-0 sm:last:border-r-0 hover:bg-[var(--ink)] transition-colors"
              >
                <Icon
                  className="w-6 h-6 md:w-7 md:h-7 text-[var(--ink)] group-hover:text-[var(--paper)] transition-colors"
                  strokeWidth={1.75}
                />
                <span className="text-xs tracking-[0.14em] uppercase font-bold text-[var(--ink)] group-hover:text-[var(--paper)] transition-colors">
                  {s.label}
                </span>
              </a>
            );
          })}
        </div>
      </section>

      <section id="passport" className="border-b border-[var(--ink)]">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.2fr]">
          <div className="relative aspect-video lg:aspect-auto overflow-hidden border-b lg:border-b-0 lg:border-r border-[var(--ink)] group">
            <img
              src={passportImage}
              alt="Passport Artchitectours — for architecture trips and tours"
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
          </div>
          <div className="p-6 md:p-10">
            <div className="text-xs md:text-sm font-bold tracking-[0.14em] uppercase text-[var(--ink)]/80 mb-3">
              Loyalty Program
            </div>
            <h2 className="text-2xl md:text-4xl font-bold uppercase leading-[0.95] mb-4">
              Artchitectours Passport
            </h2>
            <p className="text-sm md:text-base leading-relaxed max-w-xl text-[var(--ink)] font-medium">
              {passportIntro}
            </p>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-6">
              <div>
                <div className="text-xs md:text-sm tracking-[0.14em] uppercase font-bold border-b border-[var(--ink)] pb-2 mb-2">
                  Full trips &amp; tours
                </div>
                <ul>
                  {passportTrips.map(([tier, discount]) => (
                    <li
                      key={tier}
                      className="flex items-center justify-between py-2 border-b border-dashed border-[var(--ink)]/30 hover:bg-[var(--paleblue)] transition-colors px-1"
                    >
                      <span className="text-sm md:text-base font-medium">{tier}</span>
                      <span className="text-sm md:text-base font-bold text-[var(--coral-ink)]">
                        {discount}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="text-xs md:text-sm tracking-[0.14em] uppercase font-bold border-b border-[var(--ink)] pb-2 mb-2">
                  Guided visits (4h / 8h)
                </div>
                <ul>
                  {passportVisits.map(([tier, discount]) => (
                    <li
                      key={tier}
                      className="flex items-center justify-between py-2 border-b border-dashed border-[var(--ink)]/30 hover:bg-[var(--paleblue)] transition-colors px-1"
                    >
                      <span className="text-sm md:text-base font-medium">{tier}</span>
                      <span className="text-sm md:text-base font-bold text-[var(--coral-ink)]">
                        {discount}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <p className="mt-6 text-xs tracking-[0.05em] uppercase text-[var(--ink)]/80 max-w-xl font-medium">
              Your passport is updated and emailed to you after every trip or tour booked. Cannot be
              combined with other promotions.
            </p>
          </div>
        </div>

        {/* Passport Registration Form */}
        <div className="border-t border-[var(--ink)] p-6 md:p-10 bg-[var(--paper)]">
          <h3 className="text-xl md:text-2xl font-bold uppercase leading-tight mb-6">
            Register for the Artchitectours Passport program now!
          </h3>

          {passportSent ? (
            <div className="p-6 border border-[var(--ink)] bg-[var(--paleblue)]/40 text-center max-w-2xl">
              <span className="text-3xl mb-2 block">🎉</span>
              <h4 className="text-lg font-bold uppercase tracking-wide">
                Registration Successful!
              </h4>
              <p className="mt-2 text-sm text-[var(--ink)]/80">
                Thank you for joining the Artchitectours Passport program. We have received your
                registration and will issue your digital passport shortly.
              </p>
            </div>
          ) : (
            <form className="grid gap-6" onSubmit={handlePassportSubmit}>
              {passportError && (
                <div className="text-sm text-red-600 border border-red-600 px-3 py-2">
                  {passportError}
                </div>
              )}
              {passportForm?.fields?.length ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
                    {passportForm.fields
                      .filter((f) => !["textarea", "select", "checkbox"].includes(f.fieldType))
                      .map((f) =>
                        renderDynamicField(
                          f,
                          passportSubmitting,
                          setPassportFormLang,
                          passportFormLang,
                        ),
                      )}
                  </div>
                  {passportForm.fields
                    .filter((f) => f.fieldType === "select")
                    .map((f) =>
                      renderDynamicField(
                        f,
                        passportSubmitting,
                        setPassportFormLang,
                        passportFormLang,
                      ),
                    )}
                  {passportForm.fields
                    .filter((f) => f.fieldType === "textarea")
                    .map((f) =>
                      renderDynamicField(
                        f,
                        passportSubmitting,
                        setPassportFormLang,
                        passportFormLang,
                      ),
                    )}
                  {passportForm.fields.some((f) => f.fieldType === "checkbox") && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                      {passportForm.fields
                        .filter((f) => f.fieldType === "checkbox")
                        .map((f) =>
                          renderDynamicField(
                            f,
                            passportSubmitting,
                            setPassportFormLang,
                            passportFormLang,
                          ),
                        )}
                    </div>
                  )}
                </>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                  <label className="grid gap-2">
                    <span className={fieldLabelClass}>First name *</span>
                    <input
                      required
                      type="text"
                      name="firstName"
                      className={fieldClass}
                      disabled={passportSubmitting}
                    />
                  </label>
                  <label className="grid gap-2">
                    <span className={fieldLabelClass}>Last name *</span>
                    <input
                      required
                      type="text"
                      name="lastName"
                      className={fieldClass}
                      disabled={passportSubmitting}
                    />
                  </label>
                  <label className="grid gap-2">
                    <span className={fieldLabelClass}>Email *</span>
                    <input
                      required
                      type="email"
                      name="email"
                      className={fieldClass}
                      disabled={passportSubmitting}
                    />
                  </label>
                  <label className="grid gap-2">
                    <span className={fieldLabelClass}>Country *</span>
                    <input
                      required
                      type="text"
                      name="country"
                      className={fieldClass}
                      disabled={passportSubmitting}
                    />
                  </label>
                  <label className="grid gap-2">
                    <span className={fieldLabelClass}>Phone number</span>
                    <input
                      type="tel"
                      name="phone"
                      className={fieldClass}
                      disabled={passportSubmitting}
                    />
                  </label>
                  <label className="grid gap-2">
                    <span className={fieldLabelClass}>I'm interested in: *</span>
                    <input
                      required
                      type="text"
                      name="interestedIn"
                      placeholder="e.g. Tours, Trips, Custom Itineraries"
                      className={fieldClass}
                      disabled={passportSubmitting}
                    />
                  </label>
                </div>
              )}
              <PrivacyNotice purpose="manage your Artchitectours Passport" />
              <div>
                <button
                  type="submit"
                  disabled={passportSubmitting}
                  className="border border-[var(--ink)] bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--coral)] hover:text-[var(--ink)] px-8 py-3 text-xs md:text-sm font-bold uppercase tracking-[0.2em] transition-colors duration-300 cursor-pointer disabled:opacity-50"
                >
                  {passportSubmitting ? "Sending..." : "Send"}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      <section
        id="newsletter"
        className="border-b border-[var(--ink)] bg-[var(--paper)] text-[var(--ink)]"
      >
        <div className="px-6 md:px-10 py-6 border-b border-[var(--ink)]">
          <span className="uppercase text-[10px] tracking-[0.22em] text-[var(--muted-foreground)] mb-1 block">
            Keep Updated
          </span>
          <span className="uppercase font-bold text-lg md:text-xl tracking-[0.05em] block">
            • {newsletterHeading}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_1.2fr]">
          {/* Left Column: Promotion & How to Participate */}
          <div className="p-6 md:p-10 border-b lg:border-b-0 lg:border-r border-[var(--ink)] flex flex-col justify-between">
            <div className="space-y-6">
              <div>
                <span className="text-[10px] tracking-[0.22em] uppercase font-bold text-[var(--coral-ink)] block mb-2">
                  Special Promotion
                </span>
                <h2 className="text-2xl md:text-3xl font-bold uppercase leading-tight">
                  Stay up to date with upcoming architecture trip departures and special promotions!
                </h2>
              </div>

              <div className="p-5 border border-[var(--ink)] bg-[var(--paleblue)]/40">
                <span className="text-[10px] tracking-[0.22em] uppercase text-[var(--coral-ink)] font-bold block mb-1">
                  Exclusive Reward
                </span>
                <h3 className="text-xl md:text-2xl font-bold uppercase leading-tight">
                  Get a $/€100 discount on your next architectural trip!
                </h3>
              </div>

              <div>
                <h4 className="text-xs md:text-sm font-bold uppercase tracking-[0.2em] mb-3">
                  How to participate:
                </h4>
                <ul className="grid gap-2.5 text-sm">
                  {[
                    "Follow us on Instagram and/or Facebook",
                    "Comment on any of our posts",
                    "Tag your friends on Instagram and/or Facebook",
                    "Share our post or story with your friends",
                    "Subscribe via our registration form",
                    "Travel with us, enjoy your discount, and don’t forget your smile 😊",
                  ].map((step, idx) => (
                    <li
                      key={idx}
                      className="grid grid-cols-[auto_1fr] gap-3 items-start p-3 bg-[var(--paper)] border border-[var(--ink)]"
                    >
                      <span className="mt-1 h-2 w-2 bg-[var(--coral)] inline-block shrink-0" />
                      <span className="leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-[var(--ink)] text-xs text-[var(--muted-foreground)] space-y-1.5">
              <div className="font-bold uppercase tracking-[0.15em] text-[10px] text-[var(--ink)] mb-2">
                Terms &amp; Conditions
              </div>
              <p>
                *This promotion cannot be combined with any other offers from Artchitectours or its
                affiliates.
              </p>
              <p>**Your subscription must remain valid until the end of your trip.</p>
            </div>
          </div>

          {/* Right Column: Newsletter Registration Form */}
          <div className="p-6 md:p-10 bg-[var(--paper)]">
            <div className="text-[11px] tracking-[0.22em] uppercase mb-2 text-[var(--muted-foreground)]">
              Registration Form
            </div>
            <h3 className="text-xl md:text-2xl font-bold uppercase leading-tight mb-6">
              Subscribe to our Newsletter
            </h3>

            {newsletterSent ? (
              <div className="text-center p-8 border border-[var(--ink)] bg-[var(--paleblue)]/40">
                <span className="text-4xl mb-3 block">✉️</span>
                <h3 className="text-lg font-bold uppercase tracking-[0.1em]">Welcome Aboard</h3>
                <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                  Subscribed successfully! You will receive updates and special departure alerts
                  shortly.
                </p>
              </div>
            ) : (
              <form className="grid gap-4" onSubmit={handleNewsletterSubmit}>
                {newsletterError && (
                  <div className="text-sm text-red-600 border border-red-600 px-3 py-2">
                    {newsletterError}
                  </div>
                )}

                {newsletterForm?.fields?.length ? (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {newsletterForm.fields
                        .filter((f) => !["textarea", "select", "checkbox"].includes(f.fieldType))
                        .map((f) =>
                          renderDynamicField(
                            f,
                            newsletterSubmitting,
                            setNewsletterFormLang,
                            newsletterFormLang,
                          ),
                        )}
                    </div>
                    {newsletterForm.fields
                      .filter((f) => f.fieldType === "select")
                      .map((f) =>
                        renderDynamicField(
                          f,
                          newsletterSubmitting,
                          setNewsletterFormLang,
                          newsletterFormLang,
                        ),
                      )}
                    {newsletterForm.fields
                      .filter((f) => f.fieldType === "textarea")
                      .map((f) =>
                        renderDynamicField(
                          f,
                          newsletterSubmitting,
                          setNewsletterFormLang,
                          newsletterFormLang,
                        ),
                      )}
                    {newsletterForm.fields.some((f) => f.fieldType === "checkbox") && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                        {newsletterForm.fields
                          .filter((f) => f.fieldType === "checkbox")
                          .map((f) =>
                            renderDynamicField(
                              f,
                              newsletterSubmitting,
                              setNewsletterFormLang,
                              newsletterFormLang,
                            ),
                          )}
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <label className="grid gap-2">
                        <span className={fieldLabelClass}>First name *</span>
                        <input
                          required
                          type="text"
                          name="firstName"
                          className={fieldClass}
                          disabled={newsletterSubmitting}
                        />
                      </label>
                      <label className="grid gap-2">
                        <span className={fieldLabelClass}>Last name *</span>
                        <input
                          required
                          type="text"
                          name="lastName"
                          className={fieldClass}
                          disabled={newsletterSubmitting}
                        />
                      </label>
                    </div>

                    <label className="grid gap-2">
                      <span className={fieldLabelClass}>Email *</span>
                      <input
                        required
                        type="email"
                        name="email"
                        className={fieldClass}
                        disabled={newsletterSubmitting}
                      />
                    </label>

                    <label className="grid gap-2">
                      <span className={fieldLabelClass}>Phone</span>
                      <input
                        type="tel"
                        name="phone"
                        className={fieldClass}
                        disabled={newsletterSubmitting}
                      />
                    </label>

                    <label className="grid gap-2">
                      <span className={fieldLabelClass}>Destination *</span>
                      <input
                        required
                        type="text"
                        name="destination"
                        placeholder="e.g. Barcelona, Copenhagen, Tokyo"
                        className={fieldClass}
                        disabled={newsletterSubmitting}
                      />
                    </label>

                    <label className="grid gap-2">
                      <span className={fieldLabelClass}>Group size *</span>
                      <input
                        required
                        type="number"
                        name="groupSize"
                        min={1}
                        defaultValue={1}
                        className={fieldClass}
                        disabled={newsletterSubmitting}
                      />
                    </label>

                    <label className="grid gap-2">
                      <span className={fieldLabelClass}>Inquiry type *</span>
                      <select
                        required
                        name="inquiryType"
                        defaultValue="Newsletter Subscription"
                        className={fieldClass}
                        disabled={newsletterSubmitting}
                      >
                        <option value="Newsletter Subscription">Newsletter Subscription</option>
                        <option value="Tour Package">Tour Package</option>
                        <option value="Tailor Made Tour">Tailor Made Tour</option>
                        <option value="Architecture Workshop">Architecture Workshop</option>
                        <option value="Architecture Talk">Architecture Talk</option>
                        <option value="Other">Other</option>
                      </select>
                    </label>

                    <label className="grid gap-2">
                      <span className={fieldLabelClass}>Message</span>
                      <textarea
                        rows={4}
                        name="message"
                        className={fieldClass}
                        disabled={newsletterSubmitting}
                      />
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                      <label className="grid gap-2">
                        <span className={fieldLabelClass}>Subscribe to newsletter *</span>
                        <select
                          required
                          name="subscribeNewsletter"
                          defaultValue="true"
                          className={fieldClass}
                          disabled={newsletterSubmitting}
                        >
                          <option value="true">Yes, subscribe me</option>
                          <option value="false">No</option>
                        </select>
                      </label>
                      <label className="grid gap-2">
                        <span className={fieldLabelClass}>Preferred language *</span>
                        <select
                          required
                          name="language"
                          defaultValue="English"
                          className={fieldClass}
                          disabled={newsletterSubmitting}
                        >
                          <option value="English">English</option>
                          <option value="Spanish">Spanish</option>
                          <option value="French">French</option>
                          <option value="Portuguese">Portuguese</option>
                        </select>
                      </label>
                    </div>
                  </>
                )}

                <PrivacyNotice purpose="send you the newsletter you request; you can unsubscribe at any time" />
                <button
                  type="submit"
                  disabled={newsletterSubmitting}
                  className="mt-4 w-full btn-coral btn-coral-hover py-3.5 text-xs font-bold uppercase tracking-[0.22em] disabled:opacity-60 text-[var(--ink)] bg-[var(--coral)] transition-colors hover:opacity-90 cursor-pointer"
                >
                  {newsletterSubmitting ? "Sending..." : "Subscribe"}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </PageFrame>
  );
}
