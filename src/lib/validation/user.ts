import { z } from "zod";

import { normalizePhoneNumber } from "@/lib/phone";

const phoneInputSchema = z
  .union([z.string().trim(), z.null()])
  .optional()
  .refine(
    (val) =>
      val === undefined ||
      val === null ||
      val === "" ||
      Boolean(normalizePhoneNumber(val)),
    "Enter a valid phone number (e.g. 01711000000 or +8801711000000)"
  )
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null || val === "") return null;
    return normalizePhoneNumber(val);
  });

export const registerSchema = z.object({
  displayName: z.string().trim().min(2, "Display name must be at least 2 characters").max(80),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,24}$/, "Username must be 3-24 lowercase letters, numbers, or _"),
  email: z.string().trim().toLowerCase().email("Valid email address is required"),
  phone: phoneInputSchema,
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
  preferredLocale: z.enum(["en", "bn"]).default("en"),
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Phone, email, or username is required").max(160),
  password: z.string().min(1, "Password is required").max(200),
});

export const updateProfileSchema = z.object({
  displayName: z.string().trim().min(2, "Display name must be at least 2 characters").max(80).optional(),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,24}$/, "Username must be 3-24 lowercase letters, numbers, or _")
    .optional(),
  email: z.string().trim().toLowerCase().email("Valid email address is required").optional(),
  phone: phoneInputSchema,
  bio: z.string().trim().max(500).optional().nullable(),
  preferredLocale: z.enum(["en", "bn"]).optional(),
  isProfilePublic: z.boolean().optional(),
});

export const userPasswordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required").max(200),
  newPassword: z.string().min(8, "New password must be at least 8 characters").max(200),
});

export const userThoughtCreateSchema = z.object({
  title: z.string().trim().max(200).optional().nullable(),
  content: z
    .string()
    .trim()
    .min(2, "Write at least a few words before saving")
    .max(5000, "Thought cannot exceed 5000 characters"),
  language: z.enum(["en", "bn", "banglish", "mixed"]).default("en"),
  thoughtType: z
    .enum(["thought", "feeling", "advice", "quote", "observation", "caption", "lesson"])
    .default("thought"),
  attribution: z.string().trim().max(255).optional().nullable(),
  categoryIds: z.array(z.string().trim().min(1)).max(5).optional(),
  tags: z.array(z.string().trim().min(1).max(64)).max(8).optional(),
  submitForPublicReview: z.boolean().default(false),
  visibility: z.enum(["private", "public", "group"]).optional(),
  groupId: z.string().trim().min(1).optional().nullable(),
  isFavorite: z.boolean().optional().default(false),
  usageStatus: z.enum(["unused", "next_use", "used", "revisit"]).optional().default("unused"),
});

export const userThoughtUpdateSchema = z
  .object({
    title: z.string().trim().max(200).optional().nullable(),
    content: z.string().trim().min(2).max(5000).optional(),
    language: z.enum(["en", "bn", "banglish", "mixed"]).optional(),
    thoughtType: z
      .enum(["thought", "feeling", "advice", "quote", "observation", "caption", "lesson"])
      .optional(),
    attribution: z.string().trim().max(255).optional().nullable(),
    categoryIds: z.array(z.string().trim().min(1)).max(5).optional(),
    submitForPublicReview: z.boolean().optional(),
    makePrivate: z.boolean().optional(),
    visibility: z.enum(["private", "public", "group"]).optional(),
    groupId: z.string().trim().min(1).optional().nullable(),
    isFavorite: z.boolean().optional(),
    usageStatus: z.enum(["unused", "next_use", "used", "revisit"]).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, "At least one update field is required");

export const createGroupSchema = z.object({
  name: z.string().trim().min(2, "Group name must be at least 2 characters").max(120),
  description: z.string().trim().max(500).optional().nullable(),
});

export const joinGroupSchema = z.object({
  inviteCode: z.string().trim().toUpperCase().min(4, "Invite code is required").max(24),
});

export const createCollectionSchema = z.object({
  title: z.string().trim().min(1, "Collection title is required").max(120),
  description: z.string().trim().max(500).optional().nullable(),
});

export const collectionItemSchema = z.object({
  thoughtId: z.string().trim().min(1, "Thought ID is required"),
});

export const saveThoughtSchema = z.object({
  thoughtId: z.string().trim().min(1, "Thought ID is required"),
});
