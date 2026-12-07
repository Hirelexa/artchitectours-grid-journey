import { cmsLang, t } from "@/lib/i18n";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { PageFrame } from "@/components/site/PageFrame";
import { buildHead, privateHead } from "@/lib/seo";
import { fetchCmsPage, getCmsSection } from "@/lib/api";
import { ArrowLeft, ArrowUpRight } from "lucide-react";

/**
 * CMS pages that are the content of other site pages (Admin → Content) or
 * internal data (Admin → SEO, URL redirects): never rendered as /pages/{slug}.
 */
const RESERVED_SLUGS = new Set([
  "home",
  "trips",
  "club",
  "services",
  "about",
  "contact",
  "global-header",
  "global-footer",
  "calendar",
  "discounts",
  "tailor-made",
  "workshops",
  "talks",
  "csr",
  "events",
  "tour-packages",
  "seo",
  "url-redirects",
]);

function slugTitle(slug: string): string {
  return slug.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export const Route = createFileRoute("/pages/$slug")({
  // Client feedback 05/12 #16: the page is loaded on the server, so its HTML
  // has the real content and its own title/description (and the Admin → SEO
  // override of /pages/{slug}) and it can be indexed. An unknown slug is a
  // real 404 (the content used to be fetched in the browser behind a spinner).
  loader: async ({ params }) => {
    const slug = (params.slug || "").trim();
    if (!slug || RESERVED_SLUGS.has(slug.toLowerCase())) throw notFound();
    const page = await fetchCmsPage(slug, cmsLang()).catch(() => undefined);
    if (!page) throw notFound();
    return { page, slug };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return privateHead(t("pg.notFound.title", "Page not found"));
    const { page, slug } = loaderData;
    const hero = getCmsSection(page, "hero");
    const main = getCmsSection(page, "main_content");
    const title = hero?.title?.trim() || page.title?.trim() || slugTitle(slug);
    return buildHead({
      title,
      description: hero?.subtitle?.trim() || main?.body?.trim() || undefined,
      path: `/pages/${slug}`,
      image: hero?.imageUrl || main?.imageUrl || undefined,
      imageAlt: title,
    });
  },
  component: DynamicCmsPage,
  notFoundComponent: CmsPageNotFound,
});

function CmsPageNotFound() {
  return (
    <PageFrame marquee="paper">
      <div className="flex-1 flex items-center justify-center min-h-[60vh] p-8">
        <div className="max-w-md w-full text-center space-y-6 border-2 border-[var(--ink)] bg-[var(--paper)] p-8 shadow-[4px_4px_0_0_var(--ink)]">
          <h1 className="text-4xl font-black uppercase tracking-tight">404</h1>
          <p className="text-lg font-bold">{t("pg.cmsPage.notFound", "Page Not Found")}</p>
          <p className="text-sm text-neutral-600">
            {t("pg.cmsPage.notFoundText", "This page could not be found or is no longer published.")}
          </p>
          <div className="pt-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-6 py-3 bg-[var(--coral)] text-[var(--paper)] font-extrabold uppercase text-sm border border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)] hover:-translate-y-0.5 transition-transform"
            >
              <ArrowLeft className="w-4 h-4" />
              {t("pg.cmsPage.returnHome", "Return to Home")}
            </Link>
          </div>
        </div>
      </div>
    </PageFrame>
  );
}

function DynamicCmsPage() {
  const { page, slug } = Route.useLoaderData();

  const heroSec = getCmsSection(page, "hero");
  const mainSec = getCmsSection(page, "main_content");
  const gallerySec = getCmsSection(page, "gallery");
  const ctaSec = getCmsSection(page, "cta");

  // Filter remaining custom sections that are not standard hero/main/gallery/cta
  const otherSections = page.sections.filter(
    (s) => !["hero", "main_content", "gallery", "cta"].includes(s.sectionKey)
  );

  return (
    <PageFrame marquee="paper" marqueeMessage={heroSec?.subtitle || page.title || undefined}>
      {/* Hero Banner */}
      <section className="bg-[var(--ink)] text-[var(--paper)] px-6 md:px-12 py-12 md:py-16 border-b border-[var(--ink)]">
        <div className="max-w-5xl mx-auto space-y-4">
          <div className="text-xs md:text-sm font-bold uppercase tracking-widest text-[var(--coral)]">
            {t("pg.cmsPage.eyebrow", "Artchitectours · Special Pages")}
          </div>
          <h1 className="text-3xl md:text-5xl lg:text-6xl font-black uppercase tracking-tight leading-tight">
            {heroSec?.title || page.title || slug}
          </h1>
          {heroSec?.subtitle && (
            <p className="text-sm md:text-lg text-neutral-300 max-w-3xl leading-relaxed whitespace-pre-line">
              {heroSec.subtitle}
            </p>
          )}
        </div>
      </section>

      {/* Hero Media (if provided) */}
      {heroSec?.imageUrl && (
        <section className="border-b border-[var(--ink)] bg-neutral-100">
          <div className="max-w-5xl mx-auto p-4 md:p-8">
            <img
              src={heroSec.imageUrl}
              alt={heroSec.title || page.title || t("pg.cmsPage.heroAlt", "Hero banner")}
              className="w-full max-h-[500px] object-cover border-2 border-[var(--ink)] shadow-[4px_4px_0_0_var(--ink)]"
            />
          </div>
        </section>
      )}

      {/* Main Content Area */}
      {mainSec && (mainSec.title || mainSec.body) && (
        <section className="px-6 md:px-12 py-12 md:py-16 bg-[var(--paper)] text-[var(--ink)] border-b border-[var(--ink)]">
          <div className="max-w-4xl mx-auto space-y-8">
            {mainSec.subtitle && (
              <span className="inline-block px-3 py-1 text-xs font-black uppercase tracking-wider bg-[var(--paleblue)] border border-[var(--ink)]">
                {mainSec.subtitle}
              </span>
            )}
            {mainSec.title && (
              <h2 className="text-2xl md:text-4xl font-black uppercase tracking-tight">
                {mainSec.title}
              </h2>
            )}
            {mainSec.imageUrl && (
              <div className="my-6">
                <img
                  src={mainSec.imageUrl}
                  alt={mainSec.title || t("pg.cmsPage.contentAlt", "Content visual")}
                  className="w-full max-h-[420px] object-cover border border-[var(--ink)] shadow-[3px_3px_0_0_var(--ink)]"
                />
              </div>
            )}
            {mainSec.body && (
              <div className="prose prose-neutral max-w-none text-base md:text-lg leading-relaxed whitespace-pre-line text-neutral-800">
                {mainSec.body}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Highlights / Gallery Cards */}
      {gallerySec && gallerySec.items && gallerySec.items.length > 0 && (
        <section className="px-6 md:px-12 py-12 md:py-16 bg-neutral-50 text-[var(--ink)] border-b border-[var(--ink)]">
          <div className="max-w-5xl mx-auto space-y-8">
            {gallerySec.title && (
              <h2 className="text-2xl md:text-3xl font-black uppercase tracking-tight">
                {gallerySec.title}
              </h2>
            )}
            {gallerySec.subtitle && (
              <p className="text-sm md:text-base text-neutral-600">
                {gallerySec.subtitle}
              </p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {gallerySec.items.map((card) => (
                <div
                  key={card.id}
                  className="flex flex-col bg-[var(--paper)] border-2 border-[var(--ink)] shadow-[3px_3px_0_0_var(--ink)] p-6 space-y-4"
                >
                  {card.imageUrl && (
                    <img
                      src={card.imageUrl}
                      alt={card.title || t("pg.cmsPage.highlightAlt", "Highlight")}
                      className="w-full h-44 object-cover border border-[var(--ink)] mb-2"
                    />
                  )}
                  {card.subtitle && (
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--coral)]">
                      {card.subtitle}
                    </span>
                  )}
                  {card.title && (
                    <h3 className="text-xl font-black uppercase tracking-tight">
                      {card.title}
                    </h3>
                  )}
                  {card.body && (
                    <p className="text-sm text-neutral-600 leading-relaxed flex-1">
                      {card.body}
                    </p>
                  )}
                  {card.linkUrl && (
                    <div className="pt-2">
                      <Link
                        to={card.linkUrl}
                        className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[var(--ink)] hover:text-[var(--coral)] transition-colors"
                      >
                        {t("pg.cmsPage.explore", "Explore")} <ArrowUpRight className="w-4 h-4" />
                      </Link>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Additional Custom Sections */}
      {otherSections.map((sec) => (
        <section key={sec.sectionKey} className="px-6 md:px-12 py-10 bg-[var(--paper)] border-b border-[var(--ink)]">
          <div className="max-w-4xl mx-auto space-y-4">
            {sec.title && (
              <h2 className="text-xl md:text-3xl font-black uppercase tracking-tight">
                {sec.title}
              </h2>
            )}
            {sec.subtitle && (
              <p className="text-sm font-semibold text-neutral-600">{sec.subtitle}</p>
            )}
            {sec.body && (
              <p className="text-base text-neutral-700 leading-relaxed whitespace-pre-line">{sec.body}</p>
            )}
          </div>
        </section>
      ))}

      {/* Call to Action Section */}
      {ctaSec && (ctaSec.title || ctaSec.body) && (
        <section className="px-6 md:px-12 py-16 bg-[var(--ink)] text-[var(--paper)]">
          <div className="max-w-3xl mx-auto text-center space-y-6">
            {ctaSec.title && (
              <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight">
                {ctaSec.title}
              </h2>
            )}
            {ctaSec.subtitle && (
              <p className="text-sm md:text-base text-neutral-300">
                {ctaSec.subtitle}
              </p>
            )}
            {ctaSec.body && (
              <div className="pt-4">
                <Link
                  to={ctaSec.imageUrl || "/contact"}
                  className="inline-flex items-center gap-2 px-8 py-4 bg-[var(--coral)] text-[var(--paper)] font-black uppercase text-sm md:text-base border border-[var(--ink)] shadow-[3px_3px_0_0_var(--paper)] hover:-translate-y-0.5 transition-transform"
                >
                  {ctaSec.body}
                  <ArrowUpRight className="w-5 h-5" />
                </Link>
              </div>
            )}
          </div>
        </section>
      )}
    </PageFrame>
  );
}
