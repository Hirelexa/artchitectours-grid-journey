import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Check, Calendar as CalendarIcon } from "lucide-react";
import { formatDateDMY, parseISODate, todayISO } from "@/lib/dates";
import { getSiteLang, t } from "@/lib/i18n";
import { monthLong } from "@/lib/localize";

export interface MotCalendarPickerProps {
  availableDates: string[]; // ISO Date strings e.g. ["2027-04-05", "2027-04-07", ...]
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
  startingPrice?: number;
}

// Weeks start on Monday (European calendars, client feedback 25/11 #2.4).
// Fixed lists (not Intl) so the server and the browser print the same text.
const WEEKDAY_NAMES_BY_LANG = {
  en: ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"],
  es: ["LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM"],
  fr: ["LUN", "MAR", "MER", "JEU", "VEN", "SAM", "DIM"],
} as const;

export function MotCalendarPicker({
  availableDates,
  selectedDate,
  onSelectDate,
  startingPrice = 1250,
}: MotCalendarPickerProps) {
  // Local calendar days: `new Date("2027-04-01")` is UTC midnight, i.e. 31 March
  // (and the March page) anywhere west of Greenwich.
  const getInitialDate = () => {
    const selected = parseISODate(selectedDate);
    if (selected) return selected;
    if (availableDates && availableDates.length > 0) {
      const today = todayISO();
      const upcoming = availableDates.find((d) => d >= today) || availableDates[0];
      const d = parseISODate(upcoming);
      if (d) return d;
    }
    return new Date();
  };

  const initialDateObj = getInitialDate();

  const [currentYear, setCurrentYear] = useState<number>(
    isNaN(initialDateObj.getFullYear()) ? new Date().getFullYear() : initialDateObj.getFullYear()
  );
  const [currentMonth, setCurrentMonth] = useState<number>(
    isNaN(initialDateObj.getMonth()) ? new Date().getMonth() : initialDateObj.getMonth()
  );

  useEffect(() => {
    const d = getInitialDate();
    if (!isNaN(d.getFullYear())) {
      setCurrentYear(d.getFullYear());
      setCurrentMonth(d.getMonth());
    }
  }, [selectedDate, availableDates]);

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  // Blank cells before the 1st, Monday-first (getDay(): 0 = Sunday).
  const firstDayOfWeek = (new Date(currentYear, currentMonth, 1).getDay() + 6) % 7;

  const dateSet = new Set(availableDates);

  const daysGrid = [];
  for (let i = 0; i < firstDayOfWeek; i++) {
    daysGrid.push(null);
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const monthStr = String(currentMonth + 1).padStart(2, "0");
    const dayStr = String(d).padStart(2, "0");
    const formattedIso = `${currentYear}-${monthStr}-${dayStr}`;
    const isAvailable = dateSet.has(formattedIso);
    const isSelected = selectedDate === formattedIso;

    daysGrid.push({
      day: d,
      iso: formattedIso,
      isAvailable,
      isSelected,
    });
  }

  return (
    <div className="bg-[var(--paper)] border-2 border-[var(--ink)] p-4 md:p-6 shadow-[4px_4px_0_0_var(--ink)] space-y-4 font-mono text-[var(--ink)]">
      {/* Calendar Header / Month Nav */}
      <div className="flex items-center justify-between border-b border-[var(--ink)] pb-4">
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-5 h-5 text-[var(--coral)] stroke-[3]" />
          <div>
            <h3 className="text-sm md:text-base font-extrabold uppercase tracking-wider text-[var(--ink)]">
              {monthLong(currentMonth)} {currentYear}
            </h3>
            <p className="text-[11px] font-bold uppercase text-[var(--ink)]/60">
              {t("hm.cp.selectDate", "Select an available start date")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label={t("hm.cp.prevMonth", "Previous month")}
            className="w-8 h-8 border border-[var(--ink)] bg-[var(--paper)] shadow-[2px_2px_0_0_var(--ink)] hover:bg-[var(--coral)] hover:text-white transition flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4 stroke-[3]" />
          </button>
          <button
            type="button"
            onClick={handleNextMonth}
            aria-label={t("hm.cp.nextMonth", "Next month")}
            className="w-8 h-8 border border-[var(--ink)] bg-[var(--paper)] shadow-[2px_2px_0_0_var(--ink)] hover:bg-[var(--coral)] hover:text-white transition flex items-center justify-center cursor-pointer"
          >
            <ChevronRight className="w-4 h-4 stroke-[3]" />
          </button>
        </div>
      </div>

      {/* Weekday Headers */}
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] sm:text-xs font-extrabold uppercase text-[var(--ink)]">
        {WEEKDAY_NAMES_BY_LANG[getSiteLang()].map((w) => (
          <div key={w} className="py-1 truncate">
            {w}
          </div>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {daysGrid.map((cell, idx) => {
          if (!cell) {
            return <div key={`empty-${idx}`} className="h-10 sm:h-12 md:h-14" />;
          }

          const { day, iso, isAvailable, isSelected } = cell;

          if (!isAvailable) {
            return (
              <div
                key={iso}
                className="h-10 sm:h-12 md:h-14 border border-[var(--ink)]/15 bg-[var(--paper)]/50 flex flex-col items-center justify-center text-[var(--ink)]/25 text-[10px] sm:text-xs font-extrabold cursor-not-allowed select-none"
              >
                <span>{day}</span>
              </div>
            );
          }

          return (
            <button
              type="button"
              key={iso}
              onClick={() => onSelectDate(iso)}
              className={`h-10 sm:h-12 md:h-14 border-2 flex flex-col items-center justify-center transition-all cursor-pointer relative group ${
                isSelected
                  ? "bg-[var(--coral)] text-white border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)] sm:shadow-[3px_3px_0_0_var(--ink)]"
                  : "bg-[var(--paleblue)] text-[var(--ink)] border-[var(--ink)] shadow-[1px_1px_0_0_var(--ink)] sm:shadow-[2px_2px_0_0_var(--ink)] hover:bg-[var(--coral)] hover:text-white"
              }`}
            >
              <span className="text-[11px] sm:text-xs md:text-sm font-extrabold leading-none">{day}</span>
              {startingPrice > 0 && (
                <span className="text-[8px] sm:text-[9px] font-extrabold uppercase mt-0.5 opacity-90 leading-none">
                  €{startingPrice}
                </span>
              )}

              {isSelected && (
                <div className="absolute top-0.5 right-0.5 sm:top-1 sm:right-1 w-2.5 h-2.5 sm:w-3 sm:h-3 bg-white text-[var(--coral)] rounded-full flex items-center justify-center">
                  <Check className="w-2 h-2 sm:w-2.5 sm:h-2.5 stroke-[4]" />
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Date Indicator Banner */}
      {selectedDate && (
        <div className="bg-[var(--paleblue)] border border-[var(--ink)] p-2.5 sm:p-3 shadow-[2px_2px_0_0_var(--ink)] flex items-center justify-between text-[11px] sm:text-xs font-extrabold uppercase flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-[var(--coral)] stroke-[3] shrink-0" />
            <span>
              {t("hm.cp.selectedDate", "Selected Start Date:")}{" "}
              <strong>{formatDateDMY(selectedDate)}</strong>
            </span>
          </div>
          <span className="text-[10px] tracking-widest text-[var(--coral)]">
            {t("hm.cp.privateDeparture", "PRIVATE DEPARTURE")}
          </span>
        </div>
      )}
    </div>
  );
}
