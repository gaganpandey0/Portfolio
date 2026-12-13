# Architecture

The application is a modular monolith: Vite/React UI, Express API, shared Zod contracts, and PostgreSQL through Prisma. Express serves API v1 and the built SPA; the Vite dev server proxies API requests to port 4000.

```mermaid
flowchart LR
  Visitor --> Web[React + Vite]
  Admin --> Web
  Web -->|/api/v1| API[Express modules]
  API --> DB[(PostgreSQL / Prisma)]
  API --> Cloudinary[Optional Cloudinary]
  API --> SMTP[Optional SMTP]
```

Public routes query published snapshots/content. Admin routes require an access session and CSRF protection on mutations. See [API](API.md) and [security](SECURITY.md).
