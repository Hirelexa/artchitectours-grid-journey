import { Link } from "@tanstack/react-router";
import type { Crumb } from "@/lib/seo";
import { t } from "@/lib/i18n";

/**
 * Visible breadcrumb trail (SEO-16). Mirrors the BreadcrumbList JSON-LD of the
 * page; every ancestor is a real crawlable link, the current page is plain text.
 */
export function Breadcrumbs({ items, className = "" }: { items: Crumb[]; className?: string }) {
  const all: Crumb[] = [{ name: t("nav.home", "Home"), path: "/" }, ...items];
  return (
    <nav aria-label={t("pg.a11y.breadcrumb", "Breadcrumb")} className={className}>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs md:text-sm font-bold tracking-[0.14em] uppercase text-[var(--ink)]">
        {all.map((c, i) => {
          const last = i === all.length - 1;
          return (
            <li key={`${c.name}-${i}`} className="flex items-center gap-2 min-w-0">
              {c.path && !last ? (
                <Link
                  to={c.path as never}
                  className="underline underline-offset-4 decoration-1 hover:decoration-2"
                >
                  {c.name}
                </Link>
              ) : (
                <span aria-current={last ? "page" : undefined} className="truncate max-w-[60vw]">
                  {c.name}
                </span>
              )}
              {!last && <span aria-hidden>/</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
