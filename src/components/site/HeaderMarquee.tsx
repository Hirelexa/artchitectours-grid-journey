import type { ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import type { CmsSection } from "@/lib/api";
import { t } from "@/lib/i18n";
import { MarqueeTrack } from "./MarqueeTrack";

export type MarqueeMode = "animated" | "paused" | "disabled";

/** Admin → Content → Global Header → Header Marquee, as the root loader reads it. */
export type HeaderMarqueeConfig = {
  /** This site's text; "" = hidden (the admin field: "leave blank to hide"),
   *  null = not written for this language → the built-in text. */
  text: string | null;
  mode: MarqueeMode;
  link: string;
};

/**
 * The admin's "Animation mode" select (animated / paused / disabled), or null
 * when the value is empty or unknown. The English record is the reference: the
 * Spanish / French records of the same section were machine-translated,
 * control value included ("desactivado", "désactivé" — stored garbled as
 * "dÃ©sactivÃ©"), so word stems are matched, not exact values.
 */
export function marqueeMode(value: string | null | undefined): MarqueeMode | null {
  const v = String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z]/g, "");
  if (!v) return null;
  if (/disab|sactiv|hidden|oculto|masqu|^off$/.test(v)) return "disabled";
  if (/paus|static|statiq|estatic|fixe/.test(v)) return "paused";
  if (/anim/.test(v)) return "animated";
  return null;
}

/**
 * Root-loader parsing (server side, so the first HTML is final — QA 12/12 #6).
 * `en` = the English section (mode, default link); `own` = this language's
 * section (its text), undefined on the English site or when not written.
 * null when the CMS could not be read: the built-in text is shown.
 */
export function parseHeaderMarquee(
  en: CmsSection | undefined,
  own: CmsSection | undefined,
  isEnglish: boolean,
): HeaderMarqueeConfig | null {
  if (!en && !own) return null;
  const textSource = isEnglish ? en : own;
  const text = textSource && typeof textSource.title === "string" ? textSource.title.trim() : null;
  return {
    text,
    mode: marqueeMode(en?.subtitle) ?? marqueeMode(own?.subtitle) ?? "animated",
    link: (own?.imageUrl || en?.imageUrl || "").trim(),
  };
}

/**
 * Top bar of every page: the scrolling text and, on desktop, the language
 * switcher. QA 12/12 #6 — it used to render the built-in text on the server
 * and then fetch the CMS setting in the browser on every page (each page
 * mounts its own PageFrame): with the setting "Disabled", the text vanished a
 * few seconds after every load and navigation, leaving the bare bar. The
 * setting now comes from the root loader (once per visit, server side).
 */
export function HeaderMarquee({
  variant = "paper",
  message,
  animation,
  linkUrl,
  trailing,
}: {
  variant?: "paper" | "coral";
  message?: string;
  animation?: string;
  linkUrl?: string;
  lang?: string;
  /**
   * Desktop control pinned to the right end of the bar (the language switcher,
   * client 25/11 #2.17). Rendered outside the marquee link so links never nest;
   * kept (in a slim desktop-only bar) when the marquee itself is switched off.
   */
  trailing?: ReactNode;
}) {
  const isCoral = variant === "coral";
  const cms = useRouterState({
    select: (s) =>
      (s.matches[0]?.loaderData as { headerMarquee?: HeaderMarqueeConfig | null } | undefined)
        ?.headerMarquee ?? null,
  });

  // A page's own setting (home: Content → Home → Top Header Marquee) wins, then
  // the global one. Both normalised: the ES/FR values may be translations.
  const effectiveAnimation = marqueeMode(animation) ?? cms?.mode ?? "animated";
  const effectiveLink = linkUrl || cms?.link || "";

  const hiddenBar = trailing ? (
    <div className="hidden md:block relative h-[56px]">{trailing}</div>
  ) : null;

  if (message === "" || effectiveAnimation === "disabled") {
    return hiddenBar;
  }

  const rawMessage = message !== undefined ? message : (cms?.text ?? t("marquee.header"));
  if (!rawMessage || rawMessage.trim() === "" || rawMessage === "disabled") {
    return hiddenBar;
  }

  const inner = (
    <div
      className={
        "marquee-viewport relative overflow-hidden border-b border-[var(--ink)] h-[48px] md:h-[56px] flex items-center " +
        (isCoral ? "bg-[var(--coral)] text-[var(--ink)]" : "bg-[var(--paper)] text-[var(--ink)]") +
        (effectiveLink ? " cursor-pointer hover:opacity-95" : "")
      }
    >
      <MarqueeTrack
        text={rawMessage}
        paused={effectiveAnimation === "paused"}
        className="uppercase font-extrabold text-[15px] md:text-[21px] leading-none tracking-[-0.02em]"
      />
    </div>
  );

  const bar = effectiveLink ? (
    <a href={effectiveLink} className="block no-underline">
      {inner}
    </a>
  ) : (
    inner
  );
  if (!trailing) return bar;
  return (
    <div className="relative">
      {bar}
      {trailing}
    </div>
  );
}
