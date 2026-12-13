# Gagan Pandey Portfolio and GP Studio

A pnpm monorepo containing a React/Vite public portfolio, Express/Prisma API, PostgreSQL database, and shared TypeScript contracts.

## Local setup

Requirements: Node.js 22, pnpm 10, Docker with Compose (or PostgreSQL 16).

1. `pnpm install`
2. `Copy-Item .env.example .env` and set three independent random secrets of at least 24 characters for `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `CSRF_SECRET`.
3. `docker compose up -d postgres` (optional if PostgreSQL is already available).
4. `pnpm db:generate; pnpm db:migrate:deploy; pnpm db:seed`
5. Set `ADMIN_EMAIL` and `ADMIN_INITIAL_PASSWORD` in `.env`, then run `pnpm admin:create`.
6. `pnpm dev` starts the API and web app; open `http://localhost:5173` and `/admin`.

`pnpm db:reset` drops and recreates the configured database. Use it only for local development data you are willing to lose. Do not run automated tests against production: API tests clear their test database.

## Commands

`pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm build`, `pnpm db:migrate:deploy`, `pnpm db:seed`, `pnpm admin:reset-password`, and `pnpm analytics:cleanup`.

## Docs

Architecture, database, API, design, admin, analytics, privacy, security, testing, and deployment notes are in [`docs/`](docs/). The API's interactive OpenAPI page is `/api/v1/api-docs`.

## Owner setup still required

Review seeded biography, metrics, project claims, and resume before publishing. Add a real profile image and resume PDF through Studio. Configure Cloudinary for remote uploads and SMTP for contact notifications if desired. Configure production secrets, HTTPS, database backups, and a scheduled retention cleanup job before public launch.
