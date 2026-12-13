import type { CmsPage, CmsSection, CmsSectionItem } from "@/lib/api";
import type { SeedPage, SeedSection } from "@/lib/cmsDefaults/types";

/**
 * The CMS is the single source of truth (QA 12/12, batch 2): a page shows what
 * Admin → Content saved, blank values included ("" = hidden). The built-in
 * content (lib/cmsDefaults/*) is used only for
 *  - a section that does not exist in the CMS yet,
 *  - a field never saved (null — the backend seed fills these on deploy),
 *  - the whole page when the CMS cannot be reached.
 * It never replaces a saved value. Items: a section that exists keeps exactly
 * its saved rows (none = none); with as many rows as the built-in list, a row
 * field never saved (null) takes the built-in value at the same position.
 */
export function cmsWithDefaults(
  page: CmsPage | null | undefined,
  slug: string,
  defaults: SeedPage,
): CmsPage {
  const saved = page?.sections ?? [];
  const present = new Set(saved.map((s) => s.sectionKey));
  const sections: CmsSection[] = saved.map((s) => {
    const d = defaults[s.sectionKey];
    if (!d) return s;
    const dItems = d.items ?? [];
    // Same number of rows as the built-in list: a row field never saved (null)
    // takes the built-in value of the row at the same position.
    const items =
      dItems.length > 0 && s.items.length === dItems.length
        ? s.items.map((it, i) => ({
            ...it,
            title: it.title ?? dItems[i].title ?? null,
            subtitle: it.subtitle ?? dItems[i].subtitle ?? null,
            body: it.body ?? dItems[i].body ?? null,
            imageUrl: it.imageUrl ?? dItems[i].imageUrl ?? null,
            linkUrl: it.linkUrl ?? dItems[i].linkUrl ?? null,
          }))
        : s.items;
    return {
      ...s,
      title: s.title ?? d.title ?? null,
      subtitle: s.subtitle ?? d.subtitle ?? null,
      body: s.body ?? d.body ?? null,
      imageUrl: s.imageUrl ?? d.imageUrl ?? null,
      mediaJson: s.mediaJson ?? d.mediaJson ?? null,
      items,
    };
  });
  for (const [key, d] of Object.entries(defaults)) {
    if (!present.has(key)) sections.push(seedSection(key, d));
  }
  return { slug: page?.slug ?? slug, title: page?.title ?? null, sections };
}

function seedSection(key: string, d: SeedSection): CmsSection {
  const items: CmsSectionItem[] = (d.items ?? []).map((it, i) => ({
    id: `default-${key}-${i}`,
    title: it.title ?? null,
    subtitle: it.subtitle ?? null,
    body: it.body ?? null,
    imageUrl: it.imageUrl ?? null,
    linkUrl: it.linkUrl ?? null,
    sortOrder: i,
  }));
  return {
    sectionKey: key,
    title: d.title ?? null,
    subtitle: d.subtitle ?? null,
    body: d.body ?? null,
    imageUrl: d.imageUrl ?? null,
    mediaJson: d.mediaJson ?? null,
    items,
  };
}

/** A section field as saved ("" when blank or absent). */
export function cmsText(
  section: CmsSection | undefined,
  field: "title" | "subtitle" | "body" | "imageUrl",
): string {
  return (section?.[field] ?? "").toString();
}

/** Multi-paragraph body ("blank line between each"), empty paragraphs dropped. */
export function cmsParagraphs(section: CmsSection | undefined): string[] {
  return cmsText(section, "body")
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/** `{licence}` in a text → the agency licence number (Site settings). */
export function withLicence(text: string, licence: string): string {
  return text.replace(/\{licen[cs]e\}/gi, licence);
}
