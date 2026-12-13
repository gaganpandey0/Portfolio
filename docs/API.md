# API

Base path: `/api/v1`. JSON responses use `{ success, data, error? }`. Interactive API docs: `/api/v1/api-docs`.

| Area           | Routes                                                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Health         | `GET /health`, `GET /ready`                                                                                                     |
| Public content | `GET /public/portfolio`, projects, case studies, blog, resume                                                                   |
| Auth           | `/auth/csrf`, login, refresh, logout, me                                                                                        |
| Content        | `/admin/profile`, projects, experience, case-studies, skills, education, certifications, achievements, blog, sections, settings |
| Media/resume   | `/admin/media`, `/admin/resume`                                                                                                 |
| Messages       | `/admin/messages`                                                                                                               |
| Analytics      | `/analytics/*`, `/admin/analytics/*`                                                                                            |

All request bodies are validated with shared or module Zod schemas. Admin writes require CSRF protection. Public contact and analytics endpoints are rate limited. Consult generated OpenAPI for exact payloads.
