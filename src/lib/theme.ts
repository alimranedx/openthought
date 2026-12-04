export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "openthought-theme";
export const THEME_CHANGE_EVENT = "openthought-theme-change";

/**
 * Validates and normalizes an untrusted stored theme value.
 */
export function parseThemePreference(raw: string | null | undefined): ThemePreference {
  if (raw === "light" || raw === "dark" || raw === "system") {
    return raw;
  }
  return "system";
}

/**
 * Resolves a ThemePreference ("light" | "dark" | "system") to a concrete theme.
 */
export function resolveEffectiveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean
): ResolvedTheme {
  if (preference === "dark") return "dark";
  if (preference === "light") return "light";
  return systemPrefersDark ? "dark" : "light";
}

/**
 * Returns the next explicit theme when toggling from the current resolved theme.
 */
export function getNextToggledTheme(resolved: ResolvedTheme): "light" | "dark" {
  return resolved === "dark" ? "light" : "dark";
}

/**
 * Applies the resolved theme class ("light" | "dark") to the root document element.
 */
export function applyThemeToDocument(preference: ThemePreference): ResolvedTheme {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return preference === "dark" ? "dark" : "light";
  }
  const prefersDark =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  const resolved = resolveEffectiveTheme(preference, prefersDark);
  const root = document.documentElement;
  root.classList.remove("light", "dark");
  root.classList.add(resolved);
  root.style.colorScheme = resolved;
  return resolved;
}

/**
 * Persists the user's theme preference in localStorage and notifies subscribers.
 */
export function setStoredThemePreference(next: ThemePreference): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Ignore storage access errors in restricted contexts.
  }
  applyThemeToDocument(next);
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

/**
 * Reads the persisted theme preference from localStorage safely.
 */
export function getStoredThemePreference(): ThemePreference {
  if (typeof window === "undefined") return "system";
  try {
    return parseThemePreference(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return "system";
  }
}

/**
 * Inline pre-paint script string to avoid theme flicker on initial page load.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var k="${THEME_STORAGE_KEY}";var p=localStorage.getItem(k);var d=p==="dark"||(p!=="light"&&window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.remove("light","dark");r.classList.add(d?"dark":"light");r.style.colorScheme=d?"dark":"light";}catch(e){}})();`;
