import { describe, expect, it } from "vitest";
import {
  appendSpokenText,
  calculateProgressPercent,
  DEFAULT_SYSTEM_SETTINGS,
  getActiveAnnouncementText,
  parseSystemSettingsRows,
  resolveSpeechLocale,
  serializeSystemSettings,
} from "@/lib/admin-utils";

describe("admin progress and voice helpers", () => {
  it("calculates clamped progress percentages", () => {
    expect(calculateProgressPercent(0, 0)).toBe(0);
    expect(calculateProgressPercent(4, 5)).toBe(80);
    expect(calculateProgressPercent(10, 4)).toBe(100);
    expect(calculateProgressPercent(-2, 10)).toBe(0);
  });

  it("appends spoken English and Bangla text cleanly", () => {
    expect(appendSpokenText("", "  Quiet morning  ")).toBe("Quiet morning");
    expect(appendSpokenText("Quiet morning", "thought")).toBe("Quiet morning thought");
    expect(appendSpokenText("নীরব সকাল", "ভাবনা")).toBe("নীরব সকাল ভাবনা");
    expect(appendSpokenText("নীরব সকাল", "।")).toBe("নীরব সকাল।");
  });

  it("resolves speech recognition locale for Bangla and English", () => {
    expect(resolveSpeechLocale("bn")).toBe("bn-BD");
    expect(resolveSpeechLocale("en")).toBe("en-US");
    expect(resolveSpeechLocale("mixed", "bn-BD")).toBe("bn-BD");
    expect(resolveSpeechLocale("banglish", "bn-BD")).toBe("bn-BD");
    expect(resolveSpeechLocale("bn", "en-US")).toBe("bn-BD");
    expect(resolveSpeechLocale("en", "bn-BD")).toBe("en-US");
  });
});

describe("dynamic system settings helpers", () => {
  it("round-trips system settings through key/value serialization", () => {
    const custom = {
      ...DEFAULT_SYSTEM_SETTINGS,
      announcementEnabled: true,
      announcementTextEn: "Welcome to OpenThought",
      announcementTextBn: "ওপেনথটে স্বাগতম",
      allowPublicSignup: false,
      defaultFeedPageSize: 5 as const,
      defaultVoiceLocale: "bn-BD" as const,
    };

    const rows = serializeSystemSettings(custom);
    const parsed = parseSystemSettingsRows(rows);
    expect(parsed).toEqual(custom);
    expect(getActiveAnnouncementText(parsed, "en")).toBe("Welcome to OpenThought");
    expect(getActiveAnnouncementText(parsed, "bn")).toBe("ওপেনথটে স্বাগতম");
  });

  it("falls back cleanly to defaults when rows are empty", () => {
    const parsed = parseSystemSettingsRows([]);
    expect(parsed).toEqual(DEFAULT_SYSTEM_SETTINGS);
    expect(getActiveAnnouncementText(parsed, "en")).toBeNull();
  });
});
