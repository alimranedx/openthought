# OpenThought Architecture Notes

- **Domain & Brand:** `OpenThought` (`openthought.com`)
- **Architecture Style:** Single deployable modular Next.js App Router application. No premature microservices.
- **Database Strategy:** MySQL 8.4 with `utf8mb4_unicode_ci` and UTC timestamps. Prisma 7 manages schema and migrations (`prisma/schema.prisma`, `prisma.config.ts`).
- **Privacy by Default:** Registered-user thoughts default to `visibility = private` and `moderationStatus = none`. Public queries must explicitly filter `visibility = 'public' AND moderationStatus = 'approved' AND deletedAt IS NULL`.
- **Immutability of Originals:** `thought_versions` preserves original text separately from user edits, Banglish-to-Bangla conversions, or AI-assisted versions.
- **Bilingual First-Class Support:** English (`en`) and Bangla (`bn`) dictionaries live in `src/i18n/`, with `Noto Sans Bengali` + `Geist` configured in `src/app/layout.tsx`.
