import defaultOgImage from "@/assets/hero-architecture.jpg";

// Set VITE_SITE_URL once the production domain is finalized (e.g. "https://www.artchitectours.com")
// so canonical/OG URLs become fully-qualified. Until then these fall back to root-relative paths,
// which browsers and Google resolve correctly against the current page/domain either way.
const SITE_URL = (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/+$/, "") ?? "";

export function absoluteUrl(path: string): string {
  if (!path) return SITE_URL;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return SITE_URL ? `${SITE_URL}${normalized}` : normalized;
}

/** Self-referencing canonical <link>, built from the route's own resolved pathname (no query string). */
export function canonicalLink(pathname: string) {
  return { rel: "canonical" as const, href: absoluteUrl(pathname) };
}

export function humanizeSlug(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

// Branded fallback OG/Twitter image — replaces the leftover Lovable dev-platform preview
// screenshot that was previously shared across every page's social-card metadata.
export const DEFAULT_OG_IMAGE = absoluteUrl(defaultOgImage);
