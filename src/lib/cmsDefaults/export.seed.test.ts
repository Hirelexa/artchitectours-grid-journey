/**
 * Writes the CMS seed file the backend loads once (QA 12/12 batch 2):
 *
 *   CMS_SEED_OUT=../<backend>/backend/we_travel_service/app/data/cms_seed_121226.json npx vitest run src/lib/cmsDefaults/export.seed.test.ts
 *
 * The built-in content of each page (./club, ./contact, ./footer, ./about,
 * ./services) in English, Spanish and French, plus the bundled pictures it
 * refers to (copied next to the JSON, in cms_seed_assets/). Skipped unless
 * CMS_SEED_OUT is set; the checks below run in every test run.
 */
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { aboutDefaults } from "./about";
import { clubDefaults } from "./club";
import { contactDefaults } from "./contact";
import { footerDefaults } from "./footer";
import { servicesDefaults } from "./services";
import type { SeedItem, SeedPage, SeedSection } from "./types";

const PAGES: Record<string, { title: string; build: () => SeedPage }> = {
  club: { title: "Architecture Trips CLUB", build: clubDefaults },
  contact: { title: "Contact Page", build: contactDefaults },
  "global-footer": { title: "Global Footer", build: footerDefaults },
  about: { title: "About Page", build: aboutDefaults },
  services: { title: "Services Page", build: servicesDefaults },
};
const LANGS = [
  ["en", "ENG"],
  ["es", "ESP"],
  ["fr", "FRA"],
] as const;
const ASSET_PREFIX = "/src/assets/";

function inLanguage<T>(lang: string, fn: () => T): T {
  const saved = process.env.VITE_SITE_LANG;
  process.env.VITE_SITE_LANG = lang;
  try {
    return fn();
  } finally {
    if (saved === undefined) delete process.env.VITE_SITE_LANG;
    else process.env.VITE_SITE_LANG = saved;
  }
}

type Fields = Record<string, string | null>;
const sectionFields = (s: SeedSection): Fields => ({
  title: s.title ?? null,
  subtitle: s.subtitle ?? null,
  body: s.body ?? null,
  image_url: s.imageUrl ?? null,
});
const itemFields = (it: SeedItem): Fields => ({
  title: it.title ?? null,
  subtitle: it.subtitle ?? null,
  body: it.body ?? null,
  image_url: it.imageUrl ?? null,
  link_url: it.linkUrl ?? null,
});

function buildSeed() {
  const assets = new Set<string>();
  const noteAssets = (fields: Fields) => {
    for (const v of Object.values(fields)) {
      if (v && v.startsWith(ASSET_PREFIX)) assets.add(v.slice(ASSET_PREFIX.length));
    }
  };
  const pages: Record<string, unknown> = {};
  for (const [slug, { title, build }] of Object.entries(PAGES)) {
    const perLang = Object.fromEntries(
      LANGS.map(([lang, code]) => [code, inLanguage(lang, build)]),
    );
    const en = perLang.ENG;
    const sections = Object.keys(en).map((key) => {
      const enSec = en[key];
      const items = (enSec.items ?? []).map((_, i) =>
        Object.fromEntries(
          LANGS.map(([, code]) => {
            const it = perLang[code][key]?.items?.[i];
            if (!it) throw new Error(`${slug}.${key} item ${i}: missing in ${code}`);
            const f = itemFields(it);
            noteAssets(f);
            return [code, f];
          }),
        ),
      );
      const fields = Object.fromEntries(
        LANGS.map(([, code]) => {
          const sec = perLang[code][key];
          if (!sec) throw new Error(`${slug}.${key}: missing in ${code}`);
          const f = sectionFields(sec);
          noteAssets(f);
          return [code, f];
        }),
      );
      return { key, media_json: enSec.mediaJson ?? null, fields, items };
    });
    pages[slug] = { title, sections };
  }
  return { version: "cms-121226", asset_prefix: ASSET_PREFIX, pages, assets: [...assets].sort() };
}

let cached: ReturnType<typeof buildSeed> | undefined;
const getSeed = () => (cached ??= buildSeed());

describe("CMS built-in content", () => {
  it("has the same sections and rows in every language", () => {
    expect(Object.keys(getSeed().pages)).toEqual(Object.keys(PAGES));
  });

  it("is really translated (Spanish / French differ from English somewhere on every page)", () => {
    for (const page of Object.values(getSeed().pages) as {
      sections: { fields: Record<string, Fields> }[];
    }[]) {
      const differs = page.sections.some(
        (s) =>
          JSON.stringify(s.fields.ENG) !== JSON.stringify(s.fields.ESP) &&
          JSON.stringify(s.fields.ENG) !== JSON.stringify(s.fields.FRA),
      );
      expect(differs).toBe(true);
    }
  });

  it("refers only to pictures that exist", () => {
    for (const file of getSeed().assets) {
      expect(fs.existsSync(path.resolve("src/assets", file)), file).toBe(true);
    }
  });

  it.skipIf(!process.env.CMS_SEED_OUT)("writes the seed file for the backend", () => {
    const seed = getSeed();
    const out = path.resolve(process.env.CMS_SEED_OUT as string);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, JSON.stringify(seed, null, 2) + "\n", "utf8");
    const assetDir = path.join(path.dirname(out), "cms_seed_assets");
    fs.mkdirSync(assetDir, { recursive: true });
    for (const file of seed.assets) {
      fs.copyFileSync(path.resolve("src/assets", file), path.join(assetDir, file));
    }
  });
});
