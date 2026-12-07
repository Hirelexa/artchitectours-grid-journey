import { useEffect, useMemo, useRef, useState } from "react";
import { MessageCircle, X, Send, User, Mail, Sparkles, CheckCircle2, ArrowRight, Edit2 } from "lucide-react";
import { fetchTrip, createInquiry, DEFAULT_MOT_TRIPS } from "@/lib/api";
import type { Trip, HotelItem, TripPackage } from "./TripCard";
import { isCatalogueTrip } from "./TripCard";
import { formatDateDMY } from "@/lib/dates";
import { upcomingDepartures } from "@/lib/nextDepartures";
import { getSiteLang, t, tf } from "@/lib/i18n";
import { localizeCountry, localizeDuration, monthLong } from "@/lib/localize";

type BotLink = { label: string; href: string; isLeadAction?: boolean };
type ChatMessage = { role: "user" | "bot"; text: string; links?: BotLink[] };

interface LeadProfile {
  name: string;
  email: string;
  phone?: string;
  isCaptured: boolean;
}

const STORAGE_KEY = "artchitectours_chat_lead";

const MONTH_NAMES = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];

// Aliases mapping common search terms to destination fragments
const ALIASES: Record<string, string> = {
  japan: "japan",
  tokyo: "japan",
  kyoto: "japan",
  chicago: "chicago",
  "new york": "new-york",
  usa: "chicago",
  "united states": "chicago",
  france: "france",
  paris: "paris",
  nice: "france",
  "south of france": "southern-france",
  "southern france": "southern-france",
  marseille: "southern-france",
  firminy: "southern-france",
  ronchamp: "southern-france",
  lyon: "lyon-and-basel",
  basel: "lyon-and-basel",
  rhine: "lyon-and-basel",
  "la tourette": "lyon-and-basel",
  brazil: "brazil",
  niemeyer: "niemeyer",
  inhotim: "brazil",
  spain: "spain",
  barcelona: "barcelona",
  andalusia: "andalusia",
  gaudi: "barcelona",
  morocco: "morocc",
  marrakech: "morocc",
  casablanca: "morocc",
  rabat: "morocc",
  finland: "helsinki",
  helsinki: "helsinki",
  aalto: "aalto",
  argentina: "argentina",
  uruguay: "uruguay",
  norway: "oslo",
  oslo: "oslo",
  copenhagen: "copenhagen",
  denmark: "copenhagen",
  dubai: "dubai",
  "abu dhabi": "dubai",
  venice: "venice",
  italy: "venice",
  milan: "milan",
};

const MOT_NAME_KEYS: Record<string, string> = {
  "Southern France — Marseille to Firminy": "pg.chat.motSouthernFrance",
  "Lyon & Basel — Le Corbusier and the Rhine": "pg.chat.motLyonBasel",
};

/** A trip / route name as shown in the chat (built-in route names translated). */
function shownName(name: string): string {
  const key = MOT_NAME_KEYS[name];
  return key ? t(key, name) : name;
}

function norm(s: string): string {
  return s.toLowerCase().trim();
}

function words(s: string): string[] {
  return norm(s)
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3);
}

function isScheduled(trip: Trip): boolean {
  if (trip.status === "Completed") return false;
  return (trip.departures?.length ?? 0) > 0 || Boolean(trip.departureDate);
}

function priceNumber(trip: Trip): number | null {
  if (!trip.price) return null;
  const m = trip.price.replace(/[, ]/g, "").match(/(\d+(\.\d+)?)/);
  return m ? Number(m[1]) : null;
}

// Catalogue trips never show a price (platform tests 25/11 #1.3).
function hasPrice(trip: Trip): boolean {
  return !isCatalogueTrip(trip) && Boolean(trip.price) && !/on request/i.test(trip.price);
}

function tripSummaryLine(trip: Trip): string {
  const tail: string[] = [];
  if (trip.dates && trip.dates !== "Dates on request") tail.push(trip.dates);
  else if (trip.month && trip.month !== "-") tail.push(trip.month);
  if (hasPrice(trip)) tail.push(trip.price);
  const country =
    trip.country && !trip.destination.toLowerCase().includes(trip.country.toLowerCase())
      ? ` (${localizeCountry(trip.country)})`
      : "";
  return `• ${trip.destination}${country}${tail.length ? " — " + tail.join(", ") : ""}`;
}

function hotelLine(h: HotelItem | string): string {
  if (typeof h === "string") return h;
  return [h.title, h.location, h.rating].filter(Boolean).join(" · ");
}

function packageLine(p: TripPackage): string {
  const price = p.price ? `${p.currency || "EUR"} ${p.price}` : t("pg.chat.priceOnRequest", "price on request");
  return `• ${p.name || t("pg.chat.package", "Package")} — ${price}${p.type ? ` (${p.type})` : ""}`;
}

function clip(s: string, n = 320): string {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t;
}

function matchTrip(q: string, trips: Trip[]): Trip | undefined {
  const nq = norm(q);

  const aliasHit = Object.keys(ALIASES)
    .filter((k) => nq.includes(k))
    .sort((a, b) => b.length - a.length)[0];
  if (aliasHit) {
    const frag = ALIASES[aliasHit];
    const byAlias = trips.find((t) =>
      `${t.slug} ${t.destination} ${t.country}`.toLowerCase().includes(frag),
    );
    if (byAlias) return byAlias;
  }

  const qWords = words(q);
  let best: { trip: Trip; score: number } | undefined;
  for (const t of trips) {
    const hay =
      `${t.destination} ${t.country} ${t.continent ?? ""} ${t.slug.replace(/-/g, " ")}`.toLowerCase();
    let score = 0;
    if (nq.includes(t.destination.toLowerCase())) score += 5;
    for (const w of qWords) if (hay.includes(w)) score += 1;
    if (score > (best?.score ?? 0)) best = { trip: t, score };
  }
  return best && best.score >= 2 ? best.trip : undefined;
}

const FOLLOW_UP =
  /\b(it|its|it's|that|this|the trip|them|there)\b|^(what|how|when|where|price|cost|book|itinerary|included|hotels?|duration|days|dates?)\b/;

type Ctx = { lastSlug?: string; lastName?: string; interestedDestination?: string };

async function respond(
  raw: string,
  trips: Trip[],
  ctx: Ctx,
  getDetail: (slug: string, fallback: Trip) => Promise<Trip>,
  lead: LeadProfile,
): Promise<ChatMessage> {
  const q = norm(raw);
  const scheduled = trips.filter(isScheduled);
  const bot = (text: string, links?: BotLink[]): ChatMessage => ({ role: "bot", text, links });

  if (!q)
    return bot(
      t("pg.chat.askMe", "Ask me about destinations, dates, custom trips, flight assistance, or how to book."),
    );

  const firstName = lead.name.trim().split(/\s+/)[0] || t("pg.chat.traveler", "Traveler");

  // 1. LEAD GENERATION REQUESTS ("book", "quote", "advisor", "contact me", "interested", "reserve")
  if (
    /(book|quote|advisor|contact me|reach out|interested|reserve|inquiry|speak with|talk to an architect)/.test(
      q,
    )
  ) {
    let trip = matchTrip(q, trips);
    if (!trip && ctx.lastSlug) {
      trip = trips.find((t) => t.slug === ctx.lastSlug);
    }
    const motMatch = DEFAULT_MOT_TRIPS.find(
      (m) =>
        q.includes(m.slug) ||
        q.includes(m.title.toLowerCase()) ||
        q.includes(m.destination.toLowerCase()),
    );

    const destination = trip?.destination || motMatch?.title || ctx.lastName || "Architectural Trip Inquiry";
    
    // Automatically submit inquiry / create lead in CRM
    try {
      const nameParts = lead.name.trim().split(/\s+/);
      const fName = nameParts[0] || "Traveler";
      const lName = nameParts.slice(1).join(" ") || "";
      await createInquiry({
        firstName: fName,
        lastName: lName,
        email: lead.email,
        phone: lead.phone,
        destination,
        inquiryType: "Chatbot Qualified Lead",
        message: `Chatbot Lead Submission:\nCustomer: ${lead.name}\nEmail: ${lead.email}\nPhone: ${lead.phone || "N/A"}\nTrip: ${destination}\nInquiry: "${raw}"`,
        language: "English",
        subscribeNewsletter: true,
      });
    } catch (err) {
      console.warn("[Chatbot] Lead submission non-blocking notice:", err);
    }

    const links: BotLink[] = [];
    if (trip) {
      links.push({ label: tf("pg.chat.viewItinerary", { name: trip.destination }), href: `/trips/${trip.slug}` });
      links.push({ label: tf("pg.chat.bookTrip", { name: trip.destination }), href: `/book/${trip.slug}` });
    } else if (motMatch) {
      links.push({
        label: tf("pg.chat.openBuilder", { name: motMatch.title }),
        href: `/make-your-own-trip/${motMatch.slug}`,
      });
    } else {
      links.push({ label: t("pg.chat.exploreScheduled", "Explore All Scheduled Tours"), href: "/trips" });
      links.push({ label: t("pg.chat.builder", "Make Your Own Trip Builder"), href: "/make-your-own-trip" });
    }

    const shownDestination =
      trip?.destination ||
      motMatch?.title ||
      (ctx.lastName ? shownName(ctx.lastName) : "") ||
      t("pg.chat.tripInquiry", "Architectural Trip Inquiry");
    return bot(
      tf("pg.chat.leadIntro", {
        firstName,
        destination: shownDestination,
        name: lead.name,
        email: lead.email,
      }) +
        (lead.phone ? tf("pg.chat.leadPhone", { phone: lead.phone }) : "") +
        tf("pg.chat.leadOutro"),
      links,
    );
  }

  // 2. MAKE YOUR OWN TRIP / CUSTOM TRIP INQUIRIES
  if (
    /make your own|custom trip|tailor|private|customiz|southern france|firminy|lyon|basel|le corbusier/.test(
      q,
    )
  ) {
    if (/southern france|marseille|firminy|ronchamp/.test(q)) {
      ctx.lastSlug = "southern-france";
      ctx.lastName = "Southern France — Marseille to Firminy";
      return bot(tf("pg.chat.southernFrance"), [
        {
          label: t("pg.chat.customizeSouthernFrance", "Customize Southern France Trip"),
          href: "/make-your-own-trip/southern-france",
        },
        {
          label: t("pg.chat.bookSouthernFrance", "Book Southern France Now"),
          href: "/make-your-own-trip/southern-france/book",
        },
        { label: t("pg.chat.advisorRoute", "Connect with Advisor for this Route"), href: "#lead" },
      ]);
    }
    if (/lyon|basel|rhine|tourette/.test(q)) {
      ctx.lastSlug = "lyon-and-basel";
      ctx.lastName = "Lyon & Basel — Le Corbusier and the Rhine";
      return bot(tf("pg.chat.lyonBasel"), [
        {
          label: t("pg.chat.customizeLyonBasel", "Customize Lyon & Basel Trip"),
          href: "/make-your-own-trip/lyon-and-basel",
        },
        {
          label: t("pg.chat.bookLyonBasel", "Book Lyon & Basel Route"),
          href: "/make-your-own-trip/lyon-and-basel/book",
        },
        { label: t("pg.chat.advisorRoute", "Connect with Advisor for this Route"), href: "#lead" },
      ]);
    }

    return bot(tf("pg.chat.motOverview"), [
      {
        label: t("pg.chat.southernFranceBuilder", "Southern France Builder"),
        href: "/make-your-own-trip/southern-france",
      },
      {
        label: t("pg.chat.lyonBaselBuilder", "Lyon & Basel Builder"),
        href: "/make-your-own-trip/lyon-and-basel",
      },
      { label: t("pg.chat.customGroup", "Request Custom Group Itinerary"), href: "/contact" },
    ]);
  }

  // 3. FLIGHT ASSISTANCE & QUESTIONS
  if (/flight|airline|plane|fly|airfare|airport/.test(q)) {
    return bot(tf("pg.chat.flights"), [
      { label: t("pg.chat.flightQuote", "Request Flight & Trip Quote"), href: "#lead" },
      { label: t("pg.chat.support", "Contact Customer Support"), href: "/contact" },
    ]);
  }

  // 4. RECOMMENDATIONS / SUGGESTIONS
  if (/recommend|suggest|what trip|where should|which trip should|help me (choose|find)|best trip/.test(q)) {
    return bot(tf("pg.chat.recommendations"), [
      { label: t("pg.chat.recChicago", "Chicago Architecture Trip"), href: "/trips/architecture-trip-to-chicago" },
      {
        label: t("pg.chat.recFinland", "Finland — Alvar Aalto"),
        href: "/trips/architecture-trip-to-helsinki-alvar-aalto",
      },
      {
        label: t("pg.chat.recSouthernFrance", "Southern France — Le Corbusier"),
        href: "/make-your-own-trip/southern-france",
      },
      { label: t("pg.chat.recBrazil", "Brazil — Niemeyer & Inhotim"), href: "/trips/architectural-trip-to-brazil" },
    ]);
  }

  // 5. GREETINGS & HELP
  if (/^(hi|hello|hey|hola|good (morning|afternoon|evening))\b/.test(q) && q.length < 24) {
    return bot(tf("pg.chat.hello", { firstName, count: scheduled.length }));
  }
  if (/^(thanks|thank you|thx|cheers|great|perfect|nice)\b/.test(q)) {
    return bot(tf("pg.chat.youreWelcome", { firstName }));
  }
  if (/what can you do|help|how does this work/.test(q)) {
    return bot(tf("pg.chat.capabilities"));
  }

  // 6. SPECIFIC TRIP QUESTIONS
  let trip = matchTrip(q, trips);
  const isFollowUp = !trip && !!ctx.lastSlug && FOLLOW_UP.test(q);
  if (isFollowUp) trip = trips.find((t) => t.slug === ctx.lastSlug);

  if (trip) {
    ctx.lastSlug = trip.slug;
    ctx.lastName = trip.destination;
    const detail = await getDetail(trip.slug, trip);
    const links: BotLink[] = [
      { label: tf("pg.chat.openPage", { name: detail.destination }), href: `/trips/${detail.slug}` },
    ];
    if (!isCatalogueTrip(detail) && (isScheduled(detail) || hasPrice(detail))) {
      links.push({ label: t("pg.chat.bookThisTrip", "Book this trip"), href: `/book/${detail.slug}` });
    }
    links.push({ label: tf("pg.chat.advisorQuote", { name: detail.destination }), href: "#lead" });

    if (/itinerar|program|schedule|day.?by.?day|what will we do|plan/.test(q)) {
      const prog = detail.program ?? [];
      if (!prog.length)
        return bot(tf("pg.chat.noItinerary", { name: detail.destination }), links);
      const body = prog
        .slice(0, 10)
        .map((d, i) => `${d.date || tf("trip.day", { n: i + 1 })} — ${clip(d.title || d.body || "", 90)}`)
        .join("\n");
      return bot(
        `${tf("pg.chat.itineraryFor", { name: detail.destination })}\n${body}${prog.length > 10 ? tf("pg.chat.moreDays", { n: prog.length - 10 }) : ""}`,
        links,
      );
    }
    if (/(what('?s| is)? )?includ|cover(ed)?|do i get/.test(q) && !/not includ|exclud/.test(q)) {
      const inc = detail.included ?? [];
      return bot(
        inc.length
          ? `${tf("pg.chat.includedIn", { name: detail.destination })}\n${inc.map((x) => `• ${x}`).join("\n")}`
          : tf("pg.chat.includedOnPage", { name: detail.destination }),
        links,
      );
    }
    if (/not includ|exclud|not cover/.test(q)) {
      const ex = detail.notIncluded ?? [];
      return bot(
        ex.length
          ? `${tf("pg.chat.notIncludedIn", { name: detail.destination })}\n${ex.map((x) => `• ${x}`).join("\n")}`
          : tf("pg.chat.exclusionsOnPage", { name: detail.destination }),
        links,
      );
    }
    if (/hotel|accommodat|where.*stay|lodging|room/.test(q)) {
      const h = detail.hotels ?? [];
      return bot(
        h.length
          ? `${tf("pg.chat.hotelsFor", { name: detail.destination })}\n${h.map((x) => `• ${hotelLine(x)}`).join("\n")}`
          : tf("pg.chat.hotelsOnPage", { name: detail.destination }),
        links,
      );
    }
    if (/highlight|what will i see|what will we see|main sights|architect/.test(q)) {
      const hl = detail.highlights ?? [];
      return bot(
        hl.length
          ? `${tf("pg.chat.highlightsOf", { name: detail.destination })}\n${hl.map((x) => `• ${x}`).join("\n")}`
          : tf("pg.chat.highlightsOnPage", { name: detail.destination }),
        links,
      );
    }
    if (/price|cost|how much|fee|package|deposit/.test(q)) {
      if (isCatalogueTrip(detail)) {
        return bot(tf("pg.chat.onRequest", { name: detail.destination }), links);
      }
      const pk = detail.packages ?? [];
      if (pk.length)
        return bot(
          `${tf("pg.chat.pricingFor", { name: detail.destination })}\n${pk.map(packageLine).join("\n")}`,
          links,
        );
      return bot(
        `${detail.destination}: ${hasPrice(detail) ? detail.price : t("pg.chat.priceOnRequest", "price on request")}${detail.dates && detail.dates !== "Dates on request" ? ` · ${detail.dates}` : ""}`,
        links,
      );
    }
    if (/how long|duration|how many days|number of days/.test(q)) {
      return bot(
        detail.duration
          ? tf("pg.chat.durationIs", { name: detail.destination, duration: localizeDuration(detail.duration) })
          : tf("pg.chat.durationOnPage", { name: detail.destination }),
        links,
      );
    }
    if (/when|date|departure|next depart|start/.test(q)) {
      const deps = detail.departures ?? [];
      if (deps.length) {
        const rows = deps
          .slice(0, 6)
          .map(
            (d) =>
              `• ${formatDateDMY(d.date) || d.date}${d.availableSlots ? ` — ${tf("pg.chat.places", { n: d.availableSlots })}` : ""}`,
          )
          .join("\n");
        return bot(`${tf("pg.chat.departuresFor", { name: detail.destination })}\n${rows}`, links);
      }
      return bot(
        `${detail.destination}: ${detail.dates && detail.dates !== "Dates on request" ? detail.dates : t("pg.chat.datesOnRequest", "dates on request — contact us and we'll tell you when new dates open.")}`,
        links,
      );
    }
    if (/availab|spot|seat|slot|place left|sold out|full/.test(q)) {
      const slots = (detail.departures ?? []).reduce((s, d) => s + (d.availableSlots || 0), 0);
      return bot(
        slots > 0
          ? tf(slots === 1 ? "pg.chat.placesLeftOne" : "pg.chat.placesLeft", { name: detail.destination, n: slots })
          : tf("pg.chat.noPlaces", { name: detail.destination }),
        links,
      );
    }
    if (/group size|how many people|travellers?|travelers?|solo|alone/.test(q)) {
      return bot(
        detail.participants
          ? `${detail.destination}: ${detail.participants}.`
          : tf("pg.chat.groupSizeOnPage", { name: detail.destination }),
        links,
      );
    }

    const facts: string[] = [
      `${detail.destination}${detail.country ? `, ${localizeCountry(detail.country)}` : ""}`,
    ];
    if (detail.dates && detail.dates !== "Dates on request")
      facts.push(tf("pg.chat.factDates", { value: detail.dates }));
    if (detail.duration) facts.push(tf("pg.chat.factDuration", { value: localizeDuration(detail.duration) }));
    if (hasPrice(detail)) facts.push(tf("pg.chat.factPrice", { value: detail.price }));
    if (detail.status) facts.push(tf("pg.chat.factStatus", { value: detail.status }));
    const intro = detail.intro ? `\n\n${clip(detail.intro, 300)}` : "";
    return bot(`${facts.join("\n")}${intro}\n\n${t("pg.chat.askAboutTrip", "Ask me about its itinerary, hotels, what's included, flight options, or ask to book!")}`, links);
  }

  // 7. CATALOGUE-WIDE QUERIES
  if (/how many|number of|count/.test(q) && /trip|tour|depart/.test(q)) {
    return bot(
      tf(scheduled.length === 1 ? "pg.chat.countOne" : "pg.chat.countMany", {
        n: scheduled.length,
        total: trips.length,
      }),
    );
  }

  const month = MONTH_NAMES.find((m) => q.includes(m));
  if (month) {
    const idx = MONTH_NAMES.indexOf(month);
    const cap = getSiteLang() === "en" ? month[0].toUpperCase() + month.slice(1) : monthLong(idx);
    const matches = scheduled.filter((t) => {
      const ds = [...(t.departures ?? []).map((d) => d.date), t.departureDate].filter(
        Boolean,
      ) as string[];
      return (
        ds.some((d) => new Date(d).getUTCMonth() === idx) ||
        (t.month || "").toLowerCase().includes(month)
      );
    });
    return matches.length
      ? bot(`${tf("pg.chat.departingIn", { month: cap })}\n${matches.map(tripSummaryLine).join("\n")}`)
      : bot(tf("pg.chat.noneIn", { month: cap }), [
          { label: tf("pg.chat.customizeFor", { month: cap }), href: "/make-your-own-trip" },
        ]);
  }

  if (/cheap|least expensive|lowest price|budget|affordab/.test(q)) {
    const priced = scheduled
      .filter((t) => priceNumber(t) != null)
      .sort((a, b) => priceNumber(a)! - priceNumber(b)!);
    return priced.length
      ? bot(
          `${t("pg.chat.cheapest", "Most affordable scheduled architecture trips:")}\n${priced.slice(0, 4).map(tripSummaryLine).join("\n")}\n\n${t("pg.chat.motFrom", "Our custom Make Your Own Trips start from €1,490 per person.")}`,
          [{ label: t("pg.chat.viewCustom", "View Custom Trips"), href: "/make-your-own-trip" }],
        )
      : bot(t("pg.chat.pricingContact", "Contact us for current tour pricing and installment schedules."));
  }

  if (/next|upcoming|soon|soonest|when.*(next|leav|go)/.test(q)) {
    // Client 02/12 §1.4: the same rule as the Next Departures page — only a
    // departure strictly after today (Europe/Madrid), soonest first.
    const upcoming = upcomingDepartures(trips);
    return upcoming.length
      ? bot(
          `${t("pg.chat.nextDepartures", "Next upcoming departures:")}\n${upcoming
            .slice(0, 5)
            .map((t) => tripSummaryLine({ ...t, dates: formatDateDMY(t.nextDepartureDate) }))
            .join("\n")}`,
          [{ label: t("pg.chat.seeNextDepartures", "See all next departures"), href: "/trips/next-departures" }],
        )
      : bot(t("pg.chat.notifyDates", "Contact our team to get notified as soon as new tour dates open."));
  }

  if (/list|show me|all trips?|what trips?|which trips?|destinations?/.test(q)) {
    return scheduled.length
      ? bot(
          `${t("pg.chat.scheduledList", "Scheduled architecture trips:")}\n${scheduled.map(tripSummaryLine).join("\n")}\n\n${tf("pg.chat.listOutro")}`,
        )
      : bot(t("pg.chat.noScheduled", "No trips have scheduled departures right now — ask about our custom trips!"), [
          { label: t("pg.chat.makeYourOwn", "Make Your Own Trip"), href: "/make-your-own-trip" },
        ]);
  }

  return bot(tf("pg.chat.fallback", { firstName }), [
    { label: t("pg.chat.recommendLink", "Recommend a Trip"), href: "#recommend" },
    { label: t("pg.chat.makeYourOwn", "Make Your Own Trip"), href: "/make-your-own-trip" },
    { label: t("pg.chat.allScheduled", "All Scheduled Tours"), href: "/trips" },
  ]);
}

const CHATBOT_CSS = `
.atc-chat, .atc-chat * { font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
.atc-chat { zoom: 1.15; }
.atc-scroll { scrollbar-width: thin; scrollbar-color: rgba(0,0,0,.22) transparent; }
.atc-scroll::-webkit-scrollbar { width: 7px; height: 7px; }
.atc-scroll::-webkit-scrollbar-thumb { background: rgba(0,0,0,.2); border-radius: 999px; }
.atc-scroll::-webkit-scrollbar-track { background: transparent; }
.atc-dot { display:inline-block; width:6px; height:6px; border-radius:999px; background: var(--ink); animation: atc-bounce 1s infinite ease-in-out; }
@keyframes atc-bounce { 0%,80%,100% { transform: translateY(0); opacity:.25 } 40% { transform: translateY(-4px); opacity:.7 } }
`;

export function HomeChatbot({ trips }: { trips: Trip[] }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  
  // Lead Capture State
  const [lead, setLead] = useState<LeadProfile>(() => {
    if (typeof window === "undefined") return { name: "", email: "", isCaptured: false };
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.name && parsed.email) {
          return { ...parsed, isCaptured: true };
        }
      }
    } catch {}
    return { name: "", email: "", isCaptured: false };
  });

  // Lead step tracker: "name" | "contact" | "ready"
  const [leadStep, setLeadStep] = useState<"name" | "contact" | "ready">(() =>
    lead.isCaptured ? "ready" : lead.name ? "contact" : "name",
  );

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (lead.isCaptured) {
      const fName = lead.name.trim().split(/\s+/)[0] || t("pg.chat.traveler", "Traveler");
      return [{ role: "bot", text: tf("pg.chat.welcomeBack", { name: fName }) }];
    }
    return [{ role: "bot", text: tf("pg.chat.welcomeNew") }];
  });

  const scrollRef = useRef<HTMLDivElement>(null);
  const ctxRef = useRef<Ctx>({});
  const detailCache = useRef<Map<string, Trip>>(new Map());
  const safeTrips = useMemo(() => trips ?? [], [trips]);

  useEffect(() => {
    if (open && scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, open, busy]);

  const getDetail = async (slug: string, fallback: Trip): Promise<Trip> => {
    if (detailCache.current.has(slug)) return detailCache.current.get(slug)!;
    try {
      const full = await fetchTrip(slug);
      const merged = full ? { ...fallback, ...full } : fallback;
      detailCache.current.set(slug, merged);
      return merged;
    } catch {
      return fallback;
    }
  };

  // Handle lead capture & conversation turn. `shown` is what the visitor's
  // bubble shows when it differs from the (English) question the bot reads —
  // translated suggestion chips and link actions.
  const handleSend = async (raw: string, shown?: string) => {
    const text = raw.trim();
    if (!text || busy) return;
    setInput("");

    // 1. LEAD CAPTURE STEP: NAME
    if (leadStep === "name") {
      setMessages((m) => [...m, { role: "user", text }]);
      // Check if user accidentally pasted email along with name
      const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
      if (emailMatch) {
        const email = emailMatch[0];
        const cleanName = text.replace(email, "").replace(/[,\-:;]/g, "").trim() || "Traveler";
        const newLead = { name: cleanName, email, isCaptured: true };
        setLead(newLead);
        setLeadStep("ready");
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(newLead));
          const [fName, ...rest] = cleanName.split(/\s+/);
          createInquiry({
            firstName: fName || "Traveler",
            lastName: rest.join(" ") || "",
            email,
            inquiryType: "Chatbot Lead Registration",
            message: `New chatbot lead registered on homepage: ${cleanName} (${email})`,
            language: "English",
            subscribeNewsletter: true,
          }).catch(() => {});
        } catch {}
        setMessages((m) => [
          ...m,
          {
            role: "bot",
            text: tf("pg.chat.allSetArchitecture", { name: cleanName }),
          },
        ]);
        return;
      }

      setLead((prev) => ({ ...prev, name: text }));
      setLeadStep("contact");
      const fName = text.split(/\s+/)[0] || "there";
      setMessages((m) => [
        ...m,
        {
          role: "bot",
          text: tf("pg.chat.niceToMeet", { name: fName }),
        },
      ]);
      return;
    }

    // 2. LEAD CAPTURE STEP: CONTACT / EMAIL
    if (leadStep === "contact") {
      setMessages((m) => [...m, { role: "user", text }]);
      const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
      if (!emailMatch) {
        setMessages((m) => [
          ...m,
          {
            role: "bot",
            text: t(
              "pg.chat.invalidEmail",
              "Please provide a valid email address (e.g. name@example.com) so our architectural travel advisors can reach you.",
            ),
          },
        ]);
        return;
      }

      const email = emailMatch[0];
      const phoneMatch = text.replace(email, "").match(/(?:\+?\d{1,3}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,9}/);
      const phone = phoneMatch ? phoneMatch[0].trim() : undefined;
      const cleanLead: LeadProfile = {
        name: lead.name || "Traveler",
        email,
        phone,
        isCaptured: true,
      };

      setLead(cleanLead);
      setLeadStep("ready");

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanLead));
        const [fName, ...rest] = cleanLead.name.split(/\s+/);
        createInquiry({
          firstName: fName || "Traveler",
          lastName: rest.join(" ") || "",
          email: cleanLead.email,
          phone: cleanLead.phone,
          inquiryType: "Chatbot Lead Registration",
          message: `New chatbot lead registered on homepage:\nName: ${cleanLead.name}\nEmail: ${cleanLead.email}${cleanLead.phone ? `\nPhone: ${cleanLead.phone}` : ""}`,
          language: "English",
          subscribeNewsletter: true,
        }).catch((err) => console.warn("[chatbot] initial lead sync:", err));
      } catch {}

      const fName = cleanLead.name.split(/\s+/)[0] || t("pg.chat.traveler", "Traveler");
      setMessages((m) => [...m, { role: "bot", text: tf("pg.chat.allSet", { name: fName }) }]);
      return;
    }

    // 3. MAIN CONVERSATION TURN
    setMessages((m) => [...m, { role: "user", text: shown ?? text }]);
    setBusy(true);
    try {
      const reply = await respond(text, safeTrips, ctxRef.current, getDetail, lead);
      setMessages((m) => [...m, reply]);
    } catch {
      setMessages((m) => [
        ...m,
        {
          role: "bot",
          text: t("pg.chat.error", "Something went wrong reading the trip data. Please try again."),
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const handleLinkClick = (e: React.MouseEvent, link: BotLink) => {
    if (link.href === "#lead") {
      e.preventDefault();
      const name = ctxRef.current.lastName;
      handleSend(
        `I would like an advisor to contact me with a quote for ${name || "this trip"}`,
        tf("pg.chat.leadRequest", { name: name ? shownName(name) : t("pg.chat.thisTrip", "this trip") }),
      );
    } else if (link.href === "#recommend") {
      e.preventDefault();
      handleSend(
        "Can you recommend a trip for me?",
        t("pg.chat.recommendRequest", "Can you recommend a trip for me?"),
      );
    }
  };

  const resetLead = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
    setLead({ name: "", email: "", isCaptured: false });
    setLeadStep("name");
    setMessages([
      {
        role: "bot",
        text: t("pg.chat.enterName", "Please enter your name to begin:"),
      },
    ]);
  };

  // Chips: the label is shown (and becomes the visitor's bubble); the bot reads
  // the English question, which its keyword matching understands.
  const lastName = ctxRef.current.lastName;
  const suggestions: { label: string; query: string }[] =
    leadStep !== "ready"
      ? []
      : lastName
      ? [
          {
            label: tf("pg.chat.sugItinerary", { name: shownName(lastName) }),
            query: `Itinerary for ${lastName}`,
          },
          { label: t("pg.chat.sugIncluded", "What's included?"), query: "What's included?" },
          { label: t("pg.chat.sugPrice", "How much is it?"), query: "How much is it?" },
          {
            label: tf("pg.chat.sugQuote", { name: shownName(lastName) }),
            query: `Request quote for ${lastName}`,
          },
        ]
      : [
          { label: t("pg.chat.sugRecommend", "Recommend a trip"), query: "Recommend a trip" },
          { label: t("pg.chat.sugCustomize", "Customize & Book trips"), query: "Customize & Book trips" },
          { label: t("pg.chat.sugFlights", "Are flights included?"), query: "Are flights included?" },
          { label: t("pg.chat.sugNext", "Next upcoming departures"), query: "Next upcoming departures" },
        ];

  const inputPlaceholder =
    leadStep === "name"
      ? t("pg.chat.placeholderName", "Please enter your full name…")
      : leadStep === "contact"
      ? t("pg.chat.placeholderEmail", "Please enter your email (e.g. alex@example.com)…")
      : t("pg.chat.placeholderAsk", "Ask about trips, custom tours, flights…");

  return (
    <>
      <style>{CHATBOT_CSS}</style>

      {!open && (
        <button
          type="button"
          aria-label={t("pg.chat.open", "Open trip assistant")}
          onClick={() => setOpen(true)}
          className="atc-chat fixed bottom-[4.5rem] md:bottom-[5rem] right-4 md:right-6 z-[60] flex h-16 w-16 items-center justify-center rounded-full bg-[var(--coral)] text-white shadow-[4px_4px_0_0_var(--ink)] ring-2 ring-[var(--paper)] transition hover:-translate-y-0.5 active:translate-y-0"
        >
          <MessageCircle className="h-7 w-7" />
        </button>
      )}

      {open && (
        <div className="atc-chat fixed bottom-[4.25rem] md:bottom-[4.75rem] right-3 md:right-5 z-[60] flex h-[min(39rem,calc(100vh-9.5rem))] w-[min(30rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-[var(--ink)] bg-[var(--paper)] shadow-[6px_6px_0_0_var(--ink)]">
          {/* Chat Header */}
          <header className="flex items-center gap-3 bg-[var(--ink)] px-5 py-3.5 text-[var(--paper)] border-b border-neutral-800">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--coral)] text-white shadow-sm">
              <MessageCircle className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="text-[16px] font-black uppercase tracking-[0.12em] text-white">
                  {t("pg.chat.title", "Trip Assistant")}
                </p>
                {lead.isCaptured && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-emerald-950 text-emerald-300 px-2 py-0.5 rounded border border-emerald-700">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>{t("pg.chat.verified", "Verified Lead")}</span>
                  </span>
                )}
              </div>
              <p className="truncate text-[12px] text-neutral-300 mt-0.5">
                {lead.isCaptured ? (
                  <span className="flex items-center gap-1">
                    <span>
                      {lead.name} · {lead.email}
                    </span>
                    <button
                      type="button"
                      onClick={resetLead}
                      title={t("pg.chat.editDetails", "Edit contact details")}
                      className="text-[var(--coral)] hover:underline ml-1 font-bold inline-flex items-center gap-0.5"
                    >
                      <Edit2 className="w-2.5 h-2.5" />
                      <span>{t("pg.chat.edit", "Edit")}</span>
                    </button>
                  </span>
                ) : (
                  <span>{t("pg.chat.subtitle", "Official Artchitectours Travel Advisor")}</span>
                )}
              </p>
            </div>
            <button
              type="button"
              aria-label={t("pg.chat.close", "Close")}
              onClick={() => setOpen(false)}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-neutral-400 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </header>

          {/* Messages Scroll Area */}
          <div
            ref={scrollRef}
            className="atc-scroll flex-1 space-y-4 overflow-y-auto bg-[oklch(0.975_0.004_90)] px-4 py-5"
          >
            {messages.map((m, i) => (
              <div
                key={i}
                className={"flex flex-col " + (m.role === "user" ? "items-end" : "items-start")}
              >
                <span
                  className={
                    "max-w-[88%] whitespace-pre-line px-4 py-3 text-[15px] leading-relaxed shadow-sm " +
                    (m.role === "user"
                      ? "rounded-2xl rounded-br-md bg-[var(--ink)] text-[var(--paper)]"
                      : "rounded-2xl rounded-bl-md border border-[var(--ink)]/15 bg-[var(--paper)] text-[var(--ink)]")
                  }
                >
                  {m.text}
                </span>

                {m.links && m.links.length > 0 && (
                  <div className="mt-2.5 flex flex-col gap-1.5 w-full max-w-[88%]">
                    {m.links.map((l, lIdx) => (
                      <a
                        key={lIdx}
                        href={l.href}
                        onClick={(e) => handleLinkClick(e, l)}
                        className={`inline-flex items-center justify-between gap-2 px-3.5 py-2 rounded-lg text-[13.5px] font-bold transition shadow-sm ${
                          l.isLeadAction || l.href === "#lead"
                            ? "bg-[var(--coral)] text-white hover:bg-[#d84e2e]"
                            : "bg-[var(--paper)] border border-[var(--ink)]/20 text-[var(--ink)] hover:border-[var(--coral)] hover:text-[var(--coral)]"
                        }`}
                      >
                        <span>{l.label}</span>
                        <ArrowRight className="w-3.5 h-3.5 flex-shrink-0" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {busy && (
              <div className="flex w-fit items-center gap-2 rounded-2xl rounded-bl-md border border-[var(--ink)]/15 bg-[var(--paper)] px-4 py-3.5 shadow-sm">
                <span className="atc-dot" />
                <span className="atc-dot" style={{ animationDelay: "0.15s" }} />
                <span className="atc-dot" style={{ animationDelay: "0.3s" }} />
              </div>
            )}
          </div>

          {/* Quick Suggestions Strip */}
          {suggestions.length > 0 && (
            <div className="atc-scroll flex gap-2 overflow-x-auto border-t border-[var(--ink)]/10 px-4 py-2.5 bg-[var(--paper)]">
              {suggestions.map((s) => (
                <button
                  key={s.query}
                  type="button"
                  onClick={() => handleSend(s.query, s.label)}
                  disabled={busy}
                  className="shrink-0 whitespace-nowrap rounded-full border border-[var(--ink)]/25 px-3.5 py-1 text-[13px] font-semibold text-[var(--ink)]/80 transition hover:border-[var(--coral)] hover:bg-[var(--coral)] hover:text-white disabled:opacity-40 cursor-pointer"
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}

          {/* Input Form */}
          <form
            className="flex items-center gap-2 border-t border-[var(--ink)]/10 p-3 bg-[var(--paper)]"
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(input);
            }}
          >
            <div className="relative flex-1">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={inputPlaceholder}
                type={leadStep === "contact" ? "email" : "text"}
                autoFocus
                className="w-full rounded-full border border-[var(--ink)]/25 bg-[var(--paper)] pl-4 pr-10 py-2.5 text-[14.5px] text-[var(--ink)] outline-none transition focus:border-[var(--coral)] focus:ring-1 focus:ring-[var(--coral)]"
              />
              {leadStep === "name" && (
                <User className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
              )}
              {leadStep === "contact" && (
                <Mail className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
              )}
            </div>

            <button
              type="submit"
              aria-label={t("pg.chat.send", "Send")}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--coral)] text-white transition hover:bg-[#d84e2e] disabled:opacity-40 shadow-sm cursor-pointer"
              disabled={!input.trim() || busy}
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
