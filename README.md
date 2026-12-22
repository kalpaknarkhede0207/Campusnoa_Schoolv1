# Campusnoa School ERP — Multi-School Institutional Platform

A production-ready, multi-tenant institutional ERP for **Campusnoa School** built with:
- **Admin Web (`web/`)**: Next.js 15 (App Router), TypeScript, Tailwind CSS, Lucide Icons, Recharts (deployed on **Vercel**)
- **Backend API (`backend/`)**: Node.js, Express 5, TypeScript, Prisma ORM, PostgreSQL, Socket.io, Zod, JWT RBAC (deployed on **Railway**)
- **Shared Contracts (`shared/`)**: Unified TypeScript types across web, backend, and upcoming mobile apps

---

## Multi-Tenant Architecture

- **Super Admin** (`SUPER_ADMIN`) can onboard new school tenants, manage branding/geofence radii, and switch active campus context via the `x-school-id` header.
- **School Admin / Staff / Students** are cryptographically locked to their assigned `schoolId` in JWT claims; cross-tenant queries are rejected with `403 Forbidden`.

---

## Demo Login Credentials (Seeded)

| Role | Email | Password | Tenant Scope |
|------|-------|----------|--------------|
| Super Admin (Group Director) | `superadmin@campusnoa.edu.in` | `admin123` | All Schools (`CNPS-BPL`, `CNIA-IND`) |
| Principal (Bhopal) | `admin.bhopal@campusnoa.edu.in` | `admin123` | Campusnoa Public School (`CNPS-BPL`) |
| Principal (Indore) | `admin.indore@campusnoa.edu.in` | `admin123` | Campusnoa International Academy (`CNIA-IND`) |

---

## Local Development

### 1. Backend (`backend/`)
```bash
cd backend
cp .env.example .env
# Update DATABASE_URL in .env to your PostgreSQL instance
npm install
npx prisma generate
npx prisma db push
npm run seed
npm run dev
```
Backend runs at `http://localhost:5001` (`GET /health`).

### 2. Admin Web (`web/`)
```bash
cd web
cp .env.example .env.local
npm install
npm run dev
```
Admin Web runs at `http://localhost:3000`.

---

## Deployment (Vercel + Railway)

### Railway (Backend + PostgreSQL)
1. Provision a **PostgreSQL** service in Railway.
2. Create a Node service pointing to `backend/` (uses `backend/railway.json`).
3. Set environment variables:
   - `DATABASE_URL` (from Railway Postgres)
   - `JWT_SECRET` (strong random secret)
   - `CORS_ORIGIN` (your Vercel domain, e.g. `https://campusnoa-erp.vercel.app`)
   - `NODE_ENV=production`
4. Run `npx prisma db push && npm run seed` once after first deploy.

### Vercel (Admin Web)
1. Import the repository into Vercel and set the **Root Directory** to `web`.
2. Set `NEXT_PUBLIC_API_URL` to `https://<your-railway-domain>.up.railway.app/api`.
3. Deploy (`web/vercel.json` is preconfigured).
