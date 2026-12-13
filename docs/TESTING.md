# Testing

`pnpm typecheck`, `pnpm test`, `pnpm build`, and `pnpm test:e2e`. API tests use `DATABASE_URL` and clean test tables: use a disposable database only. Browser E2E starts the Vite server and checks primary public navigation. CI provisions a disposable PostgreSQL service, deploys migrations, runs checks, builds, and installs Chromium.

Manual release checks: admin login/CSRF, publish and revision restore, media upload, resume download, consent withdrawal/deletion, responsive layout, keyboard-only flow, and production SEO/canonical URLs.
