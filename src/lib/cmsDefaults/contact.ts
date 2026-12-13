import contactHero from "@/assets/trip-copenhagen.jpg";
import { t } from "@/lib/i18n";
import type { SeedPage } from "./types";

/**
 * Admin → Content → Contact Page — built-in content (see ./types). QA 12/12
 * batch 2 #5: the newsletter promotion (left column) is editable; #4: the
 * Worldwide and Passport sections left this page (the Passport is edited on
 * the Club page).
 */
export function contactDefaults(): SeedPage {
  return {
    hero: {
      title: t("fm.contact.heroTitle", "Say hello.\nStart planning."),
      imageUrl: contactHero,
    },
    info: {
      title: t("fm.contact.formHeading", "Tell us about your trip"),
      body: t(
        "fm.contact.formIntro",
        "Do you want to receive information about one of our services or destinations? Contact us!",
      ),
      subtitle: [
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
      ].join("\n"),
    },
    social: {
      items: [
        { title: "Facebook", linkUrl: "https://www.facebook.com/artchitectourstravel" },
        {
          title: "Google Reviews",
          linkUrl: "https://www.google.com/maps/search/?api=1&query=Artchitectours",
        },
        { title: "Instagram", linkUrl: "https://www.instagram.com/artchitectours/" },
        { title: "Youtube", linkUrl: "https://www.youtube.com/user/artchitectoursEsp" },
        { title: "Email", linkUrl: "mailto:info@artchitectours.com" },
      ],
    },
    // Newsletter band: title = "• Newsletter subscription" heading.
    newsletter: {
      title: t("fm.opt.newsletterSub", "Newsletter Subscription"),
    },
    newsletter_promo: {
      subtitle: t("fm.contact.keepUpdated", "Keep Updated"),
      title: t("fm.contact.promoEyebrow", "Special Promotion"),
      body: t(
        "fm.contact.promoHeading",
        "Stay up to date with upcoming architecture trip departures and special promotions!",
      ),
    },
    newsletter_reward: {
      subtitle: t("fm.contact.rewardEyebrow", "Exclusive Reward"),
      title: t(
        "fm.contact.rewardHeading",
        "Get a $/€100 discount on your next architectural trip!",
      ),
    },
    newsletter_steps: {
      title: t("fm.contact.howTo", "How to participate:"),
      items: [
        t("fm.contact.step1", "Follow us on Instagram and/or Facebook"),
        t("fm.contact.step2", "Comment on any of our posts"),
        t("fm.contact.step3", "Tag your friends on Instagram and/or Facebook"),
        t("fm.contact.step4", "Share our post or story with your friends"),
        t("fm.contact.step5", "Subscribe via our registration form"),
        t("fm.contact.step6", "Travel with us, enjoy your discount, and don’t forget your smile"),
      ].map((title) => ({ title })),
    },
    newsletter_terms: {
      title: t("fm.contact.terms", "Terms & Conditions"),
      items: [
        t(
          "fm.contact.termsNoCombine",
          "*This promotion cannot be combined with any other offers from Artchitectours or its affiliates.",
        ),
        t(
          "fm.contact.termsValid",
          "**Your subscription must remain valid until the end of your trip.",
        ),
      ].map((title) => ({ title })),
    },
  };
}
