import { describe, expect, it } from "vitest";
import { formatUtcDate, formatUtcDateTime } from "../format-date";

describe("formatUtcDate", () => {
  it("formats ISO timestamps deterministically in UTC", () => {
    expect(formatUtcDate("2026-12-03T18:30:00.000Z")).toBe("Dec 3, 2026");
    expect(formatUtcDateTime("2026-12-03T18:30:00.000Z")).toContain("Dec 3, 2026");
  });
});
