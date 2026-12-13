/**
 * Built-in content of a Trips CMS page, in the CMS's own shape (QA 12/12,
 * batch 2). One function per page returns it in the site language; it is used
 *
 *  1. by the backend seed (src/lib/cmsDefaults/export.seed.test.ts writes the
 *     EN / ES / FR versions to a JSON file the backend loads into the CMS once,
 *     so Admin → Content shows exactly what the website shows), and
 *  2. at runtime only for a section that does not exist yet in the CMS, a field
 *     never saved (null), or when the CMS cannot be reached
 *     (lib/cmsContent.cmsWithDefaults). A value saved in the admin — blank
 *     included — always wins.
 *
 * imageUrl / linkUrl values that are bundled assets ("/src/assets/x.jpg" in
 * the seed run) are uploaded by the backend seed; plain URLs are stored as is.
 */
export type SeedItem = {
  title?: string;
  subtitle?: string;
  body?: string;
  imageUrl?: string;
  linkUrl?: string;
};

export type SeedSection = {
  title?: string;
  subtitle?: string;
  body?: string;
  imageUrl?: string;
  mediaJson?: string;
  items?: SeedItem[];
};

export type SeedPage = Record<string, SeedSection>;

/** "Para one\n\nPara two" — the CMS convention for multi-paragraph bodies. */
export function paragraphs(list: string[]): string {
  return list.join("\n\n");
}
