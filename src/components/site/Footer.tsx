import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";
import { ObfuscatedEmail } from "./ObfuscatedEmail";
import { fetchCmsPage, getCmsSection } from "@/lib/api";
import { t } from "@/lib/i18n";
import { localizeCountry } from "@/lib/localize";
import { Phone, ShieldCheck, MessageSquare, Clock, ChevronUp, ChevronDown } from "lucide-react";

function LinkedInIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
    </svg>
  );
}

function InstagramIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
    </svg>
  );
}

function FacebookIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}

function YoutubeIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

const DEFAULT_COPYRIGHT = t("pg.footer.copyright", "© Artchitectours, All rights reserved");

/**
 * The copyright line always shows the current year. The Admin text (Content →
 * Global footer → Copyright) carries a typed year that goes stale — it read
 * "© Artchitectours 2027" on 30/11/2026. The last year in the text is replaced
 * (so "2015–2027" becomes "2015–<this year>").
 */
function withCurrentYear(text: string, year: number = new Date().getFullYear()): string {
  return text.replace(/\b(?:19|20)\d{2}\b(?!.*\b(?:19|20)\d{2}\b)/, String(year));
}

/**
 * Call-center lines (client feedback 02/12 §1.5: "YES to all call center phone
 * numbers"). Hard-coded on purpose: the admin "Company & email settings" are
 * not readable by the public site (staff-only API) and the CMS contact pages
 * list fewer numbers — see the round report. Keep in sync with the tours footer.
 */
const CALL_CENTER_NUMBERS = [
  { country: t("pg.footer.phoneSpain", "Spain / Intl"), num: "+34 935 196 690", href: "tel:+34935196690" },
  { country: t("pg.footer.phoneBarcelona", "Barcelona Direct"), num: "+34 934 141 572", href: "tel:+34934141572" },
  { country: "WhatsApp", num: "+34 602 25 30 53", href: "https://wa.me/34602253053", isWa: true },
  { country: "France", num: "+33 184 886 993", href: "tel:+33184886993" },
  { country: "United States", num: "+1 646 741 2375", href: "tel:+16467412375" },
  { country: "United Kingdom", num: "+44 203 318 2153", href: "tel:+442033182153" },
  { country: "Mexico", num: "+52 554 161 4970", href: "tel:+525541614970" },
  { country: "Brazil", num: "+55 113 958 8474", href: "tel:+551139588474" },
];

const SOCIAL_LINKS = [
  { name: "LinkedIn", href: "https://linkedin.com/company/artchitectours", icon: LinkedInIcon },
  { name: "Instagram", href: "https://instagram.com/artchitectours", icon: InstagramIcon },
  { name: "Facebook", href: "https://facebook.com/artchitectours", icon: FacebookIcon },
  { name: "YouTube", href: "https://youtube.com/@artchitectours", icon: YoutubeIcon },
];

const LICENSE_NUMBER = "GC-002148";

const SECTION_TITLE =
  "text-sm md:text-base font-extrabold uppercase tracking-wider text-[var(--coral)] border-b border-neutral-800 pb-1.5 mb-2";

/**
 * Site footer: a fixed bar (logo · "More info" · legal note) that opens a
 * minimal contact panel. Client feedback 02/12 §1.5 — basic information only:
 * every call-center number, the email in anti-spam form, contact form, social
 * profiles and the legal line (copyright, licence, legal note). No company
 * address and no commercial copy (taglines, badges, featured trips, CTAs).
 *
 * Client feedback 05/12 #17: the bar is as slim as the tours site's (56px on
 * phones, 64px from md) and the panel is tighter. PageFrame's bottom padding,
 * the cookie banner and the chat button are placed for this height.
 */
export function Footer({ lang }: { lang?: string }) {
  const [copyright, setCopyright] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    fetchCmsPage("global-footer", lang)
      .then((page) => {
        const text = getCmsSection(page, "copyright")?.title;
        setCopyright(text ? withCurrentYear(text) : null);
      })
      .catch(() => {});
  }, [lang]);

  return (
    <footer className="fixed bottom-0 left-0 right-0 z-50 bg-[var(--ink)] text-[var(--paper)] border-t border-neutral-800 font-['Inter',system-ui,-apple-system,BlinkMacSystemFont,'Segoe_UI',Roboto,sans-serif] text-base max-h-[85vh] overflow-y-auto shadow-2xl transition-all duration-300">
      {/* EXPANDABLE CONTACT PANEL */}
      {isExpanded && (
        <div
          id="site-footer-details"
          className="border-b border-neutral-800 px-4 sm:px-6 md:px-8 pt-4 md:pt-5 pb-3 md:pb-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-5 md:gap-8 lg:gap-12">
            {/* Call center: every number, each a working tel: / WhatsApp link */}
            <section aria-labelledby="footer-call-center">
              <h2 id="footer-call-center" className={`${SECTION_TITLE} flex items-center gap-2`}>
                <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t("footer.callCenter")}</span>
              </h2>
              <ul className="lg:columns-2 lg:gap-x-8">
                {CALL_CENTER_NUMBERS.map((item) => (
                  <li
                    key={item.href}
                    className="break-inside-avoid flex items-center justify-between gap-3 py-1 border-b border-neutral-800/60"
                  >
                    <span className="min-w-0 text-neutral-400 font-mono text-[11px] uppercase tracking-wider">
                      {localizeCountry(item.country)}
                    </span>
                    <a
                      href={item.href}
                      target={item.isWa ? "_blank" : undefined}
                      rel={item.isWa ? "noopener noreferrer" : undefined}
                      className="shrink-0 whitespace-nowrap text-white hover:text-[var(--coral)] transition-colors font-mono font-bold text-xs md:text-sm"
                    >
                      {item.num}
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-2 flex items-center gap-2 text-xs text-neutral-400">
                <Clock className="w-3.5 h-3.5 text-[var(--coral)] shrink-0" aria-hidden="true" />
                <span>{t("footer.hours")}</span>
              </p>
            </section>

            {/* Contact: email (anti-spam), contact form, social profiles */}
            <section aria-labelledby="footer-contact">
              <h2 id="footer-contact" className={SECTION_TITLE}>
                {t("footer.contact")}
              </h2>
              <ul className="space-y-2 text-sm md:text-base text-neutral-100">
                <li>
                  <ObfuscatedEmail
                    label={t("footer.emailUs", "Email us")}
                    className="font-medium hover:text-[var(--coral)] transition-colors"
                  />
                </li>
                <li>
                  <Link
                    to="/contact"
                    className="inline-flex items-center gap-2 font-medium hover:text-[var(--coral)] transition-colors"
                  >
                    <MessageSquare
                      className="w-4 h-4 shrink-0 text-[var(--coral)]"
                      aria-hidden="true"
                    />
                    <span>{t("footer.contactForm", "Contact form")}</span>
                  </Link>
                </li>
              </ul>
              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-neutral-400 mr-1">
                  {t("footer.follow")}
                </span>
                {SOCIAL_LINKS.map((social) => {
                  const Icon = social.icon;
                  return (
                    <a
                      key={social.name}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.name}
                      className="w-9 h-9 rounded-full bg-neutral-900 border border-neutral-700 text-neutral-100 hover:border-[var(--coral)] hover:text-[var(--coral)] flex items-center justify-center transition-colors"
                    >
                      <Icon className="w-4 h-4" />
                    </a>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Legal line: copyright · licence (regulatory, kept) · legal note.
              Right padding keeps it clear of the home page's chat button. */}
          <div className="mt-4 pt-3 border-t border-neutral-800 pr-20 md:pr-24 flex flex-wrap items-center gap-x-4 lg:gap-x-3 gap-y-1.5 text-xs text-neutral-400">
            <span>{copyright || DEFAULT_COPYRIGHT}</span>
            <span aria-hidden="true" className="hidden lg:inline text-neutral-600">
              ·
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--coral)] shrink-0" aria-hidden="true" />
              <span>
                {t("footer.licensed")} · {LICENSE_NUMBER}
              </span>
            </span>
            <span aria-hidden="true" className="hidden lg:inline text-neutral-600">
              ·
            </span>
            <Link
              to="/legal-note"
              className="text-neutral-200 hover:text-[var(--coral)] underline decoration-neutral-600 underline-offset-4 transition-colors"
            >
              {t("footer.legal")}
            </Link>
          </div>
        </div>
      )}

      {/* PERSISTENT FIXED FOOTER BAR */}
      {/* Three grid columns (logo | toggle | legal) instead of an absolutely
          centred toggle, so a long label ("Más información") can never be
          painted over the logo or the legal note (same pattern as the tours site). */}
      <div className="bg-[var(--ink)] text-[var(--paper)] h-[56px] md:h-[64px] px-3 sm:px-4 md:px-8 grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-3 border-t border-neutral-800">
        {/* Left: Sole Brand Logo */}
        <Link
          to="/"
          className="flex items-center justify-self-start"
          aria-label={t("pg.a11y.homeLink", "Artchitectours Home")}
        >
          <Logo className="h-6 sm:h-7 md:h-9 w-auto text-white" />
        </Link>

        {/* Center: Expand/Collapse Toggle Button */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          type="button"
          aria-expanded={isExpanded}
          aria-controls="site-footer-details"
          className="justify-self-center flex items-center gap-2 px-3.5 sm:px-5 py-1.5 md:py-2 rounded-full border-2 border-[var(--coral)] bg-black text-[var(--coral)] hover:bg-[var(--coral)] hover:text-white transition-all duration-200 cursor-pointer shadow-md group"
        >
          <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-center leading-tight">
            {isExpanded ? t("footer.lessInfo") : t("footer.moreInfo")}
          </span>
          {isExpanded ? (
            <ChevronDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform group-hover:translate-y-0.5" />
          ) : (
            <ChevronUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform group-hover:-translate-y-0.5" />
          )}
        </button>

        {/* Right: Legal Note & Copyright */}
        <div className="justify-self-end hidden md:flex items-center gap-3 text-xs lg:text-sm font-medium uppercase tracking-tight text-neutral-200 text-right whitespace-nowrap">
          <Link
            to="/legal-note"
            className="hover:text-[var(--coral)] transition-colors underline decoration-neutral-600 underline-offset-4"
          >
            {t("footer.legalShort")}
          </Link>
          <span className="hidden xl:inline text-neutral-600" aria-hidden="true">
            |
          </span>
          <span className="hidden xl:inline">{copyright || DEFAULT_COPYRIGHT}</span>
        </div>
      </div>
    </footer>
  );
}
