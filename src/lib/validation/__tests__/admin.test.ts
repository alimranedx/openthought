import { describe, expect, it } from "vitest";
import {
  adminThoughtInputSchema,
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
});
