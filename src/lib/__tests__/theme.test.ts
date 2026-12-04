import { describe, expect, it } from "vitest";
import {
  getNextToggledTheme,
  parseThemePreference,
  resolveEffectiveTheme,
} from "@/lib/theme";

describe("theme utilities", () => {
  it("parses stored theme preferences safely", () => {
    expect(parseThemePreference("dark")).toBe("dark");
    expect(parseThemePreference("light")).toBe("light");
    expect(parseThemePreference("system")).toBe("system");
    expect(parseThemePreference("unknown")).toBe("system");
    expect(parseThemePreference(null)).toBe("system");
  });

  it("resolves effective theme from preference and OS dark mode", () => {
    expect(resolveEffectiveTheme("light", true)).toBe("light");
    expect(resolveEffectiveTheme("dark", false)).toBe("dark");
    expect(resolveEffectiveTheme("system", true)).toBe("dark");
    expect(resolveEffectiveTheme("system", false)).toBe("light");
  });

  it("toggles cleanly between light and dark", () => {
    expect(getNextToggledTheme("light")).toBe("dark");
    expect(getNextToggledTheme("dark")).toBe("light");
  });
});
