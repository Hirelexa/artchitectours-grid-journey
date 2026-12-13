import passportCover from "@/assets/contact-passport.jpg";
import { t, tf } from "@/lib/i18n";
import { LEGAL_NOTE_URL } from "@/lib/site";
import { CLUB_JOIN_ID, DEFAULT_PASSPORT_TRIPS, DEFAULT_PASSPORT_VISITS } from "@/lib/clubPassport";
import type { SeedItem, SeedPage } from "./types";

/** "From 2 trips" / "5% off" in the site language. */
function tier([label, discount]: [string, string]): SeedItem {
  const m = label.match(/^From (\S+) (trips|visits)$/);
  const d = discount.match(/^(\d+)% off$/);
  return {
    title: m
      ? tf(m[2] === "trips" ? "fm.club.fromTrips" : "fm.club.fromVisits", { n: m[1] })
      : label,
    body: d
      ? tf("fm.club.percentOff", { p: d[1] })
      : discount === "Free tour"
        ? t("fm.club.freeTour", "Free tour")
        : discount,
  };
}

/**
 * Admin → Content → Architecture Trips CLUB Page — built-in content (see
 * ./types). QA 12/12 batch 2 #2 / #3: the Passport block and the membership
 * form are fully editable; the Passport discount tables moved here from the
 * Contact page.
 */
export function clubDefaults(): SeedPage {
  return {
    hero: {
      title: "Architecture Trips CLUB",
      subtitle: t(
        "fm.club.heroSubtitle",
        "An exclusive private collective connecting architects, urbanists, and discerning cultural travellers with access to private masterpieces worldwide.",
      ),
      body: t("fm.club.heroEyebrow", "Private Members Collective"),
      imageUrl:
        "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1920&q=80",
    },
    hero_cta: {
      title: t("fm.club.heroPrimary", "Apply for Membership"),
      subtitle: `#${CLUB_JOIN_ID}`,
      body: t("fm.club.heroSecondary", "Member Privileges"),
      imageUrl: "#privileges",
    },
    privileges: {
      subtitle: t("fm.club.privilegesSubtitle", "Privileges & Benefits"),
      title: t("fm.club.privilegesTitle", "Why Join the Club"),
      body: t(
        "fm.club.privilegesBody",
        "Designed for architects, designers, collectors, and travellers who view cities not as tourist itineraries, but as living masterworks of human genius.",
      ),
      items: [
        {
          subtitle: "01",
          title: t("fm.club.priv1Title", "Private Curated Access"),
          body: t(
            "fm.club.priv1Desc",
            "Step beyond public facades into private modernist residences, master archives, and working architecture studios normally closed to the public.",
          ),
          imageUrl: "Building2",
        },
        {
          subtitle: "02",
          title: t("fm.club.priv2Title", "Architect-Led Salons"),
          body: t(
            "fm.club.priv2Desc",
            "Intimate dinners, keynote conversations, and private vernissages hosted by leading architects, historians, and urbanists in each host city.",
          ),
          imageUrl: "Users",
        },
        {
          subtitle: "03",
          title: t("fm.club.priv3Title", "Priority Booking & Bespoke Advisory"),
          body: t(
            "fm.club.priv3Desc",
            "Guaranteed access and first-call status on strictly limited departures (max 12-16 participants), plus tailored travel advisory for your private trips.",
          ),
          imageUrl: "Compass",
        },
        {
          subtitle: "04",
          title: t("fm.club.priv4Title", "Biennales & architecture events"),
          body: t(
            "fm.club.priv4Desc",
            "Trips built around the major architecture biennials and events — such as the Oslo Architecture Triennale, the Venice Biennale and Milan Design Week — with architect-led visits of the exhibitions and the city.",
          ),
          imageUrl: "CalendarDays",
        },
      ],
    },
    // ── Passport (#3) ──────────────────────────────────────────────────────
    passport_banner: {
      // The title "Passport Artchitectours" is part of the picture: the text
      // overlay stays empty unless the admin uses a plain photo.
      imageUrl: passportCover,
      title: "",
      subtitle: "",
      body: t("club.passportIncluded", "Included with Club membership"),
    },
    passport_benefit: {
      subtitle: "05",
      title: t("club.passportTitle"),
      body: t("club.passportText"),
      imageUrl: "Stamp",
    },
    passport_steps: {
      items: [
        t("club.passportStep1", "Join the Club: your Passport is issued with your membership."),
        t("club.passportStep2", "Travel with us: every trip or guided tour adds a stamp."),
        t(
          "club.passportStep3",
          "Collect stamps to unlock bigger discounts on your next trips and tours.",
        ),
      ].map((text, i) => ({ subtitle: String(i + 1), title: text })),
    },
    passport_trips: {
      title: t("passport.trips"),
      items: DEFAULT_PASSPORT_TRIPS.map(tier),
    },
    passport_visits: {
      title: t("passport.visits"),
      items: DEFAULT_PASSPORT_VISITS.map(tier),
    },
    passport_footer: {
      title: t("passport.note"),
      subtitle: t("club.passportCta", "Join the Club to get your Passport"),
      imageUrl: `#${CLUB_JOIN_ID}`,
      body: t(
        "club.passportNoSeparate",
        "No separate registration: the Passport comes with your Club membership.",
      ),
    },
    // ── Membership application (#2) ────────────────────────────────────────
    membership_cta: {
      subtitle: t("fm.club.ctaSubtitle", "Membership by Application"),
      title: t("fm.club.ctaTitle", "Request Club Membership"),
      body: t(
        "fm.club.ctaBody",
        "Membership in the Architecture Trips CLUB is curated to ensure intimate, high-calibre departures and genuine peer camaraderie. Applications are reviewed within 48 hours.",
      ),
    },
    membership_notice: {
      title: t(
        "club.formPassportNote",
        "Membership includes your Artchitectours Passport — no separate registration needed.",
      ),
    },
    // One item per form field; link_url = the field (same in every language).
    membership_fields: {
      items: [
        {
          linkUrl: "name",
          title: t("fm.club.fullName", "Full Name"),
          subtitle: t("fm.club.fullNamePlaceholder", "e.g. Maya Lin"),
        },
        {
          linkUrl: "email",
          title: t("fm.club.emailAddress", "Email Address"),
          subtitle: t("fm.club.emailPlaceholder", "e.g. maya@example.com"),
        },
        { linkUrl: "profession", title: t("fm.club.profession", "Affiliation / Profession") },
        {
          linkUrl: "city",
          title: t("fm.club.city", "City & Country of Residence"),
          subtitle: t("fm.club.cityPlaceholder", "e.g. New York, USA"),
        },
        {
          linkUrl: "interests",
          title: t(
            "fm.club.interests",
            "Destinations or Architects of Special Interest (Optional)",
          ),
          subtitle: t(
            "fm.club.interestsPlaceholder",
            "Tell us about the journeys, styles, or specific architects you are most eager to explore...",
          ),
        },
      ],
    },
    // Affiliation / Profession options; link_url = the value stored with the
    // application (same in every language).
    membership_professions: {
      items: [
        ["architect", t("fm.club.profArchitect", "Practicing Architect")],
        ["interior_designer", t("fm.club.profInterior", "Interior / Landscape Designer")],
        ["professor_academic", t("fm.club.profAcademic", "Academic / Architectural Historian")],
        ["student", t("fm.club.profStudent", "Architecture Student")],
        ["aficionado", t("fm.club.profAficionado", "Architecture Enthusiast / Collector")],
        ["other", t("fm.club.profOther", "Other Creative Professional")],
      ].map(([value, label]) => ({ linkUrl: value, title: label })),
    },
    membership_privacy: {
      title: t("contact.consent"),
      subtitle: t("privacy.policy"),
      // Same in every language.
      imageUrl: LEGAL_NOTE_URL,
    },
    membership_form: {
      title: t("fm.club.submit", "Submit Membership Application"),
      subtitle: t("fm.club.successTitle", "Application Received"),
      body: t(
        "fm.club.successMessage",
        "Thank you, {name}. Our membership admissions director will review your details and reach out to you at {email} with your personal invitation.",
      ),
      imageUrl: t("fm.club.reset", "Submit Another Inquiry"),
    },
    membership_messages: {
      title: t(
        "club.submitError",
        "We couldn't send your application. Please try again in a moment or write to info [at] artchitectours [dot] com.",
      ),
      subtitle: t(
        "club.alreadyRegistered",
        "This email address is already registered for the Architecture Trips Club, and your Artchitectours Passport comes with that membership. To have it sent again, write to info [at] artchitectours [dot] com.",
      ),
      body: t(
        "club.successPassport",
        "Your Artchitectours Passport is included with your membership: we will send it to you by email with your welcome to the Club, and every trip or tour you book with us adds a stamp.",
      ),
    },
  };
}
