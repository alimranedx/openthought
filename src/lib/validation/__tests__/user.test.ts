import { describe, expect, it } from "vitest";
import {
  createCollectionSchema,
  createGroupSchema,
  joinGroupSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
  userThoughtCreateSchema,
  userThoughtUpdateSchema,
} from "../user";

describe("user validation schemas", () => {
  it("validates user registration input with optional normalized phone", () => {
    const parsed = registerSchema.parse({
      displayName: "Samira Chowdhury",
      username: "Samira_C",
      email: "SAMIRA@OpenThought.com",
      phone: "01711-000001",
      password: "StrongPassword123",
    });
    expect(parsed.username).toBe("samira_c");
    expect(parsed.email).toBe("samira@openthought.com");
    expect(parsed.phone).toBe("+8801711000001");
    expect(parsed.preferredLocale).toBe("en");
  });

  it("allows quick thought capture without forcing categories and defaults workflow statuses", () => {
    const parsed = userThoughtCreateSchema.parse({
      content: "Half-formed idea saved quickly.",
    });
    expect(parsed.submitForPublicReview).toBe(false);
    expect(parsed.language).toBe("en");
    expect(parsed.isFavorite).toBe(false);
    expect(parsed.usageStatus).toBe("unused");
  });

  it("validates profile update and login identifier schemas", () => {
    const profile = updateProfileSchema.parse({
      displayName: "Samira C.",
      phone: "",
    });
    expect(profile.phone).toBeNull();
    expect(loginSchema.parse({ identifier: "01711000001", password: "secret" }).identifier).toBe(
      "01711000001"
    );
  });

  it("validates thought visibility, favorite, usage status, and group schemas", () => {
    const update = userThoughtUpdateSchema.parse({
      visibility: "group",
      groupId: "grp_123",
      isFavorite: true,
      usageStatus: "next_use",
    });
    expect(update.visibility).toBe("group");
    expect(update.isFavorite).toBe(true);
    expect(update.usageStatus).toBe("next_use");

    const group = createGroupSchema.parse({ name: "Dhaka Writers" });
    expect(group.name).toBe("Dhaka Writers");
    expect(joinGroupSchema.parse({ inviteCode: "ot-dhaka1" }).inviteCode).toBe("OT-DHAKA1");
  });

  it("validates collection creation input", () => {
    const parsed = createCollectionSchema.parse({
      title: "Life Lessons",
    });
    expect(parsed.title).toBe("Life Lessons");
  });
});
