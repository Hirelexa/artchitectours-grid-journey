import { useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { HeaderMarquee } from "./HeaderMarquee";
import { VerticalNav, MobileNav, DEFAULT_NAV, type NavItem } from "./VerticalNav";
import { Footer } from "./Footer";
import { BackButton } from "./BackButton";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { cmsLang, t } from "@/lib/i18n";

export function PageFrame({
  children,
  nav = DEFAULT_NAV,
  marquee = "paper",
  marqueeMessage,
  marqueeAnimation,
  marqueeLink,
  navCollapsible = true,
  navClassName,
  showBackButton,
  backButtonFallback = "/",
}: {
  children: ReactNode;
  nav?: NavItem[];
  marquee?: "paper" | "coral";
  marqueeMessage?: string;
  marqueeAnimation?: string;
  marqueeLink?: string;
  navCollapsible?: boolean;
  navClassName?: string;
  showBackButton?: boolean;
  backButtonFallback?: string;
}) {
  // Header marquee, menu and footer always follow the site's own language (a
  // stale `trips_lang` cookie used to show a Spanish marquee on the English
  // site — client comments 27/10 #2.6).
  const lang = cmsLang();
  // Admin → Content → Global Header → Main menu, loaded by the root route's
  // loader on the server in this site's language (client 05/12 #9): the first
  // HTML already has the admin's menu instead of flashing the built-in one.
  const rootMenu = useRouterState({
    select: (s) => (s.matches[0]?.loaderData as { menu?: NavItem[] | null } | undefined)?.menu,
  });
  const dynamicNav = rootMenu && rootMenu.length > 0 ? rootMenu : null;
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isHome = pathname === "/";
  const shouldShowBack = showBackButton !== undefined ? showBackButton : !isHome;

  const effectiveNav = nav && nav !== DEFAULT_NAV ? nav : dynamicNav || DEFAULT_NAV;

  return (
    <div className="min-h-screen bg-[oklch(0.96_0.004_90)] p-2 md:p-4 text-[var(--ink)]">
      <div className="border border-[var(--ink)] bg-[var(--paper)] flex flex-col min-h-[calc(100vh-1rem)] md:min-h-[calc(100vh-2rem)] pb-[52px] md:pb-[60px] relative">
        <HeaderMarquee
          variant={marquee}
          message={marqueeMessage}
          animation={marqueeAnimation}
          linkUrl={marqueeLink}
          lang={lang}
          // EN / ES / FR (client 25/11 #2.17): right end of the header bar on desktop;
          // on mobile it is a cell of the menu grid (MobileNav).
          trailing={<LanguageSwitcher variant="desktop" />}
        />
        <MobileNav items={effectiveNav} />
        <div className="flex-1 flex">
          <main className="flex-1 min-w-0 flex flex-col">
            {/* Back button in its own slim row above the page content. It used
                to float (position: fixed) over the top-left corner and covered
                headings such as "Tell us about your trip" (client 02/11 #18). */}
            {shouldShowBack && (
              <div className="px-4 md:px-6 py-2 border-b border-[var(--ink)]/20 bg-[var(--paper)]">
                <BackButton variant="minimal" fallbackTo={backButtonFallback} label={t("back")} />
              </div>
            )}
            {children}
          </main>
          <VerticalNav
            items={effectiveNav}
            collapsible={navCollapsible}
            className={navClassName ?? ""}
          />
        </div>
      </div>
      <Footer lang={lang} />
    </div>
  );
}
