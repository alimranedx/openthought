"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Locale } from "@/i18n";

export interface SelectableCategoryOption {
  id: string;
  slug: string;
  icon: string;
  nameEn: string;
  nameBn: string;
  _count?: {
    thoughts: number;
  };
}

interface CategoryMultiSelectProps {
  categories: SelectableCategoryOption[];
  selectedValues: string[];
  valueKey?: "slug" | "id";
  locale?: Locale;
  onChange: (nextValues: string[]) => void;
  onApply?: (nextValues: string[]) => void;
}

/**
 * Searchable multi-select dropdown for filtering thoughts by one or more categories.
 */
export function CategoryMultiSelect({
  categories,
  selectedValues,
  valueKey = "slug",
  locale = "en",
  onChange,
  onApply,
}: CategoryMultiSelectProps) {
  const isBn = locale === "bn";
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const openedSnapshotRef = useRef<string[]>([]);

  const [isOpen, setIsOpen] = useState(false);
  const [filterText, setFilterText] = useState("");

  const getValue = (cat: SelectableCategoryOption) =>
    valueKey === "id" ? cat.id : cat.slug;

  const selectedOptions = useMemo(
    () => categories.filter((c) => selectedValues.includes(getValue(c))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [categories, selectedValues, valueKey]
  );

  const filteredCategories = useMemo(() => {
    const term = filterText.trim().toLowerCase();
    if (!term) return categories;
    return categories.filter(
      (cat) =>
        cat.nameEn.toLowerCase().includes(term) ||
        cat.nameBn.toLowerCase().includes(term) ||
        cat.slug.toLowerCase().includes(term)
    );
  }, [categories, filterText]);

  useEffect(() => {
    if (!isOpen) return;

    const handleOutside = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
        setFilterText("");
        const before = openedSnapshotRef.current.join(",");
        const after = selectedValues.join(",");
        if (before !== after) {
          onApply?.(selectedValues);
        }
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        setFilterText("");
      }
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onApply, selectedValues]);

  function openDropdown() {
    openedSnapshotRef.current = selectedValues;
    setFilterText("");
    setIsOpen(true);
    window.requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
  }

  function closeAndApply(nextValues: string[]) {
    setIsOpen(false);
    setFilterText("");
    onApply?.(nextValues);
  }

  function toggleValue(val: string) {
    const next = selectedValues.includes(val)
      ? selectedValues.filter((item) => item !== val)
      : [...selectedValues, val];
    onChange(next);
  }

  const triggerSummary =
    selectedOptions.length === 0
      ? isBn
        ? "ক্যাটাগরি বাছুন"
        : "Categories"
      : selectedOptions.length === 1
        ? `${selectedOptions[0].icon} ${isBn ? selectedOptions[0].nameBn : selectedOptions[0].nameEn}`
        : `${selectedOptions[0].icon} ${isBn ? selectedOptions[0].nameBn : selectedOptions[0].nameEn} +${selectedOptions.length - 1}`;

  return (
    <div ref={containerRef} className="relative">
      <div className="flex min-h-[38px] items-center rounded-lg border border-border bg-background pr-1.5 text-xs transition-colors focus-within:border-accent">
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-label={isBn ? "ক্যাটাগরি ফিল্টার" : "Filter categories"}
          onClick={() => (isOpen ? closeAndApply(selectedValues) : openDropdown())}
          className="flex min-w-[165px] max-w-[220px] flex-1 items-center justify-between gap-2 px-3 py-1.5 text-left"
        >
          <span
            className={`truncate ${
              selectedOptions.length > 0 ? "font-medium text-foreground" : "text-muted"
            }`}
          >
            {triggerSummary}
          </span>
          <svg
            width="12"
            height="12"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
            className={`shrink-0 text-muted transition-transform ${isOpen ? "rotate-180" : ""}`}
          >
            <path
              d="M4 6L8 10L12 6"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {selectedValues.length > 0 && (
          <button
            type="button"
            onClick={() => {
              onChange([]);
              closeAndApply([]);
            }}
            aria-label={isBn ? "ক্যাটাগরি ফিল্টার মুছুন" : "Clear selected categories"}
            className="shrink-0 rounded p-0.5 text-muted hover:bg-subtle hover:text-foreground"
          >
            ×
          </button>
        )}
      </div>

      {isOpen && (
        <div
          role="dialog"
          aria-label={isBn ? "একাধিক ক্যাটাগরি নির্বাচন করুন" : "Select categories"}
          className="absolute left-0 top-full z-30 mt-1.5 w-72 rounded-xl border border-border bg-surface p-2.5 shadow-lg sm:w-80"
        >
          <div className="mb-2">
            <input
              ref={searchInputRef}
              type="search"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder={isBn ? "ক্যাটাগরি খুঁজুন..." : "Search categories..."}
              aria-label={isBn ? "ক্যাটাগরি খুঁজুন" : "Search categories"}
              className="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-xs text-foreground placeholder:text-muted outline-none focus:border-accent"
            />
          </div>

          <div role="listbox" aria-multiselectable="true" className="max-h-56 space-y-0.5 overflow-y-auto pr-0.5">
            {filteredCategories.length === 0 ? (
              <p className="px-2 py-4 text-center text-xs text-muted">
                {isBn ? "কোনো ক্যাটাগরি পাওয়া যায়নি" : "No matching categories"}
              </p>
            ) : (
              filteredCategories.map((cat) => {
                const value = getValue(cat);
                const checked = selectedValues.includes(value);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="option"
                    aria-selected={checked}
                    onClick={() => toggleValue(value)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                      checked
                        ? "bg-accent-soft font-medium text-accent"
                        : "text-foreground hover:bg-subtle"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] ${
                          checked
                            ? "border-accent bg-accent text-white"
                            : "border-[var(--border-strong)] bg-background"
                        }`}
                      >
                        {checked ? "✓" : ""}
                      </span>
                      <span className="shrink-0">{cat.icon}</span>
                      <span className="truncate">{isBn ? cat.nameBn : cat.nameEn}</span>
                    </span>
                    {cat._count !== undefined && (
                      <span className="shrink-0 text-[11px] text-muted">
                        ({cat._count.thoughts})
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>

          <div className="mt-2 flex items-center justify-between gap-2 border-t border-border pt-2 text-[11px]">
            <span className="text-muted">
              {selectedValues.length} {isBn ? "টি নির্বাচিত" : "selected"}
            </span>
            <div className="flex items-center gap-1.5">
              {selectedValues.length > 0 && (
                <button
                  type="button"
                  onClick={() => onChange([])}
                  className="rounded px-2 py-1 text-muted hover:bg-subtle hover:text-foreground"
                >
                  {isBn ? "সব মুছুন" : "Clear"}
                </button>
              )}
              <button
                type="button"
                onClick={() => closeAndApply(selectedValues)}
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
