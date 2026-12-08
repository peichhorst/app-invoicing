"use client";

import { DayPicker, type NavProps, useDayPicker } from "react-day-picker";
import { useCallback, useMemo, type MouseEvent } from "react";

type CalendarPickerProps = {
  availableDates: string[];
  selectedDate: string | Date | undefined;
  onSelect: (iso: string | undefined) => void;
  visibleMonth?: Date;
  onMonthChange?: (month: Date | undefined) => void;
  allowUnavailableSelection?: boolean;
  bookedOutDates?: string[];
  timeZone?: string;
  allowBookedOutSelection?: boolean;
};

const pad = (value: number) => value.toString().padStart(2, "0");
const toLocalDateKey = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const toUtcDateKey = (date: Date) =>
  `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;

function CalendarNavigation({
  onPreviousClick,
  onNextClick,
  className,
  style,
}: NavProps) {
  const { months, nextMonth, previousMonth, goToMonth, labels } = useDayPicker();
  const currentMonth = months[0]?.date ?? new Date();

  const handlePreviousClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      if (!previousMonth) return;
      goToMonth(previousMonth);
      onPreviousClick?.(event);
    },
    [goToMonth, onPreviousClick, previousMonth],
  );

  const handleNextClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      if (!nextMonth) return;
      goToMonth(nextMonth);
      onNextClick?.(event);
    },
    [goToMonth, nextMonth, onNextClick],
  );

  const rootClassName = ["flex w-full items-center justify-between mb-4 px-2", className]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={rootClassName} style={style}>
      <button
        type="button"
        onClick={handlePreviousClick}
        disabled={!previousMonth}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 bg-white shadow-sm transition hover:bg-zinc-100 focus-visible:border-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 text-zinc-700"
        aria-label={labels.labelPrevious(previousMonth)}
      >
        {"\u2190"}
      </button>
      <h2 className="text-lg font-semibold text-center flex-1 text-slate-900">
        {currentMonth.toLocaleString("default", { month: "long", year: "numeric" })}
      </h2>
      <button
        type="button"
        onClick={handleNextClick}
        disabled={!nextMonth}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 bg-white shadow-sm transition hover:bg-zinc-100 focus-visible:border-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 ml-auto text-zinc-700"
        aria-label={labels.labelNext(nextMonth)}
      >
        {"\u2192"}
      </button>
    </div>
  );
}

export default function CalendarPicker({
  availableDates,
  selectedDate,
  onSelect,
  visibleMonth,
  onMonthChange,
  allowUnavailableSelection = false,
  bookedOutDates = [],
  timeZone = "UTC",
  allowBookedOutSelection = false,
}: CalendarPickerProps) {
  void allowUnavailableSelection;
  void allowBookedOutSelection;
  void timeZone;

  const isLoaded = Array.isArray(availableDates) && Array.isArray(bookedOutDates) && availableDates.length > 0;

  if (!isLoaded) {
    return (
      <div className="w-full rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm text-center text-zinc-500">
        Loading calendar data...
      </div>
    );
  }

  const availableSet = useMemo(() => {
    const set = new Set<string>();
    const bookedSet = new Set(bookedOutDates ?? []);
    availableDates.forEach((dateStr) => {
      if (bookedSet.has(dateStr)) return;
      set.add(dateStr);
    });
    return set;
  }, [availableDates, bookedOutDates]);

  const bookedOutSet = useMemo(() => new Set(bookedOutDates ?? []), [bookedOutDates]);

  const knownDateKeys = useMemo(() => {
    const keys = new Set<string>();
    availableSet.forEach((key) => keys.add(key));
    bookedOutSet.forEach((key) => keys.add(key));
    return keys;
  }, [availableSet, bookedOutSet]);

  const resolveDateKey = useCallback(
    (date: Date | undefined): string => {
      if (!date) return "";
      const localKey = toLocalDateKey(date);
      const utcKey = toUtcDateKey(date);
      if (localKey === utcKey) return localKey;
      if (knownDateKeys.has(localKey) && !knownDateKeys.has(utcKey)) return localKey;
      if (knownDateKeys.has(utcKey) && !knownDateKeys.has(localKey)) return utcKey;
      return localKey;
    },
    [knownDateKeys],
  );

  const selectedIso = useMemo(() => {
    if (!selectedDate) return "";
    if (typeof selectedDate === "string") return selectedDate;
    return resolveDateKey(selectedDate);
  }, [resolveDateKey, selectedDate]);

  const currentMonth = visibleMonth || new Date();

  return (
    <div className="w-full rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
      <DayPicker
        components={{ Nav: CalendarNavigation }}
        mode="single"
        month={visibleMonth}
        selected={(() => {
          if (!selectedDate) return undefined;
          if (typeof selectedDate === "string") {
            const [year, month, day] = selectedDate.split("-").map(Number);
            return new Date(year, month - 1, day, 12, 0, 0, 0);
          }
          return selectedDate;
        })()}
        showOutsideDays={false}
        onMonthChange={onMonthChange}
        onSelect={(date) => {
          if (!date) {
            onSelect(undefined);
            return;
          }
          onSelect(resolveDateKey(date));
        }}
        disabled={() => false}
        modifiers={{
          bookedOut: (date) => {
            const iso = resolveDateKey(date);
            const inMonth =
              date.getFullYear() === currentMonth.getFullYear() && date.getMonth() === currentMonth.getMonth();
            return bookedOutSet.has(iso) && inMonth;
          },
          available: (date) => {
            const iso = resolveDateKey(date);
            const inMonth =
              date.getFullYear() === currentMonth.getFullYear() && date.getMonth() === currentMonth.getMonth();
            return availableSet.has(iso) && !bookedOutSet.has(iso) && inMonth && iso !== selectedIso;
          },
          unavailable: (date) => {
            const iso = resolveDateKey(date);
            const inMonth =
              date.getFullYear() === currentMonth.getFullYear() && date.getMonth() === currentMonth.getMonth();
            return !availableSet.has(iso) && !bookedOutSet.has(iso) && inMonth;
          },
        }}
        modifiersClassNames={{
          bookedOut: "!bg-rose-100 !text-rose-700 font-semibold booked-out-day",
          available: "!bg-green-100 available-day",
          unavailable: "!bg-white !text-zinc-400 cursor-not-allowed unavailable-day",
          outside:
            "bg-white text-zinc-400 opacity-80 hover:!bg-white pointer-events-none !border-transparent !bg-white",
          selected: "available-day-selected",
        }}
        classNames={{
          root: "w-full",
          months: "w-full flex flex-col gap-2",
          month: "w-full",
          month_caption: "hidden",
          month_grid: "grid w-full",
          weekdays: "grid grid-cols-7 gap-0 py-2",
          weekday: "text-center text-zinc-500 text-xs font-semibold tracking-widest",
          week: "grid grid-cols-7 gap-0",
          day: "h-12 border-r border-b border-zinc-200 bg-white text-sm text-zinc-900 transition-colors rounded-none relative",
          day_outside:
            "text-zinc-400 opacity-60 cursor-not-allowed bg-white border-transparent rounded-none",
          day_button:
            "w-full h-full flex items-center justify-center transition duration-100 ease-in rounded-none transform relative z-10",
          day_disabled:
            "cursor-not-allowed opacity-60 text-zinc-400 bg-white border-transparent rounded-none",
        }}
        className="w-full"
      />
    </div>
  );
}
