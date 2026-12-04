import { config } from "dotenv";
import { hashPassword } from "../src/lib/auth/password";
import { createPrismaClient } from "../src/lib/db/prisma";
import { slugifyCategoryName } from "../src/lib/validation/admin";
import { BANGLADESH_THOUGHTS } from "./seeds/bangladesh-thoughts";

config({ path: ".env.local" });
config({ path: ".env" });

const prisma = createPrismaClient();

const SEED_CATEGORIES = [
  // Core 8 categories requested from discovery UI
  {
    slug: "something-meaningful",
    icon: "💭",
    nameEn: "Something meaningful",
    nameBn: "অর্থবহ ভাবনা",
    descriptionEn: "Reflective thoughts worth holding onto",
    descriptionBn: "গভীর ও অর্থবহ চিন্তাভাবনা",
    sortOrder: 1,
  },
  {
    slug: "love-and-affection",
    icon: "❤️",
    nameEn: "Love & affection",
    nameBn: "ভালোবাসা ও মমতা",
    descriptionEn: "Warmth, care, devotion, and tender expressions",
    descriptionBn: "ভালোবাসা, যত্ন ও আন্তরিক অনুভূতি",
    sortOrder: 2,
  },
  {
    slug: "sadness-and-emotions",
    icon: "🌧️",
    nameEn: "Sadness & emotions",
    nameBn: "দুঃখ ও অনুভূতি",
    descriptionEn: "Heavy moments, unspoken feelings, and quiet grief",
    descriptionBn: "মন খারাপের মুহূর্ত ও অব্যক্ত অনুভূতি",
    sortOrder: 3,
  },
  {
    slug: "motivation",
    icon: "🔥",
    nameEn: "Motivation",
    nameBn: "অনুপ্রেরণা",
    descriptionEn: "Momentum, discipline, and encouragement to keep going",
    descriptionBn: "এগিয়ে যাওয়ার সাহস ও অনুপ্রেরণা",
    sortOrder: 4,
  },
  {
    slug: "life-lessons",
    icon: "🧠",
    nameEn: "Life lessons",
    nameBn: "জীবনের শিক্ষা",
    descriptionEn: "Practical wisdom learned through experience",
    descriptionBn: "অভিজ্ঞতা থেকে পাওয়া বাস্তব শিক্ষা",
    sortOrder: 5,
  },
  {
    slug: "relationships",
    icon: "🤝",
    nameEn: "Relationships",
    nameBn: "সম্পর্ক",
    descriptionEn: "Understanding people, boundaries, trust, and connection",
    descriptionBn: "মানুষ, বিশ্বাস ও সম্পর্কের বোঝাপড়া",
    sortOrder: 6,
  },
  {
    slug: "happiness",
    icon: "😊",
    nameEn: "Happiness",
    nameBn: "সুখ ও আনন্দ",
    descriptionEn: "Small joys, relief, and bright moments",
    descriptionBn: "ছোট ছোট আনন্দ ও প্রশান্তির মুহূর্ত",
    sortOrder: 7,
  },
  {
    slug: "indirect-messages",
    icon: "🎯",
    nameEn: "Indirect messages",
    nameBn: "নীরব ইঙ্গিত ও বার্তা",
    descriptionEn: "Things meant for someone without naming them",
    descriptionBn: "কাউকে উদ্দেশ্য করে বলা না-বলা কথা",
    sortOrder: 8,
  },
  // Additional categories for a complete bilingual thought library
  {
    slug: "gratitude",
    icon: "🙏",
    nameEn: "Gratitude",
    nameBn: "কৃতজ্ঞতা",
    descriptionEn: "Appreciation for people, peace, and quiet blessings",
    descriptionBn: "মানুষ ও জীবনের প্রতি কৃতজ্ঞতা",
    sortOrder: 9,
  },
  {
    slug: "hope-and-courage",
    icon: "🌅",
    nameEn: "Hope & courage",
    nameBn: "আশা ও সাহস",
    descriptionEn: "Light after hard seasons and quiet bravery",
    descriptionBn: "কঠিন সময়ের পর নতুন আশার আলো",
    sortOrder: 10,
  },
  {
    slug: "self-reflection",
    icon: "🌱",
    nameEn: "Self-reflection",
    nameBn: "আত্মোপলব্ধি",
    descriptionEn: "Honest notes to oneself and personal growth",
    descriptionBn: "নিজের সাথে সৎ কথোপকথন ও আত্মউন্নয়ন",
    sortOrder: 11,
  },
  {
    slug: "loneliness-and-healing",
    icon: "🕯️",
    nameEn: "Loneliness & healing",
    nameBn: "একাকীত্ব ও প্রশান্তি",
    descriptionEn: "Solitude, recovery, and emotional stillness",
    descriptionBn: "একাকীত্ব, সেরে ওঠা ও মানসিক প্রশান্তি",
    sortOrder: 12,
  },
  {
    slug: "memories-and-nostalgia",
    icon: "🌙",
    nameEn: "Memories & nostalgia",
    nameBn: "স্মৃতি ও নস্টালজিয়া",
    descriptionEn: "Moments that stay long after they pass",
    descriptionBn: "সময় পেরিয়ে গেলেও থেকে যাওয়া স্মৃতি",
    sortOrder: 13,
  },
  {
    slug: "quotes-and-passages",
    icon: "📖",
    nameEn: "Quotes & passages",
    nameBn: "উক্তি ও পঙ্‌ক্তি",
    descriptionEn: "Memorable lines from books, films, and thinkers",
    descriptionBn: "বই, চলচ্চিত্র ও মনীষীদের স্মরণীয় উক্তি",
    sortOrder: 14,
  },
  {
    slug: "family-and-friendship",
    icon: "🏡",
    nameEn: "Family & friendship",
    nameBn: "পরিবার ও বন্ধুত্ব",
    descriptionEn: "Bonds of home, parents, siblings, and loyal friends",
    descriptionBn: "পরিবার, প্রিয়জন ও বন্ধুত্বের বন্ধন",
    sortOrder: 15,
  },
  {
    slug: "everyday-moments",
    icon: "✨",
    nameEn: "Everyday moments",
    nameBn: "দৈনন্দিন মুহূর্ত",
    descriptionEn: "Brief captions and ordinary-day observations",
    descriptionBn: "প্রতিদিনের ছোট ছোট পর্যবেক্ষণ ও ক্যাপশন",
    sortOrder: 16,
  },
];

async function main() {
  const roles = [
    { name: "user", description: "Registered OpenThought member" },
    { name: "moderator", description: "Community content moderator" },
    { name: "admin", description: "Platform administrator" },
    { name: "super_admin", description: "Full system administrator" },
  ];

  for (const role of roles) {
    await prisma.role.upsert({
      where: { name: role.name },
      update: { description: role.description },
      create: role,
    });
  }

  const adminEmail = process.env.ADMIN_SEED_EMAIL || "admin@openthought.com";
  const adminPassword = process.env.ADMIN_SEED_PASSWORD || "OpenThought@2026!";

  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      displayName: "OpenThought Admin",
      status: "active",
    },
    create: {
      email: adminEmail,
      username: "admin",
      displayName: "OpenThought Admin",
      passwordHash: hashPassword(adminPassword),
      preferredLocale: "en",
      status: "active",
    },
  });

  const adminRoleRecords = await prisma.role.findMany({
    where: { name: { in: ["super_admin", "admin"] } },
  });

  for (const role of adminRoleRecords) {
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: adminUser.id, roleId: role.id } },
      update: {},
      create: { userId: adminUser.id, roleId: role.id },
    });
  }

  const userRoleRecord = adminRoleRecords.find((r) => r.name === "user") ??
    (await prisma.role.findUnique({ where: { name: "user" } }));

  const demoUserEmail = process.env.USER_SEED_EMAIL || "reader@openthought.com";
  const demoUserPassword = process.env.USER_SEED_PASSWORD || "OpenThoughtUser@2026!";

  const demoReader = await prisma.user.upsert({
    where: { email: demoUserEmail },
    update: {
      displayName: "Samira Chowdhury",
      phone: "+8801700000001",
      status: "active",
    },
    create: {
      email: demoUserEmail,
      phone: "+8801700000001",
      username: "reader",
      displayName: "Samira Chowdhury",
      bio: "Collecting quiet sentences in Bangla and English.",
      passwordHash: hashPassword(demoUserPassword),
      preferredLocale: "en",
      isProfilePublic: true,
      status: "active",
    },
  });

  if (userRoleRecord) {
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: demoReader.id, roleId: userRoleRecord.id } },
      update: {},
      create: { userId: demoReader.id, roleId: userRoleRecord.id },
    });
  }

  const existingReaderThoughts = await prisma.thought.count({
    where: { authorId: demoReader.id },
  });
  if (existingReaderThoughts === 0) {
    const privateThought = await prisma.thought.create({
      data: {
        authorId: demoReader.id,
        title: "Note for a rainy evening",
        content:
          "আজকের দিনটা একটু ধীরে চললেও ক্ষতি নেই; সব কাজ একসাথে শেষ করতে হবে এমন কোনো নিয়ম নেই।",
        language: "bn",
        thoughtType: "feeling",
        visibility: "private",
        moderationStatus: "none",
      },
    });
    await prisma.thoughtVersion.create({
      data: {
        thoughtId: privateThought.id,
        versionNum: 1,
        content: privateThought.content,
        language: "bn",
        source: "original",
      },
    });
    await prisma.collection.create({
      data: {
        userId: demoReader.id,
        title: "Quiet Evenings",
        description: "Personal reflections saved for calmer days.",
        isPublic: false,
        items: {
          create: { thoughtId: privateThought.id },
        },
      },
    });
  }

  const legacySlugsToRemove = ["reflection", "advice", "hope", "quotes", "everyday"];
  await prisma.category.deleteMany({
    where: {
      slug: { in: legacySlugsToRemove },
      thoughts: { none: {} },
    },
  });

  const categoryBySlug = new Map<string, string>();
  for (const cat of SEED_CATEGORIES) {
    const saved = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        icon: cat.icon,
        nameEn: cat.nameEn,
        nameBn: cat.nameBn,
        descriptionEn: cat.descriptionEn,
        descriptionBn: cat.descriptionBn,
        sortOrder: cat.sortOrder,
        isActive: true,
      },
      create: {
        ...cat,
        isActive: true,
        isFeatured: true,
      },
    });
    categoryBySlug.set(cat.slug, saved.id);
  }

  const demoThoughts = [
    {
      publicId: "demo-en-1",
      title: "Unfinished sentences",
      content:
        "Most of our clearest ideas begin as half-written sentences we almost didn't bother to save.",
      language: "en" as const,
      thoughtType: "observation" as const,
      categorySlugs: ["something-meaningful", "self-reflection"],
    },
    {
      publicId: "demo-bn-1",
      title: "নীরব ভাবনা",
      content:
        "সব কথা সাথে সাথে সবাইকে বলতে হয় না; কিছু ভাবনা নিজের কাছেই যত্নে রেখে দিলে সময়ের সাথে আরও স্পষ্ট হয়।",
      language: "bn" as const,
      thoughtType: "thought" as const,
      categorySlugs: ["something-meaningful", "indirect-messages"],
    },
    {
      publicId: "demo-en-2",
      title: "Quiet consistency",
      content:
        "Small honest steps taken on ordinary days matter more than grand plans waiting for a perfect week.",
      language: "en" as const,
      thoughtType: "advice" as const,
      categorySlugs: ["motivation", "life-lessons"],
    },
    {
      publicId: "demo-bn-2",
      title: "সম্পর্কের যত্ন",
      content:
        "মানুষ তখনই নিরাপদ বোধ করে, যখন তার না-বলা কথাগুলোও কেউ ধৈর্য নিয়ে বোঝার চেষ্টা করে।",
      language: "bn" as const,
      thoughtType: "feeling" as const,
      categorySlugs: ["relationships", "love-and-affection"],
    },
  ];

  for (const item of demoThoughts) {
    const thought = await prisma.thought.upsert({
      where: { publicId: item.publicId },
      update: {
        title: item.title,
        content: item.content,
      },
      create: {
        publicId: item.publicId,
        authorId: adminUser.id,
        title: item.title,
        content: item.content,
        language: item.language,
        thoughtType: item.thoughtType,
        visibility: "public",
        moderationStatus: "approved",
        isAnonymous: false,
        publishedAt: new Date(),
      },
    });

    await prisma.thoughtVersion.upsert({
      where: { thoughtId_versionNum: { thoughtId: thought.id, versionNum: 1 } },
      update: {},
      create: {
        thoughtId: thought.id,
        versionNum: 1,
        content: item.content,
        language: item.language,
        source: "original",
      },
    });

    for (const slug of item.categorySlugs) {
      const categoryId = categoryBySlug.get(slug);
      if (categoryId) {
        await prisma.thoughtCategory.upsert({
          where: { thoughtId_categoryId: { thoughtId: thought.id, categoryId } },
          update: {},
          create: { thoughtId: thought.id, categoryId },
        });
      }
    }
  }

  // Bulk-upsert unique tags for Bangladesh-perspective thoughts
  const uniqueTagInputs = Array.from(
    new Map(
      BANGLADESH_THOUGHTS.flatMap((t) =>
        t.tags
          .map((tag) => tag.trim())
          .filter(Boolean)
          .map((name) => [slugifyCategoryName(name) || name.toLowerCase(), name] as const)
      )
    ).entries()
  ).map(([slug, name]) => ({ slug, name }));

  if (uniqueTagInputs.length > 0) {
    await prisma.tag.createMany({ data: uniqueTagInputs, skipDuplicates: true });
  }
  const allTagRows = await prisma.tag.findMany({
    where: { slug: { in: uniqueTagInputs.map((t) => t.slug) } },
    select: { id: true, slug: true },
  });
  const tagBySlug = new Map(allTagRows.map((t) => [t.slug, t.id]));

  const bdPublicIds = BANGLADESH_THOUGHTS.map((t) => t.publicId);
  const existingBdThoughts = await prisma.thought.findMany({
    where: { publicId: { in: bdPublicIds } },
    select: { id: true, publicId: true, title: true, content: true },
  });
  const existingByPublicId = new Map(existingBdThoughts.map((t) => [t.publicId, t]));

  const nowMs = Date.now();
  const missingThoughtsData = BANGLADESH_THOUGHTS.filter(
    (item) => !existingByPublicId.has(item.publicId)
  ).map((item) => ({
    publicId: item.publicId,
    authorId: item.byCommunity ? demoReader.id : adminUser.id,
    title: item.title,
    content: item.content,
    language: item.language,
    thoughtType: item.thoughtType,
    visibility: "public" as const,
    moderationStatus: "approved" as const,
    attribution: item.attribution ?? null,
    isAnonymous: false,
    publishedAt: new Date(nowMs - item.daysAgo * 24 * 60 * 60 * 1000),
  }));

  if (missingThoughtsData.length > 0) {
    await prisma.thought.createMany({
      data: missingThoughtsData,
      skipDuplicates: true,
    });
  }

  const changedUpdates = BANGLADESH_THOUGHTS.filter((item) => {
    const existing = existingByPublicId.get(item.publicId);
    return existing && (existing.title !== item.title || existing.content !== item.content);
  });
  if (changedUpdates.length > 0) {
    await prisma.$transaction(
      async (tx) => {
        for (const item of changedUpdates) {
          await tx.thought.update({
            where: { publicId: item.publicId },
            data: {
              title: item.title,
              content: item.content,
              language: item.language,
              thoughtType: item.thoughtType,
              attribution: item.attribution ?? null,
            },
          });
        }
      },
      { timeout: 30000 }
    );
  }

  const allBdThoughts = await prisma.thought.findMany({
    where: { publicId: { in: bdPublicIds } },
    select: { id: true, publicId: true },
  });
  const thoughtIdByPublicId = new Map(allBdThoughts.map((t) => [t.publicId, t.id]));

  const versionRows = BANGLADESH_THOUGHTS.flatMap((item) => {
    const thoughtId = thoughtIdByPublicId.get(item.publicId);
    if (!thoughtId) return [];
    return [
      {
        thoughtId,
        versionNum: 1,
        content: item.content,
        language: item.language,
        source: "original" as const,
      },
    ];
  });
  if (versionRows.length > 0) {
    await prisma.thoughtVersion.createMany({
      data: versionRows,
      skipDuplicates: true,
    });
  }

  const categoryLinkRows = BANGLADESH_THOUGHTS.flatMap((item) => {
    const thoughtId = thoughtIdByPublicId.get(item.publicId);
    if (!thoughtId) return [];
    return item.categorySlugs
      .map((slug) => categoryBySlug.get(slug))
      .filter((categoryId): categoryId is string => Boolean(categoryId))
      .map((categoryId) => ({ thoughtId, categoryId }));
  });
  if (categoryLinkRows.length > 0) {
    await prisma.thoughtCategory.createMany({
      data: categoryLinkRows,
      skipDuplicates: true,
    });
  }

  const tagLinkRows = BANGLADESH_THOUGHTS.flatMap((item) => {
    const thoughtId = thoughtIdByPublicId.get(item.publicId);
    if (!thoughtId) return [];
    return item.tags
      .map((tagName) => tagBySlug.get(slugifyCategoryName(tagName) || tagName.toLowerCase()))
      .filter((tagId): tagId is string => Boolean(tagId))
      .map((tagId) => ({ thoughtId, tagId }));
  });
  if (tagLinkRows.length > 0) {
    await prisma.thoughtTag.createMany({
      data: tagLinkRows,
      skipDuplicates: true,
    });
  }

  const starterGroups = [
    {
      slug: "dhaka-readers-circle",
      name: "Dhaka Readers Circle",
      description:
        "A close circle for sharing unfinished paragraphs, book notes, and evening reflections from Dhaka.",
      inviteCode: "OT-DHAKA1",
      sampleThought: {
        publicId: "group-dhaka-1",
        authorId: demoReader.id,
        title: "Rickshaw bells after rain",
        content:
          "After a sudden shower near Dhanmondi Lake, the wet asphalt holds both streetlights and half-finished thoughts.",
        language: "en" as const,
        thoughtType: "observation" as const,
        categorySlug: "everyday-moments",
      },
    },
    {
      slug: "bangla-reflections",
      name: "Bangla Reflections",
      description:
        "বাংলায় লেখা মনের কথা, ছোট উপদেশ এবং একান্ত অনুভূতির একটি নিরিবিলি গ্রুপ।",
      inviteCode: "OT-BANGLA",
      sampleThought: {
        publicId: "group-bangla-1",
        authorId: adminUser.id,
        title: "বিকেলের চা ও ডায়েরি",
        content:
          "সারা দিনের ব্যস্ততার পর এক কাপ চা নিয়ে নিজের ভাবনাগুলো লিখে রাখলে মন অনেক হালকা লাগে।",
        language: "bn" as const,
        thoughtType: "feeling" as const,
        categorySlug: "something-meaningful",
      },
    },
  ];

  for (const item of starterGroups) {
    const group = await prisma.userGroup.upsert({
      where: { slug: item.slug },
      update: { name: item.name, description: item.description },
      create: {
        slug: item.slug,
        name: item.name,
        description: item.description,
        inviteCode: item.inviteCode,
        creator: {
          connect: { id: item.sampleThought.authorId },
        },
      },
    });

    await prisma.userGroupMember.createMany({
      data: [
        {
          groupId: group.id,
          userId: demoReader.id,
          role: item.sampleThought.authorId === demoReader.id ? "owner" : "member",
        },
        {
          groupId: group.id,
          userId: adminUser.id,
          role: item.sampleThought.authorId === adminUser.id ? "owner" : "admin",
        },
      ],
      skipDuplicates: true,
    });

    const existingSample = await prisma.thought.findUnique({
      where: { publicId: item.sampleThought.publicId },
      select: { id: true },
    });
    if (!existingSample) {
      const catId = categoryBySlug.get(item.sampleThought.categorySlug);
      await prisma.thought.create({
        data: {
          publicId: item.sampleThought.publicId,
          authorId: item.sampleThought.authorId,
          groupId: group.id,
          title: item.sampleThought.title,
          content: item.sampleThought.content,
          language: item.sampleThought.language,
          thoughtType: item.sampleThought.thoughtType,
          visibility: "group",
          moderationStatus: "approved",
          publishedAt: new Date(),
          versions: {
            create: {
              versionNum: 1,
              content: item.sampleThought.content,
              language: item.sampleThought.language,
              source: "original",
            },
          },
          ...(catId
            ? {
                categories: {
                  create: { categoryId: catId },
                },
              }
            : {}),
        },
      });
    }
  }

  console.log(
    `Seeded ${SEED_CATEGORIES.length} dynamic categories, admin account (${adminEmail}), and ${
      demoThoughts.length + BANGLADESH_THOUGHTS.length
    } public thoughts.`
  );
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
