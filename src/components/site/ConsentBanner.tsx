import { useEffect, useState } from "react";
import { GA_MEASUREMENT_ID, getConsent, setConsent } from "@/lib/analytics";
import { LEGAL_NOTE_URL } from "@/lib/site";
import { t } from "@/lib/i18n";

/**
 * Minimal analytics consent prompt (SEO-20 / SEO-21). Rendered only when a GA4
 * measurement ID is configured and no choice has been stored yet. Declining is
 * as easy as accepting; no tags load before an explicit "accept".
 * Wording to be reviewed by the legal owner before launch.
 */
export function ConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!GA_MEASUREMENT_ID) return;
    setVisible(getConsent() === null);
  }, []);

  if (!visible) return null;

  const choose = (state: "granted" | "denied") => {
    setConsent(state);
    setVisible(false);
  };

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label={t("pg.consent.title", "Analytics cookies")}
      className="fixed left-3 right-3 bottom-[68px] md:left-auto md:right-6 md:bottom-[84px] md:max-w-md z-[60] border-2 border-[var(--ink)] bg-[var(--paper)] text-[var(--ink)] shadow-[4px_4px_0_0_var(--ink)] p-4 md:p-5 font-mono text-xs md:text-sm"
    >
      <p className="font-bold uppercase tracking-wider">
        {t("pg.consent.title", "Analytics cookies")}
      </p>
      <p className="mt-2 leading-relaxed">
        {t(
          "pg.consent.text",
          "We would like to measure how the site is used (pages visited, enquiries sent) with Google Analytics. No advertising cookies are set. You can change your choice at any time.",
        )}{" "}
        <a href={LEGAL_NOTE_URL} className="underline font-bold">
          {t("pg.consent.privacy", "Privacy information")}
        </a>
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => choose("granted")}
          className="border-2 border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)] px-4 py-2 font-bold uppercase tracking-wider hover:opacity-90"
        >
          {t("pg.consent.accept", "Accept analytics")}
        </button>
        <button
          type="button"
          onClick={() => choose("denied")}
          className="border-2 border-[var(--ink)] bg-[var(--paper)] px-4 py-2 font-bold uppercase tracking-wider hover:bg-[var(--paleblue)]"
        >
          {t("pg.consent.decline", "Decline")}
        </button>
      </div>
    </div>
  );
}
