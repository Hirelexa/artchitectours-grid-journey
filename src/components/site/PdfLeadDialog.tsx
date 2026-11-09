import { useState, type FormEvent } from "react";
import { Download } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { requestPdfDownload, type PdfLeadResult } from "@/lib/api";
import { track } from "@/lib/analytics";
import { LEGAL_NOTE_URL } from "@/lib/site";

// Email-gated download for the trips catalogue (home page) and the programme
// of a programmed trip (trip page). Submitting creates a lead in the CRM and
// emails the link automatically; the link is also offered right away.

const COPY = {
  catalogue: {
    button: "Download catalogue (PDF)",
    title: "Download our trips catalogue",
    intro: "Leave your email and we'll send you our catalogue of architecture trips.",
  },
  programme: {
    button: "Download programme (PDF)",
    title: "Download the programme",
    intro: (trip: string) => `Leave your email and we'll send you the full programme of ${trip}.`,
  },
  firstName: "First name",
  email: "Email",
  newsletter: "I want to receive the newsletter",
  submit: "Send me the PDF",
  sending: "Sending…",
  sentEmail: "Done! We've sent the link to your inbox.",
  sentNoEmail: "Done! Your download is ready.",
  open: "Open the document now",
  error: "Something went wrong. Please try again.",
  privacy:
    "We use your email to send you this document and, only if you tick the box, our newsletter.",
  legal: "Legal notice",
};

const labelClass = "text-xs font-bold tracking-[0.14em] uppercase text-[var(--ink)]";
const inputClass =
  "w-full border border-[var(--ink)] bg-[var(--paper)] px-3 py-2.5 text-[15px] text-[var(--ink)] focus:outline-none focus:bg-[var(--paleblue)]";

export function PdfLeadButton({
  kind,
  tripSlug,
  tripName,
  className,
  label,
}: {
  kind: "catalogue" | "programme";
  tripSlug?: string;
  tripName?: string;
  className?: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PdfLeadResult | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setSubmitting(true);
    setError(null);
    try {
      const res = await requestPdfDownload({
        kind,
        tripSlug,
        email: String(form.get("email") ?? "").trim(),
        firstName: String(form.get("firstName") ?? "").trim() || undefined,
        subscribeNewsletter: form.get("subscribeNewsletter") === "on",
        language: "English",
      });
      setResult(res);
      track("generate_lead", { form: `${kind}_download` });
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : COPY.error);
      track("form_error", { form: `${kind}_download` });
    } finally {
      setSubmitting(false);
    }
  }

  const title = kind === "catalogue" ? COPY.catalogue.title : COPY.programme.title;
  const intro =
    kind === "catalogue" ? COPY.catalogue.intro : COPY.programme.intro(tripName || "this trip");

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setResult(null);
          setError(null);
          setOpen(true);
        }}
        className={
          className ??
          "inline-flex items-center gap-2 bg-[var(--paper)] text-[var(--ink)] border border-[var(--ink)] px-3.5 py-2 text-[11px] md:text-xs font-extrabold uppercase tracking-[0.14em] shadow-[2px_2px_0_0_var(--ink)] hover:bg-[var(--coral)] transition-colors cursor-pointer"
        }
      >
        <Download className="w-4 h-4 shrink-0" aria-hidden />
        <span>
          {label ?? (kind === "catalogue" ? COPY.catalogue.button : COPY.programme.button)}
        </span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-[var(--paper)] border-2 border-[var(--ink)] rounded-none max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold uppercase tracking-tight">
              {title}
            </DialogTitle>
            <DialogDescription className="text-sm text-[var(--ink)]/80">{intro}</DialogDescription>
          </DialogHeader>

          {result ? (
            <div className="grid gap-4">
              <p className="text-sm font-bold uppercase tracking-[0.08em] text-[var(--ink)]">
                {result.emailSent ? COPY.sentEmail : COPY.sentNoEmail}
              </p>
              <a
                href={result.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-coral btn-coral-hover justify-center"
              >
                {COPY.open} <span aria-hidden>→</span>
              </a>
            </div>
          ) : (
            <form className="grid gap-4" onSubmit={handleSubmit}>
              <label className="grid gap-1.5">
                <span className={labelClass}>{COPY.firstName}</span>
                <input
                  name="firstName"
                  type="text"
                  autoComplete="given-name"
                  className={inputClass}
                />
              </label>
              <label className="grid gap-1.5">
                <span className={labelClass}>{COPY.email} *</span>
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  className={inputClass}
                />
              </label>
              <label className="flex items-center gap-2 text-xs font-bold tracking-[0.1em] uppercase">
                <input
                  type="checkbox"
                  name="subscribeNewsletter"
                  className="h-4 w-4 accent-[var(--coral)]"
                />
                {COPY.newsletter}
              </label>
              <p className="text-[12px] leading-snug text-[var(--ink)]/70">
                {COPY.privacy}{" "}
                <a href={LEGAL_NOTE_URL} className="underline font-bold">
                  {COPY.legal}
                </a>
              </p>
              {error && (
                <div className="text-sm text-red-700 border border-red-700 px-3 py-2 font-bold">
                  {error}
                </div>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="btn-coral btn-coral-hover justify-center disabled:opacity-60"
              >
                {submitting ? COPY.sending : COPY.submit} <span aria-hidden>→</span>
              </button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
