import { useState, useEffect } from "react";
import { breadcrumbJsonLd, buildHead, graphJsonLd } from "@/lib/seo";
import { LEGAL_NOTE_URL } from "@/lib/site";
import { track } from "@/lib/analytics";
import { createFileRoute, useNavigate, useRouterState } from "@tanstack/react-router";
import { Facebook, Instagram, Youtube, Mail, Star, MapPin } from "lucide-react";
import img from "@/assets/trip-copenhagen.jpg";
import brasilia from "@/assets/trip-brasilia.jpg";
import newsletterCover from "@/assets/contact-newsletter.jpg";
import { PageFrame } from "@/components/site/PageFrame";
import { t, tf, cmsLang, siteLanguageName } from "@/lib/i18n";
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
import { friendlyError } from "@/lib/friendlyError";
import { collectCustomFields, customFieldsPayload } from "@/lib/formFields";
import { CLUB_JOIN_ID } from "@/lib/clubPassport";
import { isYes, languageValue } from "@/lib/formValues";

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

/** Contact block shown when Admin → Content → Contact → Info is empty (site language). */
const defaultContactInfo = () => [
  "Email · info@artchitectours.com",
  "Skype · Artchitectourstravel",
  t("fm.contact.info.spain", "Spain · +34 935 196 690"),
  t("fm.contact.info.us", "U.S. · +1 646 741 2375"),
  t("fm.contact.info.uk", "U.K. · +44 203 318 2153"),
  t("fm.contact.info.france", "France · +33 184 886 993"),
  t("fm.contact.info.mexico", "Mexico · +52 554 161 4970"),
  t("fm.contact.info.brazil", "Brazil · +55 113 958 8474"),
  t("fm.contact.info.hq", "Headquarters · Barcelona · ES"),
  t("fm.contact.info.hours", "Mon–Fri · 9:30am–6pm CET"),
  t("fm.contact.info.response", "Response within 24/48 hours, Mon–Fri."),
];

/** Visible labels of the fixed option lists; the option values sent to the backend stay English. */
const languageOptions = () => [
  { value: "English", label: t("fm.opt.english", "English") },
  { value: "French", label: t("fm.opt.french", "French") },
  { value: "Spanish", label: t("fm.opt.spanish", "Spanish") },
  { value: "Portuguese", label: t("fm.opt.portuguese", "Portuguese") },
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
    <details className="text-xs md:text-sm leading-relaxed normal-case tracking-normal border-t border-[var(--ink)]/20 pt-3">
      <summary className="cursor-pointer font-bold uppercase tracking-[0.1em]">
        {fixMojibake(field.label || t("fm.f.dataProtection", "Data protection"))}
      </summary>
      <div className="mt-2 space-y-1">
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
    </details>
  );
}

/**
 * CMS text, or the site-language default when it is empty. A CMS text left at
 * the English default (the Spanish CMS hero still says "Say hello…") also
 * shows the translation; on the English site the result is unchanged.
 */
function cmsText(value: string | null | undefined, key: string, english: string): string {
  if (!value || value.replace(/\r\n/g, "\n").trim() === english) return t(key, english);
  return value;
}

function PrivacyNotice({ purpose }: { purpose: string }) {
  return (
    <p className="text-xs md:text-sm leading-relaxed text-[var(--ink)] normal-case tracking-normal">
      {tf("fm.contact.privacyIntro", { purpose })}{" "}
      <a href={LEGAL_NOTE_URL} className="underline font-bold">
        {t("fm.contact.privacyLink", "legal note and privacy information")}
      </a>
      .
    </p>
  );
}

export const Route = createFileRoute("/contact")({
  loader: async () => {
    // Client 02/12 §1.3: no passport form here any more — the Artchitectours
    // Passport is included with the Architecture Trips Club membership (/club).
    const [cmsPage, contactForm, newsletterForm] = await Promise.all([
      fetchCmsPage("contact"),
      fetchCmsForm("contact"),
      fetchCmsForm("newsletter"),
    ]);
    return { cmsPage, contactForm, newsletterForm };
  },
  head: () =>
    buildHead({
      title: t("fm.contact.metaTitle", "Contact Artchitectours: Plan Your Architecture Trip"),
      description: t(
        "fm.contact.metaDescription",
        "Contact Artchitectours to plan an architecture trip for your group, ask about a departure or subscribe to the newsletter.",
      ),
      path: "/contact",
      jsonLd: graphJsonLd([
        breadcrumbJsonLd([{ name: t("nav.contact", "Contact"), path: "/contact" }]),
      ]),
    }),
  component: ContactPage,
});

function ContactPage() {
  const {
    cmsPage,
    contactForm: initialContactForm,
    newsletterForm: initialNewsletterForm,
  } = Route.useLoaderData();
  const [contactForm, setContactForm] = useState(initialContactForm);
  const [newsletterForm, setNewsletterForm] = useState(initialNewsletterForm);
  // The language selects start on the site language (they used to start on
  // English on the Spanish/French sites); the loader's form is in that language.
  const [contactFormLang, setContactFormLang] = useState<string>(cmsLang());
  const [newsletterFormLang, setNewsletterFormLang] = useState<string>(cmsLang());

  useEffect(() => {
    if (contactFormLang === cmsLang()) {
      setContactForm(initialContactForm);
      return;
    }
    fetchCmsForm("contact", contactFormLang).then((res) => {
      if (res) setContactForm(res);
    });
  }, [contactFormLang, initialContactForm]);

  useEffect(() => {
    if (newsletterFormLang === cmsLang()) {
      setNewsletterForm(initialNewsletterForm);
      return;
    }
    fetchCmsForm("newsletter", newsletterFormLang).then((res) => {
      if (res) setNewsletterForm(res);
    });
  }, [newsletterFormLang, initialNewsletterForm]);

  // Old "/contact#passport" links (the retired passport form) land on the
  // Club membership form: joining the Club is how you get the Passport.
  // Also when the hash changes while the Contact page is already open.
  const navigate = useNavigate();
  const routerHash = useRouterState({ select: (s) => s.location.hash });
  useEffect(() => {
    if (/^#?passport/i.test(routerHash) || /^#passport/i.test(window.location.hash)) {
      void navigate({ to: "/club", hash: CLUB_JOIN_ID, replace: true });
    }
  }, [navigate, routerHash]);

  const heroCms = getCmsSection(cmsPage, "hero");
  const heroTitleText = cmsText(
    heroCms?.title,
    "fm.contact.heroTitle",
    "Say hello.\nStart planning.",
  );
  const heroImage = heroCms?.imageUrl || img;

  const infoCms = getCmsSection(cmsPage, "info");
  const formHeading = cmsText(infoCms?.title, "fm.contact.formHeading", "Tell us about your trip");
  const formIntro = cmsText(
    infoCms?.body,
    "fm.contact.formIntro",
    "Do you want to receive information about one of our services or destinations? Contact us!",
  );
  const contactInfoLines = infoCms?.subtitle ? infoCms.subtitle.split("\n") : defaultContactInfo();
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

  const newsletterCms = getCmsSection(cmsPage, "newsletter");
  const newsletterHeading = cmsText(
    newsletterCms?.title,
    "fm.opt.newsletterSub",
    "Newsletter Subscription",
  );
  const newsletterIntro =
    newsletterCms?.subtitle || "Subscribe to our Newsletter to receive our last news and updates";

  const [inquirySubmitting, setInquirySubmitting] = useState(false);
  const [inquirySent, setInquirySent] = useState(false);
  const [inquiryError, setInquiryError] = useState<string | null>(null);

  const [newsletterSubmitting, setNewsletterSubmitting] = useState(false);
  const [newsletterSent, setNewsletterSent] = useState(false);
  const [newsletterError, setNewsletterError] = useState<string | null>(null);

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

  // Admin-added fields outside the fixed set above are appended to the
  // message as labeled notes (for humans) AND sent as a structured `fields`
  // object, which the backend saves on the contact (client feedback 26/11).

  async function handleInquirySubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    setInquiryError(null);
    setInquirySubmitting(true);
    const form = new FormData(formEl);
    const { notes: extraNotes, values: customFields } = collectCustomFields(
      form,
      contactForm?.fields,
      KNOWN_INQUIRY_FIELDS,
    );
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
        language: languageValue(form.get("language")),
        subscribeNewsletter: isYes(form.get("subscribeNewsletter")),
        fields: customFieldsPayload(customFields),
        // Form fields 01/12: the required privacy checkbox is stored (trip.inquiries.privacy_consent).
        privacyConsent: form.get("privacyConsent") === "on" ? true : undefined,
      });
      setInquirySent(true);
      // SEO-21: a lead is counted only after the server confirmed the submission (no PII sent).
      track("generate_lead", { form: "contact" });
      formEl.reset();
    } catch (err) {
      setInquiryError(
        friendlyError(err, t("newsletter.error", "Something went wrong. Please try again.")),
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
    const { notes: extraNotes, values: customFields } = collectCustomFields(
      form,
      newsletterForm?.fields,
      KNOWN_INQUIRY_FIELDS,
    );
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
        subscribeNewsletter: isYes(form.get("subscribeNewsletter")),
        language: languageValue(form.get("language")),
        fields: customFieldsPayload(customFields),
      });
      setNewsletterSent(true);
      track("generate_lead", { form: "newsletter" });
      formEl.reset();
    } catch (err) {
      setNewsletterError(
        friendlyError(err, t("newsletter.error", "Something went wrong. Please try again.")),
      );
      track("form_error", { form: "newsletter" });
    } finally {
      setNewsletterSubmitting(false);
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
            placeholder={t(
              "fm.contact.interestPlaceholder",
              "e.g. Tours, Trips, Custom Itineraries",
            )}
            className={fieldClass}
          />
        </label>
      );
    }
    if (f.fieldType === "content") {
      return <CmsContentBlock key={f.name} field={f} />;
    }
    if (
      /data protection|protecci[oó]n de datos|protection des donn[ée]es|privacy|privacidad/i.test(
        f.label,
      )
    ) {
      return f.options?.length ? <CmsContentBlock key={f.name} field={f} /> : null;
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
              {t("fm.f.selectOption", "Select an option")}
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
      {/* Contact (client 02/11 #18): intro band with a photo instead of an empty
          area, then the form beside the grouped contact details. */}
      <section id="form" className="border-b border-[var(--ink)] scroll-mt-14">
        <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] border-b border-[var(--ink)]">
          <div className="p-6 md:p-10 flex flex-col justify-center">
            <div className="text-xs md:text-sm font-bold tracking-[0.14em] uppercase text-[var(--ink)]/80 mb-3">
              {t("fm.contact.eyebrow", "Get in touch")}
            </div>
            <h1 className="text-3xl md:text-5xl font-bold uppercase leading-[0.95] text-balance">
              {formHeading}
            </h1>
            <p className="mt-4 text-base md:text-lg leading-relaxed max-w-xl text-[var(--ink)]/85 font-medium text-pretty">
              {formIntro}
            </p>
          </div>
          <div className="relative min-h-[200px] sm:min-h-[260px] lg:min-h-[340px] overflow-hidden border-t lg:border-t-0 lg:border-l border-[var(--ink)] bg-neutral-200">
            <img
              src={heroImage}
              alt=""
              loading="eager"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div
              aria-hidden
              className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent"
            />
            <p
              aria-hidden
              className="absolute left-5 right-5 bottom-5 text-white text-xl md:text-3xl font-bold uppercase leading-tight whitespace-pre-line drop-shadow"
            >
              {heroTitleText}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr]">
          <form
            className="p-6 md:p-10 grid gap-4 content-start border-b lg:border-b-0 lg:border-r border-[var(--ink)]"
            onSubmit={handleInquirySubmit}
          >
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
                        renderDynamicField(
                          f,
                          inquirySubmitting,
                          setContactFormLang,
                          contactFormLang,
                        ),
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
                    { label: t("fm.f.firstName", "First name"), type: "text", name: "firstName" },
                    { label: t("fm.f.lastName", "Last name"), type: "text", name: "lastName" },
                    { label: t("fm.f.email", "Email"), type: "email", name: "email" },
                    { label: t("fm.f.phone", "Phone"), type: "tel", name: "phone" },
                    {
                      label: t("fm.f.destination", "Destination"),
                      type: "text",
                      name: "destination",
                    },
                    { label: t("fm.f.groupSize", "Group size"), type: "number", name: "groupSize" },
                  ].map((f) => (
                    <label key={f.name} className="grid gap-2">
                      <span className={fieldLabelClass}>{f.label}</span>
                      <input type={f.type} name={f.name} className={fieldClass} />
                    </label>
                  ))}
                </div>

                <label className="grid gap-2">
                  <span className={fieldLabelClass}>{t("fm.f.inquiryType", "Inquiry type")}</span>
                  <select name="inquiryType" defaultValue="" className={fieldClass}>
                    <option value="" disabled>
                      {t("fm.f.selectOption", "Select an option")}
                    </option>
                    {[
                      { value: "Tours", label: t("fm.opt.tours", "Tours") },
                      { value: "Conferences", label: t("fm.opt.conferences", "Conferences") },
                      { value: "Trips", label: t("fm.opt.trips", "Trips") },
                      { value: "Events", label: t("fm.opt.events", "Events") },
                      {
                        value: "Presentations / Workshops",
                        label: t("fm.opt.presentationsSlash", "Presentations / Workshops"),
                      },
                      { value: "Collaboration", label: t("fm.opt.collaboration", "Collaboration") },
                      { value: "Other", label: t("fm.opt.other", "Other") },
                    ].map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="grid gap-2">
                  <span className={fieldLabelClass}>{t("fm.f.message", "Message")}</span>
                  <textarea rows={5} name="message" className={fieldClass} />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                  <label className="grid gap-2">
                    <span className={fieldLabelClass}>{t("fm.f.language", "Language")}</span>
                    <select
                      name="language"
                      defaultValue={siteLanguageName()}
                      className={fieldClass}
                    >
                      {languageOptions().map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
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
                    {t("fm.f.subscribeNewsletter", "Subscribe to newsletter")}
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
                {t("fm.contact.sent", "Thanks — we've received your enquiry.")}
              </div>
            )}

            {!contactForm?.fields?.some((f) => f.fieldType === "content" && f.options?.length) && (
              <PrivacyNotice purpose={t("fm.contact.purposeEnquiry", "answer your enquiry")} />
            )}
            {/* GDPR (client 02/11 #18): explicit, required consent to the privacy policy. */}
            <label className="flex items-start gap-2.5 text-xs md:text-sm font-bold tracking-[0.08em] uppercase leading-snug">
              <input
                type="checkbox"
                name="privacyConsent"
                required
                disabled={inquirySubmitting}
                className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--coral)]"
              />
              <span>
                {t("contact.consent")} *{" "}
                <a
                  href={LEGAL_NOTE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline normal-case tracking-normal"
                >
                  ({t("privacy.policy")})
                </a>
              </span>
            </label>
            <div>
              <CTAButton disabled={inquirySubmitting}>
                {inquirySubmitting
                  ? t("contact.sending")
                  : contactForm?.buttonText?.trim() || t("contact.send")}
              </CTAButton>
            </div>
          </form>

          <aside aria-label={formHeading} className="p-6 md:p-10 bg-[var(--paleblue)]/25">
            {/* Contact details as grouped cards (was one long cramped column). */}
            <div className="grid gap-6">
              {contactGroups.emails.length > 0 && (
                <div className="grid gap-2">
                  <h2 className={sectionLabelClass}>{t("contact.write")}</h2>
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
                  <h2 className={sectionLabelClass}>{t("contact.phones")}</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 border-t border-l border-[var(--ink)]">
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
                  <h2 className={sectionLabelClass}>{t("contact.office")}</h2>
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
          </aside>
        </div>
      </section>

      <section id="social" className="border-b border-[var(--ink)]">
        <div className="px-6 md:px-10 pt-8 pb-2">
          <div className="text-xs md:text-sm font-bold tracking-[0.14em] uppercase text-[var(--ink)]/80 mb-3">
            {t("contact.followAlong")}
          </div>
          <h2 className="text-2xl md:text-4xl font-bold uppercase leading-[0.95]">
            {t("contact.findUs")}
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

      <section
        id="newsletter"
        className="border-b border-[var(--ink)] bg-[var(--paper)] text-[var(--ink)]"
      >
        <div className="px-6 md:px-10 py-6 border-b border-[var(--ink)]">
          <span className="uppercase text-[10px] tracking-[0.22em] text-[var(--muted-foreground)] mb-1 block">
            {t("fm.contact.keepUpdated", "Keep Updated")}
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
                  {t("fm.contact.promoEyebrow", "Special Promotion")}
                </span>
                <h2 className="text-2xl md:text-3xl font-bold uppercase leading-tight">
                  {t(
                    "fm.contact.promoHeading",
                    "Stay up to date with upcoming architecture trip departures and special promotions!",
                  )}
                </h2>
              </div>

              <div className="p-5 border border-[var(--ink)] bg-[var(--paleblue)]/40">
                <span className="text-[10px] tracking-[0.22em] uppercase text-[var(--coral-ink)] font-bold block mb-1">
                  {t("fm.contact.rewardEyebrow", "Exclusive Reward")}
                </span>
                <h3 className="text-xl md:text-2xl font-bold uppercase leading-tight">
                  {t(
                    "fm.contact.rewardHeading",
                    "Get a $/€100 discount on your next architectural trip!",
                  )}
                </h3>
              </div>

              <div>
                <h4 className="text-xs md:text-sm font-bold uppercase tracking-[0.2em] mb-3">
                  {t("fm.contact.howTo", "How to participate:")}
                </h4>
                <ul className="grid gap-2.5 text-sm">
                  {[
                    t("fm.contact.step1", "Follow us on Instagram and/or Facebook"),
                    t("fm.contact.step2", "Comment on any of our posts"),
                    t("fm.contact.step3", "Tag your friends on Instagram and/or Facebook"),
                    t("fm.contact.step4", "Share our post or story with your friends"),
                    t("fm.contact.step5", "Subscribe via our registration form"),
                    t(
                      "fm.contact.step6",
                      "Travel with us, enjoy your discount, and don’t forget your smile",
                    ),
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
                {t("fm.contact.terms", "Terms & Conditions")}
              </div>
              <p>
                {t(
                  "fm.contact.termsNoCombine",
                  "*This promotion cannot be combined with any other offers from Artchitectours or its affiliates.",
                )}
              </p>
              <p>
                {t(
                  "fm.contact.termsValid",
                  "**Your subscription must remain valid until the end of your trip.",
                )}
              </p>
            </div>
          </div>

          {/* Right Column: Newsletter Registration Form */}
          <div className="p-6 md:p-10 bg-[var(--paper)]">
            <div className="text-[11px] tracking-[0.22em] uppercase mb-2 text-[var(--muted-foreground)]">
              {t("fm.contact.registrationForm", "Registration Form")}
            </div>
            <h3 className="text-xl md:text-2xl font-bold uppercase leading-tight mb-6">
              {t("newsletter.title", "Subscribe to our Newsletter")}
            </h3>

            {newsletterSent ? (
              <div className="text-center p-8 border border-[var(--ink)] bg-[var(--paleblue)]/40">
                <Mail className="w-10 h-10 mx-auto mb-3" aria-hidden="true" />
                <h3 className="text-lg font-bold uppercase tracking-[0.1em]">
                  {t("newsletter.successTitle", "Welcome Aboard")}
                </h3>
                <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                  {t(
                    "fm.contact.nlSuccess",
                    "Subscribed successfully! You will receive updates and special departure alerts shortly.",
                  )}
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
                        <span className={fieldLabelClass}>
                          {t("fm.f.firstName", "First name")} *
                        </span>
                        <input
                          required
                          type="text"
                          name="firstName"
                          className={fieldClass}
                          disabled={newsletterSubmitting}
                        />
                      </label>
                      <label className="grid gap-2">
                        <span className={fieldLabelClass}>{t("fm.f.lastName", "Last name")} *</span>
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
                      <span className={fieldLabelClass}>{t("fm.f.email", "Email")} *</span>
                      <input
                        required
                        type="email"
                        name="email"
                        className={fieldClass}
                        disabled={newsletterSubmitting}
                      />
                    </label>

                    <label className="grid gap-2">
                      <span className={fieldLabelClass}>{t("fm.f.phone", "Phone")}</span>
                      <input
                        type="tel"
                        name="phone"
                        className={fieldClass}
                        disabled={newsletterSubmitting}
                      />
                    </label>

                    <label className="grid gap-2">
                      <span className={fieldLabelClass}>
                        {t("fm.f.destination", "Destination")} *
                      </span>
                      <input
                        required
                        type="text"
                        name="destination"
                        placeholder={t(
                          "fm.contact.destinationPlaceholder",
                          "e.g. Barcelona, Copenhagen, Tokyo",
                        )}
                        className={fieldClass}
                        disabled={newsletterSubmitting}
                      />
                    </label>

                    <label className="grid gap-2">
                      <span className={fieldLabelClass}>{t("fm.f.groupSize", "Group size")} *</span>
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
                      <span className={fieldLabelClass}>
                        {t("fm.f.inquiryType", "Inquiry type")} *
                      </span>
                      <select
                        required
                        name="inquiryType"
                        defaultValue="Newsletter Subscription"
                        className={fieldClass}
                        disabled={newsletterSubmitting}
                      >
                        <option value="Newsletter Subscription">
                          {t("fm.opt.newsletterSub", "Newsletter Subscription")}
                        </option>
                        <option value="Tour Package">
                          {t("fm.opt.tourPackage", "Tour Package")}
                        </option>
                        <option value="Tailor Made Tour">
                          {t("fm.opt.tailorMade", "Tailor Made Tour")}
                        </option>
                        <option value="Architecture Workshop">
                          {t("fm.opt.workshop", "Architecture Workshop")}
                        </option>
                        <option value="Architecture Talk">
                          {t("fm.opt.talk", "Architecture Talk")}
                        </option>
                        <option value="Other">{t("fm.opt.other", "Other")}</option>
                      </select>
                    </label>

                    <label className="grid gap-2">
                      <span className={fieldLabelClass}>{t("fm.f.message", "Message")}</span>
                      <textarea
                        rows={4}
                        name="message"
                        className={fieldClass}
                        disabled={newsletterSubmitting}
                      />
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                      <label className="grid gap-2">
                        <span className={fieldLabelClass}>
                          {t("fm.f.subscribeNewsletter", "Subscribe to newsletter")} *
                        </span>
                        <select
                          required
                          name="subscribeNewsletter"
                          defaultValue="true"
                          className={fieldClass}
                          disabled={newsletterSubmitting}
                        >
                          <option value="true">
                            {t("fm.opt.yesSubscribe", "Yes, subscribe me")}
                          </option>
                          <option value="false">{t("fm.opt.no", "No")}</option>
                        </select>
                      </label>
                      <label className="grid gap-2">
                        <span className={fieldLabelClass}>
                          {t("fm.f.preferredLanguage", "Preferred language")} *
                        </span>
                        <select
                          required
                          name="language"
                          defaultValue={siteLanguageName()}
                          className={fieldClass}
                          disabled={newsletterSubmitting}
                        >
                          <option value="English">{t("fm.opt.english", "English")}</option>
                          <option value="Spanish">{t("fm.opt.spanish", "Spanish")}</option>
                          <option value="French">{t("fm.opt.french", "French")}</option>
                          <option value="Portuguese">{t("fm.opt.portuguese", "Portuguese")}</option>
                        </select>
                      </label>
                    </div>
                  </>
                )}

                <PrivacyNotice
                  purpose={t(
                    "fm.contact.purposeNewsletter",
                    "send you the newsletter you request; you can unsubscribe at any time",
                  )}
                />
                <button
                  type="submit"
                  disabled={newsletterSubmitting}
                  className="mt-4 w-full btn-coral btn-coral-hover py-3.5 text-xs font-bold uppercase tracking-[0.22em] disabled:opacity-60 text-[var(--ink)] bg-[var(--coral)] transition-colors hover:opacity-90 cursor-pointer"
                >
                  {newsletterSubmitting
                    ? t("fm.f.sendingDots", "Sending...")
                    : t("newsletter.submit", "Subscribe")}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </PageFrame>
  );
}
