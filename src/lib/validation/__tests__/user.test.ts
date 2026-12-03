import { describe, expect, it } from "vitest";
import {
  createCollectionSchema,
  registerSchema,
  userThoughtCreateSchema,
} from "../user";

describe("user validation schemas", () => {
  it("validates user registration input", () => {
    const parsed = registerSchema.parse({
      displayName: "Samira Chowdhury",
      username: "Samira_C",
      email: "SAMIRA@OpenThought.com",
      password: "StrongPassword123",
    });
    expect(parsed.username).toBe("samira_c");
    expect(parsed.email).toBe("samira@openthought.com");
    expect(parsed.preferredLocale).toBe("en");
  });

  it("allows quick thought capture without forcing categories", () => {
    const parsed = userThoughtCreateSchema.parse({
      content: "Half-formed idea saved quickly.",
    });
    expect(parsed.submitForPublicReview).toBe(false);
    expect(parsed.language).toBe("en");
  });

  it("validates collection creation input", () => {
    const parsed = createCollectionSchema.parse({
      title: "Life Lessons",
    });
    expect(parsed.title).toBe("Life Lessons");
  });
});
