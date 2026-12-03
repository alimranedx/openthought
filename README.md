# OpenThought (`openthought.com`)

**Every thought deserves a place.**
**প্রতিটি ভাবনারই একটি জায়গা থাকা উচিত।**

OpenThought is a bilingual (Bangla & English) personal thought library and discovery platform with optional server-side AI assistance and moderated public sharing.

## Tech Stack (Milestone 0)

- **Framework:** Next.js (App Router, TypeScript)
- **Database:** MySQL 8.4 (InnoDB, `utf8mb4`, UTC timestamps)
- **ORM:** Prisma 7 (`@prisma/client`) — chosen for type-safe MySQL queries, declarative schema, and reversible migrations
- **Validation:** Zod (`src/lib/env.ts` and shared API/input schemas)
- **Styling:** Tailwind CSS v4 with custom Quiet Editorial design tokens (`src/app/globals.css`)
- **Localization:** Bilingual dictionary structure (`src/i18n/en.ts`, `src/i18n/bn.ts`)
- **Testing:** Vitest (`npm test`)

## Getting Started

1. Copy environment variables:
   ```bash
   cp .env.example .env.local
   ```
2. Start local MySQL (via Docker Compose):
   ```bash
   docker compose up -d mysql
   ```
3. Generate Prisma client & run migrations:
   ```bash
   npm run db:generate
   npm run db:migrate
   npm run db:seed
   ```
4. Run the development server:
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — Start Next.js dev server
- `npm run build` — Production build
- `npm run lint` — Run ESLint
- `npm run typecheck` — Run TypeScript compiler check (`tsc --noEmit`)
- `npm test` — Run Vitest test suite
- `npm run format` — Format code with Prettier
- `npm run db:generate` — Generate Prisma Client
- `npm run db:migrate` — Apply MySQL migrations
- `npm run db:seed` — Seed roles, bilingual categories, and demo thoughts
