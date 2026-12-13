# Database

Prisma schema: `apps/api/prisma/schema.prisma`; tracked migrations live beside it. Run `pnpm db:generate`, `pnpm db:migrate:deploy`, then `pnpm db:seed`. Seed is intended for initial/local content; review all personal facts before publishing.

```mermaid
erDiagram
  USER ||--o{ REFRESH_TOKEN : owns
  USER ||--o{ AUDIT_LOG : performs
  PROFILE ||--o{ SOCIAL_LINK : has
  PROFILE ||--o{ CONTENT_REVISION : snapshots
  PROJECT ||--o{ PROJECT_FEATURE : contains
  PROJECT ||--o{ CONTENT_REVISION : snapshots
  EXPERIENCE ||--o{ CONTRIBUTION : describes
  EXPERIENCE ||--o{ CONTENT_REVISION : snapshots
  MEDIA_ASSET ||--o{ PROJECT : illustrates
  MEDIA_ASSET ||--o{ RESUME_VERSION : stores
  VISITOR ||--o{ VISITOR_SESSION : starts
  VISITOR_SESSION ||--o{ VISITOR_EVENT : records
```

Back up PostgreSQL with `pg_dump --format=custom` and restore into a new database with `pg_restore --clean --if-exists`. Back up media separately when using local storage; Cloudinary assets require their own account retention/export policy. Never test against production.
