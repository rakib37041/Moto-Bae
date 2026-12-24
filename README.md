# Moto Bae Garage — Website & Management System

A complete, production-ready motorcycle garage website, POS, service job tracker, inventory, accounting, and reporting system built with **Next.js 16 (App Router)**, **TypeScript**, **PostgreSQL + Prisma 7**, **Better Auth**, **Tailwind CSS**, **Zod**, **Recharts**, and **ExcelJS**.

## Features

- **Public Website (`/`)**: Sticky header, hero with Call/WhatsApp & Book Service, services with starting prices, live parts availability catalog (never exposes cost price or exact stock), reviews, FAQ, rate-limited + honeypot booking form, contact & map, SEO + JSON-LD `AutoRepair`, sitemap, and PWA manifest.
- **Admin Dashboard (`/admin`)**: Mobile-first (360px+ to desktop) with role-based access (`OWNER`, `MANAGER`, `STAFF`) enforced on the server:
  1. Home KPIs & low-stock alerts
  2. Parts Sales (POS) with barcode/SKU search, returns, voiding, and printable invoice
  3. Service Jobs (`Waiting → In Progress → Ready → Delivered`), parts used, labour, invoice
  4. Daily Service (today's jobs + online bookings on one screen)
  5. Inventory & Stock History
  6. Suppliers & Purchases (including payables)
  7. Customers & Due Collection
  8. Daily Expenses (custom categories & receipt photo upload)
  9. Staff Salaries, Advances & Jobs Completed
  10. Daily Cash Closing
  11. Financial Reports (PDF/Print with Bangla support, Excel `.xlsx`, UTF-8 BOM CSV)
  12. Period Comparison (Recharts + same-day-count for unfinished months)
  13. Settings (Garage info, invoice format, user management)

## Local Setup

1. Copy `.env.example` to `.env` and fill in your `DATABASE_URL` and secrets:
   ```bash
   cp .env.example .env
   ```
2. Push the database schema and seed demo data:
   ```bash
   npx prisma db push
   npm run seed
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Sign in at `http://localhost:3000/login` with demo accounts (password: `Password123!`):
   - **Owner:** `owner@motobae.com`
   - **Manager:** `manager@motobae.com`
   - **Staff:** `staff@motobae.com`

## Production Deployment (Vercel + Managed PostgreSQL)

1. Create a managed PostgreSQL database on **Neon**, **Supabase**, or **Vercel Postgres**.
2. Push this repository to GitHub and import it into **Vercel**.
3. Configure Environment Variables in Vercel:
   - `DATABASE_URL`
   - `BETTER_AUTH_SECRET` (32+ char random string)
   - `BETTER_AUTH_URL` (`https://your-domain.vercel.app`)
   - `NEXT_PUBLIC_APP_URL` (`https://your-domain.vercel.app`)
   - `CRON_SECRET` (random secret for daily `/api/cron/backup`)
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (for image uploads)
4. Run `npx prisma db push` and `npm run seed` against your production `DATABASE_URL`.
5. Deploy! Vercel automatically schedules the daily database backup cron from `vercel.json`.
