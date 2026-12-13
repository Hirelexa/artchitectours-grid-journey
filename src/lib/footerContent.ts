import { getCmsSection, type CmsPage } from "@/lib/api";
import { cmsText, cmsWithDefaults } from "@/lib/cmsContent";
import { footerDefaults } from "@/lib/cmsDefaults/footer";

export type FooterPhone = { label: string; number: string; href: string; whatsapp: boolean };
export type FooterSocial = { platform: string; name: string; href: string };
/** user / domain labels / tld — never the joined address (anti-spam, 02/12 §1.5). */
export type EmailParts = { user: string; domain: string[]; tld: string };

export type FooterContent = {
  callCenter: { title: string; hours: string; phones: FooterPhone[] };
  contact: { title: string; email: EmailParts | null; formText: string; formUrl: string };
  social: { label: string; links: FooterSocial[] };
  legal: { copyright: string; licenceLabel: string; legalText: string; legalUrl: string };
  bar: { moreInfo: string; lessInfo: string; legalText: string; legalUrl: string };
};

export function emailParts(value: string): EmailParts | null {
  const m = value.trim().match(/^([^\s@]+)@([^\s@]+)\.([a-z]{2,})$/i);
  if (!m) return null;
  return { user: m[1], domain: m[2].split("."), tld: m[3] };
}

function phoneHref(number: string, whatsapp: boolean): string {
  const digits = number.replace(/[^\d+]/g, "");
  return whatsapp ? `https://wa.me/${digits.replace(/^\+/, "")}` : `tel:${digits}`;
}

/**
 * The footer's content from Admin → Content → Global Footer (QA 12/12 batch
 * 2 #6), built on the server by the root loader. Social item image_url =
 * platform, "platform|hidden" = not shown.
 */
export function footerContent(page: CmsPage | null | undefined): FooterContent {
  const cms = cmsWithDefaults(page, "global-footer", footerDefaults());
  const sec = (key: string) => getCmsSection(cms, key);
  const copyright = sec("copyright");
  const callCenter = sec("call_center");
  const contact = sec("contact");
  const social = sec("social");
  const bar = sec("bottom_bar");
  return {
    callCenter: {
      title: cmsText(callCenter, "title"),
      hours: cmsText(callCenter, "body"),
      phones: (callCenter?.items ?? [])
        .map((i) => {
          const number = (i.linkUrl || "").trim();
          const whatsapp = (i.imageUrl || "").trim().toLowerCase() === "whatsapp";
          return {
            label: (i.title || "").trim(),
            number,
            href: phoneHref(number, whatsapp),
            whatsapp,
          };
        })
        .filter((p) => p.number),
    },
    contact: {
      title: cmsText(contact, "title"),
      email: emailParts(cmsText(contact, "subtitle")),
      formText: cmsText(contact, "body"),
      formUrl: cmsText(contact, "imageUrl").trim(),
    },
    social: {
      label: cmsText(social, "title"),
      links: (social?.items ?? [])
        .map((i) => {
          const [platform, flag] = (i.imageUrl || "").toLowerCase().split("|");
          return {
            platform: platform.trim(),
            name: (i.title || "").trim() || platform.trim(),
            href: (i.linkUrl || "").trim(),
            hidden: flag?.trim() === "hidden",
          };
        })
        .filter((l) => l.href && !l.hidden)
        .map(({ platform, name, href }) => ({ platform, name, href })),
    },
    legal: {
      copyright: cmsText(copyright, "title"),
      licenceLabel: cmsText(copyright, "subtitle"),
      legalText: cmsText(copyright, "body"),
      legalUrl: cmsText(copyright, "imageUrl").trim(),
    },
    bar: {
      moreInfo: cmsText(bar, "title"),
      lessInfo: cmsText(bar, "subtitle"),
      legalText: cmsText(bar, "body"),
      legalUrl: cmsText(bar, "imageUrl").trim(),
    },
  };
}

/** "{year}" → the current year; nothing else in the saved text changes. */
export function copyrightText(text: string, year: number = new Date().getFullYear()): string {
  return text.replace(/\{year\}/gi, String(year));
}
