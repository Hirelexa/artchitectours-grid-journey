import { t } from "@/lib/i18n";

export type FaqCopy = {
  eyebrow?: string;
  heading?: string;
  intro?: string;
  faqs?: Array<{ question: string; answer: string }>;
};

// Shown only when the CMS has no FAQ items; in the site language (06/12).
const defaultFaqs = () => [
  {
    question: t("hm.faq.q1", "What is Artchitectours?"),
    answer: t(
      "hm.faq.a1",
      "Artchitectours is a travel agency specialized in architectural trips. Every itinerary is curated by architects and focuses on architecture, urbanism and design.",
    ),
  },
  {
    question: t("hm.faq.q2", "How are the trips curated?"),
    answer: t(
      "hm.faq.a2",
      "Trips are designed and led by architects who select buildings, studios and city routes with genuine architectural or urban-planning significance, rather than standard tourist stops.",
    ),
  },
  {
    question: t("hm.faq.q3", "Can I join a scheduled group trip or book a custom itinerary?"),
    answer: t(
      "hm.faq.a3",
      "Both are available. You can book a spot on a scheduled open departure, or contact Artchitectours to plan a custom architectural trip for your group.",
    ),
  },
  {
    question: t("hm.faq.q4", "Which destinations does Artchitectours cover?"),
    answer: t(
      "hm.faq.a4",
      "Artchitectours runs architectural trips across Europe, the Americas and Asia, including destinations such as Brazil, Japan, Spain, and the United States.",
    ),
  },
  {
    question: t("hm.faq.q5", "How do I book a trip?"),
    answer: t(
      "hm.faq.a5",
      "Open the Trips page, choose a scheduled or proposed trip, and follow the booking flow. For custom requests, use the Contact page to reach the team directly.",
    ),
  },
];

function FaqColumn({ items }: { items: Array<{ question: string; answer: string }> }) {
  return (
    <div className="divide-y divide-[var(--ink)] border-t border-[var(--ink)]">
      {items.map((f, idx) => (
        <details key={idx} className="group py-4">
          <summary className="cursor-pointer list-none flex items-center justify-between gap-4 text-sm md:text-base font-bold uppercase tracking-[0.05em]">
            {f.question}
            <span
              aria-hidden
              className="shrink-0 transition-transform duration-200 group-open:rotate-45"
            >
              +
            </span>
          </summary>
          <p className="mt-3 text-sm md:text-base leading-relaxed text-[var(--ink)]/85 font-medium">
            {f.answer}
          </p>
        </details>
      ))}
    </div>
  );
}

// No FAQPage JSON-LD: Google retired FAQ rich results (backlog SEO-22/25). The
// answers are plain server-rendered text inside <details>, readable without JS.
export function FaqSection({ copy }: { copy?: FaqCopy }) {
  const eyebrow = copy?.eyebrow || t("hm.faq.eyebrow", "FAQ");
  const heading = copy?.heading || t("hm.faq.heading", "Frequently asked questions");
  const intro = copy?.intro;
  const items = copy?.faqs && copy.faqs.length > 0 ? copy.faqs : defaultFaqs();

  const mid = Math.ceil(items.length / 2);
  const leftFaqs = items.slice(0, mid);
  const rightFaqs = items.slice(mid);

  return (
    <section
      id="faq"
      className="border-b border-[var(--ink)] px-6 md:px-10 py-8 md:py-10 scroll-mt-4"
    >
      {eyebrow && (
        <div className="text-xs md:text-sm font-bold tracking-[0.14em] uppercase text-[var(--ink)]/80 mb-3">
          {eyebrow}
        </div>
      )}
      <h2 className="text-2xl md:text-4xl font-bold uppercase leading-[0.95] mb-4">{heading}</h2>
      {intro && (
        <p className="text-sm md:text-base text-[var(--ink)]/80 font-medium mb-6 max-w-3xl leading-relaxed">
          {intro}
        </p>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 lg:gap-x-20 gap-y-0">
        <FaqColumn items={leftFaqs} />
        <FaqColumn items={rightFaqs} />
      </div>
    </section>
  );
}
