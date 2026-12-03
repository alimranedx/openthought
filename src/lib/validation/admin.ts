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

export function slugifyCategoryName(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}
