# MASTER IMPLEMENTATION PROMPT — GAGAN PANDEY PORTFOLIO & GP STUDIO

## 1. Role and objective

Act as a senior full-stack software engineer, software architect, UI/UX designer, database architect and security engineer.

Design and implement a complete, production-ready, dynamic personal developer portfolio for Gagan Pandey using the PERN stack.

The application must consist of two major parts:

1. **Public Portfolio:** A visually attractive, personal, interactive and responsive developer portfolio for recruiters, engineering managers, developers, clients and general visitors.
2. **GP Studio:** A secure personal content management system through which the portfolio owner can manage all website content, appearance, settings, resume, media, contact messages and visitor analytics.

This must be a fully functional full-stack application, not a static frontend demonstration.

The portfolio should demonstrate the engineering capabilities of its owner through its design, functionality, architecture, performance and actual technical content.

The owner must be able to update portfolio content without modifying source code or redeploying the application.

Do not unnecessarily introduce enterprise-level complexity. Build a maintainable, scalable modular monolith appropriate for a personal portfolio.

---

## 2. Design reference and creative direction

### Primary design reference

Study the following portfolio before implementing the UI:

https://sle-portfolio.vercel.app/

This is Steven Le's personal developer portfolio.

Also review the attached finalized design reference image.

Understand the reference website's:

- Personal introduction.
- Content hierarchy.
- Typography.
- Navigation.
- Experience presentation.
- Company logos.
- Expandable experience sections.
- Project presentation.
- Personal interests.
- Spacing.
- Responsive behavior.
- Visual personality.
- Interactions and animations.

Do not directly clone the website, copy its source code, reuse its personal content or reproduce its exact branding.

Use it as inspiration and create an original design for Gagan Pandey.

### Finalized design concept

Combine two design directions:

- Personal Developer.
- Interactive Workspace.

The visual personality should approximately consist of:

- 70% professional and minimal.
- 20% creative and interactive.
- 10% personal and playful.

The website should feel like it was thoughtfully designed by a human developer rather than generated from a generic AI template.

### Strict visual restrictions

Do not use:

- Generic AI-generated landing page designs.
- Excessive glassmorphism.
- Neon glowing borders.
- Excessive gradients.
- Animated particle backgrounds.
- Floating technology logos everywhere.
- Unnecessary 3D objects.
- Generic stock photographs of developers.
- AI-generated profile photographs.
- Fake project screenshots.
- Fake testimonials.
- Fake professional achievements.
- Meaningless skill proficiency percentages.
- Excessively rounded cards.
- Cards around every section.
- Excessive whitespace that makes the website feel empty.
- Repetitive section layouts.
- Corporate marketing language.
- Heavy animations that interfere with usability.

Prioritize typography, natural layouts, actual content, genuine screenshots, thoughtful interactions and consistent visual hierarchy.

---

## 3. Technology stack

### Frontend

- React.
- TypeScript with strict mode.
- Vite.
- Tailwind CSS v4.
- shadcn/ui.
- Motion (Framer Motion).
- Lucide React.
- React Router.
- TanStack Query.
- React Hook Form.
- Zod.
- Zustand only where shared client-side state is genuinely required.
- Recharts for analytics.
- Tiptap for rich-text editing.
- dnd-kit for accessible drag-and-drop ordering.
- Sonner or an equivalent lightweight toast notification library.

### Backend

- Node.js using a supported LTS version.
- Express.js.
- TypeScript with strict mode.
- PostgreSQL.
- Prisma ORM.
- Prisma Migrate.
- Zod request validation.
- JWT authentication.
- Argon2id or bcrypt for password hashing.
- Helmet.
- Express Rate Limit.
- Pino for structured logging.
- Swagger/OpenAPI documentation.
- Cloudinary for media storage.
- Nodemailer or a configurable email provider for notifications.

### Testing

- Vitest.
- React Testing Library.
- Supertest.
- Playwright.

### Infrastructure

- Docker.
- Docker Compose for local development.
- GitHub Actions.
- ESLint.
- Prettier.
- Environment-based configuration.
- pnpm workspaces.

Use mutually compatible stable package versions and commit the dependency lockfile.

Do not introduce Redis, Kubernetes, microservices, Kafka, RabbitMQ, WebSockets or additional infrastructure unless a demonstrated requirement justifies it.

---

## 4. Application architecture

Use a monorepo containing a single React frontend, a modular Express backend and shared contracts.

Recommended structure:

```text
gagan-portfolio/
├── apps/
│   ├── web/
│   └── api/
├── packages/
│   └── shared/
├── docs/
├── scripts/
├── .github/
│   └── workflows/
├── docker-compose.yml
├── pnpm-workspace.yaml
├── package.json
├── .env.example
├── .gitignore
└── README.md
```

### Frontend structure

```text
apps/web/
├── public/
├── src/
│   ├── app/
│   │   ├── router/
│   │   ├── providers/
│   │   └── layouts/
│   ├── components/
│   │   ├── ui/
│   │   ├── common/
│   │   ├── animation/
│   │   └── feedback/
│   ├── features/
│   │   ├── portfolio/
│   │   ├── experience/
│   │   ├── projects/
│   │   ├── case-studies/
│   │   ├── skills/
│   │   ├── education/
│   │   ├── certifications/
│   │   ├── achievements/
│   │   ├── about/
│   │   ├── blog/
│   │   ├── resume/
│   │   ├── contact/
│   │   ├── analytics/
│   │   ├── authentication/
│   │   └── admin/
│   ├── hooks/
│   ├── services/
│   ├── stores/
│   ├── lib/
│   ├── types/
│   ├── styles/
│   ├── assets/
│   └── main.tsx
├── tests/
└── package.json
```

### Backend structure

```text
apps/api/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── src/
│   ├── config/
│   ├── modules/
│   │   ├── auth/
│   │   ├── profile/
│   │   ├── experience/
│   │   ├── projects/
│   │   ├── case-studies/
│   │   ├── skills/
│   │   ├── education/
│   │   ├── certifications/
│   │   ├── achievements/
│   │   ├── about/
│   │   ├── blog/
│   │   ├── resume/
│   │   ├── media/
│   │   ├── analytics/
│   │   ├── contact/
│   │   ├── settings/
│   │   ├── integrations/
│   │   └── audit/
│   ├── middleware/
│   ├── lib/
│   ├── jobs/
│   ├── errors/
│   ├── utils/
│   ├── app.ts
│   └── server.ts
├── tests/
└── package.json
```

Each backend feature should use a straightforward structure:

```text
projects/
├── project.routes.ts
├── project.controller.ts
├── project.service.ts
├── project.validation.ts
└── project.types.ts
```

### Architecture principles

- Separate business logic from HTTP controllers.
- Keep controllers lightweight.
- Centralize request validation.
- Use Prisma through service modules.
- Use database transactions for related operations.
- Avoid duplicated business logic.
- Use shared TypeScript contracts where appropriate.
- Do not expose database entities directly when they contain private fields.
- Implement centralized error handling.
- Keep modules independently maintainable.
- Avoid unnecessary repository abstractions.
- Avoid creating oversized utility files or god components.
- Use feature-based organization rather than placing all application logic inside generic folders.

---

## 5. Design system

### Light theme

| Token | Value |
|---|---|
| Background | #F8F7F3 |
| Surface | #FFFFFF |
| Primary | #275C40 |
| Primary hover | #1E4A32 |
| Secondary | #DCE7D8 |
| Primary text | #202321 |
| Muted text | #686D68 |
| Border | #E4E4E0 |

### Dark theme

| Token | Value |
|---|---|
| Background | #181B19 |
| Surface | #212622 |
| Elevated surface | #292F2A |
| Primary | #8FC6A3 |
| Primary text | #F5F5F0 |
| Muted text | #A6AEA8 |
| Border | #353C36 |

Verify actual color contrast before finalizing the tokens.

### Typography

- Heading font: Geist.
- Body font: Inter.
- Code and technical labels: JetBrains Mono.
- Use responsive fluid typography through CSS clamp.
- Maintain readable line lengths.
- Use strong typography hierarchy without unnecessarily large headings.
- Self-host or appropriately bundle fonts where practical.

### Layout

- Maximum main content width: approximately 1120px.
- Reading content width: approximately 680–760px.
- Desktop horizontal padding: 32–48px.
- Tablet padding: 24px.
- Mobile padding: 16–20px.
- Desktop section spacing: 80–112px.
- Mobile section spacing: 48–64px.
- Border radius: generally 6–12px.
- Use a consistent spacing system.
- Use minimal shadows.
- Use subtle borders to separate related content.
- Alternate between open editorial sections, timelines, grids and image-based layouts.

### Theme management

Support:

- Light theme.
- Dark theme.
- System preference.
- Persistent visitor theme preference.
- Smooth theme transitions.
- Prevention of theme flashing during initial page load.

Use CSS variables as the central source of design tokens.

Do not scatter hardcoded colors across components.

The administrator should be able to modify approved appearance settings without breaking accessibility or layout consistency.

---

## 6. Public portfolio routes

Implement the following routes:

```text
/
├── /projects
├── /projects/:slug
├── /engineering
├── /engineering/:slug
├── /about
├── /blog
├── /blog/:slug
├── /resume
├── /contact
├── /privacy
└── /404
```

The homepage should contain a curated overview of the portfolio, while dedicated pages should provide detailed information.

Do not duplicate entire long-form pages on the homepage.

Hide optional sections and navigation links when they contain no published content.

---

## 7. Public portfolio sections

### 7.1 Navigation

Build a minimal sticky navigation bar containing:

- GP. personal wordmark.
- Home.
- Experience.
- Projects.
- Engineering.
- About.
- Contact.
- Theme switcher.
- Command palette trigger.

The Blog link should appear only when published articles exist.

Features:

- Active section highlighting.
- Animated navigation indicator.
- Smooth anchor navigation.
- Mobile navigation drawer.
- Keyboard accessibility.
- Responsive behavior.
- Appropriate scroll offset for sticky navigation.

Do not include an admin login link in public navigation.

### 7.2 Hero section

Create a friendly, personal introduction inspired by Steven Le's portfolio.

Initial content:

Name: Gagan Pandey.

Designation: Junior Software Engineer.

Company: Virim Infotech.

Location: Indore, India.

Introduction:

"Hey, I'm Gagan Pandey. I'm a software engineer who enjoys building reliable applications, solving real-world engineering problems, optimizing backend systems and automating development workflows."

Include:

- Name.
- Professional designation.
- Current company.
- Short introduction.
- Real profile photograph.
- Location.
- Optional availability status.
- Explore My Work button.
- View Resume button.
- Download Resume action.
- GitHub link.
- LinkedIn link.
- LeetCode link.
- Email link.

Social links:

```text
GitHub:
https://github.com/gaganpandey0

LinkedIn:
https://www.linkedin.com/in/gaganpandey/

LeetCode:
https://leetcode.com/u/prathampandey_1005/

Email:
gaganpandey003@gmail.com
```

Do not generate an artificial portrait.

If a real photograph has not been provided, render an elegant initials-based placeholder that can be replaced through GP Studio.

The hero should remain visually balanced with or without a photograph.

### 7.3 Engineering impact

Create a compact, typography-driven impact section.

Initial metrics:

| Value | Label |
|---|---|
| 100+ | REST APIs developed |
| 150 | Repositories managed |
| 65 | Developers supported |
| 100K+ | Records in optimized dataset |
| 100 | Repositories migrated |
| 200+ | LeetCode problems solved |

Each metric should support:

- Numeric value.
- Prefix.
- Suffix.
- Label.
- Description.
- Optional icon.
- Display order.
- Visibility.
- Optional associated case study.

Animate counters only when entering the viewport.

Do not invent additional statistics.

### 7.4 Professional experience

Use a clean expandable experience timeline inspired by Steven Le's website.

Each experience entry must support:

- Company name.
- Company logo.
- Company website.
- Designation.
- Employment type.
- Location.
- Start date.
- End date.
- Current employment status.
- Short summary.
- Responsibilities.
- Achievements.
- Associated technologies.
- Associated professional projects.
- Associated case studies.
- Display order.

Initial employment:

Company: Virim Infotech.

Role: Junior Software Engineer.

Duration: October 2025 – Present.

Location: Indore, India.

Professional contributions:

#### Strive 2.0

Domain: Healthcare accounts receivable platform.

Technologies:

- Angular.
- .NET 10.
- SQL Server.
- REST APIs.

Contributions:

- Replaced offset-based pagination with indexed-ID cursor pagination.
- Worked with datasets containing more than 100,000 records.
- Reduced response times from approximately 5–6 seconds to 1–2 seconds.
- Implemented role-based access functionality.
- Developed saved-filter functionality.
- Worked on healthcare claims batch-processing workflows.
- Implemented attachments and comment history.
- Improved authenticated user tracking and validation.
- Participated in release management.

#### HomeGuard

Domain: Cloud security and compliance.

Technologies:

- React.
- .NET 10.
- PostgreSQL.
- Hangfire.
- AWS integrations.
- Azure integrations.
- GitHub integrations.

Contributions:

- Integrated AWS and Azure services.
- Worked on GitHub security integrations.
- Integrated Dependabot and AWS Inspector data.
- Implemented scheduled background synchronization.
- Developed compliance-related functionality.

#### ConstructOps

Domain: Construction management and data engineering.

Technologies:

- .NET Web API.
- Quartz.NET.
- ETL pipelines.
- AWS S3.

Contributions:

- Developed automated ETL pipelines.
- Implemented scheduled background processing.
- Worked on data extraction, transformation and loading workflows.
- Contributed to construction management and reporting functionality.

ETL pipelines using Quartz belong to ConstructOps, not PMS.

#### PMS

Domain: Enterprise project management and ERP.

Technologies:

- React.
- .NET.
- REST APIs.
- AI integrations.
- Background services.

Contributions:

- Implemented AI-related integrations.
- Worked on project management functionality.
- Developed background services.
- Contributed to an application supporting approximately 65–70 employees.

#### GitHub organization administration

Responsibilities:

- Managed approximately 150 repositories.
- Supported access management for approximately 65 developers.
- Migrated approximately 100 repositories.
- Configured branch protection.
- Managed CODEOWNERS.
- Managed organization-level secrets.
- Configured repository access permissions.
- Worked on GitHub Actions workflows.
- Integrated SonarQube into development workflows.

Keep professional contributions under the appropriate employment entry.

Do not display these as independently owned personal products.

Do not expose confidential company information, internal source code, private repositories, customer data, credentials or unauthorized application screenshots.

### 7.5 Featured projects

Separate personal and freelance projects from professional experience.

Support featured projects on the homepage and a complete project listing page.

Initial projects:

#### Happy Home Rental Service

Type: Freelance project.

Role: Independent full-stack developer.

Stack:

- React.
- Node.js.
- Express.js.
- MongoDB.

Description:

A real estate brokerage management application designed to streamline property inventory, client leads, matchmaking, site visits, staff operations and commission tracking.

Features:

- Property inventory management.
- Client lead management.
- Automatic property matchmaking.
- Site visit scheduling.
- Staff management.
- Commission tracking.
- Role-based access control.
- Restricted client-facing property galleries.

Status: Developed independently and used by the business.

#### EduVed

Type: Team project.

Role: Backend developer.

Stack:

- React.
- Node.js.
- Express.js.
- MongoDB.
- Google Drive API.
- Razorpay.
- Socket.IO.

Description:

An educational resource platform for engineering students containing notes, previous-year question papers, books and premium learning content.

Do not display a live demo link unless a working deployment is provided.

#### Attendify

Type: Personal project.

Role: Full-stack developer.

Stack:

- React.
- Node.js.
- Express.js.
- MongoDB.
- JWT.
- XLSX.

Description:

An attendance and fee management application for karate classes, including authentication, student management and Excel reporting.

Do not display a live demo link unless a working deployment is provided.

#### GP Studio

Type: Personal project.

Stack:

- PostgreSQL.
- Express.js.
- React.
- Node.js.
- TypeScript.
- Prisma.

Keep this project as a draft until the portfolio implementation is complete and verified.

### Project listing functionality

Support:

- Featured projects.
- All projects.
- Technology-based filtering.
- Project-type filtering.
- Search.
- Responsive project grids.
- Actual screenshot galleries.
- Optional GitHub links.
- Optional live demo links.
- Project status.
- Smooth filtering animations.

### Project details page

Each project should have a dedicated slug-based page containing:

1. Project overview.
2. Problem statement.
3. Proposed solution.
4. Individual responsibilities.
5. Features.
6. Technology stack.
7. Architecture.
8. Database design where appropriate.
9. Technical challenges.
10. Solutions and trade-offs.
11. Results.
12. Screenshots.
13. GitHub repository.
14. Live demo.
15. Related projects.

Render only fields that contain valid published content.

Never display empty buttons or broken links.

### 7.6 Engineering case studies

Create a dedicated engineering section that demonstrates problem-solving ability.

Initial case study topics:

- Optimizing pagination at scale.
- Automated ETL pipelines using Quartz.NET.
- Cloud security and compliance integrations.
- GitHub organization migration and governance.
- Property matchmaking business logic.
- Building GP Studio using PERN.

Case study structure:

- Title.
- Summary.
- Engineering domain.
- Associated experience or project.
- Problem statement.
- Previous implementation.
- Constraints.
- Proposed approach.
- Architecture.
- Implementation.
- Technical trade-offs.
- Performance metrics.
- Results.
- Lessons learned.
- Related technologies.
- Related case studies.

For the pagination case study, show:

```text
Previous response time: 5–6 seconds
Improved response time: 1–2 seconds
Dataset size: 100,000+ records
```

Use an animated before-and-after performance comparison.

Clearly label charts and illustrative calculations.

Support interactive architecture diagrams using safe, structured SVG or React components.

Do not execute arbitrary JavaScript stored in the database.

Keep incomplete case studies in draft status.

### 7.7 Technical skills

Organize skills into editable categories.

Initial categories:

**Programming languages**

- C#.
- JavaScript.
- TypeScript.
- SQL.

**Frontend**

- React.
- Angular.
- HTML.
- CSS.
- Tailwind CSS.

**Backend**

- .NET.
- ASP.NET Core Web API.
- Node.js.
- Express.js.
- REST APIs.

**Databases**

- PostgreSQL.
- SQL Server.
- MongoDB.
- MySQL.

**Cloud and DevOps**

- AWS.
- Azure integrations.
- Git.
- GitHub.
- GitHub Actions.
- CI/CD.
- SonarQube.

**Data and background processing**

- ETL.
- Quartz.NET.
- Hangfire.

**Engineering concepts**

- OOP.
- SOLID.
- DSA.
- RBAC.
- System Design.

Skill functionality:

- Categorized display.
- Optional technology icon.
- Description.
- Associated projects.
- Associated experiences.
- Associated case studies.
- Visibility.
- Display order.

Clicking a skill should reveal relevant published work demonstrating its use.

Do not assign arbitrary proficiency percentages.

Do not add practical Java experience or unsupported skills.

### 7.8 Coding profiles and developer activity

Create a developer activity section containing GitHub and LeetCode information.

GitHub:

- Profile link.
- Public repositories.
- Public contribution activity where available through a supported integration.
- Selected repositories.
- Last synchronization time.

LeetCode:

- Profile link.
- Problems solved.
- Coding badges.
- 50-day badge.
- 100-day badge.

GitHub integration must run through the backend.

Never expose API credentials in frontend code.

Cache responses to avoid excessive external API requests.

LeetCode statistics should support manual management through GP Studio unless a reliable supported integration is available.

Do not scrape aggressively or rely on undocumented integrations for essential functionality.

Never generate random contribution data in production.

If an integration is unavailable, display the last valid cached data with an appropriate status or hide the affected component.

### 7.9 Education

Initial education:

- Institution: Acropolis Institute of Technology and Research.
- Degree: Bachelor of Technology.
- Specialization: Information Technology.
- University: RGPV.
- Duration: 2022–2026.
- CGPA: 7.34.
- Location: Indore, India.

Support institution logo, degree, specialization, university, dates, grade, description and achievements.

Additional education entries should be manageable through GP Studio.

### 7.10 Certifications and achievements

Initial certifications:

1. Introduction to Cybersecurity — Cisco Networking Academy — May 21, 2024.
2. Cyber Threat Management — Cisco Networking Academy — June 6, 2024.

Initial achievements:

- KRIYETA 4.0 Hackathon participation.
- Farmer-to-buyer platform developed during the hackathon.
- LeetCode 50-day badge.
- LeetCode 100-day badge.
- 200+ LeetCode problems solved.

Support:

- Certificate name.
- Issuer.
- Issue date.
- Expiration date where applicable.
- Credential ID.
- Verification URL.
- Certificate image or PDF.
- Description.
- Visibility.
- Display order.

Implement an accessible certificate preview dialog.

Do not include NPTEL certifications.

Do not describe hackathon participation as winning unless explicitly confirmed.

### 7.11 About me

Create a natural personal section rather than a corporate biography.

Include:

- Personal introduction.
- Engineering journey.
- Career interests.
- What I am currently learning.
- Personal interests.
- Hobbies.
- Chess.
- Hometown: Indore.
- Optional personal photographs.
- Future goals.

Support a visually appealing photo layout with subtle rotation and hover interactions.

Use only genuine personal photographs supplied by the owner.

### 7.12 Engineering blog

Implement a complete blog system but hide the public section until published articles exist.

Potential draft topics:

- Offset vs Cursor-Based Pagination.
- Understanding Dynamic RBAC.
- Building ETL Pipelines Using Quartz.NET.
- Managing GitHub Repositories at Scale.
- Building a Dynamic Portfolio Using PERN.

Blog functionality:

- Rich-text content.
- Markdown or structured editor content.
- Cover images.
- Categories.
- Tags.
- Slug-based URLs.
- Draft and published status.
- SEO title and description.
- Reading time.
- Table of contents.
- Syntax-highlighted code blocks.
- Copy code functionality.
- Reading progress indicator.
- Related articles.
- Publication date.
- Last updated date.

Sanitize all rich-text content.

Do not publish AI-generated placeholder articles automatically.

### 7.13 Contact

Create a minimal contact section with:

- Name.
- Email.
- Subject.
- Message.
- Submit button.
- Social links.
- Direct email option.

Requirements:

- Client-side and server-side validation.
- Accessible validation messages.
- Loading state.
- Success state.
- Failure state.
- Spam protection.
- Honeypot field.
- Rate limiting.
- Optional CAPTCHA if spam becomes a problem.
- Store valid submissions in PostgreSQL.
- Optional email notifications to the owner.

Visitors must not need an account to submit messages.

### 7.14 Footer

Include:

- Personal wordmark.
- Copyright.
- GitHub.
- LinkedIn.
- LeetCode.
- Email.
- Privacy policy.
- Cookie preferences.
- Back-to-top action.
- Small personal signature.

Avoid a large corporate-style footer.

---

## 8. Animation system

Use Motion and CSS transitions as the primary animation technologies.

Animations must enhance usability and visual personality.

### Animation specifications

| Component | Animation | Duration |
|---|---|---|
| Hero heading | Staggered text entrance | 500–600ms |
| Hero description | Fade and vertical reveal | 400ms |
| Profile photograph | Soft entrance | 400ms |
| Profile hover | Subtle rotation | 200ms |
| Navigation indicator | Shared layout animation | 180–200ms |
| Section entrance | Fade and translate | 350–400ms |
| Engineering metrics | Number counters | 1000–1200ms |
| Experience timeline | Expand and collapse | 250–300ms |
| Project cards | Hover lift | 200–250ms |
| Project screenshots | Subtle zoom | 250ms |
| Project filtering | Layout transition | 250–300ms |
| Skills | Staggered reveal | 300ms |
| Architecture diagrams | Progressive connection reveal | 800–1000ms |
| Performance charts | Progressive bar reveal | 800ms |
| Theme switching | Color transition | 200–250ms |
| Route transitions | Fade and slight slide | 200–300ms |
| Dialogs | Scale and opacity | 180–250ms |
| Buttons | Press feedback | 120ms |
| External links | Arrow movement | 150ms |

### Reusable animation components

Create reusable components such as:

```text
AnimatedSection
FadeIn
StaggerContainer
StaggerItem
AnimatedCounter
AnimatedAccordion
AnimatedPresence
PageTransition
AnimatedLink
ScrollProgress
```

Use centralized motion variants and animation tokens.

### Animation rules

- Respect prefers-reduced-motion.
- Avoid animating every element.
- Avoid unnecessary continuous animations.
- Prefer opacity and transform animations.
- Avoid layout thrashing.
- Trigger scroll reveals once by default.
- Keep content accessible if animations fail.
- Never delay navigation or important content.
- Disable hover-dependent effects on touch devices.
- Do not hijack native scrolling.
- Ensure keyboard navigation remains functional.
- Avoid excessive spring bounce.
- Keep mobile performance a priority.

---

## 9. Creative interactive features

### 9.1 Command palette

Implement a global command palette accessible through:

- Ctrl + K on Windows/Linux.
- Cmd + K on macOS.
- A visible navigation trigger.
- A touch-friendly mobile trigger.

Commands:

```text
Go to Home
Go to Experience
Browse Projects
Search Projects
Engineering Case Studies
Technical Skills
About Me
View Resume
Download Resume
Open GitHub
Open LinkedIn
Open LeetCode
Contact Me
Switch Theme
Open Developer Terminal
```

Requirements:

- Searchable commands.
- Keyboard navigation.
- Arrow-key selection.
- Enter to execute.
- Escape to close.
- Focus trapping.
- Accessible dialog behavior.
- Animated opening and closing.
- Search across published projects and articles.

### 9.2 Developer terminal

Implement an optional developer easter egg.

Example:

```text
visitor@gagan-portfolio:~$ help
```

Supported commands:

```text
help
about
skills
experience
projects
education
certifications
achievements
resume
github
linkedin
leetcode
contact
theme
whoami
clear
exit
```

Requirements:

- Use a predefined command registry.
- Read published portfolio content dynamically.
- Support command history.
- Support arrow-key navigation.
- Support autocomplete where practical.
- Support mobile keyboard input.
- Render text safely.
- Include a visible exit action.

This is a simulated terminal.

Never execute operating system commands, shell commands, arbitrary JavaScript or database queries.

### 9.3 Interactive architecture diagrams

Support diagrams illustrating:

- API request lifecycle.
- Frontend/backend/database communication.
- ETL workflows.
- Background processing.
- CI/CD pipelines.
- Database pagination.
- System architecture.

Diagrams should support:

- Animated connections.
- Hover or keyboard-accessible explanations.
- Step-by-step progression.
- Responsive SVG rendering.
- Reduced-motion mode.
- Text alternatives.

Store diagram configuration as validated structured data.

### 9.4 Scroll progress

Implement a subtle reading progress indicator for long-form project pages, case studies and blog posts.

### 9.5 Personal interactions

Include small, thoughtful interactions such as:

- Copy email address.
- Copy code snippets.
- Animated external-link arrows.
- Photograph hover effects.
- Back-to-top action.
- Local time display for Indore, if enabled.
- Expandable experience entries.

Avoid turning the portfolio into a collection of gimmicks.

---

## 10. GP Studio admin application

Create a separate protected admin layout.

The admin application should have a productivity-focused visual identity inspired by modern content management systems and Linear.

Do not use the public portfolio layout for administration.

### Admin routes

```text
/admin/login
/admin/dashboard
/admin/profile
/admin/experience
/admin/projects
/admin/case-studies
/admin/skills
/admin/education
/admin/certifications
/admin/achievements
/admin/about
/admin/blog
/admin/resume
/admin/media
/admin/analytics
/admin/messages
/admin/appearance
/admin/settings
/admin/audit-logs
```

### Admin navigation

Group sidebar items into:

**Overview**

- Dashboard.
- Analytics.

**Content**

- Profile.
- Experience.
- Projects.
- Case Studies.
- Skills.
- Education.
- Certifications.
- Achievements.
- About Me.
- Blog.
- Resume.

**Management**

- Media Library.
- Messages.
- Appearance.
- Settings.
- Audit Logs.

### Admin layout requirements

- Collapsible sidebar.
- Mobile navigation drawer.
- Breadcrumbs.
- Page titles.
- Global admin search.
- Quick actions.
- User menu.
- Logout.
- Light and dark themes.
- Responsive tables.
- Loading skeletons.
- Empty states.
- Error states.
- Confirmation dialogs.
- Toast notifications.
- Accessible form components.
- Unsaved-change warnings.

---

## 11. Admin authentication

Only the portfolio owner needs an account.

Do not implement public registration, public login, visitor accounts or unnecessary RBAC.

### Authentication requirements

- Create the initial administrator through a secure CLI or seed command.
- Read initial credentials from environment variables or secure interactive input.
- Never commit default passwords.
- Hash passwords using Argon2id or bcrypt.
- Use short-lived access tokens.
- Use rotating refresh tokens.
- Store authentication tokens in HttpOnly cookies.
- Store refresh token hashes in PostgreSQL.
- Implement refresh token reuse detection.
- Implement session revocation.
- Implement logout.
- Implement logout from all sessions.
- Implement password change.
- Implement a secure administrator recovery CLI.
- Rate-limit login attempts.
- Use generic authentication failure messages.
- Protect all administrative APIs through backend middleware.

Suggested lifetimes:

- Access token: 15 minutes.
- Refresh token: 7 days.

Cookie configuration:

- HttpOnly.
- Secure in production.
- Appropriate SameSite policy.
- Host-only cookies where practical.
- Explicit expiration.
- Restricted cookie paths where appropriate.

Implement CSRF protection for state-changing authenticated requests.

Do not store authentication tokens in localStorage or sessionStorage.

Do not rely on hiding the admin route as a security mechanism.

Frontend route guards are only for user experience. Backend authorization is mandatory.

---

## 12. Admin dashboard

Create a dashboard containing real data.

Metrics:

- Total visitors.
- Unique visitors.
- Returning visitors.
- Sessions.
- Page views.
- Average estimated engagement duration.
- Resume views.
- Resume downloads.
- Project views.
- Case study views.
- Social link clicks.
- Contact messages.
- Unread messages.

Dashboard components:

- Visitor activity chart.
- Traffic source breakdown.
- Device breakdown.
- Most viewed projects.
- Most viewed case studies.
- Resume download trend.
- Recent anonymous visitor activity.
- Recent contact messages.
- Recent administrative activity.
- Content publishing status.
- Quick actions.

Date filters:

```text
Today
Last 7 days
Last 30 days
Last 90 days
Custom date range
```

Never display fake analytics when the database is empty.

Use meaningful empty states.

---

## 13. Content management functionality

All applicable content modules must support:

- Create.
- Read.
- Update.
- Delete or archive.
- Draft status.
- Published status.
- Archived status.
- Publish.
- Unpublish.
- Preview.
- Search.
- Filtering.
- Sorting.
- Pagination.
- Visibility.
- Display ordering.
- Drag-and-drop reordering.
- Media selection.
- Validation.
- Revision history.
- Restore previous revision.

### Publishing model

Published content and unpublished edits must be separated.

Editing a published item must not immediately change the live portfolio.

Implement a revision-based publishing workflow:

1. Administrator creates or edits a draft.
2. Administrator previews the draft.
3. Administrator publishes the draft.
4. Public APIs serve only the published version.
5. Previous published versions remain available for restoration.

Use transactions to update publication state atomically.

Public APIs must never expose draft content.

Admin preview endpoints must require authentication and must not be cached publicly.

Implement optimistic concurrency or version checking to prevent accidental overwrites from multiple open tabs.

### Section management

Allow the administrator to:

- Enable or disable sections.
- Change section headings.
- Change section descriptions.
- Reorder homepage sections.
- Configure featured content.
- Control navigation visibility.
- Configure optional sections.

The public portfolio must automatically reflect published configuration.

Do not allow arbitrary executable HTML, JavaScript or CSS through content settings.

---

## 14. Media library

Implement a centralized media management system using Cloudinary.

Support:

- Profile photographs.
- Company logos.
- Institution logos.
- Project screenshots.
- Blog cover images.
- Certificate images.
- Certificate PDFs.
- Resume PDFs.
- Personal photographs.

Media metadata:

- Original filename.
- Storage identifier.
- Public or authorized URL.
- MIME type.
- File size.
- Width.
- Height.
- Alt text.
- Caption.
- Created date.
- Usage references.

Requirements:

- Drag-and-drop upload.
- Upload progress.
- File preview.
- File search.
- File-type filtering.
- Image optimization.
- Responsive image sizes.
- Lazy loading.
- Server-side file validation.
- MIME and file signature validation.
- Configurable file size limits.
- Secure upload authorization.
- No exposed storage secrets.
- Reject unsupported or dangerous file types.

Do not delete media that is still referenced by published content.

Resume and certificate documents must be delivered using an appropriate secure storage configuration.

---

## 15. Resume management

Implement a dedicated resume module.

Features:

- Upload PDF.
- Create resume versions.
- Set active version.
- View resume.
- Download resume.
- Archive old versions.
- Restore a previous version.
- Configure download filename.
- Track resume views.
- Track resume downloads.
- Display last updated date.

Only one resume version should be active at a time.

Enforce this through database constraints or transactional logic with concurrency protection.

Public routes:

```text
/resume
/api/v1/public/resume
/api/v1/public/resume/download
```

The public download endpoint must serve or redirect to the active published resume.

Analytics consent must not be required to view or download the resume.

If no resume has been uploaded, hide resume actions rather than providing a broken download.

---

## 16. Anonymous visitor analytics

Public visitors must not need to register or log in.

Implement privacy-conscious first-party visitor analytics.

### Consent requirements

On the first visit, display a minimal cookie consent interface.

Options:

- Accept optional analytics.
- Reject optional analytics.
- Manage preferences.

Requirements:

- Essential functionality works without analytics consent.
- Do not create optional tracking identifiers before consent.
- Do not collect optional analytics events before consent.
- Allow visitors to change preferences.
- Provide a persistent cookie preferences link.
- Stop optional tracking when consent is withdrawn.
- Clear optional tracking cookies on withdrawal.
- Provide an appropriate mechanism to request deletion of associated visitor data.
- Document the actual data collection in the privacy policy.

Do not implement dark patterns that force acceptance.

### Cookie design

Suggested cookies:

| Cookie | Purpose | Lifetime |
|---|---|---|
| gp_consent | Cookie preferences | 180 days |
| gp_theme | Theme preference | 365 days |
| gp_visitor_id | Anonymous browser identifier | 90 days |
| gp_session_id | Analytics session identifier | 30-minute inactivity window |
| gp_access_token | Administrator authentication | 15 minutes |
| gp_refresh_token | Administrator session renewal | 7 days |

Use cryptographically secure random identifiers.

Store hashes of sensitive visitor/session tokens where practical.

Generate tracking identifiers through the backend.

Use Secure cookies in production and HttpOnly for identifiers that do not require frontend access.

Do not expose administrator authentication cookies to analytics logic.

### Visitor identification

A visitor identifier represents a browser or browser profile, not a verified individual.

Do not claim that cookies can identify:

- Visitor name.
- Personal email address.
- Employer.
- LinkedIn account.
- Exact personal identity.
- Exact physical location.

Do not implement browser fingerprinting.

Do not attempt to identify recruiters personally.

Do not collect keystrokes, clipboard contents, passwords, contact form text or other sensitive input as analytics events.

### Visitor sessions

A visitor can have multiple sessions.

A session can contain multiple events.

Create a new session after 30 minutes of inactivity.

Track:

- Session start.
- Last activity.
- Landing page.
- Exit page.
- Referrer.
- Traffic source.
- UTM parameters.
- Device category.
- Browser category.
- Operating system category.
- Page views.
- Estimated engagement duration.

Use server timestamps for authoritative event recording.

Avoid collecting raw IP addresses in the analytics database.

If coarse location analytics is added later, make it optional and document the provider and data handling.

### Analytics events

Support an allowlisted event registry:

```text
PAGE_VIEW
SECTION_VIEW
EXPERIENCE_EXPAND
PROJECT_VIEW
PROJECT_FILTER
CASE_STUDY_VIEW
SKILL_VIEW
BLOG_VIEW
RESUME_VIEW
RESUME_DOWNLOAD
SOCIAL_LINK_CLICK
CONTACT_SUBMIT_SUCCESS
CERTIFICATE_VIEW
COMMAND_PALETTE_OPEN
TERMINAL_OPEN
ENGAGEMENT_HEARTBEAT
```

Validate metadata separately for each event type.

Do not accept arbitrary event metadata.

Avoid storing complete URLs containing sensitive query parameters.

Use allowlisted UTM fields and sanitized referrers.

### Engagement tracking

Use a lightweight heartbeat only while:

- Analytics consent is active.
- The page is visible.
- The visitor is reasonably active.

Suggested interval: 30 seconds.

Pause heartbeats when the tab is hidden or the visitor is inactive.

Treat duration as an estimate rather than exact attention time.

### Event reliability

- Use unique event IDs for deduplication.
- Batch events where appropriate.
- Avoid blocking page rendering.
- Handle network failures gracefully.
- Limit retries.
- Rate-limit analytics endpoints.
- Validate event payload sizes.
- Filter obvious bot traffic.
- Exclude authenticated administrator activity from public analytics.
- Prevent duplicate page-view events during React development or rerenders.

Do not promise perfect bot detection or exact visitor counts.

---

## 17. Analytics admin pages

Implement the following analytics views:

### Overview

- Unique visitors.
- Total sessions.
- Returning visitor percentage.
- Page views.
- Estimated engagement.
- Resume downloads.
- Contact conversions.

### Traffic sources

- Direct.
- Search.
- Social.
- Referral.
- Campaign.

### Device analytics

- Desktop.
- Mobile.
- Tablet.
- Browser.
- Operating system.

### Content analytics

- Most viewed pages.
- Most viewed projects.
- Most viewed case studies.
- Most viewed articles.
- Most expanded experiences.
- Most viewed certificates.

### Resume analytics

- Resume views.
- Resume downloads.
- Download trends.
- Download source.
- Resume version performance.

### Anonymous visitor journeys

Display:

```text
Visitor #A82F
Returning visitor
Device: Desktop
Browser: Chrome

10:30:00 — Homepage visited
10:30:24 — Experience expanded
10:31:10 — Case study opened
10:32:05 — Resume downloaded
10:32:40 — LinkedIn link clicked
```

These identifiers must remain pseudonymous.

### Reporting

Support:

- Date-range filters.
- Pagination.
- Sorting.
- CSV export.
- Comparison with previous periods.
- Meaningful empty states.

Protect exports through administrator authentication.

Prevent spreadsheet formula injection in CSV exports.

Use UTC timestamps in the database and allow configurable reporting time zones, defaulting to Asia/Kolkata.

---

## 18. PostgreSQL database design

Design a normalized relational schema using Prisma.

Use UUID primary keys where appropriate.

Use PostgreSQL timestamptz for timestamps.

Use JSONB only for genuinely flexible structured data, not as a replacement for proper relational modeling.

### Authentication tables

```text
users
- id
- email
- password_hash
- display_name
- is_active
- password_changed_at
- last_login_at
- created_at
- updated_at

refresh_tokens
- id
- user_id
- token_hash
- token_family_id
- expires_at
- revoked_at
- replaced_by_token_id
- created_at
```

### Profile and settings

```text
profiles
- id
- full_name
- headline
- designation
- current_company
- short_bio
- long_bio
- location
- email
- profile_media_id
- availability_status
- show_availability
- created_at
- updated_at

social_links
- id
- profile_id
- platform
- label
- url
- icon
- display_order
- is_visible

site_settings
- id
- key
- value_json
- updated_at

portfolio_sections
- id
- section_key
- heading
- description
- display_order
- is_visible
- show_in_navigation
- configuration_json
```

### Experience tables

```text
experiences
- id
- company_name
- company_website
- company_logo_id
- designation
- employment_type
- location
- start_date
- end_date
- is_current
- summary
- status
- display_order
- created_at
- updated_at

experience_achievements
- id
- experience_id
- title
- description
- display_order

professional_contributions
- id
- experience_id
- title
- domain
- summary
- description
- display_order
- is_visible

experience_skills
- experience_id
- skill_id

contribution_skills
- contribution_id
- skill_id
```

### Project tables

```text
projects
- id
- slug
- title
- short_description
- project_type
- project_status
- role
- cover_media_id
- problem_statement
- solution
- description
- architecture_json
- challenges_json
- results
- github_url
- live_url
- is_featured
- display_order
- status
- published_at
- created_at
- updated_at

project_images
- id
- project_id
- media_id
- caption
- display_order

project_features
- id
- project_id
- title
- description
- display_order

project_skills
- project_id
- skill_id
```

### Engineering case studies

```text
case_studies
- id
- slug
- title
- summary
- engineering_domain
- experience_id
- contribution_id
- project_id
- cover_media_id
- content_json
- architecture_json
- is_featured
- status
- published_at
- created_at
- updated_at

case_study_metrics
- id
- case_study_id
- label
- before_value
- after_value
- unit
- description
- display_order

case_study_skills
- case_study_id
- skill_id
```

### Skills

```text
skill_categories
- id
- name
- slug
- description
- display_order
- is_visible

skills
- id
- category_id
- name
- slug
- description
- icon_key
- display_order
- is_visible
```

### Education and certifications

```text
education
- id
- institution
- institution_logo_id
- degree
- specialization
- university
- location
- start_date
- end_date
- grade
- description
- display_order
- status

certifications
- id
- title
- issuer
- issuer_logo_id
- issue_date
- expiration_date
- credential_id
- verification_url
- certificate_media_id
- description
- display_order
- status
```

### Achievements and personal information

```text
achievements
- id
- title
- description
- achievement_type
- numeric_value
- prefix
- suffix
- icon_key
- media_id
- achieved_at
- display_order
- status

personal_interests
- id
- title
- description
- media_id
- display_order
- is_visible

learning_items
- id
- title
- description
- status
- display_order
- is_visible
```

### Blog tables

```text
blog_posts
- id
- slug
- title
- excerpt
- content_json
- cover_media_id
- category_id
- seo_title
- seo_description
- reading_time
- status
- published_at
- created_at
- updated_at

blog_categories
- id
- name
- slug

tags
- id
- name
- slug

blog_post_tags
- blog_post_id
- tag_id
```

### Media and resume

```text
media_assets
- id
- storage_provider
- storage_identifier
- url
- original_filename
- mime_type
- file_size
- width
- height
- alt_text
- caption
- created_at

resume_versions
- id
- media_id
- version_number
- title
- download_filename
- is_active
- status
- created_at
- published_at
```

### Publishing and revisions

```text
content_revisions
- id
- entity_type
- entity_id
- revision_number
- snapshot_json
- created_by
- created_at
- published_at
```

Design a reliable mechanism to associate each publishable entity with its active published revision.

The snapshot must contain enough information to restore associated content consistently.

Do not assume that a status column alone provides draft isolation.

Where generic revision references cannot be enforced through foreign keys, implement explicit validation and cleanup rules.

### Visitor analytics

```text
visitors
- id
- visitor_token_hash
- first_seen_at
- last_seen_at
- created_at

visitor_sessions
- id
- visitor_id
- session_token_hash
- started_at
- last_activity_at
- ended_at
- landing_page
- exit_page
- referrer
- traffic_source
- utm_source
- utm_medium
- utm_campaign
- device_type
- browser
- operating_system
- engagement_seconds
- created_at

visitor_events
- id
- client_event_id
- session_id
- event_type
- page_path
- entity_type
- entity_id
- metadata_json
- created_at

daily_analytics
- id
- analytics_date
- metric_key
- dimension_key
- dimension_value
- metric_value
- updated_at
```

The daily analytics table is optional initially. Introduce aggregation only when raw queries become inefficient.

Do not duplicate visitor IDs in event records when they can be obtained through the session relationship.

### Contact messages

```text
contact_messages
- id
- name
- email
- subject
- message
- status
- is_read
- created_at
- updated_at
```

### Audit logs

```text
audit_logs
- id
- user_id
- action
- entity_type
- entity_id
- description
- changes_json
- request_id
- created_at
```

Audit logs must not contain passwords, authentication tokens, credentials or unnecessary sensitive information.

### External integration cache

```text
integration_cache
- id
- provider
- cache_key
- payload_json
- fetched_at
- expires_at
- last_error
```

### Database constraints

Implement:

- Unique administrator email.
- Unique public slugs within each content type.
- Unique visitor token hashes.
- Unique session token hashes.
- Unique event deduplication identifiers.
- Unique relationship pairs.
- Unique setting keys.
- Foreign keys.
- Appropriate not-null constraints.
- Date consistency checks.
- Nonnegative numeric constraints where applicable.
- A single active resume constraint.
- Appropriate delete behavior.
- Restrictive media deletion.
- Transactional ordering updates.

### Database indexes

Add indexes based on actual query patterns, including:

```text
visitors(visitor_token_hash)
visitors(last_seen_at)

visitor_sessions(visitor_id, started_at)
visitor_sessions(started_at)

visitor_events(session_id, created_at)
visitor_events(event_type, created_at)
visitor_events(entity_type, entity_id, created_at)

projects(status, display_order)
projects(slug)

case_studies(status, published_at)
case_studies(slug)

blog_posts(status, published_at)
blog_posts(slug)

contact_messages(is_read, created_at)
audit_logs(created_at)
refresh_tokens(token_hash)
```

Avoid redundant indexes already provided by unique constraints.

Use Prisma migrations rather than manually applying undocumented database changes.

Provide migration, seed and reset commands.

Never run destructive database reset commands against production.

---

## 19. API design

Use versioned REST APIs.

Base path:

```text
/api/v1
```

### Public APIs

```text
GET /public/portfolio
GET /public/profile
GET /public/sections
GET /public/experience
GET /public/projects
GET /public/projects/:slug
GET /public/case-studies
GET /public/case-studies/:slug
GET /public/skills
GET /public/education
GET /public/certifications
GET /public/achievements
GET /public/about
GET /public/blog
GET /public/blog/:slug
GET /public/resume
GET /public/resume/download
GET /public/developer-activity
GET /public/settings

POST /public/contact
```

The aggregated portfolio endpoint should return the published content required for the homepage efficiently.

Avoid making excessive individual API requests on initial page load.

### Authentication APIs

```text
POST /auth/login
POST /auth/refresh
POST /auth/logout
POST /auth/logout-all
POST /auth/change-password
GET /auth/me
GET /auth/csrf
```

### Administrative content APIs

Provide consistent CRUD endpoints for:

```text
/admin/profile
/admin/experience
/admin/contributions
/admin/projects
/admin/case-studies
/admin/skills
/admin/skill-categories
/admin/education
/admin/certifications
/admin/achievements
/admin/interests
/admin/learning
/admin/blog
/admin/blog-categories
/admin/tags
/admin/resume
/admin/media
/admin/sections
/admin/settings
```

Where applicable, support:

```text
GET    /resource
GET    /resource/:id
POST   /resource
PATCH  /resource/:id
DELETE /resource/:id

POST   /resource/:id/publish
POST   /resource/:id/unpublish
POST   /resource/:id/archive
GET    /resource/:id/preview
GET    /resource/:id/revisions
POST   /resource/:id/revisions/:revisionId/restore
```

Provide dedicated ordering endpoints where necessary.

### Analytics collection APIs

```text
POST /analytics/consent
POST /analytics/session
POST /analytics/events
POST /analytics/heartbeat
DELETE /analytics/consent
DELETE /analytics/visitor-data
```

Analytics collection endpoints must validate consent and the associated visitor/session cookies.

### Admin analytics APIs

```text
GET /admin/analytics/overview
GET /admin/analytics/traffic
GET /admin/analytics/devices
GET /admin/analytics/pages
GET /admin/analytics/projects
GET /admin/analytics/case-studies
GET /admin/analytics/resume
GET /admin/analytics/visitors
GET /admin/analytics/visitors/:id
GET /admin/analytics/sessions/:id
GET /admin/analytics/export
```

### Contact management APIs

```text
GET /admin/messages
GET /admin/messages/:id
PATCH /admin/messages/:id
DELETE /admin/messages/:id
```

### Operational APIs

```text
GET /health
GET /ready
GET /api-docs
```

Protect or disable administrative API documentation in production as appropriate.

### Response conventions

Successful response:

```json
{
  "success": true,
  "data": {},
  "message": "Operation completed successfully"
}
```

Paginated response:

```json
{
  "success": true,
  "data": [],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 100,
    "totalPages": 5
  }
}
```

Error response:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request",
    "details": []
  },
  "requestId": "request-identifier"
}
```

Use appropriate HTTP status codes.

Do not return HTTP 200 for failed operations.

Do not expose internal stack traces in production.

---

## 20. Security requirements

Implement security from the beginning.

Requirements:

- HTTPS in production.
- Helmet security headers.
- Content Security Policy.
- Strict CORS configuration.
- CSRF protection.
- Authentication middleware.
- Secure cookie handling.
- Password hashing.
- Refresh token rotation.
- Rate limiting.
- Request size limits.
- Input validation.
- Output sanitization.
- SQL injection prevention.
- XSS prevention.
- Open redirect prevention.
- SSRF prevention for external integrations.
- File upload validation.
- Safe rich-text rendering.
- Environment variable validation.
- Secret management.
- Dependency vulnerability checks.
- Structured security logging.
- Safe error handling.
- Database least-privilege credentials.

Validate external URLs and restrict protocols to approved values.

Never trust arbitrary URLs supplied for backend fetching.

Do not expose unpublished content through direct IDs, media references, search endpoints or sitemap generation.

Configure reverse proxy trust explicitly according to deployment topology.

Do not use permissive wildcard CORS with credentialed requests.

Ensure the terminal and architecture diagrams cannot execute arbitrary code.

Do not store confidential information in audit logs or analytics metadata.

---

## 21. Privacy and retention

Create a privacy policy describing actual application behavior.

Include:

- Data collected.
- Cookie categories.
- Analytics purpose.
- Anonymous browser identifiers.
- Session tracking.
- Contact form information.
- Third-party providers.
- Retention periods.
- Cookie withdrawal.
- Data deletion requests.
- Contact information.

Suggested retention defaults:

- Raw analytics events: 90 days.
- Visitor sessions: 180 days.
- Inactive visitor identifiers: 180 days.
- Aggregated non-identifying statistics: 12 months.
- Contact messages: configurable, initially 12 months.
- Expired refresh tokens: remove through maintenance.
- Audit logs: configurable.

Implement a scheduled maintenance command for retention cleanup.

Use a deployment scheduler or cron to execute it.

Do not rely on an in-process scheduler for critical cleanup if the hosting platform frequently suspends or restarts the backend.

Ensure backup retention is documented separately.

Do not claim legal compliance merely because a consent banner exists.

---

## 22. Responsive design

The public portfolio and GP Studio must work across:

```text
320px
375px
390px
430px
768px
1024px
1280px
1440px
1920px
2560px
```

### Mobile requirements

- Single-column layouts where appropriate.
- Touch-friendly controls.
- Minimum practical touch target size of approximately 44px.
- Responsive typography.
- Collapsible navigation.
- Accessible dialogs.
- No horizontal overflow.
- No hover-only functionality.
- Optimized image sizes.
- Mobile-friendly terminal.
- Responsive charts.
- Responsive tables or alternative card layouts.
- Appropriate safe-area spacing.

### Desktop requirements

- Balanced content width.
- Natural whitespace.
- Responsive grids.
- Keyboard shortcuts.
- Hover interactions.
- Sticky navigation where appropriate.
- Efficient admin workspace.

Test both portrait and landscape orientations.

Do not merely shrink desktop layouts for mobile.

---

## 23. Accessibility

Target WCAG 2.2 AA.

Implement:

- Semantic HTML.
- Correct heading hierarchy.
- Accessible landmarks.
- Skip-to-content link.
- Keyboard navigation.
- Visible focus indicators.
- Accessible dialogs.
- Focus management.
- Form labels.
- Error announcements.
- Appropriate ARIA attributes.
- Image alt text.
- Accessible accordion controls.
- Accessible drag-and-drop alternatives.
- Reduced-motion support.
- Sufficient color contrast.
- Text alternatives for charts and diagrams.

Do not communicate status through color alone.

Test the public website and admin interface with keyboard-only navigation.

---

## 24. SEO and discoverability

The portfolio must be search-engine friendly.

Implement:

- Dynamic page titles.
- Meta descriptions.
- Canonical URLs.
- Open Graph metadata.
- Social sharing metadata.
- Sitemap.xml.
- Robots.txt.
- Favicons.
- Person structured data.
- ProfilePage structured data where appropriate.
- BlogPosting structured data.
- Breadcrumb structured data.
- Proper HTTP status codes.
- Human-readable URLs.

Public domain:

```text
https://gaganpandey.me
```

Exclude admin routes, draft previews and private APIs from indexing.

Because a standard Vite SPA has limitations for crawlers and social sharing previews, implement a suitable dynamic server-rendering or prerendering strategy for public routes.

Published content updates must be reflected in SEO metadata without requiring a manual application redeployment.

Do not claim SEO is complete simply because client-side document titles are updated.

---

## 25. Performance requirements

Target strong real-world performance on desktop and mobile.

Performance goals:

- Lighthouse performance score around 90 or higher under representative conditions.
- Accessibility score around 95 or higher.
- SEO score around 95 or higher.
- LCP at or below 2.5 seconds where achievable.
- INP at or below 200 milliseconds.
- CLS at or below 0.1.

These are targets, not guaranteed results.

Implement:

- Route-based code splitting.
- Lazy-loaded admin modules.
- Lazy-loaded terminal.
- Lazy-loaded rich-text editor.
- Lazy-loaded charts.
- Responsive images.
- WebP or AVIF where appropriate.
- Image dimensions to prevent layout shifts.
- Efficient font loading.
- HTTP compression.
- API response caching.
- Appropriate ETag or cache-control handling.
- Published-content cache invalidation.
- TanStack Query caching.
- Database pagination.
- Efficient database queries.
- Avoidance of N+1 queries.
- Bundle analysis.
- Minimal initial JavaScript.
- Graceful handling of external integration failures.

The public portfolio must not download the entire admin application bundle on its initial load.

Do not block public rendering while waiting for analytics, GitHub integrations or optional services.

---

## 26. Contact inbox

The administrator should be able to:

- View messages.
- Search messages.
- Filter unread messages.
- Mark messages as read.
- Mark messages as unread.
- Archive messages.
- Delete messages.
- Copy sender email.
- Open an email reply.
- View submission timestamps.

Suggested statuses:

```text
NEW
READ
REPLIED
ARCHIVED
```

Do not mark a message as replied unless the administrator explicitly confirms it or a supported sending integration confirms delivery.

Email notification failure must not cause a successfully stored contact submission to be lost.

---

## 27. Application states and error handling

Every relevant page must handle:

- Initial loading.
- Background refreshing.
- Empty data.
- Validation errors.
- Network failures.
- Unauthorized access.
- Forbidden access.
- Not found.
- Unexpected server errors.

Implement:

- React error boundaries.
- Route-level error handling.
- Centralized API error handling.
- Retry policies for appropriate requests.
- Loading skeletons.
- Accessible notifications.
- User-friendly error messages.
- Request IDs for debugging.

Do not retry non-idempotent mutations automatically without safeguards.

Do not silently swallow errors.

---

## 28. Environment configuration

Provide a complete `.env.example`.

Example:

```env
NODE_ENV=development
PORT=4000

DATABASE_URL=
DIRECT_DATABASE_URL=

APP_URL=http://localhost:5173
API_URL=http://localhost:4000
ALLOWED_ORIGINS=http://localhost:5173

JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=
CSRF_SECRET=

ACCESS_TOKEN_TTL=15m
REFRESH_TOKEN_TTL=7d

ADMIN_EMAIL=
ADMIN_INITIAL_PASSWORD=

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

GITHUB_USERNAME=gaganpandey0
GITHUB_TOKEN=

SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASSWORD=
CONTACT_NOTIFICATION_EMAIL=

ANALYTICS_ENABLED=true
ANALYTICS_SESSION_TIMEOUT_MINUTES=30
ANALYTICS_EVENT_RETENTION_DAYS=90

REPORTING_TIMEZONE=Asia/Kolkata

LOG_LEVEL=info
```

Adjust variables to match the actual implementation.

Validate required environment variables at application startup.

Optional integrations must degrade gracefully when their configuration is missing.

Never expose server secrets through Vite environment variables.

Remove initial administrator password configuration from normal production runtime after secure account creation.

---

## 29. Local development and deployment

### Local development

Use Docker Compose for PostgreSQL.

Provide commands for:

```bash
pnpm install

docker compose up -d

pnpm db:generate

pnpm db:migrate

pnpm db:seed

pnpm admin:create

pnpm dev

pnpm lint

pnpm typecheck

pnpm test

pnpm test:e2e

pnpm build
```

Implement these scripts rather than merely documenting nonexistent commands.

### Deployment

Suggested infrastructure:

- Frontend: Vercel or equivalent.
- Backend: Render or equivalent.
- PostgreSQL: Neon or Supabase.
- Media: Cloudinary.
- Domain: gaganpandey.me.
- DNS: Cloudflare where appropriate.

Prefer same-origin API access:

```text
https://gaganpandey.me/api/v1
```

Configure an appropriate reverse proxy or rewrite strategy.

Verify that authentication cookies, analytics cookies, CSRF protection and redirects work correctly in the chosen deployment topology.

If using separate frontend and backend origins, explicitly test credentialed requests and browser cookie restrictions.

Do not assume cross-site cookies will work in every browser.

Document:

- Database provisioning.
- Environment variables.
- Production migrations.
- Initial administrator creation.
- Media configuration.
- DNS configuration.
- HTTPS.
- Backup strategy.
- Retention cleanup scheduling.
- Deployment rollback.
- Health checks.

Do not perform paid provisioning, DNS changes or production deployment without the owner's authorization.

---

## 30. CI/CD

Implement GitHub Actions workflows.

### Pull request validation

Run:

- Dependency installation using the lockfile.
- ESLint.
- Prettier checks.
- TypeScript type checking.
- Unit tests.
- Integration tests.
- Production build.
- Dependency security checks.

### Main branch workflow

Support:

- Build.
- Test.
- Deployment readiness.
- Database migration validation.
- Optional deployment after configuration.

Use PostgreSQL service containers for backend integration tests.

Do not connect automated tests to the production database.

Optionally integrate SonarQube or another code quality tool if the owner has a configured instance.

Do not make paid external services mandatory for local development.

---

## 31. Testing requirements

### Backend tests

Cover:

- Administrator login.
- Invalid credentials.
- Login rate limiting.
- Refresh token rotation.
- Refresh token reuse.
- Logout.
- Session revocation.
- CSRF protection.
- Unauthorized admin requests.
- Content creation.
- Content editing.
- Publishing.
- Draft isolation.
- Revision restoration.
- Section ordering.
- Media reference protection.
- Active resume uniqueness.
- Analytics consent.
- Session creation.
- Session expiration.
- Event validation.
- Event deduplication.
- Consent withdrawal.
- Visitor data deletion.
- Contact submission.
- Analytics aggregation.
- Retention cleanup.

### Frontend tests

Cover:

- Public portfolio rendering.
- Theme switching.
- Navigation.
- Experience expansion.
- Project filtering.
- Skill associations.
- Command palette.
- Developer terminal.
- Contact form.
- Cookie consent.
- Reduced-motion behavior.
- Admin route protection.
- Admin forms.
- Publishing workflow.
- Empty states.
- Error states.

### End-to-end tests

Implement Playwright scenarios:

1. Visitor opens portfolio without an account.
2. Visitor rejects analytics and can use all public functionality.
3. Visitor accepts analytics and valid events are recorded.
4. Visitor withdraws consent and tracking stops.
5. Visitor opens a project and a case study.
6. Visitor downloads the active resume.
7. Visitor submits a contact message.
8. Administrator logs in.
9. Administrator creates a project draft.
10. Draft remains invisible publicly.
11. Administrator publishes the project.
12. Published project appears publicly.
13. Administrator edits a published project without affecting the live version.
14. Administrator restores a previous revision.
15. Administrator reorders homepage sections.
16. Administrator updates the active resume.
17. Administrator views visitor analytics.
18. Administrator reads a contact message.
19. Administrator logs out.
20. Protected routes reject unauthorized access.

Test responsive layouts using desktop and mobile viewports.

Capture screenshots of the actual implemented website for visual review.

---

## 32. Implementation phases

Implement the application incrementally.

### Phase 1 — Foundation

- Inspect the existing repository.
- Identify existing files and dependencies.
- Preserve useful existing work.
- Configure the monorepo.
- Configure TypeScript.
- Configure React and Vite.
- Configure Express.
- Configure PostgreSQL and Prisma.
- Configure Docker Compose.
- Configure shared contracts.
- Configure linting and formatting.
- Create the design system.

### Phase 2 — Public portfolio UI

- Implement public layout.
- Implement navigation.
- Implement hero.
- Implement impact metrics.
- Implement experience.
- Implement projects.
- Implement engineering case studies.
- Implement skills.
- Implement developer activity.
- Implement education.
- Implement certifications.
- Implement about.
- Implement contact.
- Implement footer.
- Implement responsive behavior.
- Implement animation components.

Use typed temporary data only while developing the UI.

Clearly identify temporary data and remove it from production paths once APIs are available.

### Phase 3 — Backend and database

- Finalize Prisma schema.
- Generate migrations.
- Implement seed data.
- Implement public content APIs.
- Implement authentication.
- Implement admin APIs.
- Implement validation.
- Implement error handling.
- Implement media storage abstraction.
- Connect frontend to backend.

### Phase 4 — GP Studio

- Admin login.
- Dashboard.
- Sidebar.
- Content management modules.
- Rich-text editor.
- Media library.
- Resume management.
- Section management.
- Draft and publish workflow.
- Revision history.
- Preview functionality.
- Audit logging.

### Phase 5 — Visitor analytics

- Cookie consent.
- Visitor identification.
- Session management.
- Event collection.
- Engagement tracking.
- Analytics queries.
- Admin charts.
- Visitor journeys.
- CSV exports.
- Retention cleanup.

### Phase 6 — Creative features

- Command palette.
- Developer terminal.
- Interactive diagrams.
- Animated performance comparisons.
- Developer activity integration.
- Reading progress.
- Final micro-interactions.

### Phase 7 — Production hardening

- Security audit.
- Accessibility audit.
- Responsive audit.
- Performance optimization.
- SEO implementation.
- Error handling review.
- Database query review.
- Privacy review.

### Phase 8 — Testing and deployment preparation

- Unit tests.
- Integration tests.
- End-to-end tests.
- CI/CD.
- Production build.
- Deployment documentation.
- Administrator setup documentation.
- Final screenshots.
- Final implementation report.

Do not stop after creating a plan or frontend mockup.

Implement working code for every required phase.

If a feature requires unavailable credentials or external services, implement the integration interface, safe fallback and configuration documentation. Clearly report what remains unverified.

---

## 33. Working instructions for the implementation agent

Before writing code:

1. Inspect the repository.
2. Inspect the attached design reference.
3. Study Steven Le's portfolio if network access is available.
4. Identify existing constraints.
5. Create an implementation plan.
6. Create a route inventory.
7. Create a database relationship diagram.
8. Identify security-sensitive operations.
9. Record architecture decisions.
10. Begin implementation.

During implementation:

- Work feature by feature.
- Run relevant tests after each major feature.
- Fix compilation errors before proceeding.
- Avoid unnecessary dependency additions.
- Do not overwrite unrelated existing files.
- Do not use placeholder buttons without functionality.
- Do not leave TODO comments for required core functionality.
- Do not hardcode portfolio content inside React components.
- Do not use mock analytics in production.
- Do not expose credentials.
- Do not create duplicate implementations.
- Do not introduce unnecessary architectural layers.
- Do not invent personal information or professional achievements.
- Keep incomplete content in draft status.
- Ask the owner only when an essential decision cannot be safely made.
- Document assumptions and decisions.

Use browser-based inspection and testing where available.

Review the actual rendered interface rather than assuming that successful compilation means the UI is correct.

---

## 34. Required documentation

Create:

```text
README.md

docs/
├── ARCHITECTURE.md
├── DATABASE.md
├── API.md
├── DESIGN_SYSTEM.md
├── ANIMATIONS.md
├── ADMIN_GUIDE.md
├── ANALYTICS.md
├── PRIVACY.md
├── SECURITY.md
├── TESTING.md
├── DEPLOYMENT.md
└── IMPLEMENTATION_STATUS.md
```

Documentation must reflect the actual implemented application.

Include:

- Architecture diagrams.
- Database ER diagrams.
- API documentation.
- Local setup.
- Environment configuration.
- Migration commands.
- Administrator creation.
- Content publishing.
- Media upload.
- Analytics behavior.
- Cookie management.
- Deployment.
- Backup and restoration.
- Known limitations.

---

## 35. Definition of done

The application is complete only when:

- The public portfolio is visually polished and responsive.
- The design reflects the finalized Steven Le-inspired personal developer concept.
- Light and dark themes work.
- Animations work without harming usability.
- All public sections render actual published database content.
- The administrator can securely log in.
- GP Studio supports content management.
- Drafts are isolated from published content.
- Content updates appear without redeployment.
- Resume version management works.
- Media uploads work when configured.
- Contact submissions are stored correctly.
- Public visitors do not need accounts.
- Optional analytics require consent.
- Anonymous visitor sessions and events are recorded correctly.
- Admin analytics use actual database data.
- Consent withdrawal works.
- Command palette works.
- Simulated developer terminal works.
- Public routes have appropriate SEO metadata.
- Administrative routes and APIs are protected.
- Database migrations run successfully.
- Tests pass.
- Production builds succeed.
- No critical security issues remain known and unaddressed.
- No fake professional claims are displayed.
- No fake analytics are displayed.
- No broken links or nonfunctional core controls remain.
- Documentation is complete.

---

## 36. Final implementation report

After implementation, provide a structured report containing:

1. Implemented features.
2. Final architecture.
3. Repository structure.
4. Database schema and relationships.
5. Public routes.
6. Admin routes.
7. API endpoints.
8. Authentication design.
9. Visitor analytics design.
10. Security measures.
11. Test results.
12. Build results.
13. Responsive testing results.
14. Accessibility findings.
15. Performance measurements.
16. Actual website screenshots.
17. Setup commands.
18. Deployment instructions.
19. Required environment variables.
20. External integrations requiring credentials.
21. Known limitations.
22. Remaining manual tasks.
23. Decisions made without explicit owner approval.

Do not claim that a feature has been tested unless the relevant test was actually executed.

Do not claim that deployment succeeded unless deployment was actually performed and verified.

The final result must be a genuine, production-oriented personal developer portfolio and content management system, not another generic portfolio template.

Prioritize exceptional UI/UX, maintainability, real engineering content, secure administration, privacy-conscious analytics and thoughtful creative interactions.

Begin implementation now.
