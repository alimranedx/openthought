import { describe, expect, it } from "vitest";
import {
  adminPasswordChangeSchema,
  adminSettingsUpdateSchema,
  adminThoughtInputSchema,
  adminThoughtUpdateSchema,
  adminUserStatusSchema,
  categoryInputSchema,
  slugifyCategoryName,
} from "../admin";

describe("admin validation schemas", () => {
  it("slugifies category names cleanly", () => {
    expect(slugifyCategoryName("Love & Affection")).toBe("love-affection");
    expect(slugifyCategoryName("  Life lessons  ")).toBe("life-lessons");
  });

  it("validates category input with dynamic fields", () => {
    const parsed = categoryInputSchema.parse({
      icon: "❤️",
      nameEn: "Love & affection",
      nameBn: "ভালোবাসা ও মমতা",
      sortOrder: 2,
    });
    expect(parsed.icon).toBe("❤️");
    expect(parsed.isActive).toBe(true);
  });

  it("requires at least one category when creating an admin thought", () => {
    expect(() =>
      adminThoughtInputSchema.parse({
        content: "A meaningful sentence",
        categoryIds: [],
      })
    ).toThrow(/Select at least one category/);
  });

  it("validates thought update, user status, settings, and password schemas", () => {
    expect(adminThoughtUpdateSchema.parse({ visibility: "public" })).toEqual({
      visibility: "public",
    });
    expect(() => adminThoughtUpdateSchema.parse({})).toThrow(
      /At least one update field/
    );

    expect(adminUserStatusSchema.parse({ status: "suspended" })).toEqual({
      status: "suspended",
    });

    const settings = adminSettingsUpdateSchema.parse({
      siteTaglineEn: "Every thought deserves a place.",
      siteTaglineBn: "প্রতিটি ভাবনারই একটি জায়গা থাকা উচিত।",
      announcementEnabled: false,
      allowPublicSignup: true,
      requireModerationReview: true,
      defaultFeedPageSize: 10,
      defaultVoiceLocale: "bn-BD",
    });
    expect(settings.defaultVoiceLocale).toBe("bn-BD");

    expect(() =>
      adminPasswordChangeSchema.parse({ currentPassword: "old", newPassword: "short" })
    ).toThrow(/at least 8 characters/);
  });
});
