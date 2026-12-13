# Deployment

Build with Node 22 and pnpm 10: install frozen lockfile, generate Prisma client, apply migrations, build, then run `pnpm --filter @gp/api start`. Express can serve `apps/web/dist` when present; alternatively host the static web build behind a reverse proxy to the API. Set `APP_URL`, `API_URL`, `ALLOWED_ORIGINS`, secure independent JWT/CSRF secrets, `DATABASE_URL`, and `NODE_ENV=production`. Enable HTTPS and set `TRUST_PROXY=true` only when a trusted proxy terminates TLS.

Compose currently provisions PostgreSQL for local development. Production hosting, DNS, certificates, database backups, Cloudinary, SMTP, and retention scheduling must be configured by the owner. Before each migration, take a database backup. Restore into a separate database first and verify application readiness before switching traffic.
