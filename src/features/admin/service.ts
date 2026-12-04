import { Prisma } from "@prisma/client";
import { authenticateUser } from "@/features/thoughts/service";
import {
  DEFAULT_SYSTEM_SETTINGS,
  parseSystemSettingsRows,
  serializeSystemSettings,
  type DynamicSystemSettings,
} from "@/lib/admin-utils";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import type { AuthenticatedAdmin } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";
import {
  DEFAULT_PAGE_SIZE,
  extractSearchTerms,
} from "@/lib/thought-filters";
import {
  adminPasswordChangeSchema,
  adminSettingsUpdateSchema,
  adminThoughtInputSchema,
  adminThoughtStatusSchema,
  adminThoughtUpdateSchema,
  adminUserStatusSchema,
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
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [
    totalRegisteredUsers,
    activeUsers,
    suspendedUsers,
    publicProfileUsers,
    newUsersLast7Days,
    adminRoleUsers,
    totalThoughts,
    publicThoughts,
    privateThoughts,
    unlistedThoughts,
    pendingThoughts,
    rejectedThoughts,
    activeCategories,
    totalCategories,
    featuredCategories,
    totalCollections,
    totalSavedThoughts,
    totalThoughtVersions,
    totalTags,
    engagementAgg,
    languageGroups,
    thoughtTypeGroups,
    authorThoughtGroups,
    pendingQueue,
    recentAuditLogs,
  ] = await Promise.all([
    prisma.user.count({ where: { status: { not: "deleted" } } }),
    prisma.user.count({ where: { status: "active" } }),
    prisma.user.count({ where: { status: "suspended" } }),
    prisma.user.count({ where: { status: "active", isProfilePublic: true } }),
    prisma.user.count({ where: { status: { not: "deleted" }, createdAt: { gte: sevenDaysAgo } } }),
    prisma.userRole.findMany({
      where: { role: { name: { in: ["super_admin", "admin", "moderator"] } } },
      select: { userId: true },
    }),
    prisma.thought.count({ where: { deletedAt: null } }),
    prisma.thought.count({
      where: { deletedAt: null, visibility: "public", moderationStatus: "approved" },
    }),
    prisma.thought.count({ where: { deletedAt: null, visibility: "private" } }),
    prisma.thought.count({ where: { deletedAt: null, visibility: "unlisted" } }),
    prisma.thought.count({ where: { deletedAt: null, moderationStatus: "pending" } }),
    prisma.thought.count({ where: { deletedAt: null, moderationStatus: "rejected" } }),
    prisma.category.count({ where: { isActive: true } }),
    prisma.category.count(),
    prisma.category.count({ where: { isFeatured: true } }),
    prisma.collection.count(),
    prisma.savedThought.count(),
    prisma.thoughtVersion.count(),
    prisma.tag.count(),
    prisma.thought.aggregate({
      where: { deletedAt: null },
      _sum: { likesCount: true, savesCount: true },
    }),
    prisma.thought.groupBy({
      by: ["language"],
      where: { deletedAt: null },
      _count: { _all: true },
    }),
    prisma.thought.groupBy({
      by: ["thoughtType"],
      where: { deletedAt: null },
      _count: { _all: true },
    }),
    prisma.thought.groupBy({
      by: ["authorId"],
      where: { deletedAt: null, authorId: { not: null } },
      _count: { _all: true },
    }),
    prisma.thought.findMany({
      where: { deletedAt: null, moderationStatus: "pending" },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: {
        author: { select: { displayName: true, username: true } },
        categories: {
          include: {
            category: { select: { id: true, icon: true, nameEn: true } },
          },
        },
      },
    }),
    prisma.adminAuditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      include: {
        actor: { select: { displayName: true, username: true } },
      },
    }),
  ]);

  const adminIdList = Array.from(new Set(adminRoleUsers.map((r) => r.userId)));
  const communityThoughts = await prisma.thought.count({
    where: {
      deletedAt: null,
      OR: [
        { authorId: null },
        ...(adminIdList.length > 0 ? [{ authorId: { notIn: adminIdList } }] : []),
      ],
    },
  });

  const languageBreakdown = {
    en: 0,
    bn: 0,
    banglish: 0,
    mixed: 0,
  };
  for (const row of languageGroups) {
    if (row.language in languageBreakdown) {
      languageBreakdown[row.language as keyof typeof languageBreakdown] = row._count._all;
    }
  }

  const thoughtTypeBreakdown = thoughtTypeGroups
    .map((row) => ({ type: row.thoughtType, count: row._count._all }))
    .sort((a, b) => b.count - a.count);

  return {
    totalUsers: activeUsers,
    totalRegisteredUsers,
    activeUsers,
    suspendedUsers,
    publicProfileUsers,
    newUsersLast7Days,
    contributingUsersCount: authorThoughtGroups.length,
    totalThoughts,
    publicThoughts,
    privateThoughts,
    unlistedThoughts,
    pendingThoughts,
    rejectedThoughts,
    communityThoughts,
    editorialThoughts: Math.max(0, totalThoughts - communityThoughts),
    activeCategories,
    totalCategories,
    featuredCategories,
    totalCollections,
    totalSavedThoughts,
    totalThoughtVersions,
    totalTags,
    totalLikes: engagementAgg._sum.likesCount ?? 0,
    totalSaves: engagementAgg._sum.savesCount ?? 0,
    languageBreakdown,
    thoughtTypeBreakdown,
    pendingQueue,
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

export async function deleteCategory(actorId: string, id: string) {
  const prisma = getPrisma();
  const existing = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { thoughts: true } } },
  });
  if (!existing) {
    throw new Error("Category not found");
  }
  if (existing._count.thoughts > 0) {
    throw new Error(
      `Cannot delete "${existing.nameEn}" because ${existing._count.thoughts} thought(s) use it. Hide it or reassign thoughts first.`
    );
  }

  await prisma.category.delete({ where: { id } });
  await recordAdminAuditLog({
    actorId,
    action: "category.delete",
    targetType: "category",
    targetId: id,
    details: { slug: existing.slug, nameEn: existing.nameEn },
  });
}

export interface AdminThoughtsFilter {
  categoryId?: string;
  visibility?: "public" | "private" | "unlisted";
  moderationStatus?: "none" | "pending" | "approved" | "rejected" | "flagged";
  language?: "en" | "bn" | "banglish" | "mixed";
  search?: string;
  page?: number;
  pageSize?: number;
  take?: number;
}

function buildAdminThoughtsWhere(filters?: AdminThoughtsFilter): Prisma.ThoughtWhereInput {
  const terms = extractSearchTerms(filters?.search);
  const searchConditions: Prisma.ThoughtWhereInput[] = terms.map((term) => ({
    OR: [
      { title: { contains: term } },
      { content: { contains: term } },
      { attribution: { contains: term } },
      { author: { displayName: { contains: term } } },
      { categories: { some: { category: { nameEn: { contains: term } } } } },
      { categories: { some: { category: { nameBn: { contains: term } } } } },
    ],
  }));

  return {
    deletedAt: null,
    ...(filters?.visibility ? { visibility: filters.visibility } : {}),
    ...(filters?.moderationStatus ? { moderationStatus: filters.moderationStatus } : {}),
    ...(filters?.language ? { language: filters.language } : {}),
    ...(filters?.categoryId
      ? { categories: { some: { categoryId: filters.categoryId } } }
      : {}),
    ...(searchConditions.length > 0 ? { AND: searchConditions } : {}),
  };
}

const ADMIN_THOUGHT_INCLUDE = {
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
};

export async function listAdminThoughtsPage(filters?: AdminThoughtsFilter) {
  const prisma = getPrisma();
  const where = buildAdminThoughtsWhere(filters);
  const pageSize =
    filters?.pageSize && filters.pageSize >= 1
      ? filters.pageSize
      : filters?.take ?? DEFAULT_PAGE_SIZE;
  const totalCount = await prisma.thought.count({ where });
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const page = Math.min(Math.max(1, filters?.page ?? 1), totalPages);

  const thoughts = await prisma.thought.findMany({
    where,
    orderBy: [{ createdAt: "desc" }],
    skip: (page - 1) * pageSize,
    take: pageSize,
    include: ADMIN_THOUGHT_INCLUDE,
  });

  return {
    thoughts,
    pagination: { page, pageSize, totalCount, totalPages },
  };
}

export async function listAdminThoughts(filters?: AdminThoughtsFilter) {
  const { thoughts } = await listAdminThoughtsPage({
    ...filters,
    page: filters?.page ?? 1,
    pageSize: filters?.pageSize ?? filters?.take ?? 50,
  });
  return thoughts;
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

export async function updateAdminThought(
  actorId: string,
  thoughtId: string,
  rawInput: z.infer<typeof adminThoughtUpdateSchema>
) {
  const prisma = getPrisma();
  const input = adminThoughtUpdateSchema.parse(rawInput);

  const existing = await prisma.thought.findFirst({
    where: { id: thoughtId, deletedAt: null },
    include: { versions: { orderBy: { versionNum: "desc" }, take: 1 } },
  });
  if (!existing) {
    throw new Error("Thought not found");
  }

  const nextCategoryIds =
    input.categoryIds !== undefined ? Array.from(new Set(input.categoryIds)) : undefined;
  if (nextCategoryIds !== undefined) {
    const validCount = await prisma.category.count({
      where: { id: { in: nextCategoryIds } },
    });
    if (validCount !== nextCategoryIds.length) {
      throw new Error("One or more selected categories do not exist");
    }
  }

  const nextTags =
    input.tags !== undefined
      ? Array.from(new Set(input.tags.map((t) => t.trim()).filter(Boolean)))
      : undefined;

  const nextVisibility = input.visibility ?? existing.visibility;
  const nextModeration =
    input.moderationStatus ??
    (input.visibility === "public" && existing.moderationStatus === "none"
      ? "approved"
      : existing.moderationStatus);

  const shouldSetPublishedAt =
    nextVisibility === "public" && nextModeration === "approved" && !existing.publishedAt;

  return prisma.$transaction(async (tx) => {
    if (input.content !== undefined && input.content !== existing.content) {
      const nextVersionNum = (existing.versions[0]?.versionNum ?? 1) + 1;
      await tx.thoughtVersion.create({
        data: {
          thoughtId: existing.id,
          versionNum: nextVersionNum,
          content: input.content,
          language: input.language ?? existing.language,
          source: "user_edit",
        },
      });
    }

    if (nextCategoryIds !== undefined) {
      await tx.thoughtCategory.deleteMany({ where: { thoughtId: existing.id } });
      await tx.thoughtCategory.createMany({
        data: nextCategoryIds.map((categoryId) => ({
          thoughtId: existing.id,
          categoryId,
        })),
      });
    }

    if (nextTags !== undefined) {
      await tx.thoughtTag.deleteMany({ where: { thoughtId: existing.id } });
      for (const tagName of nextTags) {
        const tagSlug = slugifyCategoryName(tagName) || tagName.toLowerCase();
        const tag = await tx.tag.upsert({
          where: { slug: tagSlug },
          update: {},
          create: { slug: tagSlug, name: tagName },
        });
        await tx.thoughtTag.create({
          data: { thoughtId: existing.id, tagId: tag.id },
        });
      }
    }

    const updated = await tx.thought.update({
      where: { id: existing.id },
      data: {
        ...(input.title !== undefined ? { title: input.title || null } : {}),
        ...(input.content !== undefined ? { content: input.content } : {}),
        ...(input.language !== undefined ? { language: input.language } : {}),
        ...(input.thoughtType !== undefined ? { thoughtType: input.thoughtType } : {}),
        ...(input.attribution !== undefined ? { attribution: input.attribution || null } : {}),
        visibility: nextVisibility,
        moderationStatus: nextModeration,
        ...(shouldSetPublishedAt ? { publishedAt: new Date() } : {}),
      },
    });

    await tx.adminAuditLog.create({
      data: {
        actorId,
        action: "thought.admin_update",
        targetType: "thought",
        targetId: updated.id,
        details: JSON.stringify({
          visibility: nextVisibility,
          moderationStatus: nextModeration,
        }),
      },
    });

    return updated;
  });
}

export async function listAdminUsersPage(filters?: {
  search?: string;
  status?: "active" | "suspended";
  page?: number;
  pageSize?: number;
}) {
  const prisma = getPrisma();
  const term = filters?.search?.trim();
  const where: Prisma.UserWhereInput = {
    status: filters?.status ? filters.status : { not: "deleted" },
    ...(term
      ? {
          OR: [
            { displayName: { contains: term } },
            { username: { contains: term } },
            { email: { contains: term } },
          ],
        }
      : {}),
  };

  const pageSize = filters?.pageSize && filters.pageSize >= 1 ? filters.pageSize : DEFAULT_PAGE_SIZE;
  const totalCount = await prisma.user.count({ where });
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const page = Math.min(Math.max(1, filters?.page ?? 1), totalPages);

  const users = await prisma.user.findMany({
    where,
    orderBy: [{ createdAt: "desc" }],
    skip: (page - 1) * pageSize,
    take: pageSize,
    select: {
      id: true,
      email: true,
      username: true,
      displayName: true,
      preferredLocale: true,
      isProfilePublic: true,
      status: true,
      createdAt: true,
      roles: { select: { role: { select: { name: true } } } },
      _count: {
        select: {
          thoughts: { where: { deletedAt: null } },
          collections: true,
          savedThoughts: true,
        },
      },
    },
  });

  return {
    users: users.map((u) => ({
      ...u,
      roles: u.roles.map((r) => r.role.name),
      createdAt: u.createdAt.toISOString(),
    })),
    pagination: { page, pageSize, totalCount, totalPages },
  };
}

export async function updateAdminUserStatus(
  actor: AuthenticatedAdmin,
  targetUserId: string,
  rawInput: z.infer<typeof adminUserStatusSchema>
) {
  const prisma = getPrisma();
  const input = adminUserStatusSchema.parse(rawInput);

  if (actor.id === targetUserId && input.status === "suspended") {
    throw new Error("You cannot suspend your own active admin account.");
  }

  const target = await prisma.user.findUnique({
    where: { id: targetUserId },
    include: { roles: { select: { role: { select: { name: true } } } } },
  });
  if (!target || target.status === "deleted") {
    throw new Error("User not found");
  }

  const targetRoles = target.roles.map((r) => r.role.name);
  if (
    targetRoles.includes("super_admin") &&
    !actor.roles.includes("super_admin")
  ) {
    throw new Error("Only a super admin can modify a super admin account.");
  }

  const updated = await prisma.user.update({
    where: { id: targetUserId },
    data: { status: input.status },
    select: { id: true, username: true, status: true },
  });

  await recordAdminAuditLog({
    actorId: actor.id,
    action: "user.status_update",
    targetType: "user",
    targetId: targetUserId,
    details: { username: target.username, status: input.status },
  });

  return updated;
}

export async function getSystemSettings(): Promise<DynamicSystemSettings> {
  try {
    const rows = await getPrisma().systemSetting.findMany();
    return parseSystemSettingsRows(rows);
  } catch {
    return DEFAULT_SYSTEM_SETTINGS;
  }
}

export async function updateSystemSettings(
  actorId: string,
  rawInput: z.infer<typeof adminSettingsUpdateSchema>
): Promise<DynamicSystemSettings> {
  const prisma = getPrisma();
  const parsed = adminSettingsUpdateSchema.parse(rawInput);
  const entries = serializeSystemSettings(parsed);

  await prisma.$transaction(async (tx) => {
    for (const entry of entries) {
      await tx.systemSetting.upsert({
        where: { key: entry.key },
        update: { value: entry.value },
        create: { key: entry.key, value: entry.value },
      });
    }

    await tx.adminAuditLog.create({
      data: {
        actorId,
        action: "settings.update",
        targetType: "system_settings",
        targetId: "global",
        details: JSON.stringify({
          allowPublicSignup: parsed.allowPublicSignup,
          announcementEnabled: parsed.announcementEnabled,
          defaultFeedPageSize: parsed.defaultFeedPageSize,
          defaultVoiceLocale: parsed.defaultVoiceLocale,
        }),
      },
    });
  });

  return parsed;
}

export async function changeAdminPassword(
  actorId: string,
  rawInput: z.infer<typeof adminPasswordChangeSchema>
) {
  const prisma = getPrisma();
  const input = adminPasswordChangeSchema.parse(rawInput);
  const user = await prisma.user.findUnique({
    where: { id: actorId },
    select: { id: true, passwordHash: true },
  });
  if (!user || !verifyPassword(input.currentPassword, user.passwordHash)) {
    throw new Error("Current password is incorrect.");
  }

  await prisma.user.update({
    where: { id: actorId },
    data: { passwordHash: hashPassword(input.newPassword) },
  });

  await recordAdminAuditLog({
    actorId,
    action: "admin.password_change",
    targetType: "user",
    targetId: actorId,
  });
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
