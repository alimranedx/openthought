import { Prisma } from "@prisma/client";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import type { AuthenticatedUser } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";
import { slugifyCategoryName } from "@/lib/validation/admin";
import {
  createCollectionSchema,
  registerSchema,
  updateProfileSchema,
  userThoughtCreateSchema,
  userThoughtUpdateSchema,
} from "@/lib/validation/user";
import type { z } from "zod";

export async function registerUser(
  rawInput: z.infer<typeof registerSchema>
): Promise<AuthenticatedUser> {
  const prisma = getPrisma();
  const input = registerSchema.parse(rawInput);

  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ email: input.email }, { username: input.username }],
    },
    select: { email: true, username: true },
  });

  if (existing) {
    if (existing.email === input.email) {
      throw new Error("An account with this email already exists.");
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
  const user = await getPrisma().user.findFirst({
    where: {
      OR: [{ email: normalized }, { username: normalized }],
    },
    select: {
      id: true,
      email: true,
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

  return prisma.user.update({
    where: { id: userId },
    data: {
      ...(input.displayName !== undefined ? { displayName: input.displayName } : {}),
      ...(input.bio !== undefined ? { bio: input.bio } : {}),
      ...(input.preferredLocale !== undefined ? { preferredLocale: input.preferredLocale } : {}),
      ...(input.isProfilePublic !== undefined ? { isProfilePublic: input.isProfilePublic } : {}),
    },
    select: {
      id: true,
      email: true,
      username: true,
      displayName: true,
      bio: true,
      preferredLocale: true,
      isProfilePublic: true,
    },
  });
}

export async function listUserThoughts(
  userId: string,
  filters?: {
    status?: "private" | "pending" | "public";
    categoryId?: string;
    search?: string;
  }
) {
  const prisma = getPrisma();
  const where: Prisma.ThoughtWhereInput = {
    authorId: userId,
    deletedAt: null,
    ...(filters?.status === "private"
      ? { visibility: "private", moderationStatus: "none" }
      : {}),
    ...(filters?.status === "pending" ? { moderationStatus: "pending" } : {}),
    ...(filters?.status === "public"
      ? { visibility: "public", moderationStatus: "approved" }
      : {}),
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
    orderBy: [{ updatedAt: "desc" }],
    include: {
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
        orderBy: { versionNum: "desc" },
        take: 5,
      },
    },
  });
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

  const tags = Array.from(new Set((input.tags ?? []).map((t) => t.trim()).filter(Boolean)));

  return prisma.$transaction(async (tx) => {
    // Non-negotiable principle: newly created thoughts stay private until explicitly approved/published.
    const thought = await tx.thought.create({
      data: {
        authorId: userId,
        title: input.title || null,
        content: input.content,
        language: input.language,
        thoughtType: input.thoughtType,
        visibility: "private",
        moderationStatus: input.submitForPublicReview ? "pending" : "none",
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

    return thought;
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

    let visibility = existing.visibility;
    let moderationStatus = existing.moderationStatus;
    if (input.makePrivate) {
      visibility = "private";
      moderationStatus = "none";
    } else if (input.submitForPublicReview && existing.visibility === "private") {
      moderationStatus = "pending";
    }

    return tx.thought.update({
      where: { id: existing.id },
      data: {
        ...(input.title !== undefined ? { title: input.title || null } : {}),
        ...(input.content !== undefined ? { content: input.content } : {}),
        ...(input.language !== undefined ? { language: input.language } : {}),
        ...(input.thoughtType !== undefined ? { thoughtType: input.thoughtType } : {}),
        ...(input.attribution !== undefined ? { attribution: input.attribution || null } : {}),
        visibility,
        moderationStatus,
      },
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

export async function listPublicThoughts(filters?: {
  categorySlug?: string;
  search?: string;
  language?: "en" | "bn" | "banglish" | "mixed";
  take?: number;
}) {
  const prisma = getPrisma();
  const where: Prisma.ThoughtWhereInput = {
    deletedAt: null,
    visibility: "public",
    moderationStatus: "approved",
    ...(filters?.language ? { language: filters.language } : {}),
    ...(filters?.categorySlug
      ? {
          categories: {
            some: { category: { slug: filters.categorySlug, isActive: true } },
          },
        }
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
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    take: filters?.take ?? 30,
    include: {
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
    },
  });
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
