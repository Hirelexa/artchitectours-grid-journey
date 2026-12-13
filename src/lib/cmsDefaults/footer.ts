import { t } from "@/lib/i18n";
import { LEGAL_NOTE_URL } from "@/lib/site";
import { localizeCountry } from "@/lib/localize";
import type { SeedPage } from "./types";

// Never one literal string in the bundle (anti-spam, client feedback 02/12 §1.5).
const COMPANY_EMAIL = ["info", "artchitectours.com"].join(String.fromCharCode(64));

/**
 * Admin → Content → Global Footer — built-in content (see ./types).
 * QA 12/12 batch 2 #6: the whole footer is editable. Language-independent
 * values are stored once: phone numbers in the item's link_url, the WhatsApp
 * flag / social platform in its image_url, URLs in image_url.
 */
export function footerDefaults(): SeedPage {
  return {
    // Copyright line: {year} = the current year. subtitle = licence badge text
    // (the number itself is the global setting, Admin → Site settings).
    copyright: {
      title: t("pg.footer.copyright", "© Artchitectours, All rights reserved"),
      subtitle: t("footer.licensed"),
      body: t("footer.legal"),
      imageUrl: LEGAL_NOTE_URL,
    },
    call_center: {
      title: t("footer.callCenter"),
      body: t("footer.hours"),
      items: [
        { title: t("pg.footer.phoneSpain", "Spain / Intl"), linkUrl: "+34 935 196 690" },
        { title: t("pg.footer.phoneBarcelona", "Barcelona Direct"), linkUrl: "+34 934 141 572" },
        { title: "WhatsApp", linkUrl: "+34 602 25 30 53", imageUrl: "whatsapp" },
        { title: localizeCountry("France"), linkUrl: "+33 184 886 993" },
        {
          title: localizeCountry("United States"),
          linkUrl: "+1 646 741 2375",
        },
        {
          title: localizeCountry("United Kingdom"),
          linkUrl: "+44 203 318 2153",
        },
        { title: localizeCountry("Mexico"), linkUrl: "+52 554 161 4970" },
        { title: localizeCountry("Brazil"), linkUrl: "+55 113 958 8474" },
      ],
    },
    contact: {
      title: t("footer.contact"),
      subtitle: COMPANY_EMAIL,
      body: t("footer.contactForm", "Contact form"),
      imageUrl: "/contact",
    },
    social: {
      title: t("footer.follow"),
      items: [
        {
          title: "LinkedIn",
          linkUrl: "https://linkedin.com/company/artchitectours",
          imageUrl: "linkedin",
        },
        {
          title: "Instagram",
          linkUrl: "https://instagram.com/artchitectours",
          imageUrl: "instagram",
        },
        { title: "Facebook", linkUrl: "https://facebook.com/artchitectours", imageUrl: "facebook" },
        { title: "YouTube", linkUrl: "https://youtube.com/@artchitectours", imageUrl: "youtube" },
      ],
    },
    // Fixed bar: "More info" / "Less info" button and the legal note link.
    bottom_bar: {
      title: t("footer.moreInfo"),
      subtitle: t("footer.lessInfo"),
      body: t("footer.legalShort"),
      imageUrl: LEGAL_NOTE_URL,
    },
  };
}
