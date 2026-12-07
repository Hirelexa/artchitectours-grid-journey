import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { createInquiry, fetchCmsForm, parseCmsOption, type CmsFormField } from "@/lib/api";
import { Recaptcha, RECAPTCHA_SITE_KEY, type RecaptchaHandle } from "@/components/site/Recaptcha";
import { collectCustomFields, customFieldsPayload } from "@/lib/formFields";
import { getSiteLang, t, tf } from "@/lib/i18n";
import { isYes, languageValue } from "@/lib/formValues";

// "Get My Budget" popup for Catalog Trips. Fields, labels, options and the data-protection
// text come from Admin → Content → Trip Website → Forms → "Catalog Form" (form key
// "catalog"); FALLBACK_FIELDS is only used if that form can't be loaded.

// @@COPY-START
// Interface text in the site language (keys fm.budget.* in lib/labels/forms.ts).
// tripLine, defaultInquiry and siteLanguage are saved with the inquiry: they stay English.
const copy = () => {
  const lang = getSiteLang();
  return {
    title: t("fm.budget.title", "Get my budget"),
    intro: (trip: string) => tf("fm.budget.intro", { trip }),
    choose: t("fm.budget.choose", "Choose one option"),
    send: t("contact.send", "Send"),
    sending: t("contact.sending", "Sending…"),
    sent: t(
      "fm.budget.sent",
      "Thank you — we've received your request and will send your budget shortly.",
    ),
    error: t("newsletter.error", "Something went wrong. Please try again."),
    tripLine: "Catalog trip",
    defaultInquiry: "Trips",
    siteLanguage: "English",
    // The site language as it may appear in the (possibly translated) Language options,
    // so the select starts on the language of this site.
    siteLanguageAliases:
      lang === "es"
        ? ["spanish", "espagnol", "español"]
        : lang === "fr"
          ? ["french", "français", "francés"]
          : ["english", "anglais", "inglés"],
    captchaLang: lang,
    captchaRequired: t("fm.budget.captchaRequired", "Please confirm you are not a robot."),
    captchaFailed: t("fm.budget.captchaFailed", "reCAPTCHA verification failed. Please try again."),
  };
};

// Option values ("value::label") stay the English values the backend expects.
const fallbackFields = (): CmsFormField[] => [
  {
    name: "firstName",
    label: t("fm.budget.firstName", "First Name"),
    fieldType: "text",
    required: true,
    options: null,
  },
  {
    name: "lastName",
    label: t("fm.budget.lastName", "Last Name"),
    fieldType: "text",
    required: true,
    options: null,
  },
  {
    name: "email",
    label: t("fm.f.email", "Email"),
    fieldType: "email",
    required: true,
    options: null,
  },
  {
    name: "phone",
    label: t("fm.f.phone", "Phone"),
    fieldType: "tel",
    required: false,
    options: null,
  },
  {
    name: "destination",
    label: t("fm.f.destination", "Destination"),
    fieldType: "text",
    required: false,
    options: null,
  },
  {
    name: "groupSize",
    label: t("fm.budget.groupSize", "Group Size"),
    fieldType: "number",
    required: false,
    options: null,
  },
  {
    name: "inquiryType",
    label: t("fm.budget.inquiryType", "Inquiry Type"),
    fieldType: "select",
    required: true,
    options: [
      `Tours::${t("fm.opt.tours", "Tours")}`,
      `Conferences::${t("fm.opt.conferences", "Conferences")}`,
      `Trips::${t("fm.opt.trips", "Trips")}`,
      `Events::${t("fm.opt.events", "Events")}`,
      `Presentations and workshops::${t("fm.opt.presentationsAnd", "Presentations and workshops")}`,
      `Collaboration::${t("fm.opt.collaboration", "Collaboration")}`,
      `Other::${t("fm.opt.other", "Other")}`,
    ],
  },
  {
    name: "message",
    label: t("fm.f.message", "Message"),
    fieldType: "textarea",
    required: false,
    options: null,
  },
  {
    name: "subscribeNewsletter",
    label: t("fm.budget.subscribe", "Subscribe Newsletter"),
    fieldType: "select",
    required: true,
    options: [
      `true::${t("fm.opt.wantNewsletter", "I want to receive the newsletter")}`,
      `false::${t("fm.opt.noNewsletter", "I do not want to receive the newsletter")}`,
    ],
  },
  {
    name: "language",
    label: t("fm.f.language", "Language"),
    fieldType: "select",
    required: true,
    options: [
      `English::${t("fm.opt.english", "English")}`,
      `French::${t("fm.opt.french", "French")}`,
      `Spanish::${t("fm.opt.spanish", "Spanish")}`,
      `Portuguese::${t("fm.opt.portuguese", "Portuguese")}`,
    ],
  },
  {
    name: "privacyNotice",
    label: t("fm.f.dataProtection", "Data protection"),
    fieldType: "content",
    required: false,
    options: [
      t("fm.budget.privacy1", "Registrar: Arquitectura Lúdica S.L."),
      t("fm.budget.privacy2", "Purpose: To respond to all inquiries and questions submitted."),
      t("fm.budget.privacy3", "Legitimation: Based on your consent."),
      t(
        "fm.budget.privacy4",
        "Recipients: Your data is hosted on the Flashactiva hosting platform.",
      ),
      t(
        "fm.budget.privacy5",
        "You have the right to correct and update your personal information and request its deletion. You may amend or remove your account information at any time by sending an email to info@artchitectours.com or to the relevant Control Authority.",
      ),
      t("fm.budget.privacy6", "More information in [Legal Notice](/about)."),
    ],
  },
];
// @@COPY-END

const KNOWN_FIELDS = [
  "firstName", "lastName", "email", "phone", "destination", "groupSize",
  "inquiryType", "message", "language", "subscribeNewsletter",
];

const labelClass = "text-xs font-bold tracking-[0.14em] uppercase text-[var(--ink)]";
const inputClass =
  "w-full border border-[var(--ink)] bg-[var(--paper)] px-3 py-2.5 text-[15px] text-[var(--ink)] focus:outline-none focus:bg-[var(--paleblue)]";

// [text](url) → link, bare e-mail → mailto link, everything else plain text.
function RichText({ text }: { text: string }) {
  const nodes: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)]+)\)|([\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    const href = m[1] ? m[2] : `mailto:${m[3]}`;
    nodes.push(
      <a
        key={m.index}
        href={href}
        target={m[1] ? "_blank" : undefined}
        rel={m[1] ? "noopener noreferrer" : undefined}
        className="font-bold underline underline-offset-2 hover:text-[var(--coral)]"
      >
        {m[1] ?? m[3]}
      </a>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return <>{nodes}</>;
}

// A read-only text block: "Term: text" lines show the term in bold.
function ContentBlock({ field }: { field: CmsFormField }) {
  return (
    <div className="grid gap-1 text-[13px] leading-snug text-[var(--ink)]/80 border-t border-[var(--ink)]/20 pt-3">
      {(field.options ?? []).map((line, i) => {
        const term = /^([^:[\]]{1,40}):\s+(.+)$/.exec(line);
        return (
          <p key={i}>
            {term ? (
              <>
                <strong className="text-[var(--ink)]">{term[1]}:</strong> <RichText text={term[2]} />
              </>
            ) : (
              <RichText text={line} />
            )}
          </p>
        );
      })}
    </div>
  );
}

export function CatalogBudgetDialog({
  open,
  onOpenChange,
  tripName,
  tripSlug,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tripName: string;
  tripSlug: string;
}) {
  const COPY = copy();
  const [fields, setFields] = useState<CmsFormField[] | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const captchaRef = useRef<RecaptchaHandle>(null);

  // Load the admin-managed form the first time the popup opens (site language).
  useEffect(() => {
    if (!open || fields) return;
    fetchCmsForm("catalog")
      .then((res) => setFields(res?.fields?.length ? res.fields : fallbackFields()))
      .catch(() => setFields(fallbackFields()));
  }, [open, fields]);

  useEffect(() => {
    if (open) {
      setSent(false);
      setError(null);
      setCaptchaToken(null);
    }
  }, [open]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    if (RECAPTCHA_SITE_KEY && !captchaToken) {
      setError(COPY.captchaRequired);
      return;
    }
    setSubmitting(true);
    setError(null);

    // Admin-added fields: appended to the message for humans, and sent
    // structured (`fields`) so they are saved on the contact (client feedback 26/11).
    const { notes: extras, values: customFields } = collectCustomFields(
      form,
      fields ?? undefined,
      KNOWN_FIELDS,
    );
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const message = [
      `${COPY.tripLine}: ${tripName} (${origin}/trips/${tripSlug})`,
      String(form.get("message") ?? "").trim(),
      extras.join("\n"),
    ]
      .filter(Boolean)
      .join("\n\n");
    const subscribe = String(form.get("subscribeNewsletter") ?? "");

    try {
      await createInquiry({
        firstName: String(form.get("firstName") ?? ""),
        lastName: String(form.get("lastName") ?? ""),
        email: String(form.get("email") ?? ""),
        phone: String(form.get("phone") ?? "") || undefined,
        destination: String(form.get("destination") ?? "") || tripName,
        groupSize: form.get("groupSize") ? Number(form.get("groupSize")) : undefined,
        inquiryType: String(form.get("inquiryType") ?? "") || COPY.defaultInquiry,
        message,
        language: languageValue(form.get("language")),
        subscribeNewsletter: isYes(subscribe),
        recaptchaToken: captchaToken ?? undefined,
        fields: customFieldsPayload(customFields),
      });
      setSent(true);
      formEl.reset();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      setError(msg.includes("recaptcha") ? COPY.captchaFailed : msg || COPY.error);
    } finally {
      setSubmitting(false);
      // A reCAPTCHA token is single-use, so every attempt needs a fresh check.
      captchaRef.current?.reset();
    }
  }

  function renderField(f: CmsFormField) {
    if (f.fieldType === "content") return <ContentBlock key={f.name} field={f} />;
    const label = (
      <span className={labelClass}>
        {f.label}
        {f.required ? " *" : ""}
      </span>
    );
    if (f.fieldType === "textarea") {
      return (
        <label key={f.name} className="grid gap-1.5 sm:col-span-2">
          {label}
          <textarea name={f.name} required={f.required} disabled={submitting} rows={4} className={inputClass} />
        </label>
      );
    }
    if (f.fieldType === "select") {
      const opts = (f.options ?? []).map(parseCmsOption);
      const preset =
        f.name === "language"
          ? opts.find((o) => [o.value, o.label].some((v) => COPY.siteLanguageAliases.includes(v.trim().toLowerCase())))?.value
          : undefined;
      return (
        <label key={f.name} className="grid gap-1.5 sm:col-span-2">
          {label}
          <select name={f.name} required={f.required} disabled={submitting} defaultValue={preset ?? ""} className={inputClass}>
            <option value="" disabled>
              {COPY.choose}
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
    if (f.fieldType === "checkbox") {
      return (
        <label key={f.name} className="flex items-center gap-2 sm:col-span-2 text-sm font-bold">
          <input type="checkbox" name={f.name} disabled={submitting} className="h-5 w-5 accent-[var(--coral)]" />
          {f.label}
        </label>
      );
    }
    return (
      <label key={f.name} className="grid gap-1.5">
        {label}
        <input
          type={f.fieldType === "number" ? "number" : f.fieldType}
          min={f.fieldType === "number" ? 1 : undefined}
          name={f.name}
          required={f.required}
          disabled={submitting}
          defaultValue={f.name === "destination" ? tripName : undefined}
          className={inputClass}
        />
      </label>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-none border-2 border-[var(--ink)] bg-[var(--paper)] font-mono">
        <DialogHeader>
          <DialogTitle className="text-2xl font-extrabold uppercase">{COPY.title}</DialogTitle>
          <DialogDescription className="text-[var(--ink)]/75">{COPY.intro(tripName)}</DialogDescription>
        </DialogHeader>

        {!fields ? (
          <div className="py-10 text-center text-sm text-[var(--ink)]/60 animate-pulse">…</div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {fields.filter((f) => f.fieldType !== "content").map(renderField)}

            <Recaptcha
              ref={captchaRef}
              lang={COPY.captchaLang}
              onChange={(token) => {
                setCaptchaToken(token);
                if (token) setError((e) => (e === COPY.captchaRequired ? null : e));
              }}
              className="sm:col-span-2"
            />

            {error && (
              <div role="alert" className="sm:col-span-2 text-sm text-red-700 border border-red-700 px-3 py-2 font-bold">
                {error}
              </div>
            )}
            {sent && (
              <div role="status" className="sm:col-span-2 text-sm text-[var(--coral)] border border-[var(--coral)] px-3 py-2 font-bold">
                {COPY.sent}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="sm:col-span-2 justify-self-start bg-[var(--coral)] text-[var(--paper)] font-extrabold uppercase tracking-wide px-8 py-3 rounded-full border border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? COPY.sending : COPY.send}
            </button>

            {/* Data-protection / legal text — admin-editable "content" fields, shown under the form */}
            <div className="sm:col-span-2 grid gap-3">
              {fields.filter((f) => f.fieldType === "content").map(renderField)}
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
