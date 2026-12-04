import { Prisma } from "@prisma/client";
import { getSystemSettings } from "@/features/admin/service";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import type { AuthenticatedUser } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";
import { generateGroupInviteCode, normalizePhoneNumber } from "@/lib/phone";
import {
  DEFAULT_PAGE_SIZE,
  extractSearchTerms,
} from "@/lib/thought-filters";
import { slugifyCategoryName } from "@/lib/validation/admin";
import {
  createCollectionSchema,
  createGroupSchema,
  joinGroupSchema,
  registerSchema,
  updateProfileSchema,
  userPasswordChangeSchema,
  userThoughtCreateSchema,
  userThoughtUpdateSchema,
} from "@/lib/validation/user";
import type { z } from "zod";

export interface PaginationMetadata {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

function buildSearchTermWhere(
  term: string,
  includePublicAuthor: boolean
): Prisma.ThoughtWhereInput {
  return {
    OR: [
      { title: { contains: term } },
      { content: { contains: term } },
      { attribution: { contains: term } },
      {
        categories: {
          some: {
            category: {
              OR: [
                { nameEn: { contains: term } },
                { nameBn: { contains: term } },
                { slug: { contains: term } },
              ],
            },
          },
        },
      },
      {
        tags: {
          some: {
            tag: { name: { contains: term } },
          },
        },
      },
      ...(includePublicAuthor
        ? [{ author: { isProfilePublic: true, displayName: { contains: term } } }]
        : []),
    ],
  };
}

function buildRelatedSearchWhere(
  search: string | undefined,
  includePublicAuthor: boolean
): Prisma.ThoughtWhereInput | undefined {
  const terms = extractSearchTerms(search);
  if (terms.length === 0) return undefined;
  if (terms.length === 1) {
    return buildSearchTermWhere(terms[0], includePublicAuthor);
  }
  return {
    AND: terms.map((term) => buildSearchTermWhere(term, includePublicAuthor)),
  };
}

function buildDateBoundsFilter(
  fromDate?: Date,
  toDate?: Date
): Prisma.DateTimeFilter | undefined {
  if (!fromDate && !toDate) return undefined;
  return {
    ...(fromDate ? { gte: fromDate } : {}),
    ...(toDate ? { lte: toDate } : {}),
  };
}

async function resolvePagination(
  where: Prisma.ThoughtWhereInput,
  requestedPage?: number,
  requestedPageSize?: number
): Promise<PaginationMetadata> {
  const pageSize =
    requestedPageSize && requestedPageSize >= 1 ? requestedPageSize : DEFAULT_PAGE_SIZE;
  const totalCount = await getPrisma().thought.count({ where });
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const page = Math.min(Math.max(1, requestedPage ?? 1), totalPages);
  return { page, pageSize, totalCount, totalPages };
}

export async function registerUser(
  rawInput: z.infer<typeof registerSchema>
): Promise<AuthenticatedUser> {
  const prisma = getPrisma();
  const input = registerSchema.parse(rawInput);
  const normalizedPhone = input.phone ?? null;

  const existing = await prisma.user.findFirst({
    where: {
      OR: [
        { email: input.email },
        { username: input.username },
        ...(normalizedPhone ? [{ phone: normalizedPhone }] : []),
      ],
    },
    select: { email: true, username: true, phone: true },
  });

  if (existing) {
    if (existing.email === input.email) {
      throw new Error("An account with this email already exists.");
    }
    if (normalizedPhone && existing.phone === normalizedPhone) {
      throw new Error("An account with this phone number already exists.");
    }
    throw new Error("This username is already taken.");
  }

  const userRole = await prisma.role.upsert({
    where: { name: "user" },
    update: {},
    create: { name: "user", description: "Registered OpenThought member" },
  });

  const created = await prisma.user.create({
    data: {
      email: input.email,
      phone: normalizedPhone,
      username: input.username,
      displayName: input.displayName,
      passwordHash: hashPassword(input.password),
      preferredLocale: input.preferredLocale,
      status: "active",
      roles: {
        create: { roleId: userRole.id },
      },
    },
    select: {
      id: true,
      email: true,
      phone: true,
      username: true,
      displayName: true,
      bio: true,
      preferredLocale: true,
      isProfilePublic: true,
    },
  });

  return {
    ...created,
    roles: ["user"],
  };
}

export async function authenticateUser(
  identifier: string,
  password: string
): Promise<AuthenticatedUser | null> {
  const normalized = identifier.trim().toLowerCase();
  const normalizedPhone = normalizePhoneNumber(identifier);
  const user = await getPrisma().user.findFirst({
    where: {
      OR: [
        { email: normalized },
        { username: normalized },
        ...(normalizedPhone ? [{ phone: normalizedPhone }] : []),
      ],
    },
    select: {
      id: true,
      email: true,
      phone: true,
      username: true,
      displayName: true,
      bio: true,
      preferredLocale: true,
      isProfilePublic: true,
      passwordHash: true,
      status: true,
      roles: { select: { role: { select: { name: true } } } },
    },
  });

  if (!user || user.status !== "active") return null;
  if (!verifyPassword(password, user.passwordHash)) return null;

  return {
    id: user.id,
    email: user.email,
    phone: user.phone,
    username: user.username,
    displayName: user.displayName,
    bio: user.bio,
    preferredLocale: user.preferredLocale,
    isProfilePublic: user.isProfilePublic,
    roles: user.roles.map((r) => r.role.name),
  };
}

export async function updateUserProfile(
  userId: string,
  rawInput: z.infer<typeof updateProfileSchema>
) {
  const prisma = getPrisma();
  const input = updateProfileSchema.parse(rawInput);

  const uniquenessChecks: Prisma.UserWhereInput[] = [];
  if (input.email !== undefined) uniquenessChecks.push({ email: input.email });
  if (input.username !== undefined) uniquenessChecks.push({ username: input.username });
  if (input.phone) uniquenessChecks.push({ phone: input.phone });

  if (uniquenessChecks.length > 0) {
    const conflict = await prisma.user.findFirst({
      where: {
        id: { not: userId },
        OR: uniquenessChecks,
      },
      select: { email: true, username: true, phone: true },
    });

    if (conflict) {
      if (input.email !== undefined && conflict.email === input.email) {
        throw new Error("This email is already used by another account.");
      }
      if (input.phone && conflict.phone === input.phone) {
        throw new Error("This phone number is already used by another account.");
      }
      throw new Error("This username is already taken.");
    }
  }

  return prisma.user.update({
    where: { id: userId },
    data: {
      ...(input.displayName !== undefined ? { displayName: input.displayName } : {}),
      ...(input.username !== undefined ? { username: input.username } : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.bio !== undefined ? { bio: input.bio } : {}),
      ...(input.preferredLocale !== undefined ? { preferredLocale: input.preferredLocale } : {}),
      ...(input.isProfilePublic !== undefined ? { isProfilePublic: input.isProfilePublic } : {}),
    },
    select: {
      id: true,
      email: true,
      phone: true,
      username: true,
      displayName: true,
      bio: true,
      preferredLocale: true,
      isProfilePublic: true,
    },
  });
}

export async function changeUserPassword(
  userId: string,
  rawInput: z.infer<typeof userPasswordChangeSchema>
) {
  const prisma = getPrisma();
  const input = userPasswordChangeSchema.parse(rawInput);
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, passwordHash: true },
  });

  if (!user) {
    throw new Error("Account not found.");
  }
  if (!verifyPassword(input.currentPassword, user.passwordHash)) {
    throw new Error("Current password is incorrect.");
  }

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: hashPassword(input.newPassword) },
  });
}

export interface UserThoughtsFilter {
  status?: "private" | "pending" | "public" | "group";
  isFavorite?: boolean;
  usageStatus?: "unused" | "next_use" | "used" | "revisit";
  groupId?: string;
  categoryId?: string;
  categoryIds?: string[];
  search?: string;
  fromDate?: Date;
  toDate?: Date;
  page?: number;
  pageSize?: number;
}

function buildUserThoughtsWhere(userId: string, filters?: UserThoughtsFilter): Prisma.ThoughtWhereInput {
  const categoryIds = Array.from(
    new Set(
      [...(filters?.categoryId ? [filters.categoryId] : []), ...(filters?.categoryIds ?? [])]
        .map((id) => id.trim())
        .filter(Boolean)
    )
  );
  const searchWhere = buildRelatedSearchWhere(filters?.search, false);
  const dateFilter = buildDateBoundsFilter(filters?.fromDate, filters?.toDate);
  const andConditions: Prisma.ThoughtWhereInput[] = [];

  if (searchWhere) andConditions.push(searchWhere);
  if (dateFilter) andConditions.push({ updatedAt: dateFilter });

  return {
    authorId: userId,
    deletedAt: null,
    ...(filters?.status === "private"
      ? { visibility: "private", moderationStatus: "none" }
      : {}),
    ...(filters?.status === "pending" ? { moderationStatus: "pending" } : {}),
    ...(filters?.status === "public"
      ? { visibility: "public", moderationStatus: "approved" }
      : {}),
    ...(filters?.status === "group" ? { visibility: "group" } : {}),
    ...(filters?.isFavorite === true ? { isFavorite: true } : {}),
    ...(filters?.usageStatus ? { usageStatus: filters.usageStatus } : {}),
    ...(filters?.groupId ? { groupId: filters.groupId } : {}),
    ...(categoryIds.length > 0
      ? { categories: { some: { categoryId: { in: categoryIds } } } }
      : {}),
    ...(andConditions.length > 0 ? { AND: andConditions } : {}),
  };
}

const USER_THOUGHT_INCLUDE = {
  group: {
    select: { id: true, slug: true, name: true },
  },
  categories: {
    include: {
      category: { select: { id: true, slug: true, icon: true, nameEn: true, nameBn: true } },
    },
  },
  tags: {
    include: {
      tag: { select: { id: true, slug: true, name: true } },
    },
  },
  versions: {
    orderBy: { versionNum: "desc" as const },
    take: 5,
  },
};

export async function listUserThoughtsPage(userId: string, filters?: UserThoughtsFilter) {
  const where = buildUserThoughtsWhere(userId, filters);
  const pagination = await resolvePagination(where, filters?.page, filters?.pageSize);
  const thoughts = await getPrisma().thought.findMany({
    where,
    orderBy: [{ updatedAt: "desc" }],
    skip: (pagination.page - 1) * pagination.pageSize,
    take: pagination.pageSize,
    include: USER_THOUGHT_INCLUDE,
  });
  return { thoughts, pagination };
}

export async function listUserThoughts(userId: string, filters?: UserThoughtsFilter) {
  const where = buildUserThoughtsWhere(userId, filters);
  return getPrisma().thought.findMany({
    where,
    orderBy: [{ updatedAt: "desc" }],
    include: USER_THOUGHT_INCLUDE,
  });
}

async function resolveThoughtVisibilityState(params: {
  prisma: ReturnType<typeof getPrisma>;
  userId: string;
  requestedVisibility?: "private" | "public" | "group";
  requestedGroupId?: string | null;
  submitForPublicReview?: boolean;
  makePrivate?: boolean;
  current?: {
    visibility: "private" | "unlisted" | "public" | "group";
    moderationStatus: "none" | "pending" | "approved" | "rejected" | "flagged";
    groupId: string | null;
    publishedAt: Date | null;
  };
}): Promise<{
  visibility: "private" | "unlisted" | "public" | "group";
  moderationStatus: "none" | "pending" | "approved" | "rejected" | "flagged";
  groupId: string | null;
  publishedAt: Date | null;
}> {
  const {
    prisma,
    userId,
    requestedVisibility,
    requestedGroupId,
    submitForPublicReview,
    makePrivate,
    current,
  } = params;

  if (makePrivate || requestedVisibility === "private") {
    return {
      visibility: "private",
      moderationStatus: "none",
      groupId: null,
      publishedAt: current?.publishedAt ?? null,
    };
  }

  if (requestedVisibility === "group") {
    const targetGroupId = requestedGroupId ?? current?.groupId ?? null;
    if (!targetGroupId) {
      throw new Error("Please select a group before posting to a group.");
    }
    const membership = await prisma.userGroupMember.findUnique({
      where: { groupId_userId: { groupId: targetGroupId, userId } },
      select: { userId: true },
    });
    if (!membership) {
      throw new Error("You can only post thoughts to groups you belong to.");
    }
    return {
      visibility: "group",
      moderationStatus: "approved",
      groupId: targetGroupId,
      publishedAt: current?.publishedAt ?? new Date(),
    };
  }

  if (requestedVisibility === "public" || submitForPublicReview) {
    if (
      current?.visibility === "public" &&
      current.moderationStatus === "approved" &&
      !submitForPublicReview
    ) {
      return {
        visibility: "public",
        moderationStatus: "approved",
        groupId: null,
        publishedAt: current.publishedAt ?? new Date(),
      };
    }

    const settings = await getSystemSettings();
    if (settings.requireModerationReview) {
      return {
        visibility: "private",
        moderationStatus: "pending",
        groupId: null,
        publishedAt: current?.publishedAt ?? null,
      };
    }

    return {
      visibility: "public",
      moderationStatus: "approved",
      groupId: null,
      publishedAt: current?.publishedAt ?? new Date(),
    };
  }

  if (current) {
    return {
      visibility: current.visibility,
      moderationStatus: current.moderationStatus,
      groupId: current.groupId,
      publishedAt: current.publishedAt,
    };
  }

  return {
    visibility: "private",
    moderationStatus: "none",
    groupId: null,
    publishedAt: null,
  };
}

export async function createUserThought(
  userId: string,
  rawInput: z.infer<typeof userThoughtCreateSchema>
) {
  const prisma = getPrisma();
  const input = userThoughtCreateSchema.parse(rawInput);
  const categoryIds = Array.from(new Set(input.categoryIds ?? []));

  if (categoryIds.length > 0) {
    const validCount = await prisma.category.count({
      where: { id: { in: categoryIds }, isActive: true },
    });
    if (validCount !== categoryIds.length) {
      throw new Error("One or more selected categories are invalid");
    }
  }

  const visibilityState = await resolveThoughtVisibilityState({
    prisma,
    userId,
    requestedVisibility: input.visibility,
    requestedGroupId: input.groupId,
    submitForPublicReview: input.submitForPublicReview,
  });

  const tags = Array.from(new Set((input.tags ?? []).map((t) => t.trim()).filter(Boolean)));

  return prisma.$transaction(async (tx) => {
    const thought = await tx.thought.create({
      data: {
        authorId: userId,
        groupId: visibilityState.groupId,
        title: input.title || null,
        content: input.content,
        language: input.language,
        thoughtType: input.thoughtType,
        visibility: visibilityState.visibility,
        moderationStatus: visibilityState.moderationStatus,
        publishedAt: visibilityState.publishedAt,
        isFavorite: input.isFavorite ?? false,
        usageStatus: input.usageStatus ?? "unused",
        attribution: input.attribution || null,
        isAnonymous: false,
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

    if (categoryIds.length > 0) {
      await tx.thoughtCategory.createMany({
        data: categoryIds.map((categoryId) => ({
          thoughtId: thought.id,
          categoryId,
        })),
      });
    }

    for (const tagName of tags) {
      const slug = slugifyCategoryName(tagName) || tagName.toLowerCase();
      const tag = await tx.tag.upsert({
        where: { slug },
        update: {},
        create: { slug, name: tagName },
      });
      await tx.thoughtTag.create({
        data: { thoughtId: thought.id, tagId: tag.id },
      });
    }

    return tx.thought.findUniqueOrThrow({
      where: { id: thought.id },
      include: USER_THOUGHT_INCLUDE,
    });
  });
}

export async function updateUserThought(
  userId: string,
  thoughtId: string,
  rawInput: z.infer<typeof userThoughtUpdateSchema>
) {
  const prisma = getPrisma();
  const input = userThoughtUpdateSchema.parse(rawInput);

  const existing = await prisma.thought.findFirst({
    where: { id: thoughtId, authorId: userId, deletedAt: null },
    include: { versions: { orderBy: { versionNum: "desc" }, take: 1 } },
  });

  if (!existing) {
    throw new Error("Thought not found");
  }

  const visibilityState = await resolveThoughtVisibilityState({
    prisma,
    userId,
    requestedVisibility: input.visibility,
    requestedGroupId: input.groupId,
    submitForPublicReview: input.submitForPublicReview,
    makePrivate: input.makePrivate,
    current: {
      visibility: existing.visibility,
      moderationStatus: existing.moderationStatus,
      groupId: existing.groupId,
      publishedAt: existing.publishedAt,
    },
  });

  const nextCategoryIds =
    input.categoryIds !== undefined ? Array.from(new Set(input.categoryIds)) : undefined;

  return prisma.$transaction(async (tx) => {
    const contentChanged = input.content !== undefined && input.content !== existing.content;
    if (contentChanged && input.content) {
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
      if (nextCategoryIds.length > 0) {
        await tx.thoughtCategory.createMany({
          data: nextCategoryIds.map((categoryId) => ({
            thoughtId: existing.id,
            categoryId,
          })),
        });
      }
    }

    return tx.thought.update({
      where: { id: existing.id },
      data: {
        ...(input.title !== undefined ? { title: input.title || null } : {}),
        ...(input.content !== undefined ? { content: input.content } : {}),
        ...(input.language !== undefined ? { language: input.language } : {}),
        ...(input.thoughtType !== undefined ? { thoughtType: input.thoughtType } : {}),
        ...(input.attribution !== undefined ? { attribution: input.attribution || null } : {}),
        ...(input.isFavorite !== undefined ? { isFavorite: input.isFavorite } : {}),
        ...(input.usageStatus !== undefined ? { usageStatus: input.usageStatus } : {}),
        visibility: visibilityState.visibility,
        moderationStatus: visibilityState.moderationStatus,
        groupId: visibilityState.groupId,
        publishedAt: visibilityState.publishedAt,
      },
      include: USER_THOUGHT_INCLUDE,
    });
  });
}

export async function softDeleteUserThought(userId: string, thoughtId: string) {
  const prisma = getPrisma();
  const existing = await prisma.thought.findFirst({
    where: { id: thoughtId, authorId: userId, deletedAt: null },
    select: { id: true },
  });
  if (!existing) {
    throw new Error("Thought not found");
  }

  return prisma.thought.update({
    where: { id: existing.id },
    data: { deletedAt: new Date(), visibility: "private" },
  });
}

export interface PublicThoughtsFilter {
  categorySlug?: string;
  categorySlugs?: string[];
  search?: string;
  language?: "en" | "bn" | "banglish" | "mixed";
  fromDate?: Date;
  toDate?: Date;
  page?: number;
  pageSize?: number;
  take?: number;
}

function buildPublicThoughtsWhere(filters?: PublicThoughtsFilter): Prisma.ThoughtWhereInput {
  const slugs = Array.from(
    new Set(
      [...(filters?.categorySlug ? [filters.categorySlug] : []), ...(filters?.categorySlugs ?? [])]
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );
  const searchWhere = buildRelatedSearchWhere(filters?.search, true);
  const dateFilter = buildDateBoundsFilter(filters?.fromDate, filters?.toDate);
  const andConditions: Prisma.ThoughtWhereInput[] = [];

  if (searchWhere) andConditions.push(searchWhere);
  if (dateFilter) {
    andConditions.push({
      OR: [
        { publishedAt: dateFilter },
        { publishedAt: null, createdAt: dateFilter },
      ],
    });
  }

  return {
    deletedAt: null,
    visibility: "public",
    moderationStatus: "approved",
    ...(filters?.language ? { language: filters.language } : {}),
    ...(slugs.length > 0
      ? {
          categories: {
            some: { category: { slug: { in: slugs }, isActive: true } },
          },
        }
      : {}),
    ...(andConditions.length > 0 ? { AND: andConditions } : {}),
  };
}

const PUBLIC_THOUGHT_INCLUDE = {
  author: {
    select: { displayName: true, isProfilePublic: true },
  },
  categories: {
    include: {
      category: {
        select: { id: true, slug: true, icon: true, nameEn: true, nameBn: true },
      },
    },
  },
  tags: {
    include: { tag: { select: { id: true, slug: true, name: true } } },
  },
};

export async function listPublicThoughtsPage(filters?: PublicThoughtsFilter) {
  const where = buildPublicThoughtsWhere(filters);
  const pagination = await resolvePagination(
    where,
    filters?.page,
    filters?.pageSize ?? filters?.take
  );
  const thoughts = await getPrisma().thought.findMany({
    where,
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    skip: (pagination.page - 1) * pagination.pageSize,
    take: pagination.pageSize,
    include: PUBLIC_THOUGHT_INCLUDE,
  });

  return { thoughts, pagination };
}

export async function listPublicThoughts(filters?: PublicThoughtsFilter) {
  const { thoughts } = await listPublicThoughtsPage({
    ...filters,
    page: filters?.page ?? 1,
    pageSize: filters?.pageSize ?? filters?.take ?? 30,
  });
  return thoughts;
}

export async function getPublicThoughtByPublicId(publicId: string) {
  const prisma = getPrisma();
  return prisma.thought.findFirst({
    where: {
      publicId,
      deletedAt: null,
      visibility: "public",
      moderationStatus: "approved",
    },
    include: {
      author: { select: { displayName: true, isProfilePublic: true } },
      categories: {
        include: {
          category: {
            select: { id: true, slug: true, icon: true, nameEn: true, nameBn: true },
          },
        },
      },
      tags: {
        include: { tag: { select: { id: true, slug: true, name: true } } },
      },
    },
  });
}

export async function listSavedThoughts(userId: string) {
  const prisma = getPrisma();
  return prisma.savedThought.findMany({
    where: {
      userId,
      thought: {
        deletedAt: null,
        OR: [
          { visibility: "public", moderationStatus: "approved" },
          { authorId: userId },
        ],
      },
    },
    orderBy: { savedAt: "desc" },
    include: {
      thought: {
        include: {
          author: { select: { displayName: true, isProfilePublic: true } },
          categories: {
            include: {
              category: {
                select: { id: true, slug: true, icon: true, nameEn: true, nameBn: true },
              },
            },
          },
        },
      },
    },
  });
}

export async function toggleSavedThought(userId: string, thoughtId: string) {
  const prisma = getPrisma();
  const target = await prisma.thought.findFirst({
    where: {
      id: thoughtId,
      deletedAt: null,
      OR: [{ visibility: "public", moderationStatus: "approved" }, { authorId: userId }],
    },
    select: { id: true },
  });
  if (!target) {
    throw new Error("Thought is unavailable");
  }

  const existing = await prisma.savedThought.findUnique({
    where: { userId_thoughtId: { userId, thoughtId } },
  });

  if (existing) {
    await prisma.$transaction([
      prisma.savedThought.delete({ where: { userId_thoughtId: { userId, thoughtId } } }),
      prisma.thought.update({
        where: { id: thoughtId },
        data: { savesCount: { decrement: 1 } },
      }),
    ]);
    return { saved: false };
  }

  await prisma.$transaction([
    prisma.savedThought.create({ data: { userId, thoughtId } }),
    prisma.thought.update({
      where: { id: thoughtId },
      data: { savesCount: { increment: 1 } },
    }),
  ]);
  return { saved: true };
}

export async function togglePublicThoughtLike(userId: string, publicId: string) {
  const prisma = getPrisma();
  const target = await prisma.thought.findFirst({
    where: {
      publicId,
      deletedAt: null,
      visibility: "public",
      moderationStatus: "approved",
    },
    select: { id: true },
  });
  if (!target) {
    throw new Error("Thought not found");
  }

  const existing = await prisma.thoughtLike.findUnique({
    where: { userId_thoughtId: { userId, thoughtId: target.id } },
  });

  if (existing) {
    const [, updated] = await prisma.$transaction([
      prisma.thoughtLike.delete({ where: { userId_thoughtId: { userId, thoughtId: target.id } } }),
      prisma.thought.update({
        where: { id: target.id },
        data: { likesCount: { decrement: 1 } },
        select: { likesCount: true },
      }),
    ]);
    return { liked: false, likesCount: Math.max(0, updated.likesCount) };
  }

  const [, updated] = await prisma.$transaction([
    prisma.thoughtLike.create({ data: { userId, thoughtId: target.id } }),
    prisma.thought.update({
      where: { id: target.id },
      data: { likesCount: { increment: 1 } },
      select: { likesCount: true },
    }),
  ]);
  return { liked: true, likesCount: updated.likesCount };
}

export async function listUserCollections(userId: string) {
  const prisma = getPrisma();
  return prisma.collection.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    include: {
      items: {
        orderBy: { addedAt: "desc" },
        include: {
          thought: {
            select: {
              id: true,
              publicId: true,
              title: true,
              content: true,
              language: true,
              visibility: true,
            },
          },
        },
      },
    },
  });
}

export async function createUserCollection(
  userId: string,
  rawInput: z.infer<typeof createCollectionSchema>
) {
  const prisma = getPrisma();
  const input = createCollectionSchema.parse(rawInput);

  return prisma.collection.create({
    data: {
      userId,
      title: input.title,
      description: input.description || null,
      isPublic: false,
    },
  });
}

export async function addThoughtToCollection(
  userId: string,
  collectionId: string,
  thoughtId: string
) {
  const prisma = getPrisma();
  const [collection, thought] = await Promise.all([
    prisma.collection.findFirst({ where: { id: collectionId, userId }, select: { id: true } }),
    prisma.thought.findFirst({
      where: {
        id: thoughtId,
        deletedAt: null,
        OR: [{ authorId: userId }, { visibility: "public", moderationStatus: "approved" }],
      },
      select: { id: true },
    }),
  ]);

  if (!collection) throw new Error("Collection not found");
  if (!thought) throw new Error("Thought is unavailable");

  return prisma.collectionThought.upsert({
    where: { collectionId_thoughtId: { collectionId, thoughtId } },
    update: {},
    create: { collectionId, thoughtId },
  });
}

const USER_GROUP_INCLUDE = {
  creator: {
    select: { id: true, displayName: true, username: true },
  },
  members: {
    orderBy: { joinedAt: "asc" as const },
    include: {
      user: {
        select: { id: true, displayName: true, username: true },
      },
    },
  },
  _count: {
    select: {
      members: true,
      thoughts: {
        where: { deletedAt: null, visibility: "group" as const },
      },
    },
  },
};

export async function listUserGroups(userId: string) {
  const groups = await getPrisma().userGroup.findMany({
    where: {
      members: { some: { userId } },
    },
    orderBy: [{ updatedAt: "desc" }],
    include: USER_GROUP_INCLUDE,
  });

  return groups.map((group) => ({
    ...group,
    myRole: group.members.find((m) => m.userId === userId)?.role ?? "member",
  }));
}

async function generateUniqueGroupSlug(name: string): Promise<string> {
  const prisma = getPrisma();
  const baseSlug = slugifyCategoryName(name) || "thought-group";
  let candidate = baseSlug.slice(0, 72);
  let suffix = 1;
  while (await prisma.userGroup.findUnique({ where: { slug: candidate }, select: { id: true } })) {
    suffix += 1;
    candidate = `${baseSlug.slice(0, 64)}-${suffix}`;
  }
  return candidate;
}

async function generateUniqueGroupInviteCode(): Promise<string> {
  const prisma = getPrisma();
  for (let i = 0; i < 8; i++) {
    const code = generateGroupInviteCode();
    const exists = await prisma.userGroup.findUnique({
      where: { inviteCode: code },
      select: { id: true },
    });
    if (!exists) return code;
  }
  return generateGroupInviteCode("OTX");
}

export async function createUserGroup(
  userId: string,
  rawInput: z.infer<typeof createGroupSchema>
) {
  const prisma = getPrisma();
  const input = createGroupSchema.parse(rawInput);
  const [slug, inviteCode] = await Promise.all([
    generateUniqueGroupSlug(input.name),
    generateUniqueGroupInviteCode(),
  ]);

  const created = await prisma.userGroup.create({
    data: {
      name: input.name,
      slug,
      description: input.description || null,
      inviteCode,
      creator: {
        connect: { id: userId },
      },
      members: {
        create: {
          userId,
          role: "owner",
        },
      },
    },
    include: USER_GROUP_INCLUDE,
  });

  return {
    ...created,
    myRole: "owner" as const,
  };
}

export async function joinUserGroupByCode(
  userId: string,
  rawInput: z.infer<typeof joinGroupSchema>
) {
  const prisma = getPrisma();
  const input = joinGroupSchema.parse(rawInput);
  const group = await prisma.userGroup.findUnique({
    where: { inviteCode: input.inviteCode },
    select: { id: true },
  });

  if (!group) {
    throw new Error("No group matches this invite code.");
  }

  await prisma.userGroupMember.upsert({
    where: { groupId_userId: { groupId: group.id, userId } },
    update: {},
    create: {
      groupId: group.id,
      userId,
      role: "member",
    },
  });

  const joined = await prisma.userGroup.findUniqueOrThrow({
    where: { id: group.id },
    include: USER_GROUP_INCLUDE,
  });

  return {
    ...joined,
    myRole: joined.members.find((m) => m.userId === userId)?.role ?? "member",
  };
}

export async function leaveUserGroup(userId: string, groupId: string) {
  const prisma = getPrisma();
  const membership = await prisma.userGroupMember.findUnique({
    where: { groupId_userId: { groupId, userId } },
    select: { role: true },
  });

  if (!membership) {
    throw new Error("You are not a member of this group.");
  }

  await prisma.$transaction(async (tx) => {
    if (membership.role === "owner") {
      const successor = await tx.userGroupMember.findFirst({
        where: { groupId, userId: { not: userId } },
        orderBy: { joinedAt: "asc" },
        select: { userId: true },
      });
      if (successor) {
        await tx.userGroupMember.update({
          where: { groupId_userId: { groupId, userId: successor.userId } },
          data: { role: "owner" },
        });
      }
    }

    await tx.thought.updateMany({
      where: { groupId, authorId: userId, deletedAt: null },
      data: { visibility: "private", groupId: null, moderationStatus: "none" },
    });

    await tx.userGroupMember.delete({
      where: { groupId_userId: { groupId, userId } },
    });
  });
}

export interface GroupThoughtsFilter {
  categoryIds?: string[];
  search?: string;
  fromDate?: Date;
  toDate?: Date;
  page?: number;
  pageSize?: number;
}

export async function listGroupThoughtsPage(
  userId: string,
  groupId: string,
  filters?: GroupThoughtsFilter
) {
  const prisma = getPrisma();
  const membership = await prisma.userGroupMember.findUnique({
    where: { groupId_userId: { groupId, userId } },
    select: { userId: true },
  });

  if (!membership) {
    throw new Error("You must belong to this group to view its thoughts.");
  }

  const categoryIds = Array.from(
    new Set((filters?.categoryIds ?? []).map((id) => id.trim()).filter(Boolean))
  );
  const searchWhere = buildRelatedSearchWhere(filters?.search, false);
  const dateFilter = buildDateBoundsFilter(filters?.fromDate, filters?.toDate);
  const andConditions: Prisma.ThoughtWhereInput[] = [];
  if (searchWhere) andConditions.push(searchWhere);
  if (dateFilter) andConditions.push({ updatedAt: dateFilter });

  const where: Prisma.ThoughtWhereInput = {
    groupId,
    visibility: "group",
    deletedAt: null,
    ...(categoryIds.length > 0
      ? { categories: { some: { categoryId: { in: categoryIds } } } }
      : {}),
    ...(andConditions.length > 0 ? { AND: andConditions } : {}),
  };

  const pagination = await resolvePagination(where, filters?.page, filters?.pageSize);
  const thoughts = await prisma.thought.findMany({
    where,
    orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
    skip: (pagination.page - 1) * pagination.pageSize,
    take: pagination.pageSize,
    include: {
      author: {
        select: { id: true, username: true, displayName: true },
      },
      group: {
        select: { id: true, slug: true, name: true },
      },
      categories: {
        include: {
          category: { select: { id: true, slug: true, icon: true, nameEn: true, nameBn: true } },
        },
      },
      tags: {
        include: {
          tag: { select: { id: true, slug: true, name: true } },
        },
      },
    },
  });

  return { thoughts, pagination };
}
