import path from 'node:path';
import { config } from 'dotenv';
import { PrismaClient, type Prisma } from '@prisma/client';
import {
  DRAFT_BLOG_POSTS_SEED,
  DRAFT_CASE_STUDIES_SEED,
  PAGINATION_ARCHITECTURE_DIAGRAM,
  PAGINATION_CASE_STUDY_CONTENT,
  PORTFOLIO_SECTIONS_SEED,
  SEED_IDS,
  SKILL_CATEGORIES_SEED,
  SKILL_DESCRIPTIONS_SEED,
} from './seed-data.js';

config({ path: path.resolve(process.cwd(), '../../.env') });

const prisma = new PrismaClient();

async function upsertPublishedRevision(
  tx: Prisma.TransactionClient,
  entityType:
    | 'PROFILE'
    | 'EXPERIENCE'
    | 'PROJECT'
    | 'CASE_STUDY'
    | 'EDUCATION'
    | 'CERTIFICATION'
    | 'ACHIEVEMENT',
  entityId: string,
  snapshotJson: Prisma.InputJsonValue,
  publishedAt: Date,
): Promise<string> {
  const revision = await tx.contentRevision.upsert({
    where: {
      entityType_entityId_revisionNumber: {
        entityType,
        entityId,
        revisionNumber: 1,
      },
    },
    update: {
      snapshotJson,
      publishedAt,
    },
    create: {
      entityType,
      entityId,
      revisionNumber: 1,
      snapshotJson,
      createdBy: null,
      publishedAt,
    },
  });
  return revision.id;
}

async function main() {
  const now = new Date();
  const syncContent = process.argv.includes('--sync-content');
  const seedMarkerKey = 'private_seed_initial_content_complete';
  const seedMarker = await prisma.siteSetting.findUnique({ where: { key: seedMarkerKey } });
  const existingCounts = await Promise.all([
    prisma.profile.count(),
    prisma.skillCategory.count(),
    prisma.project.count(),
    prisma.experience.count(),
    prisma.caseStudy.count(),
    prisma.education.count(),
    prisma.certification.count(),
    prisma.achievement.count(),
    prisma.siteSetting.count(),
  ]);
  const existingContent = seedMarker ? true : existingCounts.some((count) => count > 0);
  if (existingContent && !syncContent) {
    throw new Error(
      'Content already exists. Use the explicit --sync-content flag to overwrite seed-managed content.',
    );
  }

  await prisma.$transaction(async (tx) => {
    // 1. Skills & Categories (exact Section 7.7 list, no Java)
    const skillBySlug = new Map<
      string,
      {
        id: string;
        categoryId: string;
        name: string;
        slug: string;
        description: string | null;
        iconKey: string | null;
        displayOrder: number;
        isVisible: boolean;
      }
    >();

    for (const catData of SKILL_CATEGORIES_SEED) {
      const category = await tx.skillCategory.upsert({
        where: { slug: catData.slug },
        update: {
          name: catData.name,
          description: catData.description,
          displayOrder: catData.displayOrder,
          isVisible: true,
        },
        create: {
          name: catData.name,
          slug: catData.slug,
          description: catData.description,
          displayOrder: catData.displayOrder,
          isVisible: true,
        },
      });

      for (const skillData of catData.skills) {
        const skill = await tx.skill.upsert({
          where: { slug: skillData.slug },
          update: {
            categoryId: category.id,
            name: skillData.name,
            description: SKILL_DESCRIPTIONS_SEED[skillData.slug],
            iconKey: skillData.iconKey,
            displayOrder: skillData.displayOrder,
            isVisible: true,
          },
          create: {
            categoryId: category.id,
            name: skillData.name,
            slug: skillData.slug,
            description: SKILL_DESCRIPTIONS_SEED[skillData.slug],
            iconKey: skillData.iconKey,
            displayOrder: skillData.displayOrder,
            isVisible: true,
          },
        });
        skillBySlug.set(skill.slug, skill);
      }
    }

    const pickSkills = (slugs: string[]) =>
      slugs
        .map((slug) => skillBySlug.get(slug))
        .filter((s): s is NonNullable<typeof s> => Boolean(s));

    // 2. Profile & Social Links (PUBLISHED)
    const profileData = {
      fullName: 'Gagan Pandey',
      headline: 'Junior Software Engineer · Backend, Cloud Integrations & Automation',
      designation: 'Junior Software Engineer',
      currentCompany: 'Virim Infotech',
      shortBio:
        "Hey, I'm Gagan Pandey. I'm a software engineer who enjoys building reliable applications, solving real-world engineering problems, optimizing backend systems and automating development workflows.",
      longBio:
        'Software engineer based in Indore, India, focused on backend APIs, SQL query optimization, cloud security integrations, scheduled ETL pipelines, and developer workflow automation.',
      location: 'Indore, India',
      email: 'gaganpandey003@gmail.com',
      profileMediaId: null,
      availabilityStatus: 'Open to impactful backend & full-stack engineering roles',
      showAvailability: true,
    };

    const profile = await tx.profile.upsert({
      where: { id: SEED_IDS.profile },
      update: {
        ...profileData,
        status: 'PUBLISHED',
      },
      create: {
        id: SEED_IDS.profile,
        ...profileData,
        status: 'PUBLISHED',
        version: 1,
        publishedAt: now,
      },
    });

    const socialLinksInput = [
      {
        id: SEED_IDS.socialLinks.github,
        platform: 'GitHub',
        label: 'GitHub',
        url: 'https://github.com/gaganpandey0',
        icon: 'github',
        displayOrder: 1,
        isVisible: true,
      },
      {
        id: SEED_IDS.socialLinks.linkedin,
        platform: 'LinkedIn',
        label: 'LinkedIn',
        url: 'https://www.linkedin.com/in/gaganpandey/',
        icon: 'linkedin',
        displayOrder: 2,
        isVisible: true,
      },
      {
        id: SEED_IDS.socialLinks.leetcode,
        platform: 'LeetCode',
        label: 'LeetCode',
        url: 'https://leetcode.com/u/prathampandey_1005/',
        icon: 'code-2',
        displayOrder: 3,
        isVisible: true,
      },
      {
        id: SEED_IDS.socialLinks.email,
        platform: 'Email',
        label: 'gaganpandey003@gmail.com',
        url: 'mailto:gaganpandey003@gmail.com',
        icon: 'mail',
        displayOrder: 4,
        isVisible: true,
      },
    ];

    for (const link of socialLinksInput) {
      await tx.socialLink.upsert({
        where: { id: link.id },
        update: {
          profileId: profile.id,
          platform: link.platform,
          label: link.label,
          url: link.url,
          icon: link.icon,
          displayOrder: link.displayOrder,
          isVisible: link.isVisible,
        },
        create: {
          id: link.id,
          profileId: profile.id,
          platform: link.platform,
          label: link.label,
          url: link.url,
          icon: link.icon,
          displayOrder: link.displayOrder,
          isVisible: link.isVisible,
        },
      });
    }

    const profileRevId = await upsertPublishedRevision(
      tx,
      'PROFILE',
      profile.id,
      {
        id: profile.id,
        ...profileData,
        profileMedia: null,
        socialLinks: socialLinksInput.map(
          ({ id, platform, label, url, icon, displayOrder, isVisible }) => ({
            id,
            platform,
            label,
            url,
            icon,
            displayOrder,
            isVisible,
          }),
        ),
        publishedAt: (profile.publishedAt ?? now).toISOString(),
      },
      profile.publishedAt ?? now,
    );

    await tx.profile.update({
      where: { id: profile.id },
      data: {
        publishedRevisionId: profileRevId,
        publishedAt: profile.publishedAt ?? now,
      },
    });

    // 3. Experience: Virim Infotech + 5 Contributions (PUBLISHED)
    const expStartDate = new Date('2025-10-01T00:00:00.000Z');
    const expData = {
      companyName: 'Virim Infotech',
      companyWebsite: null,
      companyLogoId: null,
      designation: 'Junior Software Engineer',
      employmentType: 'Full-time',
      location: 'Indore, India',
      startDate: expStartDate,
      endDate: null,
      isCurrent: true,
      summary:
        'Building and optimizing production web applications, cloud security integrations, automated ETL pipelines, and GitHub organization governance across engineering teams.',
      displayOrder: 1,
    };

    const experience = await tx.experience.upsert({
      where: { id: SEED_IDS.experience.virim },
      update: {
        ...expData,
        status: 'PUBLISHED',
      },
      create: {
        id: SEED_IDS.experience.virim,
        ...expData,
        status: 'PUBLISHED',
        version: 1,
        publishedAt: now,
      },
    });

    const expAchievementsInput = [
      {
        id: SEED_IDS.experience.achievements.pagination,
        title: 'Replaced offset pagination with indexed-ID cursor pagination across 100K+ records',
        description:
          'Reduced Strive 2.0 response times from ~5–6 seconds to ~1–2 seconds on large healthcare datasets.',
        displayOrder: 1,
      },
      {
        id: SEED_IDS.experience.achievements.githubGovernance,
        title: 'Administered ~150 GitHub repositories and migrated ~100 repositories',
        description:
          'Supported ~65 developers with branch protection, CODEOWNERS, org secrets, GitHub Actions, and SonarQube.',
        displayOrder: 2,
      },
      {
        id: SEED_IDS.experience.achievements.etlAutomation,
        title: 'Automated ConstructOps ETL pipelines and HomeGuard security syncs',
        description:
          'Built scheduled background jobs using Quartz.NET (ConstructOps) and Hangfire (HomeGuard).',
        displayOrder: 3,
      },
    ];

    for (const ach of expAchievementsInput) {
      await tx.experienceAchievement.upsert({
        where: { id: ach.id },
        update: {
          experienceId: experience.id,
          title: ach.title,
          description: ach.description,
          displayOrder: ach.displayOrder,
        },
        create: {
          id: ach.id,
          experienceId: experience.id,
          title: ach.title,
          description: ach.description,
          displayOrder: ach.displayOrder,
        },
      });
    }

    const expSkillSlugs = [
      'c-sharp',
      'dotnet',
      'aspnet-core-web-api',
      'angular',
      'react',
      'sql-server',
      'postgresql',
      'rest-apis',
      'aws',
      'azure-integrations',
      'hangfire',
      'quartz-net',
      'etl',
      'github',
      'github-actions',
      'sonarqube',
      'rbac',
    ];
    for (const skill of pickSkills(expSkillSlugs)) {
      await tx.experienceSkill.upsert({
        where: { experienceId_skillId: { experienceId: experience.id, skillId: skill.id } },
        update: {},
        create: { experienceId: experience.id, skillId: skill.id },
      });
    }

    const contributionsSeed = [
      {
        id: SEED_IDS.experience.contributions.strive2,
        title: 'Strive 2.0',
        domain: 'Healthcare accounts receivable platform',
        summary:
          'Optimized large-scale healthcare AR workflows across 100,000+ records and implemented RBAC, saved filters, and batch processing.',
        description:
          '• Replaced offset-based pagination with indexed-ID cursor pagination across 100,000+ records, reducing response times from ~5–6 seconds to ~1–2 seconds.\n• Implemented role-based access control (RBAC) and saved-filter functionality.\n• Worked on healthcare claims batch-processing workflows, attachments, and comment history.\n• Improved authenticated user tracking, validation, and participated in release management.',
        displayOrder: 1,
        skillSlugs: [
          'angular',
          'dotnet',
          'aspnet-core-web-api',
          'sql-server',
          'sql',
          'rest-apis',
          'rbac',
          'database-optimization',
        ],
      },
      {
        id: SEED_IDS.experience.contributions.homeguard,
        title: 'HomeGuard',
        domain: 'Cloud security and compliance',
        summary:
          'Integrated AWS, Azure, and GitHub security telemetry including Dependabot and AWS Inspector with scheduled Hangfire synchronization.',
        description:
          '• Integrated AWS and Azure cloud security services.\n• Worked on GitHub security integrations, including Dependabot and AWS Inspector data.\n• Implemented scheduled background synchronization using Hangfire.\n• Developed compliance-related functionality backed by .NET 10 and PostgreSQL.',
        displayOrder: 2,
        skillSlugs: [
          'react',
          'dotnet',
          'postgresql',
          'hangfire',
          'aws',
          'azure-integrations',
          'github',
          'api-integration',
        ],
      },
      {
        id: SEED_IDS.experience.contributions.constructops,
        title: 'ConstructOps',
        domain: 'Construction management and data engineering',
        summary:
          'Developed automated ETL pipelines with Quartz.NET and AWS S3 for scheduled data extraction, transformation, loading, and reporting.',
        description:
          '• Developed automated ETL pipelines using Quartz.NET.\n• Implemented scheduled background processing for extraction, transformation, and loading workflows.\n• Integrated AWS S3 for data storage and contributed to construction management and reporting functionality.',
        displayOrder: 3,
        skillSlugs: [
          'dotnet',
          'c-sharp',
          'aspnet-core-web-api',
          'etl',
          'quartz-net',
          'aws',
          'sql-server',
          'clean-architecture',
        ],
      },
      {
        id: SEED_IDS.experience.contributions.pms,
        title: 'PMS',
        domain: 'Enterprise project management and ERP',
        summary:
          'Implemented AI integrations, background services, and project management workflows supporting approximately 65–70 employees.',
        description:
          '• Implemented AI-related integrations within the internal ERP platform.\n• Worked on project management functionality and REST APIs.\n• Developed background services supporting approximately 65–70 employees.',
        displayOrder: 4,
        skillSlugs: ['react', 'dotnet', 'rest-apis', 'dotnet-background-services'],
      },
      {
        id: SEED_IDS.experience.contributions.githubAdmin,
        title: 'GitHub Organization Administration',
        domain: 'DevOps & Engineering Governance',
        summary:
          'Managed ~150 repositories, migrated ~100 repositories, and supported ~65 developers with CI/CD, branch protection, and SonarQube.',
        description:
          '• Managed approximately 150 repositories and migrated approximately 100 repositories.\n• Supported access management and repository permissions for approximately 65 developers.\n• Configured branch protection, CODEOWNERS, organization-level secrets, GitHub Actions workflows, and SonarQube integration.',
        displayOrder: 5,
        skillSlugs: ['git', 'github', 'github-actions', 'cicd', 'sonarqube'],
      },
    ];

    const contributionSnapshots = [];
    for (const c of contributionsSeed) {
      const contribution = await tx.professionalContribution.upsert({
        where: { id: c.id },
        update: {
          experienceId: experience.id,
          title: c.title,
          domain: c.domain,
          summary: c.summary,
          description: c.description,
          displayOrder: c.displayOrder,
          isVisible: true,
        },
        create: {
          id: c.id,
          experienceId: experience.id,
          title: c.title,
          domain: c.domain,
          summary: c.summary,
          description: c.description,
          displayOrder: c.displayOrder,
          isVisible: true,
        },
      });

      const cSkills = pickSkills(c.skillSlugs);
      for (const skill of cSkills) {
        await tx.contributionSkill.upsert({
          where: {
            contributionId_skillId: { contributionId: contribution.id, skillId: skill.id },
          },
          update: {},
          create: { contributionId: contribution.id, skillId: skill.id },
        });
      }

      contributionSnapshots.push({
        id: contribution.id,
        experienceId: experience.id,
        title: contribution.title,
        domain: contribution.domain,
        summary: contribution.summary,
        description: contribution.description,
        displayOrder: contribution.displayOrder,
        isVisible: contribution.isVisible,
        skills: cSkills,
      });
    }

    const expRevId = await upsertPublishedRevision(
      tx,
      'EXPERIENCE',
      experience.id,
      {
        id: experience.id,
        companyName: expData.companyName,
        companyWebsite: expData.companyWebsite,
        companyLogo: null,
        designation: expData.designation,
        employmentType: expData.employmentType,
        location: expData.location,
        startDate: expStartDate.toISOString(),
        endDate: null,
        isCurrent: expData.isCurrent,
        summary: expData.summary,
        displayOrder: expData.displayOrder,
        achievements: expAchievementsInput.map((a) => ({
          id: a.id,
          experienceId: experience.id,
          title: a.title,
          description: a.description,
          displayOrder: a.displayOrder,
        })),
        contributions: contributionSnapshots,
        skills: pickSkills(expSkillSlugs),
      },
      experience.publishedAt ?? now,
    );

    await tx.experience.update({
      where: { id: experience.id },
      data: {
        publishedRevisionId: expRevId,
        publishedAt: experience.publishedAt ?? now,
      },
    });

    // 4. Projects (3 PUBLISHED, 1 DRAFT: gp-studio)
    const projectsSeed = [
      {
        slug: 'happy-home-rental-service',
        title: 'Happy Home Rental Service',
        shortDescription:
          'A real estate brokerage management application designed to streamline property inventory, client leads, matchmaking, site visits, staff operations and commission tracking.',
        projectType: 'FREELANCE' as const,
        projectStatus: 'COMPLETED' as const,
        role: 'Independent full-stack developer',
        problemStatement:
          'Local real estate brokerage operations relied on scattered spreadsheets and manual matching between client requirements and available rental properties.',
        solution:
          'Built a role-based MERN application centralizing property inventory, lead pipelines, automated property matchmaking, site visit scheduling, staff management, and commission tracking.',
        description:
          'Developed independently and used in production by the brokerage team to coordinate inventory, leads, site visits, staff roles, and restricted client-facing galleries.',
        results:
          'Adopted by the business for day-to-day property inventory, lead tracking, matchmaking, and commission operations.',
        githubUrl: null,
        liveUrl: null,
        isFeatured: true,
        displayOrder: 1,
        status: 'PUBLISHED' as const,
        skillSlugs: ['react', 'nodejs', 'expressjs', 'mongodb', 'rest-apis', 'rbac'],
        features: [
          {
            title: 'Property inventory management',
            description: 'Structured listings with availability, pricing, and attribute filters.',
          },
          {
            title: 'Client lead management',
            description: 'Track client budgets, location preferences, and follow-up stages.',
          },
          {
            title: 'Automatic property matchmaking',
            description: 'Match client requirements against available property attributes.',
          },
          {
            title: 'Site visit scheduling',
            description: 'Coordinate agent-client property visits and outcomes.',
          },
          {
            title: 'Staff management',
            description: 'Manage brokerage staff accounts and assigned leads.',
          },
          {
            title: 'Commission tracking',
            description: 'Track closed deals and agent commission calculations.',
          },
          {
            title: 'Role-based access control',
            description: 'Enforce permissions across admin, staff, and client views.',
          },
          {
            title: 'Restricted client-facing property galleries',
            description: 'Share curated property media securely without exposing internal data.',
          },
        ],
      },
      {
        slug: 'eduved',
        title: 'EduVed',
        shortDescription:
          'An educational resource platform for engineering students containing notes, previous-year question papers, books and premium learning content.',
        projectType: 'TEAM' as const,
        projectStatus: 'COMPLETED' as const,
        role: 'Backend developer',
        problemStatement:
          'Engineering students struggled to find organized semester notes, previous-year question papers, and reference material in one reliable platform.',
        solution:
          'Engineered the Node.js/Express.js/MongoDB backend integrating Google Drive API for structured document delivery, Razorpay for premium content access, and Socket.IO for real-time updates.',
        description:
          'Team-built student resource platform supporting categorized academic materials, secure payment verification, and live notifications.',
        results:
          'Delivered a unified resource backend connecting Google Drive document storage, Razorpay checkout verification, and Socket.IO events.',
        githubUrl: null,
        liveUrl: null,
        isFeatured: true,
        displayOrder: 2,
        status: 'PUBLISHED' as const,
        skillSlugs: ['react', 'nodejs', 'expressjs', 'mongodb', 'rest-apis'],
        features: [
          {
            title: 'Organized notes & PYQs',
            description: 'Subject-wise notes, previous-year question papers, and reference books.',
          },
          {
            title: 'Google Drive API integration',
            description: 'Automated resource indexing and controlled document access.',
          },
          {
            title: 'Razorpay payment verification',
            description: 'Webhook and signature-verified unlocking of premium content.',
          },
          {
            title: 'Real-time updates via Socket.IO',
            description: 'Live notifications for newly uploaded academic resources.',
          },
        ],
      },
      {
        slug: 'attendify',
        title: 'Attendify',
        shortDescription:
          'An attendance and fee management application for karate classes, including authentication, student management and Excel reporting.',
        projectType: 'PERSONAL' as const,
        projectStatus: 'COMPLETED' as const,
        role: 'Full-stack developer',
        problemStatement:
          'Managing daily batch attendance, monthly fee statuses, and printable records for karate classes manually was error-prone and time-consuming.',
        solution:
          'Built a full-stack React, Node.js, Express.js, and MongoDB application with JWT authentication, student lifecycle management, and one-click XLSX Excel report exports.',
        description:
          'Focused operational tool enabling instructors to track attendance, monitor fee payments, and export clean Excel spreadsheets.',
        results:
          'Streamlined attendance marking, fee tracking, and spreadsheet export workflows into a single authenticated interface.',
        githubUrl: null,
        liveUrl: null,
        isFeatured: true,
        displayOrder: 3,
        status: 'PUBLISHED' as const,
        skillSlugs: ['react', 'nodejs', 'expressjs', 'mongodb', 'rest-apis'],
        features: [
          {
            title: 'JWT authentication',
            description: 'Protected instructor access for student and fee records.',
          },
          {
            title: 'Student management',
            description: 'Maintain student profiles, batches, and enrollment status.',
          },
          {
            title: 'Attendance & fee tracking',
            description: 'Record daily attendance and monthly fee status cleanly.',
          },
          {
            title: 'XLSX Excel reporting',
            description: 'Generate downloadable spreadsheet reports for offline records.',
          },
        ],
      },
      {
        slug: 'gp-studio',
        title: 'GP Studio',
        shortDescription:
          'A full-stack personal developer portfolio and revision-isolated CMS built with PostgreSQL, Express.js, React, Node.js, TypeScript, and Prisma.',
        projectType: 'PERSONAL' as const,
        projectStatus: 'IN_PROGRESS' as const,
        role: 'Full-stack developer & architect',
        problemStatement:
          'Personal developer portfolios often require code edits and redeploys for routine content updates and lack safe draft isolation or privacy-first analytics.',
        solution:
          'Designing a PERN modular monolith featuring immutable revision snapshots, optimistic concurrency, consent-gated analytics, and a productivity-focused GP Studio admin workspace.',
        description:
          'Built with PostgreSQL, Express.js, React 19, Node.js, TypeScript, and Prisma ORM.',
        results: null,
        githubUrl: null,
        liveUrl: null,
        isFeatured: false,
        displayOrder: 4,
        status: 'DRAFT' as const,
        skillSlugs: ['postgresql', 'expressjs', 'react', 'nodejs', 'typescript', 'system-design'],
        features: [
          {
            title: 'Revision-isolated publishing',
            description: 'Separates working drafts from immutable published snapshots.',
          },
          {
            title: 'Consent-first analytics',
            description: 'First-party session and event tracking with zero raw IP storage.',
          },
        ],
      },
    ];

    const projectIdBySlug = new Map<string, string>();

    for (const p of projectsSeed) {
      const existingProject = await tx.project.findUnique({ where: { slug: p.slug } });
      const project = await tx.project.upsert({
        where: { slug: p.slug },
        update: {
          title: p.title,
          shortDescription: p.shortDescription,
          projectType: p.projectType,
          projectStatus: p.projectStatus,
          role: p.role,
          problemStatement: p.problemStatement,
          solution: p.solution,
          description: p.description,
          results: p.results,
          githubUrl: p.githubUrl,
          liveUrl: p.liveUrl,
          isFeatured: p.isFeatured,
          displayOrder: p.displayOrder,
          status: p.status,
          ...(p.status === 'DRAFT' ? { publishedRevisionId: null, publishedAt: null } : {}),
        },
        create: {
          slug: p.slug,
          title: p.title,
          shortDescription: p.shortDescription,
          projectType: p.projectType,
          projectStatus: p.projectStatus,
          role: p.role,
          problemStatement: p.problemStatement,
          solution: p.solution,
          description: p.description,
          results: p.results,
          githubUrl: p.githubUrl,
          liveUrl: p.liveUrl,
          isFeatured: p.isFeatured,
          displayOrder: p.displayOrder,
          status: p.status,
          version: 1,
          publishedAt: p.status === 'PUBLISHED' ? now : null,
        },
      });

      projectIdBySlug.set(project.slug, project.id);

      if (!existingProject) {
        for (let idx = 0; idx < p.features.length; idx++) {
          const feat = p.features[idx]!;
          await tx.projectFeature.create({
            data: {
              projectId: project.id,
              title: feat.title,
              description: feat.description,
              displayOrder: idx + 1,
            },
          });
        }
      }

      const pSkills = pickSkills(p.skillSlugs);
      for (const skill of pSkills) {
        await tx.projectSkill.upsert({
          where: { projectId_skillId: { projectId: project.id, skillId: skill.id } },
          update: {},
          create: { projectId: project.id, skillId: skill.id },
        });
      }

      if (p.status === 'PUBLISHED') {
        const currentFeatures = await tx.projectFeature.findMany({
          where: { projectId: project.id },
          orderBy: { displayOrder: 'asc' },
        });
        const pubAt = project.publishedAt ?? now;
        const revId = await upsertPublishedRevision(
          tx,
          'PROJECT',
          project.id,
          {
            id: project.id,
            slug: project.slug,
            title: project.title,
            shortDescription: project.shortDescription,
            projectType: project.projectType,
            projectStatus: project.projectStatus,
            role: project.role,
            coverMedia: null,
            problemStatement: project.problemStatement,
            solution: project.solution,
            description: project.description,
            architectureJson: null,
            challengesJson: null,
            results: project.results,
            githubUrl: project.githubUrl,
            liveUrl: project.liveUrl,
            isFeatured: project.isFeatured,
            displayOrder: project.displayOrder,
            publishedAt: pubAt.toISOString(),
            features: currentFeatures,
            images: [],
            skills: pSkills,
          },
          pubAt,
        );

        await tx.project.update({
          where: { id: project.id },
          data: { publishedRevisionId: revId, publishedAt: pubAt },
        });
      }
    }

    // 5. Case Studies (1 PUBLISHED: optimizing-pagination-at-scale, 5 DRAFT)
    const paginationSlug = 'optimizing-pagination-at-scale';
    const existingPaginationCs = await tx.caseStudy.findUnique({ where: { slug: paginationSlug } });
    const paginationCs = await tx.caseStudy.upsert({
      where: { slug: paginationSlug },
      update: {
        title: 'Optimizing Pagination at Scale',
        summary:
          'Replacing SQL OFFSET pagination with indexed-ID cursor pagination across 100,000+ Strive 2.0 healthcare records, cutting latency from ~5–6s to ~1–2s.',
        engineeringDomain: 'Database & Backend Performance',
        experienceId: experience.id,
        contributionId: SEED_IDS.experience.contributions.strive2,
        contentJson: PAGINATION_CASE_STUDY_CONTENT as Prisma.InputJsonValue,
        architectureJson: PAGINATION_ARCHITECTURE_DIAGRAM as Prisma.InputJsonValue,
        isFeatured: true,
        displayOrder: 1,
        status: 'PUBLISHED',
      },
      create: {
        slug: paginationSlug,
        title: 'Optimizing Pagination at Scale',
        summary:
          'Replacing SQL OFFSET pagination with indexed-ID cursor pagination across 100,000+ Strive 2.0 healthcare records, cutting latency from ~5–6s to ~1–2s.',
        engineeringDomain: 'Database & Backend Performance',
        experienceId: experience.id,
        contributionId: SEED_IDS.experience.contributions.strive2,
        contentJson: PAGINATION_CASE_STUDY_CONTENT as Prisma.InputJsonValue,
        architectureJson: PAGINATION_ARCHITECTURE_DIAGRAM as Prisma.InputJsonValue,
        isFeatured: true,
        displayOrder: 1,
        status: 'PUBLISHED',
        version: 1,
        publishedAt: now,
      },
    });

    if (!existingPaginationCs) {
      await tx.caseStudyMetric.createMany({
        data: [
          {
            caseStudyId: paginationCs.id,
            label: 'API Response Time',
            beforeValue: '5-6s',
            afterValue: '1-2s',
            unit: 'seconds',
            description: 'Measured on deep-page worklist queries with RBAC and saved filters.',
            displayOrder: 1,
          },
          {
            caseStudyId: paginationCs.id,
            label: 'Dataset Scale',
            beforeValue: '100,000+',
            afterValue: '100,000+',
            unit: 'records',
            description:
              'Healthcare accounts receivable records queried without offset scan degradation.',
            displayOrder: 2,
          },
        ],
      });
    }

    const paginationSkills = pickSkills([
      'aspnet-core-web-api',
      'dotnet',
      'sql-server',
      'sql',
      'rest-apis',
      'system-design',
    ]);
    for (const skill of paginationSkills) {
      await tx.caseStudySkill.upsert({
        where: { caseStudyId_skillId: { caseStudyId: paginationCs.id, skillId: skill.id } },
        update: {},
        create: { caseStudyId: paginationCs.id, skillId: skill.id },
      });
    }

    const paginationMetrics = await tx.caseStudyMetric.findMany({
      where: { caseStudyId: paginationCs.id },
      orderBy: { displayOrder: 'asc' },
    });
    const paginationPubAt = paginationCs.publishedAt ?? now;
    const paginationRevId = await upsertPublishedRevision(
      tx,
      'CASE_STUDY',
      paginationCs.id,
      {
        id: paginationCs.id,
        slug: paginationCs.slug,
        title: paginationCs.title,
        summary: paginationCs.summary,
        engineeringDomain: paginationCs.engineeringDomain,
        experienceId: paginationCs.experienceId,
        contributionId: paginationCs.contributionId,
        projectId: paginationCs.projectId,
        coverMedia: null,
        contentJson: PAGINATION_CASE_STUDY_CONTENT as Prisma.InputJsonValue,
        architectureJson: PAGINATION_ARCHITECTURE_DIAGRAM as Prisma.InputJsonValue,
        isFeatured: paginationCs.isFeatured,
        displayOrder: paginationCs.displayOrder,
        publishedAt: paginationPubAt.toISOString(),
        metrics: paginationMetrics,
        skills: paginationSkills,
      },
      paginationPubAt,
    );

    await tx.caseStudy.update({
      where: { id: paginationCs.id },
      data: { publishedRevisionId: paginationRevId, publishedAt: paginationPubAt },
    });

    // 5 Draft Case Studies
    for (let idx = 0; idx < DRAFT_CASE_STUDIES_SEED.length; idx++) {
      const draftCs = DRAFT_CASE_STUDIES_SEED[idx]!;
      let experienceId: string | null = null;
      let contributionId: string | null = null;
      let projectId: string | null = null;

      if (draftCs.linkType === 'constructops') {
        experienceId = experience.id;
        contributionId = SEED_IDS.experience.contributions.constructops;
      } else if (draftCs.linkType === 'homeguard') {
        experienceId = experience.id;
        contributionId = SEED_IDS.experience.contributions.homeguard;
      } else if (draftCs.linkType === 'githubAdmin') {
        experienceId = experience.id;
        contributionId = SEED_IDS.experience.contributions.githubAdmin;
      } else if (draftCs.linkType === 'happyHome') {
        projectId = projectIdBySlug.get('happy-home-rental-service') ?? null;
      } else if (draftCs.linkType === 'gpStudio') {
        projectId = projectIdBySlug.get('gp-studio') ?? null;
      }

      const cs = await tx.caseStudy.upsert({
        where: { slug: draftCs.slug },
        update: {
          title: draftCs.title,
          summary: draftCs.summary,
          engineeringDomain: draftCs.engineeringDomain,
          experienceId,
          contributionId,
          projectId,
          contentJson: draftCs.contentJson as Prisma.InputJsonValue,
          isFeatured: false,
          displayOrder: idx + 2,
          status: 'DRAFT',
          publishedRevisionId: null,
          publishedAt: null,
        },
        create: {
          slug: draftCs.slug,
          title: draftCs.title,
          summary: draftCs.summary,
          engineeringDomain: draftCs.engineeringDomain,
          experienceId,
          contributionId,
          projectId,
          contentJson: draftCs.contentJson as Prisma.InputJsonValue,
          isFeatured: false,
          displayOrder: idx + 2,
          status: 'DRAFT',
          version: 1,
        },
      });

      for (const skill of pickSkills(draftCs.skillSlugs)) {
        await tx.caseStudySkill.upsert({
          where: { caseStudyId_skillId: { caseStudyId: cs.id, skillId: skill.id } },
          update: {},
          create: { caseStudyId: cs.id, skillId: skill.id },
        });
      }
    }

    // 6. Education (PUBLISHED)
    const eduStart = new Date('2022-08-01T00:00:00.000Z');
    const eduEnd = new Date('2026-06-01T00:00:00.000Z');
    const eduData = {
      institution: 'Acropolis Institute of Technology and Research',
      institutionLogoId: null,
      degree: 'Bachelor of Technology',
      specialization: 'Information Technology',
      university: 'RGPV',
      location: 'Indore, India',
      startDate: eduStart,
      endDate: eduEnd,
      grade: '7.34 CGPA',
      description:
        'Undergraduate degree in Information Technology with focus on software engineering, databases, data structures, and backend systems.',
      displayOrder: 1,
    };

    const education = await tx.education.upsert({
      where: { id: SEED_IDS.education.acropolis },
      update: { ...eduData, status: 'PUBLISHED' },
      create: {
        id: SEED_IDS.education.acropolis,
        ...eduData,
        status: 'PUBLISHED',
        version: 1,
        publishedAt: now,
      },
    });

    const eduPubAt = education.publishedAt ?? now;
    const eduRevId = await upsertPublishedRevision(
      tx,
      'EDUCATION',
      education.id,
      {
        id: education.id,
        institution: eduData.institution,
        institutionLogo: null,
        degree: eduData.degree,
        specialization: eduData.specialization,
        university: eduData.university,
        location: eduData.location,
        startDate: eduStart.toISOString(),
        endDate: eduEnd.toISOString(),
        grade: eduData.grade,
        description: eduData.description,
        displayOrder: eduData.displayOrder,
        publishedAt: eduPubAt.toISOString(),
      },
      eduPubAt,
    );
    await tx.education.update({
      where: { id: education.id },
      data: { publishedRevisionId: eduRevId, publishedAt: eduPubAt },
    });

    // 7. Certifications (2 Cisco Networking Academy, PUBLISHED, no NPTEL)
    const certsSeed = [
      {
        id: SEED_IDS.certifications.introCyber,
        title: 'Introduction to Cybersecurity',
        issuer: 'Cisco Networking Academy',
        issueDate: new Date('2024-05-21T00:00:00.000Z'),
        description:
          'Foundational certification covering cybersecurity concepts, network defense basics, and threat awareness.',
        displayOrder: 1,
      },
      {
        id: SEED_IDS.certifications.threatMgmt,
        title: 'Cyber Threat Management',
        issuer: 'Cisco Networking Academy',
        issueDate: new Date('2024-06-06T00:00:00.000Z'),
        description:
          'Certification focused on vulnerability assessment, threat governance, and incident response fundamentals.',
        displayOrder: 2,
      },
    ];

    for (const c of certsSeed) {
      const cert = await tx.certification.upsert({
        where: { id: c.id },
        update: {
          title: c.title,
          issuer: c.issuer,
          issueDate: c.issueDate,
          description: c.description,
          displayOrder: c.displayOrder,
          status: 'PUBLISHED',
        },
        create: {
          id: c.id,
          title: c.title,
          issuer: c.issuer,
          issueDate: c.issueDate,
          description: c.description,
          displayOrder: c.displayOrder,
          status: 'PUBLISHED',
          version: 1,
          publishedAt: now,
        },
      });
      const pubAt = cert.publishedAt ?? now;
      const revId = await upsertPublishedRevision(
        tx,
        'CERTIFICATION',
        cert.id,
        {
          id: cert.id,
          title: cert.title,
          issuer: cert.issuer,
          issuerLogo: null,
          issueDate: cert.issueDate.toISOString(),
          expirationDate: null,
          credentialId: null,
          verificationUrl: null,
          certificateMedia: null,
          description: cert.description,
          displayOrder: cert.displayOrder,
          publishedAt: pubAt.toISOString(),
        },
        pubAt,
      );
      await tx.certification.update({
        where: { id: cert.id },
        data: { publishedRevisionId: revId, publishedAt: pubAt },
      });
    }

    // 8. Achievements (6 METRIC + 4 HACKATHON/CODING_BADGE, PUBLISHED)
    const achievementsSeed = [
      {
        id: SEED_IDS.achievements.metricApis,
        title: 'REST APIs developed',
        description: 'Production and project REST endpoints engineered across .NET and Node.js.',
        achievementType: 'METRIC' as const,
        numericValue: 100,
        prefix: null,
        suffix: '+',
        iconKey: 'webhook',
        caseStudyId: null,
        caseStudySlug: null,
        achievedAt: null,
        displayOrder: 1,
      },
      {
        id: SEED_IDS.achievements.metricReposManaged,
        title: 'Repositories managed',
        description:
          'Organization repositories governed with branch protection, CODEOWNERS, and CI.',
        achievementType: 'METRIC' as const,
        numericValue: 150,
        prefix: null,
        suffix: null,
        iconKey: 'git-branch',
        caseStudyId: null,
        caseStudySlug: null,
        achievedAt: null,
        displayOrder: 2,
      },
      {
        id: SEED_IDS.achievements.metricDevsSupported,
        title: 'Developers supported',
        description: 'Engineers supported across repository access, workflows, and ERP systems.',
        achievementType: 'METRIC' as const,
        numericValue: 65,
        prefix: null,
        suffix: null,
        iconKey: 'users',
        caseStudyId: null,
        caseStudySlug: null,
        achievedAt: null,
        displayOrder: 3,
      },
      {
        id: SEED_IDS.achievements.metricRecordsOptimized,
        title: 'Records in optimized dataset',
        description:
          'Indexed-ID cursor pagination bringing query latency down from ~5–6s to ~1–2s.',
        achievementType: 'METRIC' as const,
        numericValue: 100,
        prefix: null,
        suffix: 'K+',
        iconKey: 'database',
        caseStudyId: paginationCs.id,
        caseStudySlug: paginationCs.slug,
        achievedAt: null,
        displayOrder: 4,
      },
      {
        id: SEED_IDS.achievements.metricReposMigrated,
        title: 'Repositories migrated',
        description:
          'GitHub organization repositories migrated with preserved history and permissions.',
        achievementType: 'METRIC' as const,
        numericValue: 100,
        prefix: null,
        suffix: null,
        iconKey: 'arrow-right-left',
        caseStudyId: null,
        caseStudySlug: null,
        achievedAt: null,
        displayOrder: 5,
      },
      {
        id: SEED_IDS.achievements.metricLeetcode,
        title: 'LeetCode problems solved',
        description: 'Consistent algorithmic problem solving across arrays, trees, graphs, and DP.',
        achievementType: 'METRIC' as const,
        numericValue: 200,
        prefix: null,
        suffix: '+',
        iconKey: 'code-2',
        caseStudyId: null,
        caseStudySlug: null,
        achievedAt: null,
        displayOrder: 6,
      },
      {
        id: SEED_IDS.achievements.hackathonKriyeta,
        title: 'KRIYETA 4.0 Hackathon Participation',
        description:
          'Participated in KRIYETA 4.0 Hackathon and built a farmer-to-buyer platform connecting agricultural producers directly with buyers.',
        achievementType: 'HACKATHON' as const,
        numericValue: null,
        prefix: null,
        suffix: null,
        iconKey: 'sparkles',
        caseStudyId: null,
        caseStudySlug: null,
        achievedAt: new Date('2025-02-01T00:00:00.000Z'),
        displayOrder: 7,
      },
      {
        id: SEED_IDS.achievements.badge50Day,
        title: 'LeetCode 50-Day Badge',
        description: 'Earned the 50-day consistency badge on LeetCode.',
        achievementType: 'CODING_BADGE' as const,
        numericValue: 50,
        prefix: null,
        suffix: ' days',
        iconKey: 'award',
        caseStudyId: null,
        caseStudySlug: null,
        achievedAt: null,
        displayOrder: 8,
      },
      {
        id: SEED_IDS.achievements.badge100Day,
        title: 'LeetCode 100-Day Badge',
        description: 'Earned the 100-day consistency badge on LeetCode.',
        achievementType: 'CODING_BADGE' as const,
        numericValue: 100,
        prefix: null,
        suffix: ' days',
        iconKey: 'flame',
        caseStudyId: null,
        caseStudySlug: null,
        achievedAt: null,
        displayOrder: 9,
      },
      {
        id: SEED_IDS.achievements.badge200Solved,
        title: '200+ LeetCode Problems Solved',
        description: 'Solved over 200 algorithmic and data structure problems on LeetCode.',
        achievementType: 'CODING_BADGE' as const,
        numericValue: 200,
        prefix: null,
        suffix: '+',
        iconKey: 'check-circle-2',
        caseStudyId: null,
        caseStudySlug: null,
        achievedAt: null,
        displayOrder: 10,
      },
    ];

    for (const a of achievementsSeed) {
      const ach = await tx.achievement.upsert({
        where: { id: a.id },
        update: {
          title: a.title,
          description: a.description,
          achievementType: a.achievementType,
          numericValue: a.numericValue,
          prefix: a.prefix,
          suffix: a.suffix,
          iconKey: a.iconKey,
          caseStudyId: a.caseStudyId,
          achievedAt: a.achievedAt,
          displayOrder: a.displayOrder,
          status: 'PUBLISHED',
        },
        create: {
          id: a.id,
          title: a.title,
          description: a.description,
          achievementType: a.achievementType,
          numericValue: a.numericValue,
          prefix: a.prefix,
          suffix: a.suffix,
          iconKey: a.iconKey,
          caseStudyId: a.caseStudyId,
          achievedAt: a.achievedAt,
          displayOrder: a.displayOrder,
          status: 'PUBLISHED',
          version: 1,
          publishedAt: now,
        },
      });
      const pubAt = ach.publishedAt ?? now;
      const revId = await upsertPublishedRevision(
        tx,
        'ACHIEVEMENT',
        ach.id,
        {
          id: ach.id,
          title: ach.title,
          description: ach.description,
          achievementType: ach.achievementType,
          numericValue: ach.numericValue,
          prefix: ach.prefix,
          suffix: ach.suffix,
          iconKey: ach.iconKey,
          media: null,
          caseStudyId: ach.caseStudyId,
          caseStudySlug: a.caseStudySlug,
          achievedAt: ach.achievedAt ? ach.achievedAt.toISOString() : null,
          displayOrder: ach.displayOrder,
          publishedAt: pubAt.toISOString(),
        },
        pubAt,
      );
      await tx.achievement.update({
        where: { id: ach.id },
        data: { publishedRevisionId: revId, publishedAt: pubAt },
      });
    }

    // 9. Personal Interests & Learning Items
    const interestsSeed = [
      {
        id: SEED_IDS.interests.chess,
        title: 'Chess',
        description:
          'I enjoy playing chess to unwind and sharpen pattern recognition, long-term planning, and calm decision-making under time pressure.',
        displayOrder: 1,
      },
      {
        id: SEED_IDS.interests.indore,
        title: 'Hometown: Indore',
        description:
          'Born and working in Indore — known for its cleanliness, late-night street food culture, and a steadily growing engineering community.',
        displayOrder: 2,
      },
      {
        id: SEED_IDS.interests.journey,
        title: 'Engineering Journey',
        description:
          'From building freelance and student platforms in college to optimizing healthcare SQL queries, automating ETL jobs, and governing 150+ repositories in production.',
        displayOrder: 3,
      },
    ];

    for (const item of interestsSeed) {
      await tx.personalInterest.upsert({
        where: { id: item.id },
        update: {
          title: item.title,
          description: item.description,
          displayOrder: item.displayOrder,
          isVisible: true,
        },
        create: {
          id: item.id,
          title: item.title,
          description: item.description,
          displayOrder: item.displayOrder,
          isVisible: true,
        },
      });
    }

    const learningSeed = [
      {
        id: SEED_IDS.learning.systemDesign,
        title: 'System Design',
        description: 'Database partitioning, caching strategies, and predictable API latency.',
        status: 'CURRENTLY_LEARNING' as const,
        displayOrder: 1,
      },
      {
        id: SEED_IDS.learning.distributedJobs,
        title: 'Distributed Background Jobs',
        description:
          'Idempotent job execution, dead-letter recovery, and scheduled ETL reliability.',
        status: 'CURRENTLY_LEARNING' as const,
        displayOrder: 2,
      },
      {
        id: SEED_IDS.learning.cloudSecurity,
        title: 'Cloud Security',
        description: 'Automated vulnerability posture monitoring across AWS, Azure, and GitHub.',
        status: 'EXPLORING' as const,
        displayOrder: 3,
      },
    ];

    for (const item of learningSeed) {
      await tx.learningItem.upsert({
        where: { id: item.id },
        update: {
          title: item.title,
          description: item.description,
          status: item.status,
          displayOrder: item.displayOrder,
          isVisible: true,
        },
        create: {
          id: item.id,
          title: item.title,
          description: item.description,
          status: item.status,
          displayOrder: item.displayOrder,
          isVisible: true,
        },
      });
    }

    // 10. Blog Categories, Tags & 5 Draft Blog Posts (0 published initially)
    const blogCategoriesSeed = [
      { name: 'Backend Engineering', slug: 'backend-engineering' },
      { name: 'Architecture', slug: 'architecture' },
      { name: 'DevOps & Governance', slug: 'devops-governance' },
    ];
    const categoryIdBySlug = new Map<string, string>();
    for (const cat of blogCategoriesSeed) {
      const saved = await tx.blogCategory.upsert({
        where: { slug: cat.slug },
        update: { name: cat.name },
        create: cat,
      });
      categoryIdBySlug.set(saved.slug, saved.id);
    }

    const blogTagsSeed = [
      { name: 'Pagination', slug: 'pagination' },
      { name: 'SQL', slug: 'sql' },
      { name: 'RBAC', slug: 'rbac' },
      { name: 'Quartz.NET', slug: 'quartz-net' },
      { name: 'GitHub', slug: 'github' },
      { name: 'PERN', slug: 'pern' },
    ];
    const tagIdBySlug = new Map<string, string>();
    for (const tag of blogTagsSeed) {
      const saved = await tx.tag.upsert({
        where: { slug: tag.slug },
        update: { name: tag.name },
        create: tag,
      });
      tagIdBySlug.set(saved.slug, saved.id);
    }

    for (const postData of DRAFT_BLOG_POSTS_SEED) {
      const post = await tx.blogPost.upsert({
        where: { slug: postData.slug },
        update: {
          title: postData.title,
          excerpt: postData.excerpt,
          contentJson: postData.contentJson as Prisma.InputJsonValue,
          categoryId: categoryIdBySlug.get(postData.categorySlug) ?? null,
          readingTime: postData.readingTime,
          status: 'DRAFT',
          publishedRevisionId: null,
          publishedAt: null,
        },
        create: {
          slug: postData.slug,
          title: postData.title,
          excerpt: postData.excerpt,
          contentJson: postData.contentJson as Prisma.InputJsonValue,
          categoryId: categoryIdBySlug.get(postData.categorySlug) ?? null,
          readingTime: postData.readingTime,
          status: 'DRAFT',
          version: 1,
        },
      });

      for (const tagSlug of postData.tagSlugs) {
        const tagId = tagIdBySlug.get(tagSlug);
        if (tagId) {
          await tx.blogPostTag.upsert({
            where: { blogPostId_tagId: { blogPostId: post.id, tagId } },
            update: {},
            create: { blogPostId: post.id, tagId },
          });
        }
      }
    }

    // 11. Portfolio Sections (all 13)
    for (const sec of PORTFOLIO_SECTIONS_SEED) {
      await tx.portfolioSection.upsert({
        where: { sectionKey: sec.sectionKey },
        update: {},
        create: {
          sectionKey: sec.sectionKey,
          heading: sec.heading,
          description: sec.description,
          displayOrder: sec.displayOrder,
          isVisible: sec.isVisible,
          showInNavigation: sec.showInNavigation,
        },
      });
    }

    // 12. Site Settings
    const settingsSeed: Array<{ key: string; valueJson: Prisma.InputJsonValue }> = [
      {
        key: 'appearance',
        valueJson: {
          defaultTheme: 'system',
          showIndoreLocalTime: true,
          showAvailabilityBadge: true,
          accentPreset: 'forest',
        },
      },
      {
        key: 'analytics',
        valueJson: {
          enabled: true,
          sessionTimeoutMinutes: 30,
          anonymizeVisitors: true,
        },
      },
      {
        key: 'retention',
        valueJson: {
          analyticsEventRetentionDays: 90,
          analyticsSessionRetentionDays: 180,
          analyticsVisitorRetentionDays: 180,
          contactRetentionDays: 365,
          auditLogRetentionDays: 365,
        },
      },
      {
        key: 'seo',
        valueJson: {
          siteTitle: 'Gagan Pandey — Junior Software Engineer',
          siteDescription:
            'Portfolio and engineering case studies of Gagan Pandey — backend systems, SQL optimization, cloud integrations, and workflow automation.',
          siteUrl: 'https://gaganpandey.me',
          defaultOgImageUrl: null,
          twitterHandle: null,
        },
      },
      {
        key: 'leetcode_stats',
        valueJson: {
          profileUrl: 'https://leetcode.com/u/prathampandey_1005/',
          username: 'prathampandey_1005',
          problemsSolved: 200,
          badges: ['50-day badge', '100-day badge'],
          updatedAt: now.toISOString(),
        },
      },
    ];

    for (const setting of settingsSeed) {
      await tx.siteSetting.upsert({
        where: { key: setting.key },
        update: {},
        create: {
          key: setting.key,
          valueJson: setting.valueJson,
        },
      });
    }

    await tx.siteSetting.upsert({
      where: { key: seedMarkerKey },
      update: {},
      create: { key: seedMarkerKey, valueJson: true },
    });
  });

  console.log('Seed completed successfully (no admin user created; run pnpm admin:create).');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
