import { bn } from "./bn";
import { en } from "./en";
import type { Dictionary, Locale } from "./types";

const dictionaries: Record<Locale, Dictionary> = { en, bn };

export function isSupportedLocale(value: string | undefined | null): value is Locale {
  return value === "en" || value === "bn";
}

export function getDictionary(locale: Locale = "en"): Dictionary {
  return dictionaries[locale] ?? en;
}

export type { Dictionary, Locale };
