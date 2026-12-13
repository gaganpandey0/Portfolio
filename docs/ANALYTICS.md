# Analytics

Optional tracking starts only after consent. The browser then sends pseudonymous visitor/session identifiers, page paths, coarse device/browser data, and selected portfolio interactions. No contact message body, keystrokes, or raw IP is intentionally sent by the client. Visitors can withdraw consent or request deletion from the privacy controls. Admin endpoints provide aggregate overview, traffic/content/resume views, visitor details, and export.

Retention is controlled by `ANALYTICS_*_RETENTION_DAYS` and `CONTACT_MESSAGE_RETENTION_DAYS`. Run `pnpm analytics:cleanup` on a scheduler; scheduling is not provisioned automatically. Verify production reverse-proxy IP handling and privacy notice before launch.
