# La Paz BMIS — Barangay Management and Information System

A centralized, multi-barangay management and information system for the **Municipality of La Paz, Abra, Philippines**.

## Technology Stack

- **Frontend**: React.js, Vite, TypeScript, Tailwind CSS v4, React Router
- **Backend**: Node.js, Express.js, TypeScript, Zod, JWT + HTTP-only Refresh Cookies
- **Database**: PostgreSQL with Prisma ORM
- **Testing**: Vitest + Supertest
- **Deployment**: Vercel (Frontend), Render (Backend), Hosted PostgreSQL

## Project Structure

```text
barangay-management-system/
├── frontend/          # React + Vite + TypeScript + Tailwind CSS
├── backend/           # Express + TypeScript + Prisma + PostgreSQL
│   ├── prisma/        # schema.prisma, migrations, optional dev seed
│   ├── src/           # config, middlewares, routes, controllers, services, validators
│   └── tests/         # API, RBAC, and cross-barangay isolation tests
└── README.md
```

## Local Development Setup

### 1. Prerequisites
- Node.js 20+ and npm 10+
- PostgreSQL 15+ database

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
# Edit .env with your PostgreSQL DATABASE_URL and strong JWT secrets
npm install
npx prisma generate
npx prisma migrate dev --name init
```

Optional fictional development seed (creates sample barangays & test accounts labeled for dev only):
```bash
npm run prisma:seed
```
> **Note**: Do not use sample barangays in production. Log in as the Municipal Administrator to register the official barangays of La Paz, Abra.

Start the backend dev server:
```bash
npm run dev
```

### 3. Frontend Setup
```bash
cd frontend
cp .env.example .env
# Ensure VITE_API_URL=http://localhost:5000/api/v1
npm install
npm run dev
```

## Verification & Testing

### Backend Typecheck, Build & Tests
```bash
cd backend
npm run typecheck
npm run test
npm run build
```

### Frontend Typecheck & Production Build
```bash
cd frontend
npm run typecheck
npm run build
```

## Deployment

### Database (Hosted PostgreSQL)
1. Provision a PostgreSQL instance (Render PostgreSQL, Neon, or Supabase).
2. Copy the connection string as `DATABASE_URL`.

### Backend (Render)
1. Connect your GitHub repository to Render using `backend/render.yaml` (or set Root Directory to `backend`).
2. Build Command: `npm install && npx prisma generate && npm run build`
3. Start Command: `npx prisma migrate deploy && npm start`
4. Set environment variables: `NODE_ENV=production`, `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CORS_ORIGIN` (your Vercel URL), `FRONTEND_URL`.

### Frontend (Vercel)
1. Import the repository in Vercel with Root Directory set to `frontend`.
2. `frontend/vercel.json` is included for React Router SPA rewrites.
3. Set `VITE_API_URL` to your Render backend URL + `/api/v1`.

## Database Backup & Recovery

- **Manual Backup**:
  ```bash
  pg_dump "$DATABASE_URL" --format=custom --file=lapaz_bmis_backup_$(date +%Y%m%d).dump
  ```
- **Restore**:
  ```bash
  pg_restore --clean --if-exists --dbname="$DATABASE_URL" lapaz_bmis_backup_YYYYMMDD.dump
  ```
- Enable automated daily snapshots on your managed PostgreSQL provider and test restores periodically.

## Troubleshooting

- **CORS errors in production**: Verify `CORS_ORIGIN` on Render matches the exact Vercel domain (including `https://`, no trailing slash).
- **401 on page refresh**: Ensure `withCredentials: true` is enabled and both frontend and backend use HTTPS in production so `SameSite=None; Secure` cookies are accepted.
- **Prisma Client errors**: Run `npx prisma generate` after any change to `backend/prisma/schema.prisma`.
