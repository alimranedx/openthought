import { z } from "zod";

export const adminLoginSchema = z.object({
  identifier: z.string().trim().min(1, "Email or username is required").max(160),
  password: z.string().min(1, "Password is required").max(200),
});

export const categoryInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must use lowercase letters, numbers, and hyphens")
    .min(2)
    .max(64)
    .optional(),
  icon: z.string().trim().min(1, "Icon is required").max(16).default("💭"),
  nameEn: z.string().trim().min(2, "English name is required").max(100),
  nameBn: z.string().trim().min(1, "Bangla name is required").max(120),
  descriptionEn: z.string().trim().max(255).optional().nullable(),
  descriptionBn: z.string().trim().max(255).optional().nullable(),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
});

export const categoryUpdateSchema = categoryInputSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  "At least one field must be provided to update"
);

export const adminThoughtInputSchema = z.object({
  title: z.string().trim().max(200).optional().nullable(),
  content: z
    .string()
    .trim()
    .min(3, "Thought content must be at least 3 characters")
    .max(5000, "Thought content cannot exceed 5000 characters"),
  language: z.enum(["en", "bn", "banglish", "mixed"]).default("en"),
  thoughtType: z
    .enum(["thought", "feeling", "advice", "quote", "observation", "caption", "lesson"])
    .default("thought"),
  visibility: z.enum(["public", "private", "unlisted"]).default("public"),
  attribution: z.string().trim().max(255).optional().nullable(),
  categoryIds: z
    .array(z.string().trim().min(1))
    .min(1, "Select at least one category")
    .max(5, "Select up to 5 categories"),
  tags: z.array(z.string().trim().min(1).max(64)).max(8).optional(),
});

export const adminThoughtStatusSchema = z.object({
  visibility: z.enum(["public", "private", "unlisted"]).optional(),
  moderationStatus: z.enum(["none", "pending", "approved", "rejected", "flagged"]).optional(),
});

export const adminThoughtUpdateSchema = z
  .object({
    title: z.string().trim().max(200).optional().nullable(),
    content: z
      .string()
      .trim()
      .min(3, "Thought content must be at least 3 characters")
      .max(5000, "Thought content cannot exceed 5000 characters")
      .optional(),
    language: z.enum(["en", "bn", "banglish", "mixed"]).optional(),
    thoughtType: z
      .enum(["thought", "feeling", "advice", "quote", "observation", "caption", "lesson"])
      .optional(),
    visibility: z.enum(["public", "private", "unlisted"]).optional(),
    moderationStatus: z.enum(["none", "pending", "approved", "rejected", "flagged"]).optional(),
    attribution: z.string().trim().max(255).optional().nullable(),
    categoryIds: z
      .array(z.string().trim().min(1))
      .min(1, "Select at least one category")
      .max(5, "Select up to 5 categories")
      .optional(),
    tags: z.array(z.string().trim().min(1).max(64)).max(8).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, "At least one update field is required");

export const adminUserStatusSchema = z.object({
  status: z.enum(["active", "suspended"]),
});

export const adminSettingsUpdateSchema = z.object({
  siteTaglineEn: z.string().trim().min(3, "English tagline is required").max(180),
  siteTaglineBn: z.string().trim().min(2, "Bangla tagline is required").max(200),
  announcementEnabled: z.boolean(),
  announcementTextEn: z.string().trim().max(280).default(""),
  announcementTextBn: z.string().trim().max(280).default(""),
  allowPublicSignup: z.boolean(),
  requireModerationReview: z.boolean(),
  defaultFeedPageSize: z.union([z.literal(5), z.literal(10), z.literal(20)]),
  defaultVoiceLocale: z.enum(["en-US", "bn-BD"]),
});

export const adminPasswordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required").max(200),
  newPassword: z.string().min(8, "New password must be at least 8 characters").max(200),
});

export function slugifyCategoryName(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}
