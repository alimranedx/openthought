import { describe, expect, it } from "vitest";
import { getDictionary, isSupportedLocale } from "../index";

describe("i18n", () => {
  it("returns English and Bangla dictionaries with OpenThought branding", () => {
    const en = getDictionary("en");
    const bn = getDictionary("bn");

    expect(en.brand.name).toBe("OpenThought");
    expect(en.brand.domain).toBe("openthought.com");
    expect(en.brand.tagline).toBe("Every thought deserves a place.");

    expect(bn.brand.name).toBe("OpenThought");
    expect(bn.brand.tagline).toContain("প্রতিটি ভাবনারই");
    expect(bn.capture.prompt).toBe("মনে কী ভাবনা আসছে?");
  });

  it("validates supported locales", () => {
    expect(isSupportedLocale("en")).toBe(true);
    expect(isSupportedLocale("bn")).toBe(true);
    expect(isSupportedLocale("fr")).toBe(false);
    expect(isSupportedLocale(undefined)).toBe(false);
  });
});
