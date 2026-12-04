import { describe, expect, it } from "vitest";
import { BANGLADESH_THOUGHTS } from "../../../prisma/seeds/bangladesh-thoughts";

const ALL_CATEGORY_SLUGS = [
  "something-meaningful",
  "love-and-affection",
  "sadness-and-emotions",
  "motivation",
  "life-lessons",
  "relationships",
  "happiness",
  "indirect-messages",
  "gratitude",
  "hope-and-courage",
  "self-reflection",
  "loneliness-and-healing",
  "memories-and-nostalgia",
  "quotes-and-passages",
  "family-and-friendship",
  "everyday-moments",
];

describe("Bangladesh perspective thought seed dataset", () => {
  it("contains at least 200 unique thoughts", () => {
    expect(BANGLADESH_THOUGHTS.length).toBeGreaterThanOrEqual(200);
    const ids = new Set(BANGLADESH_THOUGHTS.map((t) => t.publicId));
    expect(ids.size).toBe(BANGLADESH_THOUGHTS.length);
  });

  it("covers all 16 categories with meaningful bilingual thoughts", () => {
    const countBySlug = new Map<string, number>();
    for (const thought of BANGLADESH_THOUGHTS) {
      expect(thought.content.trim().length).toBeGreaterThan(20);
      expect(thought.categorySlugs.length).toBeGreaterThanOrEqual(1);
      for (const slug of thought.categorySlugs) {
        expect(ALL_CATEGORY_SLUGS).toContain(slug);
        countBySlug.set(slug, (countBySlug.get(slug) ?? 0) + 1);
      }
    }

    for (const slug of ALL_CATEGORY_SLUGS) {
      expect(countBySlug.get(slug) ?? 0).toBeGreaterThanOrEqual(13);
    }
  });
});
