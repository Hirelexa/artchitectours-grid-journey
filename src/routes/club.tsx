import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Sparkles,
  Building2,
  Users,
  Compass,
  CalendarDays,
  Stamp,
} from "lucide-react";
import { PageFrame } from "@/components/site/PageFrame";
import { buildHead } from "@/lib/seo";
import { fetchCmsPage, getCmsSection, createInquiry, fixImageUrl } from "@/lib/api";
import { cmsText, cmsWithDefaults } from "@/lib/cmsContent";
import { clubDefaults } from "@/lib/cmsDefaults/club";
import { siteIcon, isIconImage } from "@/lib/siteIcons";
import { t, siteLanguageName } from "@/lib/i18n";
import { LEGAL_NOTE_URL } from "@/lib/site";
import { track } from "@/lib/analytics";
import {
  CLUB_JOIN_ID,
  CLUB_PASSPORT_ID,
  classifyClubSubmitError,
  passportSafeHref,
  type ClubSubmitError,
} from "@/lib/clubPassport";

export const Route = createFileRoute("/club")({
  // QA 12/12 batch 2: everything on this page — the Passport block and its
  // discount tables included — is edited in Admin → Content → Club page.
  loader: async () => ({ cmsPage: (await fetchCmsPage("club").catch(() => null)) ?? null }),
  head: () =>
    buildHead({
      title: "Architecture Trips Club",
      description: t(
        "fm.club.metaDescription",
        "An exclusive private collective for architects, design aficionados, and passionate cultural travellers: curated private architectural tours and architect-led salons.",
      ),
      path: "/club",
    }),
  component: ClubPage,
});

/**
 * Client 05/12 #3: Admin → Content → Club → Privileges → "Picture" is stored
 * in the item's link_url. Only an uploaded image / image address counts — a
 * plain page link there is ignored.
 */
function privilegePicture(value?: string | null): string | null {
  const v = (value || "").trim();
  if (!v) return null;
  if (v.startsWith("data:image")) return v;
  if (!isIconImage(v)) return null;
  const path = v.split(/[?#]/)[0].toLowerCase();
  const looksLikeImage =
    /\.(jpe?g|png|webp|gif|avif|svg)$/.test(path) || path.includes("/uploads/");
  return looksLikeImage ? fixImageUrl(v) : null;
}

function resolvePrivilegeIcon(iconName?: string | null, fallbackIdx = 0) {
  const fallbackList = [Building2, Users, Compass, CalendarDays];
  return siteIcon(iconName) ?? fallbackList[fallbackIdx % fallbackList.length];
}

function ClubPage() {
  const loaderData = Route.useLoaderData();
  const cms = cmsWithDefaults(loaderData.cmsPage, "club", clubDefaults());
  const sec = (key: string) => getCmsSection(cms, key);
  const hero = sec("hero");
  const heroCta = sec("hero_cta");
  const privilegesSec = sec("privileges");
  const passportSec = sec("passport_benefit");
  const bannerSec = sec("passport_banner");
  const footerSec = sec("passport_footer");
  const ctaSec = sec("membership_cta");
  const formSec = sec("membership_form");
  const messagesSec = sec("membership_messages");
  const privacySec = sec("membership_privacy");

  // Form fields (#2): label / placeholder per field, keyed by the item's link_url.
  const fieldText = new Map(
    (sec("membership_fields")?.items ?? []).map((i) => [
      (i.linkUrl || "").trim(),
      { label: i.title ?? "", placeholder: i.subtitle ?? "" },
    ]),
  );
  const field = (key: string) => fieldText.get(key) ?? { label: "", placeholder: "" };
  const professions = (sec("membership_professions")?.items ?? [])
    .map((i) => ({ value: (i.linkUrl || i.title || "").trim(), label: (i.title || "").trim() }))
    .filter((o) => o.value && o.label);

  const [formSubmitted, setFormSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<ClubSubmitError | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    profession: professions[0]?.value ?? "",
    city: "",
    notes: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const nameParts = formData.name.trim().split(/\s+/);
      const firstName = nameParts[0] || formData.name;
      const lastName = nameParts.slice(1).join(" ") || "Applicant";
      await createInquiry({
        firstName,
        lastName,
        email: formData.email,
        phone: "",
        destination: "Club Membership",
        inquiryType: "Club Membership Application",
        // Form fields 01/12: each answer in its own trip.inquiries column
        // (profession, city, interests) — they used to be dropped.
        message: `Affiliation/Profession: ${formData.profession}\nCity/Country: ${formData.city}\nInterests: ${formData.notes}`,
        profession: formData.profession || undefined,
        city: formData.city.trim() || undefined,
        interests: formData.notes.trim() || undefined,
        // The confirmation e-mail goes out in the language of this site.
        language: siteLanguageName(),
        privacyConsent: true,
      });
      // Success only once the server confirmed it (it used to show success
      // whatever happened — client 02/12 §1.3).
      setFormSubmitted(true);
      track("generate_lead", { form: "club" });
    } catch (err) {
      const kind = classifyClubSubmitError(err);
      if (kind === "error") console.warn("Club application error:", err);
      setSubmitError(kind);
      track("form_error", { form: "club" });
    } finally {
      setSubmitting(false);
    }
  };

  const heroTitle = cmsText(hero, "title");
  const heroSubtitle = cmsText(hero, "subtitle");
  const heroEyebrow = cmsText(hero, "body");
  const heroImage = cmsText(hero, "imageUrl");

  const heroPrimaryText = cmsText(heroCta, "title");
  // CMS links never lead to a separate passport page: those go to the form below.
  const joinAnchor = `#${CLUB_JOIN_ID}`;
  const heroPrimaryLink = passportSafeHref(
    cmsText(heroCta, "subtitle").trim() || joinAnchor,
    joinAnchor,
  );
  const heroSecondaryText = cmsText(heroCta, "body");
  const heroSecondaryLink = passportSafeHref(
    cmsText(heroCta, "imageUrl").trim() || "#privileges",
    joinAnchor,
  );

  const privilegesSubtitle = cmsText(privilegesSec, "subtitle");
  const privilegesTitle = cmsText(privilegesSec, "title");
  const privilegesBody = cmsText(privilegesSec, "body");

  const privilegeCards = (privilegesSec?.items ?? []).map((item, idx) => ({
    tag: item.subtitle ?? "",
    title: item.title ?? "",
    desc: item.body ?? "",
    icon: resolvePrivilegeIcon(item.imageUrl, idx),
    customImage: isIconImage(item.imageUrl) ? item.imageUrl : null,
    picture: privilegePicture(item.linkUrl),
  }));

  // Client 02/12 §1.3: the Passport is a dedicated Club benefit, included with
  // membership — no separate passport registration. Its CTA goes to the
  // membership form (#join). QA 12/12 batch 2 #3: banner, steps, both discount
  // tables, footnote and CTA are edited in Admin → Content → Club page.
  const tiers = (key: string) =>
    (sec(key)?.items ?? [])
      .map((i) => [i.title?.trim() || "", i.body?.trim() || ""] as [string, string])
      .filter(([tier, discount]) => tier && discount);
  const bannerTitle = cmsText(bannerSec, "title").trim();
  const bannerSubtitle = cmsText(bannerSec, "subtitle").trim();
  const passport = {
    tag: cmsText(passportSec, "subtitle"),
    title: cmsText(passportSec, "title"),
    desc: cmsText(passportSec, "body"),
    icon: siteIcon(passportSec?.imageUrl) ?? Stamp,
    customImage: isIconImage(passportSec?.imageUrl) ? passportSec?.imageUrl : null,
    image: cmsText(bannerSec, "imageUrl").trim(),
    badge: cmsText(bannerSec, "body").trim(),
    trips: tiers("passport_trips"),
    tripsHeading: cmsText(sec("passport_trips"), "title"),
    visits: tiers("passport_visits"),
    visitsHeading: cmsText(sec("passport_visits"), "title"),
    note: cmsText(footerSec, "title"),
    ctaText: cmsText(footerSec, "subtitle"),
    ctaLink: passportSafeHref(cmsText(footerSec, "imageUrl").trim() || joinAnchor, joinAnchor),
    ctaNote: cmsText(footerSec, "body"),
  };
  const passportSteps = (sec("passport_steps")?.items ?? [])
    .map((i, idx) => ({
      n: (i.subtitle || "").trim() || String(idx + 1),
      text: (i.title || "").trim(),
    }))
    .filter((step) => step.text);

  const ctaSubtitle = cmsText(ctaSec, "subtitle");
  const ctaTitle = cmsText(ctaSec, "title");
  const ctaBody = cmsText(ctaSec, "body");
  const formNotice = cmsText(sec("membership_notice"), "title").trim();

  const formSubmitText = cmsText(formSec, "title");
  const formSuccessTitle = cmsText(formSec, "subtitle");
  const renderedSuccessMessage = cmsText(formSec, "body")
    .replace("{name}", formData.name || "")
    .replace("{email}", formData.email || "");
  // The Passport line after joining (empty = not shown).
  const successPassportLine = cmsText(messagesSec, "body").trim() || null;
  const formResetText = cmsText(formSec, "imageUrl");
  const privacyText = cmsText(privacySec, "title");
  const privacyLinkText = cmsText(privacySec, "subtitle").trim();
  const privacyLink = cmsText(privacySec, "imageUrl").trim() || LEGAL_NOTE_URL;

  return (
    <PageFrame>
      {/* Hero Section */}
      <section className="relative border-b border-[var(--ink)] bg-neutral-900 text-white overflow-hidden min-h-[520px] md:min-h-[620px] flex items-center">
        {heroImage && (
          <img
            src={heroImage}
            alt={heroTitle}
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent" />

        <div className="relative max-w-5xl mx-auto px-6 md:px-12 py-20 text-center flex flex-col items-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--coral)]/20 border border-[var(--coral)]/40 text-[var(--coral)] text-xs font-mono uppercase tracking-[0.22em] font-extrabold mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{heroEyebrow}</span>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-7xl font-extrabold uppercase tracking-tight leading-[0.95] text-white">
            {heroTitle}
          </h1>

          <p className="mt-6 text-base sm:text-lg md:text-xl text-neutral-200 max-w-3xl leading-relaxed">
            {heroSubtitle}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <a
              href={heroPrimaryLink}
              className="px-8 py-3.5 bg-[var(--coral)] hover:bg-[#d94a28] text-white font-extrabold uppercase text-xs md:text-sm tracking-wider rounded-sm transition-colors shadow-lg"
            >
              {heroPrimaryText}
            </a>
            <a
              href={heroSecondaryLink}
              className="px-8 py-3.5 bg-white/10 hover:bg-white/20 text-white font-extrabold uppercase text-xs md:text-sm tracking-wider rounded-sm backdrop-blur-sm border border-white/20 transition-colors"
            >
              {heroSecondaryText}
            </a>
          </div>
        </div>
      </section>

      {/* Privileges Section */}
      <section
        id="privileges"
        className="border-b border-[var(--ink)] bg-[var(--paper)] py-16 md:py-24"
      >
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-xs font-mono uppercase tracking-[0.24em] font-extrabold text-[var(--coral)]">
              {privilegesSubtitle}
            </span>
            <h2 className="mt-2 text-3xl md:text-5xl font-extrabold uppercase tracking-tight text-[var(--ink)]">
              {privilegesTitle}
            </h2>
            <p className="mt-4 text-sm md:text-base text-[var(--ink)]/80 leading-relaxed">
              {privilegesBody}
            </p>
          </div>

          {/* 2 columns until there is room for 4 readable cards (they were
              squeezed to ~150px of text per card at 1440px). */}
          <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-4 gap-6 lg:gap-8">
            {privilegeCards.map((p, idx) => {
              const Icon = p.icon;
              return (
                <div
                  key={idx}
                  className="bg-white border border-[var(--ink)] p-8 flex flex-col justify-between rounded-sm shadow-sm hover:shadow-md transition-shadow overflow-hidden"
                >
                  <div>
                    {/* Card picture (client 05/12 #3), above the icon. */}
                    {p.picture && (
                      <div className="-mx-8 -mt-8 mb-6 aspect-[16/10] overflow-hidden border-b border-[var(--ink)] bg-neutral-200">
                        <img
                          src={p.picture}
                          alt={p.title}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="w-12 h-12 rounded-sm bg-[var(--coral)]/10 border border-[var(--coral)]/30 flex items-center justify-center text-[var(--coral)] mb-6">
                      {p.customImage ? (
                        <img src={p.customImage} alt={p.title} className="w-6 h-6 object-contain" />
                      ) : (
                        <Icon className="w-6 h-6" />
                      )}
                    </div>
                    <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[var(--coral)] font-bold mb-2">
                      {p.tag}
                    </div>
                    <h3 className="text-lg md:text-xl font-bold uppercase tracking-tight text-[var(--ink)] mb-3">
                      {p.title}
                    </h3>
                    <p className="text-xs md:text-sm text-[var(--ink)]/75 leading-relaxed">
                      {p.desc}
                    </p>
                  </div>
                </div>
              );
            })}

            {/* Passport: a dedicated Club benefit, included with membership
                (client 02/12 §1.3). Full row under the benefit cards; its only
                CTA is the membership form below — there is no passport form. */}
            <article
              id={CLUB_PASSPORT_ID}
              aria-labelledby="club-passport-title"
              className="scroll-mt-16 md:col-span-2 2xl:col-span-4 bg-white border border-[var(--ink)] rounded-sm shadow-sm overflow-hidden"
            >
              {/* Banner: the passport artwork is a wide, centred graphic. */}
              <div className="relative h-52 sm:h-64 lg:h-72 2xl:h-80 border-b border-[var(--ink)] bg-neutral-200">
                {passport.image && (
                  <img
                    src={passport.image}
                    alt={
                      [bannerTitle, bannerSubtitle].filter(Boolean).join(" — ") ||
                      t(
                        "club.passportImageAlt",
                        "The Artchitectours Passport, included with Club membership",
                      )
                    }
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                )}
                {(bannerTitle || bannerSubtitle) && (
                  <div
                    data-testid="club-passport-banner-text"
                    className="absolute inset-x-0 bottom-0 p-5 md:p-8 bg-gradient-to-t from-black/70 to-transparent text-white"
                  >
                    {bannerTitle && (
                      <div className="text-2xl md:text-4xl font-extrabold uppercase tracking-[0.12em]">
                        {bannerTitle}
                      </div>
                    )}
                    {bannerSubtitle && (
                      <div className="mt-1 text-xs md:text-sm font-bold uppercase tracking-[0.16em]">
                        {bannerSubtitle}
                      </div>
                    )}
                  </div>
                )}
                {passport.badge && (
                  <span className="absolute left-4 top-4 right-4 sm:left-auto inline-flex items-center gap-2 rounded-full bg-[var(--coral)] text-[var(--ink)] border border-[var(--ink)] px-3.5 py-1.5 text-[11px] font-mono font-extrabold uppercase tracking-[0.16em] shadow-sm w-fit">
                    <BadgeCheck className="w-4 h-4 shrink-0" aria-hidden />
                    {passport.badge}
                  </span>
                )}
              </div>

              <div className="p-6 md:p-10 grid grid-cols-1 xl:grid-cols-2 gap-6 xl:gap-12">
                <div className="flex flex-col gap-5">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 shrink-0 rounded-sm bg-[var(--coral)]/10 border border-[var(--coral)]/30 flex items-center justify-center text-[var(--coral)]">
                      {passport.customImage ? (
                        <img src={passport.customImage} alt="" className="w-6 h-6 object-contain" />
                      ) : (
                        <passport.icon className="w-6 h-6" aria-hidden />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[var(--coral)] font-bold mb-1">
                        {passport.tag}
                      </div>
                      <h3
                        id="club-passport-title"
                        className="text-xl md:text-2xl font-bold uppercase tracking-tight text-[var(--ink)]"
                      >
                        {passport.title}
                      </h3>
                    </div>
                  </div>

                  <p className="text-sm md:text-base text-[var(--ink)]/85 leading-relaxed max-w-3xl">
                    {passport.desc}
                  </p>

                  <ol className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-1 gap-3">
                    {passportSteps.map((step, idx) => (
                      <li
                        key={idx}
                        className="flex gap-3 border border-[var(--ink)]/20 bg-[#faf9f6] p-3 text-xs md:text-sm leading-snug text-[var(--ink)]"
                      >
                        <span className="font-mono font-extrabold text-[var(--coral-ink)]">
                          {step.n}
                        </span>
                        <span>{step.text}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="flex flex-col gap-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2 gap-x-8 gap-y-5">
                    {[
                      { heading: passport.tripsHeading, rows: passport.trips },
                      { heading: passport.visitsHeading, rows: passport.visits },
                    ].map((table) => (
                      <div key={table.heading}>
                        <div className="text-[11px] md:text-xs tracking-[0.14em] uppercase font-bold border-b border-[var(--ink)] pb-2 mb-1">
                          {table.heading}
                        </div>
                        <ul>
                          {table.rows.map(([tier, discount]) => (
                            <li
                              key={tier}
                              className="flex items-center justify-between gap-3 py-1.5 border-b border-dashed border-[var(--ink)]/25 text-sm"
                            >
                              <span>{tier}</span>
                              <span className="font-bold text-[var(--coral-ink)] whitespace-nowrap">
                                {discount}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>

                  <p className="text-[11px] md:text-xs uppercase tracking-[0.05em] text-[var(--ink)]/70">
                    {passport.note}
                  </p>

                  <div className="flex flex-col sm:flex-row sm:items-center xl:flex-col xl:items-start 2xl:flex-row 2xl:items-center gap-3 pt-1">
                    {passport.ctaText && (
                      <a
                        href={passport.ctaLink}
                        data-cta="club-passport-join"
                        className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[var(--ink)] hover:bg-[var(--coral)] text-white text-xs md:text-sm font-extrabold uppercase tracking-wider rounded-sm transition-colors"
                      >
                        {passport.ctaText}
                        <ArrowRight className="w-4 h-4" aria-hidden />
                      </a>
                    )}
                    {passport.ctaNote && (
                      <span className="text-xs text-[var(--ink)]/70">{passport.ctaNote}</span>
                    )}
                  </div>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Membership Application Section — the only form to join (and get the Passport). */}
      <section
        id={CLUB_JOIN_ID}
        className="scroll-mt-4 border-b border-[var(--ink)] bg-[#f6f4ee] py-16 md:py-24"
      >
        <div className="max-w-4xl mx-auto px-6 md:px-12">
          <div className="bg-white border border-[var(--ink)] p-8 md:p-12 shadow-sm rounded-sm">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <span className="text-xs font-mono uppercase tracking-[0.24em] font-extrabold text-[var(--coral)]">
                {ctaSubtitle}
              </span>
              <h2 className="mt-2 text-2xl md:text-4xl font-extrabold uppercase tracking-tight text-[var(--ink)]">
                {ctaTitle}
              </h2>
              <p className="mt-3 text-xs md:text-sm text-[var(--ink)]/75 leading-relaxed">
                {ctaBody}
              </p>
              {formNotice && (
                <p className="mt-4 inline-flex items-center gap-2 border border-[var(--coral)]/40 bg-[var(--coral)]/10 px-3 py-2 text-xs md:text-sm font-bold text-[var(--ink)] text-left">
                  <Stamp className="w-4 h-4 shrink-0 text-[var(--coral-ink)]" aria-hidden />
                  {formNotice}
                </p>
              )}
            </div>

            {formSubmitted ? (
              <div className="text-center py-12 px-4 space-y-4" role="status">
                <CheckCircle2 className="w-16 h-16 text-emerald-600 mx-auto" />
                <h3 className="text-2xl font-bold uppercase text-[var(--ink)]">
                  {formSuccessTitle}
                </h3>
                <p className="text-sm text-[var(--ink)]/80 max-w-md mx-auto">
                  {renderedSuccessMessage}
                </p>
                {successPassportLine && (
                  <p
                    data-testid="club-success-passport"
                    className="text-sm text-[var(--ink)] max-w-md mx-auto inline-flex items-start gap-2 border border-[var(--coral)]/40 bg-[var(--coral)]/10 px-3 py-2 text-left"
                  >
                    <Stamp
                      className="w-4 h-4 mt-0.5 shrink-0 text-[var(--coral-ink)]"
                      aria-hidden
                    />
                    <span>{successPassportLine}</span>
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => setFormSubmitted(false)}
                  className="mt-4 px-6 py-2.5 border border-[var(--ink)] text-xs uppercase font-extrabold tracking-wider hover:bg-neutral-100 transition-colors"
                >
                  {formResetText}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[11px] font-mono font-extrabold uppercase tracking-wider text-[var(--ink)] mb-2">
                      {field("name").label} *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder={field("name").placeholder}
                      className="w-full bg-[#faf9f6] border border-[var(--ink)] px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-[var(--coral)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono font-extrabold uppercase tracking-wider text-[var(--ink)] mb-2">
                      {field("email").label} *
                    </label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder={field("email").placeholder}
                      className="w-full bg-[#faf9f6] border border-[var(--ink)] px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-[var(--coral)]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[11px] font-mono font-extrabold uppercase tracking-wider text-[var(--ink)] mb-2">
                      {field("profession").label}
                    </label>
                    <select
                      value={formData.profession}
                      onChange={(e) => setFormData({ ...formData, profession: e.target.value })}
                      className="w-full bg-[#faf9f6] border border-[var(--ink)] px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-[var(--coral)]"
                    >
                      {professions.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono font-extrabold uppercase tracking-wider text-[var(--ink)] mb-2">
                      {field("city").label}
                    </label>
                    <input
                      type="text"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      maxLength={150}
                      placeholder={field("city").placeholder}
                      className="w-full bg-[#faf9f6] border border-[var(--ink)] px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-[var(--coral)]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-extrabold uppercase tracking-wider text-[var(--ink)] mb-2">
                    {field("interests").label}
                  </label>
                  <textarea
                    rows={3}
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    maxLength={500}
                    placeholder={field("interests").placeholder}
                    className="w-full bg-[#faf9f6] border border-[var(--ink)] px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-[var(--coral)]"
                  />
                </div>

                {/* GDPR: explicit consent, as on the contact form (stored as privacy_consent). */}
                <label className="flex items-start gap-2.5 text-xs font-bold tracking-[0.06em] uppercase leading-snug text-[var(--ink)]">
                  <input
                    type="checkbox"
                    name="privacyConsent"
                    required
                    disabled={submitting}
                    className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--coral)]"
                  />
                  <span>
                    {privacyText} *{" "}
                    {privacyLinkText && (
                      <a
                        href={privacyLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline normal-case tracking-normal"
                      >
                        ({privacyLinkText})
                      </a>
                    )}
                  </span>
                </label>

                {submitError && (
                  <div
                    role="alert"
                    data-testid={
                      submitError === "already_registered"
                        ? "club-already-registered"
                        : "club-submit-error"
                    }
                    className={
                      "flex items-start gap-2 border px-4 py-3 text-sm " +
                      (submitError === "already_registered"
                        ? "border-[var(--ink)] bg-[var(--paleblue)]/40 text-[var(--ink)]"
                        : "border-red-600 text-red-700 bg-red-50")
                    }
                  >
                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden />
                    <span>
                      {submitError === "already_registered"
                        ? cmsText(messagesSec, "subtitle")
                        : cmsText(messagesSec, "title")}
                    </span>
                  </div>
                )}

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-4 bg-[var(--ink)] hover:bg-[var(--coral)] text-white text-xs md:text-sm font-extrabold uppercase tracking-wider rounded-sm transition-colors flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                  >
                    <span>
                      {submitting ? t("fm.club.submitting", "Submitting...") : formSubmitText}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </PageFrame>
  );
}
