# Design system

The public UI uses CSS variables, locally bundled Geist, Inter, and JetBrains Mono fonts, editorial typography, restrained green accents, and light/dark themes. Components use native links, buttons, forms, disclosure elements, and visible focus states. The public stylesheet is `apps/web/src/styles.css`; admin styles are in `apps/web/src/admin.css`.

Theme is stored in `gp-theme` in local storage. Validate contrast and keyboard navigation against real deployed content before release.
