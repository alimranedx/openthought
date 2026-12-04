import { describe, expect, it } from "vitest";
import {
  buildFilteredThoughtsHref,
  extractSearchTerms,
  formatDateRangeText,
  getPaginationWindow,
  isValidIsoDate,
  normalizePaginationParams,
  normalizeUtcDateRange,
  parseCategoryListParams,
  parseSingleDateRangeInput,
} from "@/lib/thought-filters";

describe("date range helpers", () => {
  it("validates ISO calendar dates accurately", () => {
    expect(isValidIsoDate("2026-12-04")).toBe(true);
    expect(isValidIsoDate("2026-02-29")).toBe(false);
    expect(isValidIsoDate("2024-02-29")).toBe(true);
    expect(isValidIsoDate("2026-13-01")).toBe(false);
    expect(isValidIsoDate("12/04/2026")).toBe(false);
  });

  it("parses and orders single-input date ranges", () => {
    expect(parseSingleDateRangeInput("")).toEqual({ from: "", to: "", valid: true });
    expect(parseSingleDateRangeInput("2026-12-01 → 2026-12-04")).toEqual({
      from: "2026-12-01",
      to: "2026-12-04",
      valid: true,
    });
    expect(parseSingleDateRangeInput("2026-12-10 to 2026-12-02")).toEqual({
      from: "2026-12-02",
      to: "2026-12-10",
      valid: true,
    });
    expect(parseSingleDateRangeInput("2026-12-04")).toEqual({
      from: "2026-12-04",
      to: "2026-12-04",
      valid: true,
    });
    expect(parseSingleDateRangeInput("not-a-date")).toEqual({
      from: "",
      to: "",
      valid: false,
    });
  });

  it("formats display text and normalizes UTC bounds", () => {
    expect(formatDateRangeText("2026-12-01", "2026-12-04")).toBe("2026-12-01 → 2026-12-04");
    expect(formatDateRangeText("2026-12-01", undefined)).toBe("2026-12-01 → ...");

    const bounds = normalizeUtcDateRange("2026-12-05", "2026-12-01");
    expect(bounds.from).toBe("2026-12-01");
    expect(bounds.to).toBe("2026-12-05");
    expect(bounds.fromDate?.toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(bounds.toDate?.toISOString()).toBe("2026-12-05T23:59:59.999Z");
  });
});

describe("search, category, and pagination helpers", () => {
  it("extracts meaningful search tokens while preserving fallback when all are stop words", () => {
    expect(extractSearchTerms("quiet steps in life")).toEqual(["quiet", "steps", "life"]);
    expect(extractSearchTerms("to be or not")).toEqual(["not"]);
    expect(extractSearchTerms("to be")).toEqual(["to", "be"]);
    expect(extractSearchTerms("   ")).toEqual([]);
  });

  it("deduplicates single and comma-separated category params", () => {
    expect(parseCategoryListParams("motivation", "motivation,life-lessons,love")).toEqual([
      "motivation",
      "life-lessons",
      "love",
    ]);
    expect(parseCategoryListParams(undefined, null)).toEqual([]);
  });

  it("normalizes pagination params and builds page windows", () => {
    expect(normalizePaginationParams("0", "99")).toEqual({ page: 1, pageSize: 10 });
    expect(normalizePaginationParams("3", "5")).toEqual({ page: 3, pageSize: 5 });
    expect(getPaginationWindow(1, 1)).toEqual([1]);
    expect(getPaginationWindow(3, 6)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(getPaginationWindow(5, 10)).toEqual([1, "ellipsis", 4, 5, 6, "ellipsis", 10]);
  });

  it("builds filtered URLs preserving search, multi-category, date range, and pagination", () => {
    expect(
      buildFilteredThoughtsHref({
        lang: "bn",
        q: "quiet",
        categories: ["motivation", "life-lessons"],
        from: "2026-12-01",
        to: "2026-12-04",
        page: 2,
        perPage: 5,
        hash: "thoughts-feed",
      })
    ).toBe(
      "/?lang=bn&q=quiet&categories=motivation%2Clife-lessons&from=2026-12-01&to=2026-12-04&perPage=5&page=2#thoughts-feed"
    );
    expect(
      buildFilteredThoughtsHref({
        categories: ["motivation"],
        page: 1,
      })
    ).toBe("/?category=motivation");
  });
});
