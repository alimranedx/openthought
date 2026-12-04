import { describe, expect, it } from "vitest";
import {
  buildHomeHref,
  normalizeWheelDelta,
  wrapScrollOffset,
} from "@/components/thought/category-slider-utils";

describe("buildHomeHref", () => {
  it("returns root path for default English locale with no category", () => {
    expect(buildHomeHref({ lang: "en" })).toBe("/");
    expect(buildHomeHref({})).toBe("/");
  });

  it("includes lang=bn and category query parameters when provided", () => {
    expect(buildHomeHref({ lang: "bn" })).toBe("/?lang=bn");
    expect(buildHomeHref({ lang: "en", category: "motivation" })).toBe("/?category=motivation");
    expect(buildHomeHref({ lang: "bn", category: "love-affection" })).toBe(
      "/?lang=bn&category=love-affection"
    );
  });
});

describe("wrapScrollOffset", () => {
  it("wraps positive and negative offsets within [0, loopWidth)", () => {
    expect(wrapScrollOffset(0, 1000)).toBe(0);
    expect(wrapScrollOffset(250, 1000)).toBe(250);
    expect(wrapScrollOffset(1000, 1000)).toBe(0);
    expect(wrapScrollOffset(1250, 1000)).toBe(250);
    expect(wrapScrollOffset(-100, 1000)).toBe(900);
    expect(wrapScrollOffset(-2100, 1000)).toBe(900);
  });

  it("returns 0 when loopWidth is invalid or non-positive", () => {
    expect(wrapScrollOffset(120, 0)).toBe(0);
    expect(wrapScrollOffset(120, -50)).toBe(0);
    expect(wrapScrollOffset(120, Number.NaN)).toBe(0);
  });
});

describe("normalizeWheelDelta", () => {
  it("uses vertical wheel delta when dominant and preserves horizontal delta when larger", () => {
    expect(normalizeWheelDelta(0, 100, 0, 800)).toBe(100);
    expect(normalizeWheelDelta(0, -100, 0, 800)).toBe(-100);
    expect(normalizeWheelDelta(-45, 10, 0, 800)).toBe(-45);
    expect(normalizeWheelDelta(0, 0, 0, 800)).toBe(0);
  });

  it("scales line and page delta modes to pixels", () => {
    expect(normalizeWheelDelta(0, 3, 1, 800)).toBe(72);
    expect(normalizeWheelDelta(0, -1, 2, 640)).toBe(-640);
    expect(normalizeWheelDelta(0, 1, 2, 0)).toBe(320);
  });
});
