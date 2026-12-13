import { useRouterState } from "@tanstack/react-router";
import type { FooterContent } from "@/lib/footerContent";

type RootData = { footer?: FooterContent; licenceNumber?: string | null };

function rootData(s: { matches: { loaderData?: unknown }[] }): RootData {
  return (s.matches[0]?.loaderData as RootData | undefined) ?? {};
}

/** Admin → Content → Global footer, built by the root loader (QA 12/12 batch 2 #6). */
export function useFooterContent(): FooterContent | undefined {
  return useRouterState({ select: (s) => rootData(s).footer });
}

/**
 * The travel-agency licence number — one global setting (Admin → Site
 * settings → Company, QA 12/12 batch 2 #7). Until it is set there, each place
 * keeps the number it showed so far (`current`): the footer and legal note
 * GC-002148, the booking conditions GC-002939 — the client must confirm one.
 */
export function useLicenceNumber(current: string): string {
  const value = useRouterState({ select: (s) => rootData(s).licenceNumber ?? null });
  return value || current;
}
