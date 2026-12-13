# Security

Admin authentication uses short-lived access and refresh cookies, CSRF validation, password hashing, rate limits, Helmet headers, server-side Zod validation, sanitized rich text, and audit records. Keep production secrets out of source control, use HTTPS, restrict `ALLOWED_ORIGINS`, configure `TRUST_PROXY` only behind a known proxy, and periodically update dependencies. Never expose draft APIs, credentials, customer data, or private company content.

Upload limits and allowed media behavior are enforced by the API. Configure Cloudinary credentials for production uploads and verify account-side access controls. Review the deployed CSP and headers when adding external assets.
