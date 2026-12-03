import { Prisma } from "@prisma/client";
import { authenticateUser } from "@/features/thoughts/service";
import type { AuthenticatedAdmin } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";
import {
  adminThoughtInputSchema,
  adminThoughtStatusSchema,
  categoryInputSchema,
  categoryUpdateSchema,
  slugifyCategoryName,
} from "@/lib/validation/admin";
import type { z } from "zod";

const ADMIN_ROLES = new Set(["super_admin", "admin", "moderator"]);

export async function authenticateAdmin(
  identifier: string,
  password: string
): Promise<AuthenticatedAdmin | null> {
  const user = await authenticateUser(identifier, password);
  if (!user || !user.roles.some((role) => ADMIN_ROLES.has(role))) {
    return null;
  }
  return user;
}

export async function recordAdminAuditLog(params: {
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  details?: Record<string, unknown>;
}) {
  await getPrisma().adminAuditLog.create({
    data: {
      actorId: params.actorId,
      action: params.action,
      targetType: params.targetType,
      targetId: params.targetId,
      details: params.details ? JSON.stringify(params.details) : null,
    },
  });
}

export async function getAdminDashboardMetrics() {
  const prisma = getPrisma();
  const [
    totalUsers,
    totalThoughts,
    publicThoughts,
    privateThoughts,
    pendingThoughts,
    activeCategories,
    totalCategories,
    recentAuditLogs,
  ] = await Promise.all([
    prisma.user.count({ where: { status: "active" } }),
    prisma.thought.count({ where: { deletedAt: null } }),
    prisma.thought.count({
      where: { deletedAt: null, visibility: "public", moderationStatus: "approved" },
    }),
    prisma.thought.count({ where: { deletedAt: null, visibility: "private" } }),
    prisma.thought.count({ where: { deletedAt: null, moderationStatus: "pending" } }),
    prisma.category.count({ where: { isActive: true } }),
    prisma.category.count(),
    prisma.adminAuditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      include: {
        actor: { select: { displayName: true, username: true } },
      },
    }),
  ]);

  return {
    totalUsers,
    totalThoughts,
    publicThoughts,
    privateThoughts,
    pendingThoughts,
    activeCategories,
    totalCategories,
    recentAuditLogs,
  };
}

export async function listCategories(options?: { activeOnly?: boolean }) {
  const prisma = getPrisma();
  const where = options?.activeOnly ? { isActive: true } : undefined;
  return prisma.category.findMany({
    where,
    orderBy: [{ sortOrder: "asc" }, { nameEn: "asc" }],
    include: {
      _count: {
        select: { thoughts: true },
      },
    },
  });
}

export async function createCategory(
  actorId: string,
  rawInput: z.infer<typeof categoryInputSchema>
) {
  const prisma = getPrisma();
  const input = categoryInputSchema.parse(rawInput);
  const slug = input.slug || slugifyCategoryName(input.nameEn);
  if (slug.length < 2) {
    throw new Error("Could not generate a valid slug from category name");
  }

  const created = await prisma.category.create({
    data: {
      slug,
      icon: input.icon,
      nameEn: input.nameEn,
      nameBn: input.nameBn,
      descriptionEn: input.descriptionEn || null,
      descriptionBn: input.descriptionBn || null,
      isActive: input.isActive,
      isFeatured: input.isFeatured,
      sortOrder: input.sortOrder,
    },
  });

  await recordAdminAuditLog({
    actorId,
    action: "category.create",
    targetType: "category",
    targetId: created.id,
    details: { slug: created.slug, nameEn: created.nameEn },
  });

  return created;
}

export async function updateCategory(
  actorId: string,
  id: string,
  rawInput: z.infer<typeof categoryUpdateSchema>
) {
  const prisma = getPrisma();
  const input = categoryUpdateSchema.parse(rawInput);

  const updated = await prisma.category.update({
    where: { id },
    data: {
      ...(input.slug !== undefined ? { slug: input.slug } : {}),
      ...(input.icon !== undefined ? { icon: input.icon } : {}),
      ...(input.nameEn !== undefined ? { nameEn: input.nameEn } : {}),
      ...(input.nameBn !== undefined ? { nameBn: input.nameBn } : {}),
      ...(input.descriptionEn !== undefined ? { descriptionEn: input.descriptionEn } : {}),
      ...(input.descriptionBn !== undefined ? { descriptionBn: input.descriptionBn } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.isFeatured !== undefined ? { isFeatured: input.isFeatured } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
    },
  });

  await recordAdminAuditLog({
    actorId,
    action: "category.update",
    targetType: "category",
    targetId: updated.id,
    details: input,
  });

  return updated;
}

export async function listAdminThoughts(filters?: {
  categoryId?: string;
  visibility?: "public" | "private" | "unlisted";
  language?: "en" | "bn" | "banglish" | "mixed";
  search?: string;
  take?: number;
}) {
  const prisma = getPrisma();
  const where: Prisma.ThoughtWhereInput = {
    deletedAt: null,
    ...(filters?.visibility ? { visibility: filters.visibility } : {}),
    ...(filters?.language ? { language: filters.language } : {}),
    ...(filters?.categoryId
      ? { categories: { some: { categoryId: filters.categoryId } } }
      : {}),
    ...(filters?.search
      ? {
          OR: [
            { title: { contains: filters.search } },
            { content: { contains: filters.search } },
          ],
        }
      : {}),
  };

  return prisma.thought.findMany({
    where,
    orderBy: [{ createdAt: "desc" }],
    take: filters?.take ?? 50,
    include: {
      author: { select: { id: true, displayName: true, username: true } },
      categories: {
        include: {
          category: {
            select: { id: true, slug: true, icon: true, nameEn: true, nameBn: true },
          },
        },
      },
      tags: {
        include: {
          tag: { select: { id: true, slug: true, name: true } },
        },
      },
    },
  });
}

export async function createAdminThought(
  actorId: string,
  rawInput: z.infer<typeof adminThoughtInputSchema>
) {
  const prisma = getPrisma();
  const input = adminThoughtInputSchema.parse(rawInput);

  const uniqueCategoryIds = Array.from(new Set(input.categoryIds));
  const validCategories = await prisma.category.findMany({
    where: { id: { in: uniqueCategoryIds } },
    select: { id: true },
  });

  if (validCategories.length !== uniqueCategoryIds.length) {
    throw new Error("One or more selected categories do not exist");
  }

  const isPublic = input.visibility === "public";
  const normalizedTags = Array.from(
    new Set((input.tags ?? []).map((t) => t.trim()).filter(Boolean))
  );

  const created = await prisma.$transaction(async (tx) => {
    const thought = await tx.thought.create({
      data: {
        authorId: actorId,
        title: input.title || null,
        content: input.content,
        language: input.language,
        thoughtType: input.thoughtType,
        visibility: input.visibility,
        moderationStatus: isPublic ? "approved" : "none",
        attribution: input.attribution || null,
        isAnonymous: false,
        publishedAt: isPublic ? new Date() : null,
      },
    });

    await tx.thoughtVersion.create({
      data: {
        thoughtId: thought.id,
        versionNum: 1,
        content: input.content,
        language: input.language,
        source: "original",
      },
    });

    await tx.thoughtCategory.createMany({
      data: uniqueCategoryIds.map((categoryId) => ({
        thoughtId: thought.id,
        categoryId,
      })),
    });

    for (const tagName of normalizedTags) {
      const tagSlug = slugifyCategoryName(tagName) || tagName.toLowerCase();
      const tag = await tx.tag.upsert({
        where: { slug: tagSlug },
        update: {},
        create: { slug: tagSlug, name: tagName },
      });
      await tx.thoughtTag.create({
        data: { thoughtId: thought.id, tagId: tag.id },
      });
    }

    await tx.adminAuditLog.create({
      data: {
        actorId,
        action: "thought.admin_create",
        targetType: "thought",
        targetId: thought.id,
        details: JSON.stringify({
          visibility: thought.visibility,
          language: thought.language,
          categoryIds: uniqueCategoryIds,
        }),
      },
    });

    return thought;
  });

  return created;
}

export async function updateAdminThoughtStatus(
  actorId: string,
  thoughtId: string,
  rawInput: z.infer<typeof adminThoughtStatusSchema>
) {
  const prisma = getPrisma();
  const input = adminThoughtStatusSchema.parse(rawInput);

  const updated = await prisma.thought.update({
    where: { id: thoughtId },
    data: {
      ...(input.visibility !== undefined ? { visibility: input.visibility } : {}),
      ...(input.moderationStatus !== undefined
        ? { moderationStatus: input.moderationStatus }
        : {}),
      ...(input.visibility === "public" && input.moderationStatus === "approved"
        ? { publishedAt: new Date() }
        : {}),
    },
  });

  await recordAdminAuditLog({
    actorId,
    action: "thought.status_update",
    targetType: "thought",
    targetId: updated.id,
    details: input,
  });

  return updated;
}

export async function softDeleteAdminThought(actorId: string, thoughtId: string) {
  const prisma = getPrisma();
  const updated = await prisma.thought.update({
    where: { id: thoughtId },
    data: { deletedAt: new Date(), visibility: "private" },
  });

  await recordAdminAuditLog({
    actorId,
    action: "thought.soft_delete",
    targetType: "thought",
    targetId: updated.id,
  });

  return updated;
}

export async function listPublicThoughtsByCategory(categorySlug?: string) {
  const prisma = getPrisma();
  return prisma.thought.findMany({
    where: {
      deletedAt: null,
      visibility: "public",
      moderationStatus: "approved",
      ...(categorySlug
        ? {
            categories: {
              some: { category: { slug: categorySlug, isActive: true } },
            },
          }
        : {}),
    },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    take: 30,
    include: {
      categories: {
        include: {
          category: {
            select: { id: true, slug: true, icon: true, nameEn: true, nameBn: true },
          },
        },
      },
    },
  });
}
