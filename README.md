# OpenThought (`openthought.com`)

**Every thought deserves a place.**  
**প্রতিটি ভাবনারই একটি জায়গা থাকা উচিত।**

OpenThought is a bilingual (Bangla & English) personal thought library and editorial discovery platform built with Next.js App Router, TypeScript, MySQL 8.4, and Prisma 7.

---

## Application URLs (Local Development)

| Area | URL | Notes |
| --- | --- | --- |
| **Base URL (Public Home)** | `http://localhost:3000` | Editorial discovery feed + dynamic MySQL categories |
| **Bangla UI** | `http://localhost:3000/?lang=bn` | Switches interface and categories to বাংলা |
| **Public Search** | `http://localhost:3000/search` | Search approved public thoughts |
| **Health Check** | `http://localhost:3000/api/health` | Verifies Next.js server & live MySQL connectivity |
| **User Sign In** | `http://localhost:3000/login` | Registered user login |
| **User Sign Up** | `http://localhost:3000/register` | Create a private-by-default account |
| **User Panel — My Thoughts** | `http://localhost:3000/my-thoughts` | Quick capture, private library, versioned edits |
| **User Panel — Saved** | `http://localhost:3000/saved` | Bookmarked public thoughts |
| **User Panel — Collections** | `http://localhost:3000/collections` | Private themed collections |
| **User Panel — Settings** | `http://localhost:3000/settings` | Profile, UI language, opt-in public visibility |
| **Admin Login** | `http://localhost:3000/admin/login` | Role-protected admin authentication |
| **Admin Dashboard** | `http://localhost:3000/admin/dashboard` | Live metrics & audit logs |
| **Admin — Thoughts by Category** | `http://localhost:3000/admin/thoughts` | Add, publish, hide, or delete thoughts per category |
| **Admin — Dynamic Categories** | `http://localhost:3000/admin/categories` | Add, reorder, and toggle dynamic categories |

---

## Default Seeded Credentials (Local Dev Only)

When you run `npm run db:seed`, the seed script (`prisma/seed.ts`) reads `ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD`, `USER_SEED_EMAIL`, and `USER_SEED_PASSWORD` from `.env.local` (falling back to the development defaults below if unset).

### Admin Account (`super_admin`, `admin`)
- **Login URL:** `http://localhost:3000/admin/login`
- **Email / Username:** `admin@openthought.com` (or `admin`)
- **Password:** `OpenThought@2026!`

### Demo User Account (`user`)
- **Login URL:** `http://localhost:3000/login`
- **Email / Username:** `reader@openthought.com` (or `reader`)
- **Password:** `OpenThoughtUser@2026!`

> **Security Note:** Always replace `AUTH_SECRET`, `ADMIN_SEED_PASSWORD`, and `USER_SEED_PASSWORD` in `.env.local` before deploying outside local development. Never commit `.env.local` or real secrets.

---

## Setup After `git clone`

### Prerequisites
- **Node.js** `v20+` (verified on `v24.12.0`) and **npm** `10+`
- **Docker Desktop** (recommended for local MySQL 8.4) or a local **MySQL 8.4** server

### 1. Clone the repository
```bash
git clone -b dev https://github.com/alimranedx/openthought.git
cd openthought
```

### 2. Install dependencies
```bash
npm install
```
*(If `npm` reports a peer dependency conflict with Node 24/ESLint 10, run `npm install --legacy-peer-deps`.)*

### 3. Configure environment variables
Copy `.env.example` to `.env.local`:
```bash
# macOS / Linux / Git Bash
cp .env.example .env.local

# Windows PowerShell
copy .env.example .env.local
```
Update `.env.local`:
- Set `AUTH_SECRET` to a random string of at least 16 characters (64 characters recommended).
- Keep `DATABASE_URL="mysql://openthought:openthought_dev_password@localhost:3308/openthought"` if using the included `docker-compose.yml` (port `3308` avoids conflicting with a local MySQL on `3306`), or point it to your own MySQL instance.
- Optionally set `ADMIN_SEED_PASSWORD` and `USER_SEED_PASSWORD`.

### 4. Start MySQL (Docker Compose)
```bash
docker compose up -d --wait mysql
```
*(If you use your own MySQL server instead of Docker, ensure the database `openthought` uses `utf8mb4` / `utf8mb4_unicode_ci` and the database user has privileges to create Prisma's shadow database during development migrations.)*

### 5. Generate Prisma Client, apply migrations & seed data
```bash
npm run db:generate
npx prisma migrate deploy
npm run db:seed
```
*(Use `npm run db:migrate` instead of `npx prisma migrate deploy` when creating new schema migrations during development.)*

This seeds:
- RBAC roles (`user`, `moderator`, `admin`, `super_admin`)
- 16 dynamic bilingual categories in the `categories` table (including *Something meaningful*, *Love & affection*, *Sadness & emotions*, *Motivation*, *Life lessons*, *Relationships*, *Happiness*, *Indirect messages*, and 8 complementary categories)
- Seeded admin and demo reader accounts
- Sample English and Bangla thoughts

### 6. Start the development server
```bash
npm run dev
```
Open **`http://localhost:3000`** in your browser.

---

## Tech Stack

- **Framework:** Next.js `16.5.0` (App Router, TypeScript)
- **Database:** MySQL `8.4` (InnoDB, `utf8mb4_unicode_ci`, UTC timestamps)
- **ORM:** Prisma `7.10.1` (`@prisma/client` + `@prisma/adapter-mariadb`)
- **Validation:** Zod (`src/lib/env.ts`, `src/lib/validation/*`)
- **Auth:** Scrypt password hashing (`node:crypto`) + HMAC-SHA256 `HttpOnly` session cookies with server-side RBAC
- **Styling:** Tailwind CSS v4 with Quiet Editorial design tokens (`src/app/globals.css`)
- **Localization:** Bilingual English (`en`) and Bangla (`bn`) dictionaries (`src/i18n/*`)
- **Testing:** Vitest (`npm test`)

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js development server on `http://localhost:3000` |
| `npm run build` | Build optimized production bundle |
| `npm start` | Run production server (after `npm run build`) |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript type check (`tsc --noEmit`) |
| `npm test` | Run Vitest unit tests |
| `npm run format` | Format codebase with Prettier |
| `npm run db:generate` | Generate Prisma Client |
| `npm run db:migrate` | Create and apply Prisma dev migrations |
| `npm run db:seed` | Seed roles, dynamic categories, accounts, and sample thoughts |

For architecture notes, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).  
For current milestone progress and where to resume next, see [docs/PROJECT_MEMORY.md](docs/PROJECT_MEMORY.md).
