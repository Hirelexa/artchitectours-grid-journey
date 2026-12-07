import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  fetchCmsForm,
  parseCmsOption,
  subscribeNewsletter,
  type CmsForm,
  type CmsFormField,
} from "@/lib/api";
import { getSiteLang, t } from "@/lib/i18n";
import { Mail } from "lucide-react";
import type { Trip } from "./TripCard";
import { friendlyError } from "@/lib/friendlyError";
import { collectCustomFields, customFieldsPayload } from "@/lib/formFields";
import { isYes, languageValue } from "@/lib/formValues";

// The CMS button text of the newsletter form is the word "Newsletter" (machine
// translated to "Hoja informativa" / "Bulletin…" in ES/FR): not a submit
// label, so the dialog shows "Subscribe" in the site language instead.
const NEWSLETTER_WORD = /^(newsletter|hoja informativa|bolet[ií]n( informativo)?|bulletin( d'information)?|lettre d'information)$/i;

const fieldLabelClass = "text-xs font-bold tracking-[0.14em] uppercase text-[var(--ink)]";
const fieldClass =
  "w-full border border-[var(--ink)] bg-[var(--paper)] rounded-none px-3.5 py-3 text-sm tracking-[0.05em] text-[var(--ink)] truncate focus:outline-none focus:bg-[oklch(0.96_0.004_90)]";

const KNOWN_FIELDS = [
  "firstName",
  "lastName",
  "email",
  "phone",
  "destination",
  "groupSize",
  "inquiryType",
  "message",
  "subscribeNewsletter",
  "language",
];

// Used only when the CMS newsletter form can't be loaded. Labels in the site
// language; option values ("value::label") stay the English values the backend expects.
const fallbackFields = (): CmsFormField[] => [
  {
    name: "firstName",
    label: t("fm.f.firstName", "First name"),
    fieldType: "text",
    required: true,
    options: null,
  },
  {
    name: "lastName",
    label: t("fm.f.lastName", "Last name"),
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
    required: true,
    options: null,
  },
  {
    name: "groupSize",
    label: t("fm.f.groupSize", "Group size"),
    fieldType: "number",
    required: true,
    options: null,
  },
  {
    name: "inquiryType",
    label: t("fm.f.inquiryType", "Inquiry type"),
    fieldType: "select",
    required: true,
    options: [
      `Newsletter Subscription::${t("fm.opt.newsletterSub", "Newsletter Subscription")}`,
      `Tour Package::${t("fm.opt.tourPackage", "Tour Package")}`,
      `Tailor Made Tour::${t("fm.opt.tailorMade", "Tailor Made Tour")}`,
      `Architecture Workshop::${t("fm.opt.workshop", "Architecture Workshop")}`,
      `Architecture Talk::${t("fm.opt.talk", "Architecture Talk")}`,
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
    label: t("fm.f.subscribeNewsletter", "Subscribe to newsletter"),
    fieldType: "select",
    required: true,
    options: [
      `true::${t("fm.opt.yesSubscribe", "Yes, subscribe me")}`,
      `false::${t("fm.opt.no", "No")}`,
    ],
  },
  {
    name: "language",
    label: t("fm.f.preferredLanguage", "Preferred language"),
    fieldType: "select",
    required: true,
    options: [
      `English::${t("fm.opt.english", "English")}`,
      `Spanish::${t("fm.opt.spanish", "Spanish")}`,
      `French::${t("fm.opt.french", "French")}`,
      `Portuguese::${t("fm.opt.portuguese", "Portuguese")}`,
    ],
  },
];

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

function ContentBlock({ field }: { field: CmsFormField }) {
  return (
    <div className="grid gap-1 text-[13px] leading-snug text-[var(--ink)]/80 border-t border-[var(--ink)]/20 pt-3">
      {(field.options ?? []).map((line, i) => {
        const term = /^([^:[\]]{1,40}):\s+(.+)$/.exec(line);
        return (
          <p key={i}>
            {term ? (
              <>
                <strong className="text-[var(--ink)]">{term[1]}:</strong>{" "}
                <RichText text={term[2]} />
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

export function NewsletterDialog({ trips = [] }: { trips?: Trip[] }) {
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState<CmsForm | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const siteLang = getSiteLang();
  const langQuery = siteLang === "es" ? "ESP" : siteLang === "fr" ? "FRA" : "ENG";

  useEffect(() => {
    fetchCmsForm("newsletter", langQuery)
      .then((res) => {
        if (res) setFormData(res);
      })
      .catch(() => {});
  }, [langQuery]);

  useEffect(() => {
    if (open) {
      setSent(false);
      setError(null);
      if (!formData) {
        fetchCmsForm("newsletter", langQuery)
          .then((res) => {
            if (res) setFormData(res);
          })
          .catch(() => {});
      }
    }
  }, [open, formData, langQuery]);

  const activeFields = formData?.fields?.length ? formData.fields : fallbackFields();

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    setError(null);
    setSubmitting(true);
    const form = new FormData(formEl);

    // Admin-added fields: in the message for humans, and structured (`fields`)
    // so the backend saves them on the contact (client feedback 26/11).
    const { notes: extraNotes, values: customFields } = collectCustomFields(
      form,
      activeFields,
      KNOWN_FIELDS,
    );

    let message = String(form.get("message") ?? "").trim();
    if (extraNotes.length) {
      message = message ? `${message}\n\n${extraNotes.join("\n")}` : extraNotes.join("\n");
    }

    const defaultDestination =
      trips.length > 0
        ? trips[0].destination
        : siteLang === "es"
          ? "General"
          : siteLang === "fr"
            ? "Général"
            : "General";

    const destination = String(form.get("destination") ?? "").trim() || defaultDestination;
    const groupSize = Number(form.get("groupSize") ?? "1") || 1;
    const inquiryType = String(form.get("inquiryType") ?? "").trim() || "Newsletter Subscription";
    // No field = subscribe; CMS values may be translated ("verdadero", "vrai").
    const subscribeVal = form.get("subscribeNewsletter");
    const subscribeNewsletterChoice = subscribeVal == null ? true : isYes(subscribeVal);

    // "Español" / "Français" from the translated CMS form → "Spanish" / "French".
    const languageChoice = languageValue(form.get("language"));

    try {
      await subscribeNewsletter({
        email: String(form.get("email") ?? "").trim(),
        firstName: String(form.get("firstName") ?? "").trim(),
        lastName: String(form.get("lastName") ?? "").trim(),
        phone: String(form.get("phone") ?? "").trim() || undefined,
        destination,
        groupSize,
        inquiryType,
        message,
        subscribeNewsletter: subscribeNewsletterChoice,
        language: languageChoice,
        fields: customFieldsPayload(customFields),
      });
      setSent(true);
      formEl.reset();
    } catch (err) {
      setError(
        friendlyError(err, t("newsletter.error", "Something went wrong. Please try again.")),
      );
    } finally {
      setSubmitting(false);
    }
  }

  function renderField(f: CmsFormField) {
    if (f.fieldType === "content") return <ContentBlock key={f.name} field={f} />;

    const isRequired = f.required;
    const label = (
      <span className={fieldLabelClass}>
        {f.label}
        {isRequired ? " *" : ""}
      </span>
    );

    if (f.fieldType === "checkbox") {
      return (
        <label
          key={f.name}
          className="flex items-center gap-2.5 text-xs font-bold tracking-[0.14em] uppercase text-[var(--ink)] cursor-pointer py-1"
        >
          <input
            type="checkbox"
            name={f.name}
            defaultChecked={f.name === "subscribeNewsletter"}
            disabled={submitting}
            className="h-4 w-4 accent-[var(--coral)] cursor-pointer"
          />
          {f.label}
        </label>
      );
    }

    if (f.fieldType === "textarea") {
      return (
        <label key={f.name} className="grid gap-2 sm:col-span-2">
          {label}
          <textarea
            name={f.name}
            required={isRequired}
            disabled={submitting}
            rows={3}
            className={fieldClass}
          />
        </label>
      );
    }

    if (f.fieldType === "select") {
      const opts = (f.options ?? []).map(parseCmsOption);
      let defaultValue = opts[0]?.value;

      if (f.name === "language") {
        const match = opts.find((o) => {
          const valLower = o.value.toLowerCase();
          const lblLower = o.label.toLowerCase();
          if (siteLang === "es") return valLower.includes("spa") || lblLower.includes("esp");
          if (siteLang === "fr") return valLower.includes("fre") || lblLower.includes("fra");
          return valLower.includes("eng") || lblLower.includes("eng");
        });
        if (match) defaultValue = match.value;
      } else if (f.name === "subscribeNewsletter") {
        const yesOpt = opts.find(
          (o) =>
            isYes(o.value) ||
            o.label.toLowerCase().includes("yes") ||
            o.label.toLowerCase().includes("sí") ||
            o.label.toLowerCase().includes("oui"),
        );
        if (yesOpt) defaultValue = yesOpt.value;
      }

      return (
        <label key={f.name} className="grid gap-2">
          {label}
          <select
            name={f.name}
            required={isRequired}
            defaultValue={defaultValue}
            disabled={submitting}
            className={fieldClass}
          >
            {opts.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      );
    }

    const inputType =
      f.fieldType === "email"
        ? "email"
        : f.fieldType === "tel"
          ? "tel"
          : f.fieldType === "number"
            ? "number"
            : "text";

    return (
      <label key={f.name} className="grid gap-2">
        {label}
        <input
          type={inputType}
          name={f.name}
          required={isRequired}
          disabled={submitting}
          min={inputType === "number" ? 1 : undefined}
          defaultValue={f.name === "groupSize" ? 1 : undefined}
          className={fieldClass}
        />
      </label>
    );
  }

  const buttonLabel = formData?.buttonText || t("newsletter.button", "Newsletter");
  const modalTitle = formData?.title || t("newsletter.title", "Subscribe to our Newsletter");
  const modalDescription =
    formData?.description ||
    t(
      "newsletter.subtitle",
      "Subscribe to our newsletter to receive the latest architecture trips, updates and news.",
    );
  const successMessage =
    formData?.successMessage ||
    t("newsletter.successMessage", "Subscribed successfully! You will receive updates shortly.");

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setSent(false);
          setError(null);
        }
      }}
    >
      <DialogTrigger asChild>
        <button
          type="button"
          className="flex items-center whitespace-nowrap bg-[var(--coral)] border border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)] px-4 py-2.5 md:px-5 md:py-3 font-extrabold text-[12px] md:text-[14px] uppercase tracking-[-0.01em] leading-none text-[var(--paper)] hover:brightness-110 active:brightness-95 transition-[filter] cursor-pointer"
        >
          {buttonLabel}
        </button>
      </DialogTrigger>

      <DialogContent className="rounded-none border-[var(--ink)] max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="uppercase tracking-[0.05em] font-extrabold text-lg">
            {modalTitle}
          </DialogTitle>
          {modalDescription && (
            <DialogDescription className="text-xs text-[var(--ink)]/80 mt-1">
              {modalDescription}
            </DialogDescription>
          )}
        </DialogHeader>

        {sent ? (
          <div className="p-6 border border-[var(--ink)] bg-[var(--paleblue)]/40 text-center">
            <Mail className="w-10 h-10 mx-auto mb-3" aria-hidden="true" />
            <p className="text-sm font-bold uppercase tracking-[0.1em]">
              {t("newsletter.successTitle", "Welcome Aboard")}
            </p>
            <p className="mt-1.5 text-sm text-[var(--ink)]/80">{successMessage}</p>
          </div>
        ) : (
          <form className="grid gap-4 mt-2" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {activeFields.map((f) => renderField(f))}
            </div>

            {error && (
              <div className="text-sm text-red-600 border border-red-600 px-3 py-2 font-bold uppercase">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full text-white bg-[var(--coral)] hover:opacity-90 transition-opacity py-3 text-xs font-bold uppercase tracking-[0.22em] disabled:opacity-60 cursor-pointer mt-2"
            >
              {submitting
                ? t("newsletter.submitting", "Subscribing…")
                : formData?.buttonText && !NEWSLETTER_WORD.test(formData.buttonText.trim())
                  ? formData.buttonText
                  : t("newsletter.submit", "Subscribe")}
            </button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
