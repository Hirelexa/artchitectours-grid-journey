import { useState, type FormEvent } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createInquiry } from "@/lib/api";
import type { Trip } from "./TripCard";
import { friendlyError } from "@/lib/friendlyError";
import { siteLanguageName, t } from "@/lib/i18n";
import { isYes, languageValue } from "@/lib/formValues";

const fieldLabelClass = "text-xs font-bold tracking-[0.14em] uppercase text-[var(--ink)]";
const fieldClass =
  "w-full border border-[var(--ink)] bg-[var(--paper)] rounded-none px-3.5 py-3 text-sm uppercase tracking-[0.05em] text-[var(--ink)] truncate focus:outline-none focus:bg-[oklch(0.96_0.004_90)]";

// Visible labels in the site language; the option values sent to the backend stay English.
const inquiryTypes = () => [
  { value: "Tours", label: t("fm.opt.tours", "Tours") },
  { value: "Conferences", label: t("fm.opt.conferences", "Conferences") },
  { value: "Trips", label: t("fm.opt.trips", "Trips") },
  { value: "Events", label: t("fm.opt.events", "Events") },
  {
    value: "Presentations and workshops",
    label: t("fm.opt.presentationsAnd", "Presentations and workshops"),
  },
  { value: "Collaboration", label: t("fm.opt.collaboration", "Collaboration") },
  { value: "Other", label: t("fm.opt.other", "Other") },
];

const languages = () => [
  { value: "English", label: t("fm.opt.english", "English") },
  { value: "Spanish", label: t("fm.opt.spanish", "Spanish") },
  { value: "French", label: t("fm.opt.french", "French") },
  { value: "Portuguese", label: t("fm.opt.portuguese", "Portuguese") },
];

export function BookingHelpDialog({ trips }: { trips: Trip[] }) {
  const [open, setOpen] = useState(false);
  const [selectedTrip, setSelectedTrip] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    setError(null);
    setSubmitting(true);
    const form = new FormData(formEl);
    const trip = trips.find((tr) => tr.slug === selectedTrip);
    let message = String(form.get("message") ?? "");
    if (trip) {
      const tripLine = `Trip: ${trip.destination} (${trip.dates})`;
      message = message ? `${tripLine}\n\n${message}` : tripLine;
    }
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
      });
      setSent(true);
      formEl.reset();
      setSelectedTrip("");
    } catch (err) {
      setError(
        friendlyError(err, t("newsletter.error", "Something went wrong. Please try again.")),
      );
    } finally {
      setSubmitting(false);
    }
  }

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
          {t("fm.help.title", "Need help with a booking?")}
        </button>
      </DialogTrigger>

      <DialogContent className="rounded-none border-[var(--ink)] max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="uppercase tracking-[0.05em] font-extrabold text-lg">
            {t("fm.help.title", "Need help with a booking?")}
          </DialogTitle>
        </DialogHeader>

        {sent ? (
          <div className="p-4 border border-[var(--ink)] bg-[var(--paleblue)]/40 text-center">
            <p className="text-sm font-bold uppercase tracking-[0.1em]">
              {t("fm.help.sentTitle", "Thanks — we've received your request.")}
            </p>
            <p className="mt-1 text-sm text-[var(--ink)]/80">
              {t("fm.help.sentText", "Our team will get back to you shortly.")}
            </p>
          </div>
        ) : (
          <form className="grid gap-6" onSubmit={handleSubmit}>
            <div className="grid gap-4">
              <span className="text-[11px] font-bold tracking-[0.18em] uppercase text-[var(--ink)]/60 border-b border-[var(--ink)]/20 pb-1">
                {t("fm.help.trip", "Trip")}
              </span>
              <label className="grid gap-2">
                <span className={fieldLabelClass}>{t("fm.help.selectTrip", "Select trip")}</span>
                <Select value={selectedTrip} onValueChange={setSelectedTrip}>
                  <SelectTrigger className="w-full border border-[var(--ink)] bg-[var(--paper)] rounded-none px-3.5 py-3 h-auto text-sm uppercase tracking-[0.05em] focus:outline-none focus:bg-[oklch(0.96_0.004_90)] cursor-pointer">
                    <SelectValue
                      placeholder={t("fm.help.selectTripPlaceholder", "Select a trip (optional)")}
                    />
                  </SelectTrigger>
                  <SelectContent className="rounded-none border-[var(--ink)] max-h-[16rem]">
                    {trips.map((tr) => (
                      <SelectItem key={tr.slug} value={tr.slug}>
                        {tr.destination} — {tr.dates}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="grid gap-2">
                  <span className={fieldLabelClass}>{t("fm.f.destination", "Destination")}</span>
                  <input
                    type="text"
                    name="destination"
                    className={fieldClass}
                    disabled={submitting}
                  />
                </label>
                <label className="grid gap-2">
                  <span className={fieldLabelClass}>{t("fm.f.groupSize", "Group size")}</span>
                  <input
                    type="number"
                    name="groupSize"
                    min={1}
                    className={fieldClass}
                    disabled={submitting}
                  />
                </label>
              </div>
              <label className="grid gap-2">
                <span className={fieldLabelClass}>{t("fm.f.inquiryType", "Inquiry type")}</span>
                <select
                  required
                  name="inquiryType"
                  defaultValue=""
                  className={fieldClass}
                  disabled={submitting}
                >
                  <option value="" disabled>
                    {t("fm.f.selectOption", "Select an option")}
                  </option>
                  {inquiryTypes().map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-2">
                <span className={fieldLabelClass}>{t("fm.f.message", "Message")}</span>
                <textarea rows={4} name="message" className={fieldClass} disabled={submitting} />
              </label>
            </div>

            <div className="grid gap-4">
              <span className="text-[11px] font-bold tracking-[0.18em] uppercase text-[var(--ink)]/60 border-b border-[var(--ink)]/20 pb-1">
                {t("fm.help.yourDetails", "Your details")}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="grid gap-2">
                  <span className={fieldLabelClass}>{t("fm.f.firstName", "First name")}</span>
                  <input
                    required
                    type="text"
                    name="firstName"
                    className={fieldClass}
                    disabled={submitting}
                  />
                </label>
                <label className="grid gap-2">
                  <span className={fieldLabelClass}>{t("fm.f.lastName", "Last name")}</span>
                  <input
                    required
                    type="text"
                    name="lastName"
                    className={fieldClass}
                    disabled={submitting}
                  />
                </label>
                <label className="grid gap-2">
                  <span className={fieldLabelClass}>{t("fm.f.email", "Email")}</span>
                  <input
                    required
                    type="email"
                    name="email"
                    className={fieldClass}
                    disabled={submitting}
                  />
                </label>
                <label className="grid gap-2">
                  <span className={fieldLabelClass}>{t("fm.f.phone", "Phone")}</span>
                  <input type="tel" name="phone" className={fieldClass} disabled={submitting} />
                </label>
              </div>
            </div>

            <div className="grid gap-4">
              <span className="text-[11px] font-bold tracking-[0.18em] uppercase text-[var(--ink)]/60 border-b border-[var(--ink)]/20 pb-1">
                {t("fm.help.preferences", "Preferences")}
              </span>
              <label className="grid gap-2">
                <span className={fieldLabelClass}>
                  {t("fm.f.subscribeNewsletterShort", "Subscribe newsletter")}
                </span>
                <select
                  name="subscribeNewsletter"
                  defaultValue="false"
                  className={fieldClass}
                  disabled={submitting}
                >
                  <option value="true">
                    {t("fm.opt.wantNewsletter", "I want to receive the newsletter")}
                  </option>
                  <option value="false">
                    {t("fm.opt.noNewsletter", "I do not want to receive the newsletter")}
                  </option>
                </select>
              </label>
              <label className="grid gap-2">
                <span className={fieldLabelClass}>{t("fm.f.language", "Language")}</span>
                <select
                  name="language"
                  defaultValue={siteLanguageName()}
                  className={fieldClass}
                  disabled={submitting}
                >
                  {languages().map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {error && (
              <div className="text-sm text-red-600 border border-red-600 px-3 py-2 font-bold uppercase">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full text-white bg-[var(--coral)] hover:opacity-90 transition-opacity py-3 text-xs font-bold uppercase tracking-[0.22em] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? t("fm.f.sendingDots", "Sending...") : t("fm.help.send", "Send request")}
            </button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
