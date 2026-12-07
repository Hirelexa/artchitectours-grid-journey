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
import passportCover from "@/assets/contact-passport.jpg";
import { PageFrame } from "@/components/site/PageFrame";
import { buildHead } from "@/lib/seo";
import { fetchCmsPage, getCmsSection, createInquiry, fixImageUrl } from "@/lib/api";
import { siteIcon, isIconImage } from "@/lib/siteIcons";
import { t, tf, getSiteLang, siteLanguageName } from "@/lib/i18n";
import { LEGAL_NOTE_URL } from "@/lib/site";
import { track } from "@/lib/analytics";
import {
  CLUB_JOIN_ID,
  CLUB_PASSPORT_ID,
  DEFAULT_PASSPORT_TRIPS,
  DEFAULT_PASSPORT_VISITS,
  classifyClubSubmitError,
  looksEnglish,
  passportSafeHref,
  stampWording,
  type ClubSubmitError,
} from "@/lib/clubPassport";

export const Route = createFileRoute("/club")({
  loader: async () => {
    // The Passport is a Club benefit (client 02/12 §1.3). Its discount tiers,
    // note and picture are still edited in Admin → Content → Contact Page →
    // Passport sections, so they are read from there.
    const [cmsPage, contactCms] = await Promise.all([
      fetchCmsPage("club").catch(() => null),
      fetchCmsPage("contact").catch(() => null),
    ]);
    // Only the Passport sections: the loader data is serialised into the page,
    // and the other Contact sections carry the plain email address (client
    // 02/12 §1.5 wants it anti-robot formatted).
    const PASSPORT_KEYS = new Set(["passport", "passport_trips", "passport_visits"]);
    const contactPage = contactCms
      ? { ...contactCms, sections: contactCms.sections.filter((s) => PASSPORT_KEYS.has(s.sectionKey)) }
      : null;
    return { cmsPage, contactPage };
  },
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

/** Privilege cards shown when Admin → Content → Club → Privileges is empty (site language). */
const defaultPrivileges = () => [
  {
    tag: "01",
    title: t("fm.club.priv1Title", "Private Curated Access"),
    desc: t(
      "fm.club.priv1Desc",
      "Step beyond public facades into private modernist residences, master archives, and working architecture studios normally closed to the public.",
    ),
    icon: Building2,
    customImage: null,
  },
  {
    tag: "02",
    title: t("fm.club.priv2Title", "Architect-Led Salons"),
    desc: t(
      "fm.club.priv2Desc",
      "Intimate dinners, keynote conversations, and private vernissages hosted by leading architects, historians, and urbanists in each host city.",
    ),
    icon: Users,
    customImage: null,
  },
  {
    tag: "03",
    title: t("fm.club.priv3Title", "Priority Booking & Bespoke Advisory"),
    desc: t(
      "fm.club.priv3Desc",
      "Guaranteed access and first-call status on strictly limited departures (max 12-16 participants), plus tailored travel advisory for your private trips.",
    ),
    icon: Compass,
    customImage: null,
  },
  {
    tag: "04",
    // Client 27/10 #3: no accreditation / exclusive-access promise (proposed text).
    title: t("fm.club.priv4Title", "Biennales & architecture events"),
    desc: t(
      "fm.club.priv4Desc",
      "Trips built around the major architecture biennials and events — such as the Oslo Architecture Triennale, the Venice Biennale and Milan Design Week — with architect-led visits of the exhibitions and the city.",
    ),
    icon: CalendarDays,
    customImage: null,
  },
];

/** The default Passport tiers ("From 2 trips" / "5% off"…) in the site language. */
function localTier([tier, discount]: [string, string]): [string, string] {
  const m = tier.match(/^From (\S+) (trips|visits)$/);
  const d = discount.match(/^(\d+)% off$/);
  return [
    m ? tf(m[2] === "trips" ? "fm.club.fromTrips" : "fm.club.fromVisits", { n: m[1] }) : tier,
    d
      ? tf("fm.club.percentOff", { p: d[1] })
      : discount === "Free tour"
        ? t("fm.club.freeTour", "Free tour")
        : discount,
  ];
}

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
  const cmsPage = loaderData.cmsPage ?? undefined;
  const contactPage = loaderData.contactPage ?? undefined;
  const hero = getCmsSection(cmsPage, "hero");
  const heroCta = getCmsSection(cmsPage, "hero_cta");
  const privilegesSec = getCmsSection(cmsPage, "privileges");
  const passportSec = getCmsSection(cmsPage, "passport_benefit");
  const ctaSec = getCmsSection(cmsPage, "membership_cta");
  const formSec = getCmsSection(cmsPage, "membership_form");

  const [formSubmitted, setFormSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<ClubSubmitError | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    profession: "architect",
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

  const heroTitle = hero?.title?.trim() || "Architecture Trips CLUB";
  const heroSubtitle =
    hero?.subtitle?.trim() ||
    hero?.body?.trim() ||
    t(
      "fm.club.heroSubtitle",
      "An exclusive private collective connecting architects, urbanists, and discerning cultural travellers with access to private masterpieces worldwide.",
    );
  const heroEyebrow =
    (hero?.body && hero?.subtitle ? hero.body.trim() : null) ||
    t("fm.club.heroEyebrow", "Private Members Collective");
  const heroImage =
    hero?.imageUrl?.trim() ||
    "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1920&q=80";

  const heroPrimaryText =
    heroCta?.title?.trim() || t("fm.club.heroPrimary", "Apply for Membership");
  // CMS links never lead to a separate passport page: those go to the form below.
  const joinAnchor = `#${CLUB_JOIN_ID}`;
  const heroPrimaryLink = passportSafeHref(heroCta?.subtitle?.trim() || joinAnchor, joinAnchor);
  const heroSecondaryText =
    heroCta?.body?.trim() || t("fm.club.heroSecondary", "Member Privileges");
  const heroSecondaryLink = passportSafeHref(
    heroCta?.imageUrl?.trim() || "#privileges",
    joinAnchor,
  );

  const privilegesSubtitle =
    privilegesSec?.subtitle?.trim() || t("fm.club.privilegesSubtitle", "Privileges & Benefits");
  const privilegesTitle =
    privilegesSec?.title?.trim() || t("fm.club.privilegesTitle", "Why Join the Club");
  const privilegesBody =
    privilegesSec?.body?.trim() ||
    t(
      "fm.club.privilegesBody",
      "Designed for architects, designers, collectors, and travellers who view cities not as tourist itineraries, but as living masterworks of human genius.",
    );

  const privilegeCards =
    privilegesSec?.items && privilegesSec.items.length > 0
      ? privilegesSec.items.map((item, idx) => ({
          tag: item.subtitle?.trim() || `0${idx + 1}`,
          title: item.title?.trim() || tf("fm.club.privilegeN", { n: `0${idx + 1}` }),
          desc: item.body?.trim() || "",
          icon: resolvePrivilegeIcon(item.imageUrl, idx),
          customImage: isIconImage(item.imageUrl) ? item.imageUrl : null,
          picture: privilegePicture(item.linkUrl),
        }))
      : defaultPrivileges().map((p) => ({ ...p, picture: null as string | null }));

  // Client 02/12 §1.3: the Passport is a dedicated Club benefit, included with
  // membership — no separate passport registration. Its CTA goes to the
  // membership form (#join). Text: Admin → Content → Club → Passport benefit;
  // tiers, note and picture: Admin → Content → Contact Page → Passport sections.
  const contactPassportSec = getCmsSection(contactPage, "passport");
  const passportTripsSec = getCmsSection(contactPage, "passport_trips");
  const passportVisitsSec = getCmsSection(contactPage, "passport_visits");
  const tiers = (items: { title?: string | null; body?: string | null }[] | undefined) =>
    (items ?? [])
      .map((i) => [i.title?.trim() || "", i.body?.trim() || ""] as [string, string])
      .filter(([tier, discount]) => tier && discount);
  const passportTrips = tiers(passportTripsSec?.items);
  const passportVisits = tiers(passportVisitsSec?.items);
  const passportBody = passportSec?.body?.trim();
  const passport = {
    tag: passportSec?.subtitle?.trim() || `0${privilegeCards.length + 1}`,
    title: passportSec?.title?.trim() || t("club.passportTitle"),
    // Never English text on the Spanish/French sites (some CMS texts were saved in English).
    desc: stampWording(
      passportBody && !(getSiteLang() !== "en" && looksEnglish(passportBody))
        ? passportBody
        : t("club.passportText"),
    ),
    icon: siteIcon(passportSec?.imageUrl) ?? Stamp,
    customImage: isIconImage(passportSec?.imageUrl) ? passportSec?.imageUrl : null,
    image: contactPassportSec?.imageUrl?.trim() || passportCover,
    trips: passportTrips.length ? passportTrips : DEFAULT_PASSPORT_TRIPS.map(localTier),
    tripsHeading: passportTripsSec?.title?.trim() || t("passport.trips"),
    visits: passportVisits.length ? passportVisits : DEFAULT_PASSPORT_VISITS.map(localTier),
    visitsHeading: passportVisitsSec?.title?.trim() || t("passport.visits"),
    note: stampWording(passportVisitsSec?.body?.trim() || t("passport.note")),
  };
  const passportSteps = [
    t("club.passportStep1", "Join the Club: your Passport is issued with your membership."),
    t("club.passportStep2", "Travel with us: every trip or guided tour adds a stamp."),
    t(
      "club.passportStep3",
      "Collect stamps to unlock bigger discounts on your next trips and tours.",
    ),
  ];

  const ctaSubtitle =
    ctaSec?.subtitle?.trim() || t("fm.club.ctaSubtitle", "Membership by Application");
  const ctaTitle = ctaSec?.title?.trim() || t("fm.club.ctaTitle", "Request Club Membership");
  const ctaBody =
    ctaSec?.body?.trim() ||
    t(
      "fm.club.ctaBody",
      "Membership in the Architecture Trips CLUB is curated to ensure intimate, high-calibre departures and genuine peer camaraderie. Applications are reviewed within 48 hours.",
    );

  const formSubmitText =
    formSec?.title?.trim() || t("fm.club.submit", "Submit Membership Application");
  const formSuccessTitle =
    formSec?.subtitle?.trim() || t("fm.club.successTitle", "Application Received");
  const rawSuccessMessage =
    formSec?.body?.trim() ||
    t(
      "fm.club.successMessage",
      "Thank you, {name}. Our membership admissions director will review your details and reach out to you at {email} with your personal invitation.",
    );
  const renderedSuccessMessage = rawSuccessMessage
    .replace("{name}", formData.name || "")
    .replace("{email}", formData.email || "");
  // After joining, the Passport is communicated as part of the membership
  // (unless the admin's confirmation text already talks about it).
  const successPassportLine = /passport|pasaporte|passeport/i.test(renderedSuccessMessage)
    ? null
    : t(
        "club.successPassport",
        "Your Artchitectours Passport is included with your membership: we will send it to you by email with your welcome to the Club, and every trip or tour you book with us adds a stamp.",
      );
  const formResetText = formSec?.imageUrl?.trim() || t("fm.club.reset", "Submit Another Inquiry");

  return (
    <PageFrame>
      {/* Hero Section */}
      <section className="relative border-b border-[var(--ink)] bg-neutral-900 text-white overflow-hidden min-h-[520px] md:min-h-[620px] flex items-center">
        <img
          src={heroImage}
          alt={heroTitle}
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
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
                <img
                  src={passport.image}
                  alt={t(
                    "club.passportImageAlt",
                    "The Artchitectours Passport, included with Club membership",
                  )}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <span className="absolute left-4 top-4 right-4 sm:left-auto inline-flex items-center gap-2 rounded-full bg-[var(--coral)] text-[var(--ink)] border border-[var(--ink)] px-3.5 py-1.5 text-[11px] font-mono font-extrabold uppercase tracking-[0.16em] shadow-sm w-fit">
                  <BadgeCheck className="w-4 h-4 shrink-0" aria-hidden />
                  {t("club.passportIncluded", "Included with Club membership")}
                </span>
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
                          {idx + 1}
                        </span>
                        <span>{step}</span>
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
                    <a
                      href={`#${CLUB_JOIN_ID}`}
                      data-cta="club-passport-join"
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[var(--ink)] hover:bg-[var(--coral)] text-white text-xs md:text-sm font-extrabold uppercase tracking-wider rounded-sm transition-colors"
                    >
                      {t("club.passportCta", "Join the Club to get your Passport")}
                      <ArrowRight className="w-4 h-4" aria-hidden />
                    </a>
                    <span className="text-xs text-[var(--ink)]/70">
                      {t(
                        "club.passportNoSeparate",
                        "No separate registration: the Passport comes with your Club membership.",
                      )}
                    </span>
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
              <p className="mt-4 inline-flex items-center gap-2 border border-[var(--coral)]/40 bg-[var(--coral)]/10 px-3 py-2 text-xs md:text-sm font-bold text-[var(--ink)] text-left">
                <Stamp className="w-4 h-4 shrink-0 text-[var(--coral-ink)]" aria-hidden />
                {t(
                  "club.formPassportNote",
                  "Membership includes your Artchitectours Passport — no separate registration needed.",
                )}
              </p>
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
                      {t("fm.club.fullName", "Full Name")} *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder={t("fm.club.fullNamePlaceholder", "e.g. Maya Lin")}
                      className="w-full bg-[#faf9f6] border border-[var(--ink)] px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-[var(--coral)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono font-extrabold uppercase tracking-wider text-[var(--ink)] mb-2">
                      {t("fm.club.emailAddress", "Email Address")} *
                    </label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder={t("fm.club.emailPlaceholder", "e.g. maya@example.com")}
                      className="w-full bg-[#faf9f6] border border-[var(--ink)] px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-[var(--coral)]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[11px] font-mono font-extrabold uppercase tracking-wider text-[var(--ink)] mb-2">
                      {t("fm.club.profession", "Affiliation / Profession")}
                    </label>
                    <select
                      value={formData.profession}
                      onChange={(e) => setFormData({ ...formData, profession: e.target.value })}
                      className="w-full bg-[#faf9f6] border border-[var(--ink)] px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-[var(--coral)]"
                    >
                      <option value="architect">
                        {t("fm.club.profArchitect", "Practicing Architect")}
                      </option>
                      <option value="interior_designer">
                        {t("fm.club.profInterior", "Interior / Landscape Designer")}
                      </option>
                      <option value="professor_academic">
                        {t("fm.club.profAcademic", "Academic / Architectural Historian")}
                      </option>
                      <option value="student">
                        {t("fm.club.profStudent", "Architecture Student")}
                      </option>
                      <option value="aficionado">
                        {t("fm.club.profAficionado", "Architecture Enthusiast / Collector")}
                      </option>
                      <option value="other">
                        {t("fm.club.profOther", "Other Creative Professional")}
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono font-extrabold uppercase tracking-wider text-[var(--ink)] mb-2">
                      {t("fm.club.city", "City & Country of Residence")}
                    </label>
                    <input
                      type="text"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      maxLength={150}
                      placeholder={t("fm.club.cityPlaceholder", "e.g. New York, USA")}
                      className="w-full bg-[#faf9f6] border border-[var(--ink)] px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-[var(--coral)]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-extrabold uppercase tracking-wider text-[var(--ink)] mb-2">
                    {t(
                      "fm.club.interests",
                      "Destinations or Architects of Special Interest (Optional)",
                    )}
                  </label>
                  <textarea
                    rows={3}
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    maxLength={500}
                    placeholder={t(
                      "fm.club.interestsPlaceholder",
                      "Tell us about the journeys, styles, or specific architects you are most eager to explore...",
                    )}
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
                        ? t(
                            "club.alreadyRegistered",
                            "This email address is already registered for the Architecture Trips Club, and your Artchitectours Passport comes with that membership. To have it sent again, write to info [at] artchitectours [dot] com.",
                          )
                        : t(
                            "club.submitError",
                            "We couldn't send your application. Please try again in a moment or write to info [at] artchitectours [dot] com.",
                          )}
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
