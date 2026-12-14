import type { Prisma, PublishableEntityType } from '@prisma/client';
import { Router } from 'express';
import {
  blogPostInputSchema,
  caseStudyInputSchema,
  contributionInputSchema,
  experienceInputSchema,
  profileUpdateSchema,
  projectInputSchema,
  reorderSchema,
  sectionUpdateSchema,
  slugSchema,
  socialLinkSchema,
} from '@gp/shared';
import { z } from 'zod';
import { ConflictError, NotFoundError } from '../../errors/AppError.js';
import { recordAuditLog } from '../../lib/audit.js';
import { buildPaginationMeta, getPagination } from '../../lib/pagination.js';
import { prisma } from '../../lib/prisma.js';
import {
  archiveEntity,
  listEntityRevisions,
  publishEntity,
  restoreEntityRevision,
  unpublishEntity,
} from '../../lib/publish.js';
import { estimateReadingTimeMinutes, sanitizeRichText } from '../../lib/sanitize.js';
import { requireAdmin, verifyCsrf } from '../../middleware/auth.js';
import { asyncHandler, validateBody } from '../../middleware/validate.js';

export const contentAdminRouter = Router();
contentAdminRouter.use(requireAdmin);
contentAdminRouter.use(verifyCsrf);

function assertVersion(expectedVersion: number | undefined, actualVersion: number) {
  if (expectedVersion !== undefined && expectedVersion !== actualVersion) {
    throw new ConflictError(
      'This item was modified in another session. Reload before saving.',
      'VERSION_CONFLICT',
    );
  }
}

function attachPublishRoutes(
  router: Router,
  basePath: string,
  entityType: PublishableEntityType,
  fetchPreview: (id: string) => Promise<unknown>,
) {
  router.post(
    `${basePath}/:id/publish`,
    asyncHandler(async (req, res) => {
      const result = await publishEntity(
        entityType,
        String(req.params.id),
        req.adminUser!.sub,
        req.requestId,
      );
      res.json({ success: true, data: result, message: 'Published successfully' });
    }),
  );

  router.post(
    `${basePath}/:id/unpublish`,
    asyncHandler(async (req, res) => {
      const data = await unpublishEntity(
        entityType,
        String(req.params.id),
        req.adminUser!.sub,
        req.requestId,
      );
      res.json({ success: true, data, message: 'Moved to draft' });
    }),
  );

  router.post(
    `${basePath}/:id/archive`,
    asyncHandler(async (req, res) => {
      const data = await archiveEntity(
        entityType,
        String(req.params.id),
        req.adminUser!.sub,
        req.requestId,
      );
      res.json({ success: true, data, message: 'Archived' });
    }),
  );

  router.get(
    `${basePath}/:id/preview`,
    asyncHandler(async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      const data = await fetchPreview(String(req.params.id));
      if (!data) throw new NotFoundError('Resource not found');
      res.json({ success: true, data });
    }),
  );

  router.get(
    `${basePath}/:id/revisions`,
    asyncHandler(async (req, res) => {
      const revisions = await listEntityRevisions(entityType, String(req.params.id));
      res.json({ success: true, data: revisions });
    }),
  );

  router.post(
    `${basePath}/:id/revisions/:revisionId/restore`,
    asyncHandler(async (req, res) => {
      const revision = await restoreEntityRevision(
        entityType,
        String(req.params.id),
        String(req.params.revisionId),
        req.adminUser!.sub,
        req.requestId,
      );
      res.json({ success: true, data: revision, message: 'Revision restored' });
    }),
  );
}

// ---------- Profile & Social Links ----------
contentAdminRouter.get(
  '/profile',
  asyncHandler(async (_req, res) => {
    const profile = await prisma.profile.findFirst({
      include: {
        profileMedia: true,
        socialLinks: { orderBy: { displayOrder: 'asc' } },
      },
    });
    res.json({ success: true, data: profile });
  }),
);

contentAdminRouter.patch(
  '/profile',
  validateBody(profileUpdateSchema),
  asyncHandler(async (req, res) => {
    const existing = await prisma.profile.findFirst();
    const profile = existing
      ? await prisma.profile.update({
          where: { id: existing.id },
          data: req.body,
          include: { profileMedia: true, socialLinks: { orderBy: { displayOrder: 'asc' } } },
        })
      : await prisma.profile.create({
          data: req.body,
          include: { profileMedia: true, socialLinks: { orderBy: { displayOrder: 'asc' } } },
        });
    await recordAuditLog({
      userId: req.adminUser!.sub,
      action: 'UPDATE_PROFILE',
      entityType: 'PROFILE',
      entityId: profile.id,
      description: 'Updated portfolio profile',
      requestId: req.requestId,
    });
    res.json({ success: true, data: profile, message: 'Profile saved' });
  }),
);

contentAdminRouter.post(
  '/social-links',
  validateBody(socialLinkSchema),
  asyncHandler(async (req, res) => {
    const profile = await prisma.profile.findFirst();
    if (!profile) throw new NotFoundError('Profile not found');
    const link = await prisma.socialLink.create({
      data: { ...req.body, profileId: profile.id },
    });
    res.status(201).json({ success: true, data: link });
  }),
);

contentAdminRouter.patch(
  '/social-links/:id',
  validateBody(socialLinkSchema.partial()),
  asyncHandler(async (req, res) => {
    const link = await prisma.socialLink.update({
      where: { id: String(req.params.id) },
      data: req.body,
    });
    res.json({ success: true, data: link });
  }),
);

contentAdminRouter.delete(
  '/social-links/:id',
  asyncHandler(async (req, res) => {
    await prisma.socialLink.delete({ where: { id: String(req.params.id) } });
    res.json({ success: true, data: null });
  }),
);

attachPublishRoutes(contentAdminRouter, '/profile', 'PROFILE', (id) =>
  prisma.profile.findUnique({
    where: { id },
    include: {
      profileMedia: true,
      socialLinks: { orderBy: { displayOrder: 'asc' } },
    },
  }),
);

// ---------- Sections & Site Settings ----------
contentAdminRouter.get(
  '/sections',
  asyncHandler(async (_req, res) => {
    const sections = await prisma.portfolioSection.findMany({
      orderBy: { displayOrder: 'asc' },
    });
    res.json({ success: true, data: sections });
  }),
);

contentAdminRouter.patch(
  '/sections/reorder',
  validateBody(reorderSchema),
  asyncHandler(async (req, res) => {
    const { items } = req.body as { items: Array<{ id: string; displayOrder: number }> };
    await prisma.$transaction(
      items.map((item) =>
        prisma.portfolioSection.update({
          where: { id: item.id },
          data: { displayOrder: item.displayOrder },
        }),
      ),
    );
    await recordAuditLog({
      userId: req.adminUser!.sub,
      action: 'REORDER_SECTIONS',
      entityType: 'SECTION',
      description: 'Reordered homepage sections',
      requestId: req.requestId,
    });
    const sections = await prisma.portfolioSection.findMany({ orderBy: { displayOrder: 'asc' } });
    res.json({ success: true, data: sections, message: 'Section order updated' });
  }),
);

contentAdminRouter.patch(
  '/sections/:id',
  validateBody(sectionUpdateSchema),
  asyncHandler(async (req, res) => {
    const section = await prisma.portfolioSection.update({
      where: { id: String(req.params.id) },
      data: req.body,
    });
    await recordAuditLog({
      userId: req.adminUser!.sub,
      action: 'UPDATE_SECTION',
      entityType: 'SECTION',
      entityId: section.id,
      description: `Updated section ${section.sectionKey}`,
      requestId: req.requestId,
    });
    res.json({ success: true, data: section });
  }),
);

contentAdminRouter.get(
  '/settings',
  asyncHandler(async (_req, res) => {
    const rows = await prisma.siteSetting.findMany({ orderBy: { key: 'asc' } });
    res.json({ success: true, data: rows });
  }),
);

contentAdminRouter.put(
  '/settings/:key',
  validateBody(z.object({ valueJson: z.unknown() })),
  asyncHandler(async (req, res) => {
    const key = String(req.params.key).replace(/[^a-zA-Z0-9_-]/g, '');
    const setting = await prisma.siteSetting.upsert({
      where: { key },
      create: { key, valueJson: req.body.valueJson as Prisma.InputJsonValue },
      update: { valueJson: req.body.valueJson as Prisma.InputJsonValue },
    });
    await recordAuditLog({
      userId: req.adminUser!.sub,
      action: 'UPDATE_SETTING',
      entityType: 'SITE_SETTING',
      entityId: setting.id,
      description: `Updated setting ${key}`,
      requestId: req.requestId,
    });
    res.json({ success: true, data: setting });
  }),
);

// ---------- Projects ----------
const projectInclude = {
  coverMedia: true,
  images: { orderBy: { displayOrder: 'asc' as const }, include: { media: true } },
  features: { orderBy: { displayOrder: 'asc' as const } },
  skills: { include: { skill: true } },
};

contentAdminRouter.get(
  '/projects',
  asyncHandler(async (req, res) => {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : undefined;
    const projects = await prisma.project.findMany({
      where: {
        ...(status ? { status: status as never } : {}),
        ...(search ? { title: { contains: search, mode: 'insensitive' } } : {}),
      },
      orderBy: { displayOrder: 'asc' },
      include: projectInclude,
    });
    res.json({ success: true, data: projects });
  }),
);

contentAdminRouter.get(
  '/projects/:id',
  asyncHandler(async (req, res) => {
    const project = await prisma.project.findUnique({
      where: { id: String(req.params.id) },
      include: projectInclude,
    });
    if (!project) throw new NotFoundError('Project not found');
    res.json({ success: true, data: project });
  }),
);

contentAdminRouter.post(
  '/projects',
  validateBody(projectInputSchema),
  asyncHandler(async (req, res) => {
    const { skillIds, features, imageIds, expectedVersion: _v, ...fields } = req.body;
    const created = await prisma.$transaction(async (tx) => {
      const p = await tx.project.create({
        data: {
          ...fields,
          status: 'DRAFT',
          skills: skillIds?.length
            ? { create: skillIds.map((skillId: string) => ({ skillId })) }
            : undefined,
          features: features?.length
            ? {
                create: features.map((f: { title: string; description: string }, idx: number) => ({
                  title: f.title,
                  description: f.description,
                  displayOrder: idx,
                })),
              }
            : undefined,
          images: imageIds?.length
            ? {
                create: imageIds.map((img: { mediaId: string; caption?: string }, idx: number) => ({
                  mediaId: img.mediaId,
                  caption: img.caption ?? null,
                  displayOrder: idx,
                })),
              }
            : undefined,
        },
        include: projectInclude,
      });
      await recordAuditLog(
        {
          userId: req.adminUser!.sub,
          action: 'CREATE',
          entityType: 'PROJECT',
          entityId: p.id,
          description: `Created project draft "${p.title}"`,
          requestId: req.requestId,
        },
        tx,
      );
      return p;
    });
    res.status(201).json({ success: true, data: created });
  }),
);

contentAdminRouter.patch(
  '/projects/reorder',
  validateBody(reorderSchema),
  asyncHandler(async (req, res) => {
    const { items } = req.body as { items: Array<{ id: string; displayOrder: number }> };
    await prisma.$transaction(
      items.map((item) =>
        prisma.project.update({
          where: { id: item.id },
          data: { displayOrder: item.displayOrder },
        }),
      ),
    );
    res.json({ success: true, data: null });
  }),
);

contentAdminRouter.patch(
  '/projects/:id',
  validateBody(projectInputSchema.partial()),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const { skillIds, features, imageIds, expectedVersion, ...fields } = req.body;
    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.project.findUnique({ where: { id } });
      if (!existing) throw new NotFoundError('Project not found');
      assertVersion(expectedVersion, existing.version);

      if (skillIds !== undefined) {
        await tx.projectSkill.deleteMany({ where: { projectId: id } });
      }
      if (features !== undefined) {
        await tx.projectFeature.deleteMany({ where: { projectId: id } });
      }
      if (imageIds !== undefined) {
        await tx.projectImage.deleteMany({ where: { projectId: id } });
      }

      const p = await tx.project.update({
        where: { id },
        data: {
          ...fields,
          version: { increment: 1 },
          ...(skillIds
            ? { skills: { create: skillIds.map((skillId: string) => ({ skillId })) } }
            : {}),
          ...(features
            ? {
                features: {
                  create: features.map(
                    (f: { title: string; description: string }, idx: number) => ({
                      title: f.title,
                      description: f.description,
                      displayOrder: idx,
                    }),
                  ),
                },
              }
            : {}),
          ...(imageIds
            ? {
                images: {
                  create: imageIds.map(
                    (img: { mediaId: string; caption?: string }, idx: number) => ({
                      mediaId: img.mediaId,
                      caption: img.caption ?? null,
                      displayOrder: idx,
                    }),
                  ),
                },
              }
            : {}),
        },
        include: projectInclude,
      });

      await recordAuditLog(
        {
          userId: req.adminUser!.sub,
          action: 'UPDATE',
          entityType: 'PROJECT',
          entityId: id,
          description: `Updated project draft "${p.title}"`,
          requestId: req.requestId,
        },
        tx,
      );
      return p;
    });
    res.json({ success: true, data: updated });
  }),
);

contentAdminRouter.delete(
  '/projects/:id',
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    await prisma.project.delete({ where: { id } });
    await recordAuditLog({
      userId: req.adminUser!.sub,
      action: 'DELETE',
      entityType: 'PROJECT',
      entityId: id,
      description: 'Deleted project',
      requestId: req.requestId,
    });
    res.json({ success: true, data: null });
  }),
);

attachPublishRoutes(contentAdminRouter, '/projects', 'PROJECT', (id) =>
  prisma.project.findUnique({ where: { id }, include: projectInclude }),
);

// ---------- Case Studies ----------
const caseStudyInclude = {
  coverMedia: true,
  metrics: { orderBy: { displayOrder: 'asc' as const } },
  skills: { include: { skill: true } },
};

contentAdminRouter.get(
  '/case-studies',
  asyncHandler(async (_req, res) => {
    const list = await prisma.caseStudy.findMany({
      orderBy: { displayOrder: 'asc' },
      include: caseStudyInclude,
    });
    res.json({ success: true, data: list });
  }),
);

contentAdminRouter.post(
  '/case-studies',
  validateBody(caseStudyInputSchema),
  asyncHandler(async (req, res) => {
    const { skillIds, metrics, expectedVersion: _v, ...fields } = req.body;
    const created = await prisma.caseStudy.create({
      data: {
        ...fields,
        status: 'DRAFT',
        skills: skillIds?.length
          ? { create: skillIds.map((skillId: string) => ({ skillId })) }
          : undefined,
        metrics: metrics?.length
          ? {
              create: metrics.map((m: Record<string, string>, idx: number) => ({
                label: m.label,
                beforeValue: m.beforeValue,
                afterValue: m.afterValue,
                unit: m.unit ?? null,
                description: m.description ?? null,
                displayOrder: idx,
              })),
            }
          : undefined,
      },
      include: caseStudyInclude,
    });
    await recordAuditLog({
      userId: req.adminUser!.sub,
      action: 'CREATE',
      entityType: 'CASE_STUDY',
      entityId: created.id,
      description: `Created case study "${created.title}"`,
      requestId: req.requestId,
    });
    res.status(201).json({ success: true, data: created });
  }),
);

contentAdminRouter.patch(
  '/case-studies/:id',
  validateBody(caseStudyInputSchema.partial()),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const { skillIds, metrics, expectedVersion, ...fields } = req.body;
    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.caseStudy.findUnique({ where: { id } });
      if (!existing) throw new NotFoundError('Case study not found');
      assertVersion(expectedVersion, existing.version);
      if (skillIds !== undefined)
        await tx.caseStudySkill.deleteMany({ where: { caseStudyId: id } });
      if (metrics !== undefined)
        await tx.caseStudyMetric.deleteMany({ where: { caseStudyId: id } });

      return tx.caseStudy.update({
        where: { id },
        data: {
          ...fields,
          version: { increment: 1 },
          ...(skillIds
            ? { skills: { create: skillIds.map((skillId: string) => ({ skillId })) } }
            : {}),
          ...(metrics
            ? {
                metrics: {
                  create: metrics.map((m: Record<string, string>, idx: number) => ({
                    label: m.label,
                    beforeValue: m.beforeValue,
                    afterValue: m.afterValue,
                    unit: m.unit ?? null,
                    description: m.description ?? null,
                    displayOrder: idx,
                  })),
                },
              }
            : {}),
        },
        include: caseStudyInclude,
      });
    });
    res.json({ success: true, data: updated });
  }),
);

contentAdminRouter.delete(
  '/case-studies/:id',
  asyncHandler(async (req, res) => {
    await prisma.caseStudy.delete({ where: { id: String(req.params.id) } });
    res.json({ success: true, data: null });
  }),
);

attachPublishRoutes(contentAdminRouter, '/case-studies', 'CASE_STUDY', (id) =>
  prisma.caseStudy.findUnique({ where: { id }, include: caseStudyInclude }),
);

// ---------- Experience & Contributions ----------
const expInclude = {
  companyLogo: true,
  achievements: { orderBy: { displayOrder: 'asc' as const } },
  contributions: {
    orderBy: { displayOrder: 'asc' as const },
    include: { skills: { include: { skill: true } } },
  },
  skills: { include: { skill: true } },
};

contentAdminRouter.get(
  '/experience',
  asyncHandler(async (_req, res) => {
    const list = await prisma.experience.findMany({
      orderBy: { displayOrder: 'asc' },
      include: expInclude,
    });
    res.json({ success: true, data: list });
  }),
);

contentAdminRouter.post(
  '/experience',
  validateBody(experienceInputSchema),
  asyncHandler(async (req, res) => {
    const { skillIds, achievements, expectedVersion: _v, ...fields } = req.body;
    const created = await prisma.experience.create({
      data: {
        ...fields,
        status: 'DRAFT',
        skills: skillIds?.length
          ? { create: skillIds.map((skillId: string) => ({ skillId })) }
          : undefined,
        achievements: achievements?.length
          ? {
              create: achievements.map(
                (a: { title: string; description?: string }, idx: number) => ({
                  title: a.title,
                  description: a.description ?? null,
                  displayOrder: idx,
                }),
              ),
            }
          : undefined,
      },
      include: expInclude,
    });
    res.status(201).json({ success: true, data: created });
  }),
);

contentAdminRouter.patch(
  '/experience/:id',
  validateBody(experienceInputSchema.partial()),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const { skillIds, achievements, expectedVersion, ...fields } = req.body;
    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.experience.findUnique({ where: { id } });
      if (!existing) throw new NotFoundError('Experience not found');
      assertVersion(expectedVersion, existing.version);
      if (skillIds !== undefined)
        await tx.experienceSkill.deleteMany({ where: { experienceId: id } });
      if (achievements !== undefined) {
        await tx.experienceAchievement.deleteMany({ where: { experienceId: id } });
      }
      return tx.experience.update({
        where: { id },
        data: {
          ...fields,
          version: { increment: 1 },
          ...(skillIds
            ? { skills: { create: skillIds.map((skillId: string) => ({ skillId })) } }
            : {}),
          ...(achievements
            ? {
                achievements: {
                  create: achievements.map(
                    (a: { title: string; description?: string }, idx: number) => ({
                      title: a.title,
                      description: a.description ?? null,
                      displayOrder: idx,
                    }),
                  ),
                },
              }
            : {}),
        },
        include: expInclude,
      });
    });
    res.json({ success: true, data: updated });
  }),
);

contentAdminRouter.delete(
  '/experience/:id',
  asyncHandler(async (req, res) => {
    await prisma.experience.delete({ where: { id: String(req.params.id) } });
    res.json({ success: true, data: null });
  }),
);

attachPublishRoutes(contentAdminRouter, '/experience', 'EXPERIENCE', (id) =>
  prisma.experience.findUnique({ where: { id }, include: expInclude }),
);

contentAdminRouter.get(
  '/contributions',
  asyncHandler(async (_req, res) => {
    const list = await prisma.professionalContribution.findMany({
      orderBy: { displayOrder: 'asc' },
      include: {
        experience: { select: { companyName: true, designation: true } },
        skills: { include: { skill: true } },
      },
    });
    res.json({ success: true, data: list });
  }),
);

contentAdminRouter.post(
  '/contributions',
  validateBody(contributionInputSchema),
  asyncHandler(async (req, res) => {
    const { skillIds, ...fields } = req.body;
    const created = await prisma.professionalContribution.create({
      data: {
        ...fields,
        skills: skillIds?.length
          ? { create: skillIds.map((skillId: string) => ({ skillId })) }
          : undefined,
      },
      include: { skills: { include: { skill: true } } },
    });
    res.status(201).json({ success: true, data: created });
  }),
);

contentAdminRouter.patch(
  '/contributions/:id',
  validateBody(contributionInputSchema.partial()),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const { skillIds, ...fields } = req.body;
    const updated = await prisma.$transaction(async (tx) => {
      if (skillIds !== undefined) {
        await tx.contributionSkill.deleteMany({ where: { contributionId: id } });
      }
      return tx.professionalContribution.update({
        where: { id },
        data: {
          ...fields,
          ...(skillIds
            ? { skills: { create: skillIds.map((skillId: string) => ({ skillId })) } }
            : {}),
        },
        include: { skills: { include: { skill: true } } },
      });
    });
    res.json({ success: true, data: updated });
  }),
);

contentAdminRouter.delete(
  '/contributions/:id',
  asyncHandler(async (req, res) => {
    await prisma.professionalContribution.delete({ where: { id: String(req.params.id) } });
    res.json({ success: true, data: null });
  }),
);

// ---------- Skills & Categories ----------
const skillCategorySchema = z.object({
  name: z.string().trim().min(1).max(100),
  slug: slugSchema,
  description: z.string().trim().max(300).nullable().optional(),
  displayOrder: z.number().int().min(0).default(0),
  isVisible: z.boolean().default(true),
});

const skillInputSchema = z.object({
  categoryId: z.string().uuid(),
  name: z.string().trim().min(1).max(100),
  slug: slugSchema,
  description: z.string().trim().max(300).nullable().optional(),
  iconKey: z.string().trim().max(60).nullable().optional(),
  displayOrder: z.number().int().min(0).default(0),
  isVisible: z.boolean().default(true),
});
const skillBulkSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('visibility'),
    skillIds: z.array(z.string().uuid()).min(1),
    isVisible: z.boolean(),
  }),
  z.object({
    action: z.literal('move'),
    skillIds: z.array(z.string().uuid()).min(1),
    categoryId: z.string().uuid(),
  }),
  z.object({ action: z.literal('delete'), skillIds: z.array(z.string().uuid()).min(1) }),
]);
const skillOrderSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().uuid(),
        categoryId: z.string().uuid(),
        displayOrder: z.number().int().min(0),
      }),
    )
    .min(1),
});
const categoryOrderSchema = z.object({
  items: z.array(z.object({ id: z.string().uuid(), displayOrder: z.number().int().min(0) })).min(1),
});
const categoryDeleteSchema = z
  .object({ targetCategoryId: z.string().uuid().optional() })
  .default({});

contentAdminRouter.get(
  '/skill-categories',
  asyncHandler(async (_req, res) => {
    const list = await prisma.skillCategory.findMany({
      orderBy: { displayOrder: 'asc' },
      include: { skills: { orderBy: { displayOrder: 'asc' } } },
    });
    res.json({ success: true, data: list });
  }),
);

contentAdminRouter.post(
  '/skill-categories',
  validateBody(skillCategorySchema),
  asyncHandler(async (req, res) => {
    const item = await prisma.$transaction(async (tx) => {
      const category = await tx.skillCategory.create({ data: req.body });
      await recordAuditLog(
        {
          userId: req.adminUser!.sub,
          action: 'CREATE',
          entityType: 'SKILL_CATEGORY',
          entityId: category.id,
          description: `Created skill category ${category.name}`,
          requestId: req.requestId,
        },
        tx,
      );
      return category;
    });
    res.status(201).json({ success: true, data: item });
  }),
);

contentAdminRouter.patch(
  '/skill-categories/reorder',
  validateBody(categoryOrderSchema),
  asyncHandler(async (req, res) => {
    await prisma.$transaction(async (tx) => {
      await Promise.all(
        req.body.items.map((item: { id: string; displayOrder: number }) =>
          tx.skillCategory.update({
            where: { id: item.id },
            data: { displayOrder: item.displayOrder },
          }),
        ),
      );
      await recordAuditLog(
        {
          userId: req.adminUser!.sub,
          action: 'REORDER',
          entityType: 'SKILL_CATEGORY',
          description: `Reordered ${req.body.items.length} skill categories`,
          changes: { items: req.body.items },
          requestId: req.requestId,
        },
        tx,
      );
    });
    res.json({ success: true, data: null });
  }),
);

contentAdminRouter.patch(
  '/skill-categories/:id',
  validateBody(skillCategorySchema.partial()),
  asyncHandler(async (req, res) => {
    const item = await prisma.$transaction(async (tx) => {
      const category = await tx.skillCategory.update({
        where: { id: String(req.params.id) },
        data: req.body,
      });
      await recordAuditLog(
        {
          userId: req.adminUser!.sub,
          action: 'UPDATE',
          entityType: 'SKILL_CATEGORY',
          entityId: category.id,
          description: `Updated skill category ${category.name}`,
          requestId: req.requestId,
        },
        tx,
      );
      return category;
    });
    res.json({ success: true, data: item });
  }),
);

contentAdminRouter.delete(
  '/skill-categories/:id',
  validateBody(categoryDeleteSchema),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    await prisma.$transaction(async (tx) => {
      const category = await tx.skillCategory.findUniqueOrThrow({
        where: { id },
        include: { skills: { orderBy: { displayOrder: 'asc' } } },
      });
      const targetCategoryId = req.body.targetCategoryId as string | undefined;
      if (category.skills.length && (!targetCategoryId || targetCategoryId === id)) {
        throw new ConflictError(
          'Move the category skills to another category before deleting it.',
          'CATEGORY_NOT_EMPTY',
        );
      }
      if (targetCategoryId) {
        const target = await tx.skillCategory.findUniqueOrThrow({
          where: { id: targetCategoryId },
          include: { skills: { orderBy: { displayOrder: 'asc' } } },
        });
        const nextOrder = target.skills.length
          ? Math.max(...target.skills.map((skill) => skill.displayOrder)) + 1
          : 0;
        for (const [index, skill] of category.skills.entries()) {
          await tx.skill.update({
            where: { id: skill.id },
            data: { categoryId: targetCategoryId, displayOrder: nextOrder + index },
          });
        }
      }
      await tx.skillCategory.delete({ where: { id } });
      await recordAuditLog(
        {
          userId: req.adminUser!.sub,
          action: 'DELETE',
          entityType: 'SKILL_CATEGORY',
          entityId: id,
          description: `Deleted skill category ${category.name}`,
          changes: targetCategoryId ? { movedSkillsToCategoryId: targetCategoryId } : undefined,
          requestId: req.requestId,
        },
        tx,
      );
    });
    res.json({ success: true, data: null });
  }),
);

contentAdminRouter.get(
  '/skills',
  asyncHandler(async (_req, res) => {
    const list = await prisma.skill.findMany({
      orderBy: { displayOrder: 'asc' },
      include: { category: true },
    });
    res.json({ success: true, data: list });
  }),
);

contentAdminRouter.post(
  '/skills',
  validateBody(skillInputSchema),
  asyncHandler(async (req, res) => {
    const item = await prisma.$transaction(async (tx) => {
      const skill = await tx.skill.create({ data: req.body });
      await recordAuditLog(
        {
          userId: req.adminUser!.sub,
          action: 'CREATE',
          entityType: 'SKILL',
          entityId: skill.id,
          description: `Created skill ${skill.name}`,
          requestId: req.requestId,
        },
        tx,
      );
      return skill;
    });
    res.status(201).json({ success: true, data: item });
  }),
);

contentAdminRouter.patch(
  '/skills/reorder',
  validateBody(skillOrderSchema),
  asyncHandler(async (req, res) => {
    await prisma.$transaction(async (tx) => {
      await Promise.all(
        req.body.items.map((item: { id: string; categoryId: string; displayOrder: number }) =>
          tx.skill.update({
            where: { id: item.id },
            data: { categoryId: item.categoryId, displayOrder: item.displayOrder },
          }),
        ),
      );
      await recordAuditLog(
        {
          userId: req.adminUser!.sub,
          action: 'REORDER',
          entityType: 'SKILL',
          description: `Reordered ${req.body.items.length} skills`,
          changes: { items: req.body.items },
          requestId: req.requestId,
        },
        tx,
      );
    });
    res.json({ success: true, data: null });
  }),
);

contentAdminRouter.patch(
  '/skills/bulk',
  validateBody(skillBulkSchema),
  asyncHandler(async (req, res) => {
    const { action, skillIds } = req.body as z.infer<typeof skillBulkSchema>;
    await prisma.$transaction(async (tx) => {
      if (action === 'delete') {
        const [projects, experiences, contributions, caseStudies] = await Promise.all([
          tx.projectSkill.count({ where: { skillId: { in: skillIds } } }),
          tx.experienceSkill.count({ where: { skillId: { in: skillIds } } }),
          tx.contributionSkill.count({ where: { skillId: { in: skillIds } } }),
          tx.caseStudySkill.count({ where: { skillId: { in: skillIds } } }),
        ]);
        if (projects + experiences + contributions + caseStudies) {
          throw new ConflictError(
            'One or more selected skills are linked to portfolio content.',
            'SKILL_IN_USE',
          );
        }
        await tx.skill.deleteMany({ where: { id: { in: skillIds } } });
        await recordAuditLog(
          {
            userId: req.adminUser!.sub,
            action: 'BULK_DELETE',
            entityType: 'SKILL',
            description: `Deleted ${skillIds.length} skills`,
            changes: { skillIds },
            requestId: req.requestId,
          },
          tx,
        );
        return;
      }
      const data =
        action === 'visibility'
          ? { isVisible: req.body.isVisible as boolean }
          : { categoryId: req.body.categoryId as string };
      if (action === 'move') {
        const target = await tx.skillCategory.findUniqueOrThrow({
          where: { id: req.body.categoryId as string },
          include: { skills: { orderBy: { displayOrder: 'asc' } } },
        });
        const selectedSkills = await tx.skill.findMany({
          where: { id: { in: skillIds } },
          orderBy: { displayOrder: 'asc' },
        });
        const nextOrder = target.skills.length
          ? Math.max(...target.skills.map((skill) => skill.displayOrder)) + 1
          : 0;
        await Promise.all(
          selectedSkills.map((skill, index) =>
            tx.skill.update({
              where: { id: skill.id },
              data: { categoryId: target.id, displayOrder: nextOrder + index },
            }),
          ),
        );
      } else {
        await tx.skill.updateMany({ where: { id: { in: skillIds } }, data });
      }
      await recordAuditLog(
        {
          userId: req.adminUser!.sub,
          action: 'BULK_UPDATE',
          entityType: 'SKILL',
          description: `${action === 'move' ? 'Moved' : 'Changed visibility for'} ${skillIds.length} skills`,
          changes: { skillIds, ...data },
          requestId: req.requestId,
        },
        tx,
      );
    });
    res.json({ success: true, data: null });
  }),
);

contentAdminRouter.patch(
  '/skills/:id',
  validateBody(skillInputSchema.partial()),
  asyncHandler(async (req, res) => {
    const item = await prisma.$transaction(async (tx) => {
      const skill = await tx.skill.update({ where: { id: String(req.params.id) }, data: req.body });
      await recordAuditLog(
        {
          userId: req.adminUser!.sub,
          action: 'UPDATE',
          entityType: 'SKILL',
          entityId: skill.id,
          description: `Updated skill ${skill.name}`,
          requestId: req.requestId,
        },
        tx,
      );
      return skill;
    });
    res.json({ success: true, data: item });
  }),
);

contentAdminRouter.delete(
  '/skills/:id',
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    await prisma.$transaction(async (tx) => {
      const skill = await tx.skill.findUniqueOrThrow({ where: { id } });
      const [projects, experiences, contributions, caseStudies] = await Promise.all([
        tx.projectSkill.count({ where: { skillId: id } }),
        tx.experienceSkill.count({ where: { skillId: id } }),
        tx.contributionSkill.count({ where: { skillId: id } }),
        tx.caseStudySkill.count({ where: { skillId: id } }),
      ]);
      if (projects + experiences + contributions + caseStudies) {
        throw new ConflictError(
          'This skill is linked to portfolio content. Remove those links before deleting it.',
          'SKILL_IN_USE',
        );
      }
      await tx.skill.delete({ where: { id } });
      await recordAuditLog(
        {
          userId: req.adminUser!.sub,
          action: 'DELETE',
          entityType: 'SKILL',
          entityId: id,
          description: `Deleted skill ${skill.name}`,
          requestId: req.requestId,
        },
        tx,
      );
    });
    res.json({ success: true, data: null });
  }),
);

// ---------- Education, Certifications, Achievements ----------
const educationSchema = z.object({
  institution: z.string().trim().min(2).max(180),
  institutionLogoId: z.string().uuid().nullable().optional(),
  degree: z.string().trim().min(2).max(120),
  specialization: z.string().trim().min(2).max(120),
  university: z.string().trim().min(2).max(120),
  location: z.string().trim().min(2).max(120),
  startDate: z.coerce.date(),
  endDate: z.coerce.date().nullable().optional(),
  grade: z.string().trim().max(40).nullable().optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  displayOrder: z.number().int().min(0).default(0),
});

contentAdminRouter.get(
  '/education',
  asyncHandler(async (_req, res) => {
    const data = await prisma.education.findMany({
      orderBy: { displayOrder: 'asc' },
      include: { institutionLogo: true },
    });
    res.json({ success: true, data });
  }),
);
contentAdminRouter.post(
  '/education',
  validateBody(educationSchema),
  asyncHandler(async (req, res) => {
    const data = await prisma.education.create({ data: { ...req.body, status: 'DRAFT' } });
    res.status(201).json({ success: true, data });
  }),
);
contentAdminRouter.patch(
  '/education/:id',
  validateBody(educationSchema.partial()),
  asyncHandler(async (req, res) => {
    const data = await prisma.education.update({
      where: { id: String(req.params.id) },
      data: { ...req.body, version: { increment: 1 } },
    });
    res.json({ success: true, data });
  }),
);
contentAdminRouter.delete(
  '/education/:id',
  asyncHandler(async (req, res) => {
    await prisma.education.delete({ where: { id: String(req.params.id) } });
    res.json({ success: true, data: null });
  }),
);
attachPublishRoutes(contentAdminRouter, '/education', 'EDUCATION', (id) =>
  prisma.education.findUnique({ where: { id }, include: { institutionLogo: true } }),
);

const certSchema = z.object({
  title: z.string().trim().min(2).max(180),
  issuer: z.string().trim().min(2).max(140),
  issuerLogoId: z.string().uuid().nullable().optional(),
  issueDate: z.coerce.date(),
  expirationDate: z.coerce.date().nullable().optional(),
  credentialId: z.string().trim().max(120).nullable().optional(),
  verificationUrl: z.string().trim().max(2048).nullable().optional(),
  certificateMediaId: z.string().uuid().nullable().optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  displayOrder: z.number().int().min(0).default(0),
});

contentAdminRouter.get(
  '/certifications',
  asyncHandler(async (_req, res) => {
    const data = await prisma.certification.findMany({
      orderBy: { displayOrder: 'asc' },
      include: { issuerLogo: true, certificateMedia: true },
    });
    res.json({ success: true, data });
  }),
);
contentAdminRouter.post(
  '/certifications',
  validateBody(certSchema),
  asyncHandler(async (req, res) => {
    const data = await prisma.certification.create({ data: { ...req.body, status: 'DRAFT' } });
    res.status(201).json({ success: true, data });
  }),
);
contentAdminRouter.patch(
  '/certifications/:id',
  validateBody(certSchema.partial()),
  asyncHandler(async (req, res) => {
    const data = await prisma.certification.update({
      where: { id: String(req.params.id) },
      data: { ...req.body, version: { increment: 1 } },
    });
    res.json({ success: true, data });
  }),
);
contentAdminRouter.delete(
  '/certifications/:id',
  asyncHandler(async (req, res) => {
    await prisma.certification.delete({ where: { id: String(req.params.id) } });
    res.json({ success: true, data: null });
  }),
);
attachPublishRoutes(contentAdminRouter, '/certifications', 'CERTIFICATION', (id) =>
  prisma.certification.findUnique({
    where: { id },
    include: { issuerLogo: true, certificateMedia: true },
  }),
);

const achievementSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(1000).nullable().optional(),
  achievementType: z.string().trim().min(2).max(40),
  numericValue: z.number().int().min(0).nullable().optional(),
  prefix: z.string().trim().max(12).nullable().optional(),
  suffix: z.string().trim().max(12).nullable().optional(),
  iconKey: z.string().trim().max(60).nullable().optional(),
  mediaId: z.string().uuid().nullable().optional(),
  caseStudyId: z.string().uuid().nullable().optional(),
  achievedAt: z.coerce.date().nullable().optional(),
  displayOrder: z.number().int().min(0).default(0),
});

contentAdminRouter.get(
  '/achievements',
  asyncHandler(async (_req, res) => {
    const data = await prisma.achievement.findMany({
      orderBy: { displayOrder: 'asc' },
      include: { media: true },
    });
    res.json({ success: true, data });
  }),
);
contentAdminRouter.post(
  '/achievements',
  validateBody(achievementSchema),
  asyncHandler(async (req, res) => {
    const data = await prisma.achievement.create({ data: { ...req.body, status: 'DRAFT' } });
    res.status(201).json({ success: true, data });
  }),
);
contentAdminRouter.patch(
  '/achievements/:id',
  validateBody(achievementSchema.partial()),
  asyncHandler(async (req, res) => {
    const data = await prisma.achievement.update({
      where: { id: String(req.params.id) },
      data: { ...req.body, version: { increment: 1 } },
    });
    res.json({ success: true, data });
  }),
);
contentAdminRouter.delete(
  '/achievements/:id',
  asyncHandler(async (req, res) => {
    await prisma.achievement.delete({ where: { id: String(req.params.id) } });
    res.json({ success: true, data: null });
  }),
);
attachPublishRoutes(contentAdminRouter, '/achievements', 'ACHIEVEMENT', (id) =>
  prisma.achievement.findUnique({ where: { id }, include: { media: true } }),
);

// ---------- About: Interests & Learning ----------
const interestSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().min(2).max(600),
  mediaId: z.string().uuid().nullable().optional(),
  displayOrder: z.number().int().min(0).default(0),
  isVisible: z.boolean().default(true),
});

contentAdminRouter.get(
  '/interests',
  asyncHandler(async (_req, res) => {
    res.json({
      success: true,
      data: await prisma.personalInterest.findMany({
        orderBy: { displayOrder: 'asc' },
        include: { media: true },
      }),
    });
  }),
);
contentAdminRouter.post(
  '/interests',
  validateBody(interestSchema),
  asyncHandler(async (req, res) => {
    res
      .status(201)
      .json({ success: true, data: await prisma.personalInterest.create({ data: req.body }) });
  }),
);
contentAdminRouter.patch(
  '/interests/:id',
  validateBody(interestSchema.partial()),
  asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: await prisma.personalInterest.update({
        where: { id: String(req.params.id) },
        data: req.body,
      }),
    });
  }),
);
contentAdminRouter.delete(
  '/interests/:id',
  asyncHandler(async (req, res) => {
    await prisma.personalInterest.delete({ where: { id: String(req.params.id) } });
    res.json({ success: true, data: null });
  }),
);

const learningSchema = z.object({
  title: z.string().trim().min(1).max(140),
  description: z.string().trim().min(2).max(600),
  status: z.string().trim().min(1).max(40),
  displayOrder: z.number().int().min(0).default(0),
  isVisible: z.boolean().default(true),
});

contentAdminRouter.get(
  '/learning',
  asyncHandler(async (_req, res) => {
    res.json({
      success: true,
      data: await prisma.learningItem.findMany({ orderBy: { displayOrder: 'asc' } }),
    });
  }),
);
contentAdminRouter.post(
  '/learning',
  validateBody(learningSchema),
  asyncHandler(async (req, res) => {
    res
      .status(201)
      .json({ success: true, data: await prisma.learningItem.create({ data: req.body }) });
  }),
);
contentAdminRouter.patch(
  '/learning/:id',
  validateBody(learningSchema.partial()),
  asyncHandler(async (req, res) => {
    res.json({
      success: true,
      data: await prisma.learningItem.update({
        where: { id: String(req.params.id) },
        data: req.body,
      }),
    });
  }),
);
contentAdminRouter.delete(
  '/learning/:id',
  asyncHandler(async (req, res) => {
    await prisma.learningItem.delete({ where: { id: String(req.params.id) } });
    res.json({ success: true, data: null });
  }),
);

// ---------- Blog ----------
const blogInclude = { coverMedia: true, category: true, tags: { include: { tag: true } } };

contentAdminRouter.get(
  '/blog',
  asyncHandler(async (_req, res) => {
    const posts = await prisma.blogPost.findMany({
      orderBy: { updatedAt: 'desc' },
      include: blogInclude,
    });
    res.json({ success: true, data: posts });
  }),
);

contentAdminRouter.post(
  '/blog',
  validateBody(blogPostInputSchema),
  asyncHandler(async (req, res) => {
    const { contentHtml, tagIds, expectedVersion: _v, ...rest } = req.body;
    const safeHtml = sanitizeRichText(contentHtml);
    const readingTime = estimateReadingTimeMinutes(safeHtml);
    const created = await prisma.blogPost.create({
      data: {
        ...rest,
        contentJson: { html: safeHtml },
        readingTime,
        status: 'DRAFT',
        tags: tagIds?.length ? { create: tagIds.map((tagId: string) => ({ tagId })) } : undefined,
      },
      include: blogInclude,
    });
    res.status(201).json({ success: true, data: created });
  }),
);

contentAdminRouter.patch(
  '/blog/:id',
  validateBody(blogPostInputSchema.partial()),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const { contentHtml, tagIds, expectedVersion, ...rest } = req.body;
    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.blogPost.findUnique({ where: { id } });
      if (!existing) throw new NotFoundError('Blog post not found');
      assertVersion(expectedVersion, existing.version);
      if (tagIds !== undefined) await tx.blogPostTag.deleteMany({ where: { blogPostId: id } });

      let contentJsonUpdate: Prisma.InputJsonValue | undefined;
      let readingTimeUpdate: number | undefined;
      if (contentHtml !== undefined) {
        const safeHtml = sanitizeRichText(contentHtml);
        contentJsonUpdate = { html: safeHtml };
        readingTimeUpdate = estimateReadingTimeMinutes(safeHtml);
      }

      return tx.blogPost.update({
        where: { id },
        data: {
          ...rest,
          ...(contentJsonUpdate ? { contentJson: contentJsonUpdate } : {}),
          ...(readingTimeUpdate ? { readingTime: readingTimeUpdate } : {}),
          version: { increment: 1 },
          ...(tagIds ? { tags: { create: tagIds.map((tagId: string) => ({ tagId })) } } : {}),
        },
        include: blogInclude,
      });
    });
    res.json({ success: true, data: updated });
  }),
);

contentAdminRouter.delete(
  '/blog/:id',
  asyncHandler(async (req, res) => {
    await prisma.blogPost.delete({ where: { id: String(req.params.id) } });
    res.json({ success: true, data: null });
  }),
);

attachPublishRoutes(contentAdminRouter, '/blog', 'BLOG_POST', (id) =>
  prisma.blogPost.findUnique({ where: { id }, include: blogInclude }),
);

contentAdminRouter.get(
  '/blog-categories',
  asyncHandler(async (_req, res) => {
    res.json({
      success: true,
      data: await prisma.blogCategory.findMany({ orderBy: { name: 'asc' } }),
    });
  }),
);
contentAdminRouter.post(
  '/blog-categories',
  validateBody(z.object({ name: z.string().trim().min(1).max(80), slug: slugSchema })),
  asyncHandler(async (req, res) => {
    res
      .status(201)
      .json({ success: true, data: await prisma.blogCategory.create({ data: req.body }) });
  }),
);

contentAdminRouter.get(
  '/tags',
  asyncHandler(async (_req, res) => {
    res.json({ success: true, data: await prisma.tag.findMany({ orderBy: { name: 'asc' } }) });
  }),
);
contentAdminRouter.post(
  '/tags',
  validateBody(z.object({ name: z.string().trim().min(1).max(60), slug: slugSchema })),
  asyncHandler(async (req, res) => {
    res.status(201).json({ success: true, data: await prisma.tag.create({ data: req.body }) });
  }),
);

// ---------- Audit Logs ----------
contentAdminRouter.get(
  '/audit-logs',
  asyncHandler(async (req, res) => {
    const { page, pageSize, skip, take } = getPagination(req, 30);
    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take,
        include: { user: { select: { id: true, email: true, displayName: true } } },
      }),
      prisma.auditLog.count(),
    ]);
    res.json({
      success: true,
      data: items,
      pagination: buildPaginationMeta(page, pageSize, total),
    });
  }),
);
