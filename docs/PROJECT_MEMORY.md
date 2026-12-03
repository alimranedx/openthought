# OpenThought (`openthought.com`) — Project Memory & Continuation Guide

**Last Updated:** 2026-12-03  
**Workspace:** `E:\Next js apps\openthought`  
**Git Branch:** `dev` (`https://github.com/alimranedx/openthought.git`)  
**Master Spec:** `c:\Users\HP\Downloads\ThoughtSpace_Master_Product_and_Implementation_Plan.md` (rebranded as **OpenThought** / `openthought.com`)

---

## 1. Current Implementation Status

### Completed
- **Milestone 0 — Project Foundation**
  - Next.js `16.5.0` (App Router, TypeScript, Turbopack), Tailwind CSS v4, Zod env validation (`src/lib/env.ts`), Vitest (`vitest.config.ts`), ESLint, Prettier.
  - MySQL 8.4 via Docker Compose (`docker-compose.yml` mapped to host port `3308`) with `utf8mb4_unicode_ci` and UTC timezone.
  - Prisma `7.10.1` with `@prisma/adapter-mariadb` (`src/lib/db/prisma.ts`, `prisma.config.ts`) and migrations:
    - `20261203131653_init`
    - `20261203132712_admin_and_dynamic_categories`
  - Health endpoint `/api/health` checking live MySQL connectivity (`SELECT 1`).

- **Milestone 1 & 2 (Core) — Editorial Public UI, Admin Panel & User Panel**
  - **Public Editorial Shell** (Paragraph-inspired warm stone `#6e6a65` hero + warm paper `#faf8f4` list):
    - `/` (`src/app/page.tsx`): Hero quick-capture bar (`HeroCaptureBar`), dynamic category filter pills from MySQL `categories`, editorial monogram thought list (`EditorialThoughtRow`), bilingual `EN` / `বাং` switch preserving URL query params.
    - `/search` (`src/app/search/page.tsx`): Public search by keyword, dynamic category, and language.
    - `/thoughts/[publicId]` (`src/app/thoughts/[publicId]/page.tsx`): Public reader view with Like, Save to Library, and Add to Collection actions (`ThoughtInteractions`).
  - **Admin Panel** (role-protected via `getAuthenticatedAdmin()` / `requireAdminApi()` + `admin_audit_logs`):
    - `/admin/login`, `/admin/dashboard`, `/admin/thoughts`, `/admin/categories`.
    - 16 dynamic bilingual categories seeded in `categories` (8 core discovery categories + 8 complementary categories).
    - Admin can add/publish/hide/soft-delete thoughts assigned to 1–5 dynamic categories and create/reorder/toggle categories.
  - **Authentication & User Panel** (`scrypt` passwords + HMAC-SHA256 `HttpOnly` cookie `openthought_session`):
    - `/login`, `/register` (with fixed browser autofill attributes).
    - `/my-thoughts`: Private-by-default thought capture, inline editing creating new `thought_versions`, status/category/search filters, delete.
    - `/saved`, `/collections`, `/settings`.

---

## 2. Where to Start Next (Resume Here)

### Priority 1: Finish Remaining Milestone 2 Enhancements
1. **Autosave / Draft Handling:** Add client-side draft persistence (`localStorage` keyed per user/thought) with visible "Saving / Saved locally" feedback in `MyThoughtsWorkspace.tsx`.
2. **Revision History Viewer & Restore:** Expose `thought_versions` history modal/panel on `/my-thoughts` and `POST /api/v1/thoughts/[id]/restore` so users can inspect and restore earlier versions (creating a new version, never erasing originals).
3. **Sorting & Tag Management:** Add sort order (`newest`, `oldest`, `recently updated`), pin/favorite flag, and user tag editing/filtering on `/my-thoughts`.
4. **Forgot / Reset Password & Email Verification:** Add password-reset tokens table + flow (`/forgot-password`, `/reset-password`).

### Priority 2: Milestone 3 — Anonymous Submissions & Admin Moderation Queue
1. **Anonymous Capture Flow:**
   - Allow visitors to submit a thought without registering (`POST /api/v1/anonymous-submissions`).
   - Store in `anonymous_submissions` with `status = "pending"`, hashed IP rate limiting, and optional hashed claim token.
   - Always show an explicit "Awaiting admin review" confirmation; never show pending submissions publicly.
2. **Admin Moderation Queue (`/admin/moderation`):**
   - Review both `anonymous_submissions` (`status = "pending"`) and registered-user thoughts awaiting review (`moderationStatus = "pending"`).
   - Actions: Approve (creates/publishes public `Thought`), Reject with reason, Request changes, Hide/unpublish, Mark spam/duplicate.
   - Record every decision in `moderation_actions` + `admin_audit_logs`, and emit in-app `notifications` to registered authors.

### Priority 3: Milestone 4 — Community Interactions & 15-Day Rolling Trending
1. Flat comments (`comments` table) on `/thoughts/[publicId]` with `POST /api/v1/thoughts/[publicId]/comments` and moderator hide/delete controls.
2. Content reporting (`reports` table) + admin report resolution queue (`/admin/reports`).
3. Activity events & rolling 15-day trend aggregation (`thought_activity_events`, `thought_trend_daily`) powering "Trending" vs "Recent" discovery feeds on `/` and `/discover`.

### Priority 4: Milestone 5 — Optional Server-Side AI & Banglish Intelligence
1. Provider-independent AI service (`src/features/ai/`) supporting rewrite, translate (`bn <-> en`), expand, shorten, and Banglish-to-Bangla conversion.
2. Log usage/cost in `ai_requests`, enforce per-user rate/quota limits, and save accepted AI suggestions only as new `thought_versions` (original stays immutable; AI failure never blocks saving).

### Priority 5: Milestone 6 — Hardening & Launch Readiness
- Comprehensive authorization & privacy leak tests, accessibility audit, production `next build` verification, community guidelines & legal pages, backup/restore runbook.

---

## 3. Technical Decisions & Gotchas to Remember

1. **Docker MySQL Port `3308`:** Host ports `3306` (local MySQL) and `3307` (`sipay-mysql-1`) were already in use, so `docker-compose.yml` maps `3308:3306` and `docker/mysql/init.sql` grants shadow-database privileges for `prisma migrate dev`.
2. **Prisma 7 Adapter:** `PrismaClient` requires `@prisma/adapter-mariadb` (`src/lib/db/prisma.ts`) and `prisma.config.ts` explicitly loads `.env.local` then `.env`.
3. **Next.js 16 `cacheComponents`:** Removed `cacheComponents: true` from `next.config.ts` because authenticated App Router pages read `cookies()` and live MySQL data on each request.
4. **Hydration Safety:** `src/app/layout.tsx` uses `suppressHydrationWarning` on `<html>` and `<body>` (extension attributes like `cz-shortcut-listen`), and `src/lib/format-date.ts` formats dates in UTC (`en-US`) so SSR and client output match.
5. **Security Rules:**
   - Never expose `passwordHash` or private thoughts (`visibility = "private"`) in public queries, search, or client payloads.
   - Never commit `.env.local`; keep `.env.example` placeholder-only.
   - Re-run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` after any changes.
