import { Calendar, Car, Users, Tag, Clock, MapPin, Activity } from "lucide-react";
import { getSiteLang, t, tf } from "@/lib/i18n";
import { monthLong, unitWord } from "@/lib/localize";

// The trip's season months, start weekdays and activity level come from the
// admin in English ("April" / "Apr", "Monday" / "Mon", "MEDIUM"); the Spanish
// and French sites show them in their language (06/12). The English site
// keeps the admin's text exactly as typed.
const MONTH_PREFIX: Record<string, number> = {
  jan: 0, ene: 0, feb: 1, fev: 1, "fév": 1, mar: 2, apr: 3, abr: 3, avr: 3, may: 4, mai: 4,
  jun: 5, jui: 5, jul: 6, aug: 7, ago: 7, aou: 7, "aoû": 7, sep: 8, oct: 9, nov: 10, dec: 11,
  dic: 11, "déc": 11,
};
const WEEKDAY_PREFIX: Record<string, number> = {
  sun: 0, dom: 0, dim: 0, mon: 1, lun: 1, tue: 2, mar: 2, wed: 3, mie: 3, "mié": 3, mer: 3,
  thu: 4, jue: 4, jeu: 4, fri: 5, vie: 5, ven: 5, sat: 6, sab: 6, "sáb": 6, sam: 6,
};
const LEVELS: Record<string, { es: string; fr: string }> = {
  easy: { es: "fácil", fr: "facile" },
  low: { es: "bajo", fr: "faible" },
  light: { es: "ligero", fr: "léger" },
  gentle: { es: "suave", fr: "doux" },
  relaxed: { es: "relajado", fr: "détendu" },
  moderate: { es: "moderado", fr: "modéré" },
  medium: { es: "medio", fr: "moyen" },
  intermediate: { es: "intermedio", fr: "intermédiaire" },
  average: { es: "medio", fr: "moyen" },
  active: { es: "activo", fr: "actif" },
  high: { es: "alto", fr: "élevé" },
  hard: { es: "difícil", fr: "difficile" },
  difficult: { es: "difícil", fr: "difficile" },
  demanding: { es: "exigente", fr: "exigeant" },
  challenging: { es: "exigente", fr: "exigeant" },
  strenuous: { es: "intenso", fr: "intense" },
  intense: { es: "intenso", fr: "intense" },
};

/** "April" → "abril" / "avril" (English site: unchanged). */
function localizeMonthName(name: string): string {
  const lang = getSiteLang();
  if (lang === "en") return name;
  const key = name.trim().toLowerCase();
  const idx = key.startsWith("juil") ? 6 : MONTH_PREFIX[key.slice(0, 3)];
  return idx === undefined ? name : monthLong(idx, lang);
}

/** "Monday" / "Mon" → "lunes" / "lundi" (English site: unchanged). */
function localizeWeekday(name: string): string {
  const lang = getSiteLang();
  if (lang === "en") return name;
  const idx = WEEKDAY_PREFIX[name.trim().toLowerCase().slice(0, 3)];
  if (idx === undefined) return name;
  // 1 January 2023 was a Sunday: + idx days gives that weekday.
  return new Intl.DateTimeFormat(lang, { weekday: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(2023, 0, 1 + idx)),
  );
}

/** "MEDIUM" → "MEDIO" / "MOYEN" (English site: unchanged). */
function localizeActivityLevel(level: string): string {
  const lang = getSiteLang();
  if (lang === "en" || !level) return level;
  const hit = LEVELS[level.trim().toLowerCase()];
  if (!hit) return level;
  const word = hit[lang];
  return level === level.toUpperCase() ? word.toUpperCase() : word;
}

export interface MotTripHeaderProps {
  minDays?: number;
  startingPrice?: number;
  seasonMonths?: string[];
  startWeekdays?: string[];
  minPax?: number;
  maxPax?: number;
  activityLevel?: string;
  transportation?: string;
  cityNights?: Array<{ city: string; nights: number }>;
  onCustomizeClick?: () => void;
}

export function MotTripHeader({
  minDays = 5,
  startingPrice = 1500,
  seasonMonths = ["April", "May", "June", "July", "August", "September", "October"],
  startWeekdays = ["Monday", "Wednesday", "Friday"],
  minPax = 1,
  maxPax = 20,
  activityLevel = "MEDIUM",
  transportation,
  cityNights = [{ city: "Basel", nights: 2 }, { city: "La Tourette", nights: 1 }, { city: "Lyon", nights: 2 }],
  onCustomizeClick,
}: MotTripHeaderProps) {
  const seasonLabel = seasonMonths.length > 0
    ? `${localizeMonthName(seasonMonths[0])} – ${localizeMonthName(seasonMonths[seasonMonths.length - 1])}`
    : t("hm.mot.yearRound", "Year Round");

  const weekdaysLabel = startWeekdays.map(localizeWeekday).join(", ");

  const totalNights = cityNights.reduce((sum, c) => sum + (c.nights || 0), 0);

  return (
    <div className="bg-[var(--paper)] border-b border-[var(--ink)] p-4 md:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-extrabold tracking-[0.2em] uppercase text-[var(--coral)] bg-[var(--coral)]/10 px-3 py-1 rounded-full border border-[var(--coral)]/30">
            {t("hm.mot.headerEyebrow", "Make Your Own Trip · Customizer Available")}
          </span>
          <h2 className="text-xl md:text-3xl font-extrabold uppercase mt-2 text-[var(--ink)]">
            {t("hm.mot.headerTitle", "Trip Characteristics & Flexible Customization")}
          </h2>
        </div>

        {onCustomizeClick && (
          <button
            type="button"
            onClick={onCustomizeClick}
            className="px-5 py-3 rounded-md bg-[var(--coral)] text-[var(--paper)] font-extrabold uppercase text-xs md:text-sm tracking-wider border border-[var(--ink)] shadow-[3px_3px_0_0_var(--ink)] hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_var(--ink)] transition-all cursor-pointer"
          >
            {t("hm.mot.customizeBook", "Customize & Book This Trip →")}
          </button>
        )}
      </div>

      {/* Badges Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2">
        <div className="bg-[oklch(0.97_0.008_235)] p-3 rounded-md border border-[var(--ink)]/20 flex flex-col justify-center">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink)]/60 uppercase">
            <Clock className="w-3.5 h-3.5 text-[var(--coral)]" />
            <span>{t("hm.mot.duration", "Duration")}</span>
          </div>
          <span className="text-sm md:text-base font-extrabold text-[var(--ink)] mt-1 uppercase">
            {tf("hm.mot.minDays", { n: minDays ?? "", days: unitWord(minDays ?? 0, "day") })}
          </span>
        </div>

        <div className="bg-[oklch(0.97_0.008_235)] p-3 rounded-md border border-[var(--ink)]/20 flex flex-col justify-center">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink)]/60 uppercase">
            <Tag className="w-3.5 h-3.5 text-[var(--coral)]" />
            <span>{t("hm.mot.startingFrom", "Starting From")}</span>
          </div>
          <span className="text-sm md:text-base font-extrabold text-[var(--ink)] mt-1 uppercase">
            {startingPrice > 0
              ? tf("hm.mot.pricePerPerson", { price: startingPrice })
              : t("hm.mot.onRequest", "On request")}
          </span>
        </div>

        <div className="bg-[oklch(0.97_0.008_235)] p-3 rounded-md border border-[var(--ink)]/20 flex flex-col justify-center">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink)]/60 uppercase">
            <Calendar className="w-3.5 h-3.5 text-[var(--coral)]" />
            <span>{t("hm.mot.season", "Season")}</span>
          </div>
          <span className="text-xs md:text-sm font-extrabold text-[var(--ink)] mt-1 uppercase truncate" title={seasonLabel}>
            {seasonLabel}
          </span>
        </div>

        <div className="bg-[oklch(0.97_0.008_235)] p-3 rounded-md border border-[var(--ink)]/20 flex flex-col justify-center">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink)]/60 uppercase">
            <Calendar className="w-3.5 h-3.5 text-[var(--coral)]" />
            <span>{t("hm.mot.startDays", "Start Days")}</span>
          </div>
          <span className="text-xs md:text-sm font-extrabold text-[var(--ink)] mt-1 uppercase truncate" title={weekdaysLabel}>
            {weekdaysLabel}
          </span>
        </div>

        <div className="bg-[oklch(0.97_0.008_235)] p-3 rounded-md border border-[var(--ink)]/20 flex flex-col justify-center">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink)]/60 uppercase">
            <Users className="w-3.5 h-3.5 text-[var(--coral)]" />
            <span>{t("hm.mot.groupSize", "Group Size")}</span>
          </div>
          <span className="text-xs md:text-sm font-extrabold text-[var(--ink)] mt-1 uppercase">
            {tf("hm.mot.paxRange", { min: minPax, max: maxPax })}
          </span>
        </div>

        <div className="bg-[oklch(0.97_0.008_235)] p-3 rounded-md border border-[var(--ink)]/20 flex flex-col justify-center">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink)]/60 uppercase">
            <Activity className="w-3.5 h-3.5 text-[var(--coral)]" />
            <span>{t("hm.mot.activity", "Activity")}</span>
          </div>
          <span className="text-xs md:text-sm font-extrabold text-[var(--ink)] mt-1 uppercase">
            {tf("hm.mot.level", { level: localizeActivityLevel(activityLevel ?? "") })}
          </span>
        </div>

        {transportation && (
          <div className="bg-[oklch(0.97_0.008_235)] p-3 rounded-md border border-[var(--ink)]/20 flex flex-col justify-center">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink)]/60 uppercase">
              <Car className="w-3.5 h-3.5 text-[var(--coral)]" />
              <span>{t("hm.mot.transport", "Transport")}</span>
            </div>
            <span className="text-xs md:text-sm font-extrabold text-[var(--ink)] mt-1 uppercase truncate" title={transportation}>
              {transportation}
            </span>
          </div>
        )}
      </div>

      {/* City Nights Breakdown */}
      {cityNights.length > 0 && (
        <div className="bg-[var(--paper)] border border-[var(--ink)] p-3.5 rounded-md flex items-center gap-2 flex-wrap text-xs md:text-sm font-extrabold uppercase">
          <MapPin className="w-4 h-4 text-[var(--coral)] shrink-0" />
          <span className="text-[var(--ink)]/70">
            {tf("hm.mot.cityNights", { n: totalNights, nights: unitWord(totalNights, "night") })}
          </span>
          {cityNights.map((cn, i) => (
            <span key={i} className="bg-[var(--paleblue)] text-[var(--ink)] px-2.5 py-1 rounded-md border border-[var(--ink)]/30">
              {tf(cn.nights === 1 ? "hm.mot.cityNightOne" : "hm.mot.cityNightMany", {
                n: cn.nights,
                city: cn.city,
              })}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
