"use client";

import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/i18n";
import {
  formatDateRangeText,
  isValidIsoDate,
  parseSingleDateRangeInput,
} from "@/lib/thought-filters";

interface DateRangeInputProps {
  from: string;
  to: string;
  locale?: Locale;
  onChange: (next: { from: string; to: string }) => void;
  onApply?: (next: { from: string; to: string }) => void;
}

const WEEKDAYS_EN = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS_EN = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function toUtcIsoDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addUtcDays(date: Date, days: number): Date {
  const copy = new Date(date.getTime());
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
}

function getMonthViewFromIso(iso?: string): { year: number; month: number } {
  if (iso && isValidIsoDate(iso)) {
    const [y, m] = iso.split("-").map(Number);
    return { year: y, month: m - 1 };
  }
  const now = new Date();
  return { year: now.getUTCFullYear(), month: now.getUTCMonth() };
}

function buildCalendarDays(year: number, month: number): (string | null)[] {
  const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells: (string | null)[] = Array.from({ length: firstWeekday }, () => null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    const mStr = String(month + 1).padStart(2, "0");
    const dStr = String(day).padStart(2, "0");
    cells.push(`${year}-${mStr}-${dStr}`);
  }
  return cells;
}

/**
 * Single unified input control for selecting a UTC date range (From -> To),
 * supporting both direct text entry and an interactive calendar range popover.
 */
export function DateRangeInput({
  from,
  to,
  locale = "en",
  onChange,
  onApply,
}: DateRangeInputProps) {
  const isBn = locale === "bn";
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [editingText, setEditingText] = useState<string | null>(null);
  const [inputInvalid, setInputInvalid] = useState(false);
  const [draftFrom, setDraftFrom] = useState(from);
  const [draftTo, setDraftTo] = useState(to);
  const [hoverIso, setHoverIso] = useState("");
  const [viewMonth, setViewMonth] = useState(() => getMonthViewFromIso(from || to));

  const openPopover = () => {
    setDraftFrom(from);
    setDraftTo(to);
    setHoverIso("");
    setViewMonth(getMonthViewFromIso(from || to));
    setIsOpen(true);
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
        setEditingText(null);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        setEditingText(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const displayValue = editingText !== null ? editingText : formatDateRangeText(from, to);
  const hasValue = Boolean(from || to);
  const todayIso = toUtcIsoDate(new Date());

  function commitRange(nextFrom: string, nextTo: string, triggerApply = false) {
    const clean =
      nextFrom && nextTo && nextFrom > nextTo
        ? { from: nextTo, to: nextFrom }
        : { from: nextFrom, to: nextTo };
    setDraftFrom(clean.from);
    setDraftTo(clean.to);
    setInputInvalid(false);
    setEditingText(null);
    onChange(clean);
    if (triggerApply) {
      onApply?.(clean);
      setIsOpen(false);
    }
  }

  function handleTextChange(value: string) {
    setEditingText(value);
    const parsed = parseSingleDateRangeInput(value);
    setInputInvalid(!parsed.valid);
    if (parsed.valid) {
      setDraftFrom(parsed.from);
      setDraftTo(parsed.to);
      if (parsed.from) {
        setViewMonth(getMonthViewFromIso(parsed.from));
      }
      onChange({ from: parsed.from, to: parsed.to });
    }
  }

  function handleTextBlur() {
    if (editingText === null) return;
    const parsed = parseSingleDateRangeInput(editingText);
    if (parsed.valid) {
      setInputInvalid(false);
      setEditingText(null);
      onChange({ from: parsed.from, to: parsed.to });
    }
  }

  function handleDayClick(dayIso: string) {
    if (!draftFrom || (draftFrom && draftTo)) {
      setDraftFrom(dayIso);
      setDraftTo("");
      setHoverIso("");
      onChange({ from: dayIso, to: "" });
      return;
    }

    const ordered =
      dayIso < draftFrom
        ? { from: dayIso, to: draftFrom }
        : { from: draftFrom, to: dayIso };
    commitRange(ordered.from, ordered.to, false);
  }

  function applyPreset(preset: "today" | "7d" | "30d" | "month") {
    const now = new Date();
    const end = toUtcIsoDate(now);
    let start = end;
    if (preset === "7d") {
      start = toUtcIsoDate(addUtcDays(now, -6));
    } else if (preset === "30d") {
      start = toUtcIsoDate(addUtcDays(now, -29));
    } else if (preset === "month") {
      start = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}-01`;
    }
    setViewMonth(getMonthViewFromIso(start));
    commitRange(start, end, true);
  }

  function shiftMonth(delta: number) {
    setViewMonth((prev) => {
      const next = new Date(Date.UTC(prev.year, prev.month + delta, 1));
      return { year: next.getUTCFullYear(), month: next.getUTCMonth() };
    });
  }

  const calendarCells = buildCalendarDays(viewMonth.year, viewMonth.month);
  const previewStart =
    draftFrom && !draftTo && hoverIso
      ? hoverIso < draftFrom
        ? hoverIso
        : draftFrom
      : draftFrom;
  const previewEnd =
    draftFrom && !draftTo && hoverIso
      ? hoverIso < draftFrom
        ? draftFrom
        : hoverIso
      : draftTo;

  return (
    <div ref={containerRef} className="relative">
      <div
        className={`flex min-h-[38px] items-center gap-1.5 rounded-lg border bg-background px-2.5 text-xs transition-colors focus-within:border-accent ${
          inputInvalid ? "border-red-500" : "border-border"
        }`}
      >
        <button
          type="button"
          onClick={() => (isOpen ? setIsOpen(false) : openPopover())}
          aria-label={isBn ? "তারিখের সীমা ক্যালেন্ডার খুলুন" : "Open date range calendar"}
          className="shrink-0 text-muted hover:text-foreground"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
          >
            <rect
              x="2"
              y="3"
              width="12"
              height="11"
              rx="1.5"
              stroke="currentColor"
              strokeWidth="1.4"
            />
            <path d="M2 6.5H14" stroke="currentColor" strokeWidth="1.4" />
            <path
              d="M5.25 1.75V4M10.75 1.75V4"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>
        </button>

        <input
          type="text"
          aria-label={isBn ? "তারিখ থেকে তারিখ" : "Date range (from date to date)"}
          value={displayValue}
          onFocus={openPopover}
          onClick={() => {
            if (!isOpen) openPopover();
          }}
          onChange={(e) => handleTextChange(e.target.value)}
          onBlur={handleTextBlur}
          onKeyDown={(e) => {
            if (e.key === "Enter" && editingText !== null) {
              const parsed = parseSingleDateRangeInput(editingText);
              if (parsed.valid) {
                e.preventDefault();
                commitRange(parsed.from, parsed.to, true);
              }
            }
          }}
          placeholder={isBn ? "তারিখ থেকে – তারিখ পর্যন্ত" : "From date – To date"}
          className="w-full min-w-[175px] bg-transparent py-1.5 text-xs text-foreground placeholder:text-muted outline-none"
        />

        {hasValue && (
          <button
            type="button"
            onClick={() => commitRange("", "", true)}
            aria-label={isBn ? "তারিখের সীমা মুছুন" : "Clear date range"}
            className="shrink-0 rounded p-0.5 text-muted hover:bg-subtle hover:text-foreground"
          >
            ×
          </button>
        )}
      </div>

      {isOpen && (
        <div
          role="dialog"
          aria-label={isBn ? "তারিখ থেকে তারিখ নির্বাচন করুন" : "Select date range"}
          className="absolute left-0 top-full z-30 mt-1.5 w-[296px] rounded-xl border border-border bg-surface p-3.5 shadow-lg"
        >
          {/* Quick presets */}
          <div className="mb-3 flex flex-wrap gap-1.5">
            {[
              { id: "today" as const, en: "Today", bn: "আজ" },
              { id: "7d" as const, en: "Last 7d", bn: "৭ দিন" },
              { id: "30d" as const, en: "Last 30d", bn: "৩০ দিন" },
              { id: "month" as const, en: "This month", bn: "এই মাস" },
            ].map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className="rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-medium text-muted transition-colors hover:border-[var(--border-strong)] hover:bg-subtle hover:text-foreground"
              >
                {isBn ? preset.bn : preset.en}
              </button>
            ))}
          </div>

          {/* Month navigation */}
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border text-xs text-muted hover:bg-subtle hover:text-foreground"
            >
              ‹
            </button>
            <span className="text-xs font-semibold text-foreground">
              {MONTHS_EN[viewMonth.month]} {viewMonth.year}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border text-xs text-muted hover:bg-subtle hover:text-foreground"
            >
              ›
            </button>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-muted">
            {WEEKDAYS_EN.map((day) => (
              <span key={day} className="py-1">
                {day}
              </span>
            ))}
          </div>

          {/* Calendar grid */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {calendarCells.map((dayIso, idx) => {
              if (!dayIso) {
                return <span key={`empty-${idx}`} />;
              }
              const dayNum = Number(dayIso.slice(-2));
              const isEdge = dayIso === previewStart || dayIso === previewEnd;
              const isInRange =
                Boolean(previewStart && previewEnd) &&
                dayIso > previewStart &&
                dayIso < previewEnd;
              const isToday = dayIso === todayIso;

              return (
                <button
                  key={dayIso}
                  type="button"
                  onClick={() => handleDayClick(dayIso)}
                  onMouseEnter={() => {
                    if (draftFrom && !draftTo) setHoverIso(dayIso);
                  }}
                  className={`h-8 rounded-md text-xs transition-colors ${
                    isEdge
                      ? "bg-accent font-semibold text-white"
                      : isInRange
                        ? "bg-accent-soft font-medium text-accent"
                        : "text-foreground hover:bg-subtle"
                  } ${isToday && !isEdge ? "ring-1 ring-[var(--border-strong)]" : ""}`}
                >
                  {dayNum}
                </button>
              );
            })}
          </div>

          {/* Summary & actions */}
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-2.5 text-[11px]">
            <span className="truncate text-muted">
              {draftFrom && draftTo
                ? `${draftFrom} → ${draftTo}`
                : draftFrom
                  ? isBn
                    ? `${draftFrom} → শেষ তারিখ`
                    : `${draftFrom} → pick end`
                  : isBn
                    ? "শুরুর তারিখ বাছুন"
                    : "YYYY-MM-DD – YYYY-MM-DD"}
            </span>
            <div className="flex shrink-0 items-center gap-1.5">
              {(draftFrom || draftTo) && (
                <button
                  type="button"
                  onClick={() => commitRange("", "", true)}
                  className="rounded px-2 py-1 text-muted hover:bg-subtle hover:text-foreground"
                >
                  {isBn ? "মুছুন" : "Clear"}
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  commitRange(draftFrom, draftTo || draftFrom, true)
                }
                className="rounded-md bg-accent px-2.5 py-1 font-medium text-white hover:opacity-90"
              >
                {isBn ? "প্রয়োগ" : "Apply"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
