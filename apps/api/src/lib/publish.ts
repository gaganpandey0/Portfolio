import type { AchievementType, Prisma, PublishableEntityType } from '@prisma/client';
import { NotFoundError } from '../errors/AppError.js';
import { recordAuditLog } from './audit.js';
import { prisma } from './prisma.js';

type SnapshotPayload = Prisma.InputJsonValue;

async function buildSnapshot(
  tx: Prisma.TransactionClient,
  entityType: PublishableEntityType,
  entityId: string,
): Promise<SnapshotPayload> {
  switch (entityType) {
    case 'PROFILE': {
      const item = await tx.profile.findUnique({
        where: { id: entityId },
        include: {
          profileMedia: {
            select: {
              id: true,
              url: true,
              mimeType: true,
              width: true,
              height: true,
              altText: true,
              caption: true,
            },
          },
          socialLinks: { where: { isVisible: true }, orderBy: { displayOrder: 'asc' } },
        },
      });
      if (!item) throw new NotFoundError('Profile not found');
      const {
        id: _id,
        status: _status,
        version: _version,
        publishedRevisionId: _publishedRevisionId,
        publishedAt: _publishedAt,
        createdAt: _createdAt,
        updatedAt: _updatedAt,
        ...publicFields
      } = item;
      return publicFields as unknown as SnapshotPayload;
    }
    case 'PROJECT': {
      const item = await tx.project.findUnique({
        where: { id: entityId },
        include: {
          coverMedia: true,
          images: { orderBy: { displayOrder: 'asc' }, include: { media: true } },
          features: { orderBy: { displayOrder: 'asc' } },
          skills: { include: { skill: true } },
        },
      });
      if (!item) throw new NotFoundError('Project not found');
      return item as unknown as SnapshotPayload;
    }
    case 'CASE_STUDY': {
      const item = await tx.caseStudy.findUnique({
        where: { id: entityId },
        include: {
          coverMedia: true,
          experience: { select: { id: true, companyName: true, designation: true } },
          contribution: { select: { id: true, title: true, domain: true } },
          project: { select: { id: true, slug: true, title: true } },
          metrics: { orderBy: { displayOrder: 'asc' } },
          skills: { include: { skill: true } },
        },
      });
      if (!item) throw new NotFoundError('Case study not found');
      return item as unknown as SnapshotPayload;
    }
    case 'EXPERIENCE': {
      const item = await tx.experience.findUnique({
        where: { id: entityId },
        include: {
          companyLogo: true,
          achievements: { orderBy: { displayOrder: 'asc' } },
          contributions: {
            where: { isVisible: true },
            orderBy: { displayOrder: 'asc' },
            include: { skills: { include: { skill: true } } },
          },
          skills: { include: { skill: true } },
        },
      });
      if (!item) throw new NotFoundError('Experience not found');
      return item as unknown as SnapshotPayload;
    }
    case 'BLOG_POST': {
      const item = await tx.blogPost.findUnique({
        where: { id: entityId },
        include: {
          coverMedia: true,
          category: true,
          tags: { include: { tag: true } },
        },
      });
      if (!item) throw new NotFoundError('Blog post not found');
      return item as unknown as SnapshotPayload;
    }
    case 'EDUCATION': {
      const item = await tx.education.findUnique({
        where: { id: entityId },
        include: { institutionLogo: true },
      });
      if (!item) throw new NotFoundError('Education entry not found');
      return item as unknown as SnapshotPayload;
    }
    case 'CERTIFICATION': {
      const item = await tx.certification.findUnique({
        where: { id: entityId },
        include: { issuerLogo: true, certificateMedia: true },
      });
      if (!item) throw new NotFoundError('Certification not found');
      return item as unknown as SnapshotPayload;
    }
    case 'ACHIEVEMENT': {
      const item = await tx.achievement.findUnique({
        where: { id: entityId },
        include: { media: true },
      });
      if (!item) throw new NotFoundError('Achievement not found');
      return item as unknown as SnapshotPayload;
    }
  }
}

async function updateEntityPublishState(
  tx: Prisma.TransactionClient,
  entityType: PublishableEntityType,
  entityId: string,
  data: {
    status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
    publishedRevisionId: string | null;
    publishedAt?: Date | null;
  },
) {
  const updateData = {
    status: data.status,
    publishedRevisionId: data.publishedRevisionId,
    ...(data.publishedAt !== undefined ? { publishedAt: data.publishedAt } : {}),
    version: { increment: 1 },
  };
  switch (entityType) {
    case 'PROFILE':
      return tx.profile.update({ where: { id: entityId }, data: updateData });
    case 'PROJECT':
      return tx.project.update({ where: { id: entityId }, data: updateData });
    case 'CASE_STUDY':
      return tx.caseStudy.update({ where: { id: entityId }, data: updateData });
    case 'EXPERIENCE':
      return tx.experience.update({ where: { id: entityId }, data: updateData });
    case 'BLOG_POST':
      return tx.blogPost.update({ where: { id: entityId }, data: updateData });
    case 'EDUCATION':
      return tx.education.update({ where: { id: entityId }, data: updateData });
    case 'CERTIFICATION':
      return tx.certification.update({ where: { id: entityId }, data: updateData });
    case 'ACHIEVEMENT':
      return tx.achievement.update({ where: { id: entityId }, data: updateData });
  }
}

export async function publishEntity(
  entityType: PublishableEntityType,
  entityId: string,
  userId: string,
  requestId?: string,
) {
  return prisma.$transaction(async (tx) => {
    const snapshot = await buildSnapshot(tx, entityType, entityId);
    const latest = await tx.contentRevision.findFirst({
      where: { entityType, entityId },
      orderBy: { revisionNumber: 'desc' },
      select: { revisionNumber: true },
    });
    const now = new Date();
    const revision = await tx.contentRevision.create({
      data: {
        entityType,
        entityId,
        revisionNumber: (latest?.revisionNumber ?? 0) + 1,
        snapshotJson: snapshot,
        createdBy: userId,
        publishedAt: now,
      },
    });
    const updated = await updateEntityPublishState(tx, entityType, entityId, {
      status: 'PUBLISHED',
      publishedRevisionId: revision.id,
      publishedAt: now,
    });
    await recordAuditLog(
      {
        userId,
        action: 'PUBLISH',
        entityType,
        entityId,
        description: `Published ${entityType.toLowerCase()} (revision #${revision.revisionNumber})`,
        requestId,
      },
      tx,
    );
    return { entity: updated, revision };
  });
}

export async function unpublishEntity(
  entityType: PublishableEntityType,
  entityId: string,
  userId: string,
  requestId?: string,
) {
  return prisma.$transaction(async (tx) => {
    const updated = await updateEntityPublishState(tx, entityType, entityId, {
      status: 'DRAFT',
      publishedRevisionId: null,
    });
    await recordAuditLog(
      {
        userId,
        action: 'UNPUBLISH',
        entityType,
        entityId,
        description: `Unpublished ${entityType.toLowerCase()} to draft`,
        requestId,
      },
      tx,
    );
    return updated;
  });
}

export async function archiveEntity(
  entityType: PublishableEntityType,
  entityId: string,
  userId: string,
  requestId?: string,
) {
  return prisma.$transaction(async (tx) => {
    const updated = await updateEntityPublishState(tx, entityType, entityId, {
      status: 'ARCHIVED',
      publishedRevisionId: null,
    });
    await recordAuditLog(
      {
        userId,
        action: 'ARCHIVE',
        entityType,
        entityId,
        description: `Archived ${entityType.toLowerCase()}`,
        requestId,
      },
      tx,
    );
    return updated;
  });
}

export async function listEntityRevisions(entityType: PublishableEntityType, entityId: string) {
  return prisma.contentRevision.findMany({
    where: { entityType, entityId },
    orderBy: { revisionNumber: 'desc' },
    include: { creator: { select: { id: true, displayName: true, email: true } } },
  });
}

export async function restoreEntityRevision(
  entityType: PublishableEntityType,
  entityId: string,
  revisionId: string,
  userId: string,
  requestId?: string,
) {
  return prisma.$transaction(async (tx) => {
    const rev = await tx.contentRevision.findFirst({
      where: { id: revisionId, entityType, entityId },
    });
    if (!rev) throw new NotFoundError('Revision not found');

    const snap = rev.snapshotJson as Record<string, unknown>;
    const now = new Date();

    if (entityType === 'PROFILE') {
      const links = Array.isArray(snap.socialLinks)
        ? (snap.socialLinks as Array<Record<string, unknown>>)
        : [];
      await tx.profile.update({
        where: { id: entityId },
        data: {
          fullName: String(snap.fullName),
          headline: String(snap.headline),
          designation: String(snap.designation),
          currentCompany: (snap.currentCompany as string | null) ?? null,
          shortBio: String(snap.shortBio),
          longBio: (snap.longBio as string | null) ?? null,
          location: String(snap.location),
          email: String(snap.email),
          profileMediaId: (snap.profileMediaId as string | null) ?? null,
          availabilityStatus: (snap.availabilityStatus as string | null) ?? null,
          showAvailability: Boolean(snap.showAvailability),
          publishedRevisionId: rev.id,
          status: 'PUBLISHED',
          publishedAt: now,
          version: { increment: 1 },
        },
      });
      await tx.socialLink.deleteMany({ where: { profileId: entityId } });
      if (links.length) {
        await tx.socialLink.createMany({
          data: links.map((link, index) => ({
            profileId: entityId,
            platform: String(link.platform),
            label: String(link.label),
            url: String(link.url),
            icon: String(link.icon),
            displayOrder: Number(link.displayOrder ?? index),
            isVisible: Boolean(link.isVisible),
          })),
        });
      }
    } else if (entityType === 'PROJECT') {
      await tx.project.update({
        where: { id: entityId },
        data: {
          slug: String(snap.slug),
          title: String(snap.title),
          shortDescription: String(snap.shortDescription),
          projectType: snap.projectType as never,
          projectStatus: snap.projectStatus as never,
          role: String(snap.role),
          coverMediaId: (snap.coverMediaId as string | null) ?? null,
          problemStatement: (snap.problemStatement as string | null) ?? null,
          solution: (snap.solution as string | null) ?? null,
          description: String(snap.description),
          architectureJson: (snap.architectureJson as Prisma.InputJsonValue) ?? undefined,
          challengesJson: (snap.challengesJson as Prisma.InputJsonValue) ?? undefined,
          results: (snap.results as string | null) ?? null,
          githubUrl: (snap.githubUrl as string | null) ?? null,
          liveUrl: (snap.liveUrl as string | null) ?? null,
          isFeatured: Boolean(snap.isFeatured),
          displayOrder: Number(snap.displayOrder ?? 0),
          publishedRevisionId: rev.id,
          status: 'PUBLISHED',
          publishedAt: now,
          version: { increment: 1 },
        },
      });
    } else if (entityType === 'CASE_STUDY') {
      await tx.caseStudy.update({
        where: { id: entityId },
        data: {
          slug: String(snap.slug),
          title: String(snap.title),
          summary: String(snap.summary),
          engineeringDomain: String(snap.engineeringDomain),
          contentJson: snap.contentJson as Prisma.InputJsonValue,
          architectureJson: (snap.architectureJson as Prisma.InputJsonValue) ?? undefined,
          isFeatured: Boolean(snap.isFeatured),
          displayOrder: Number(snap.displayOrder ?? 0),
          publishedRevisionId: rev.id,
          status: 'PUBLISHED',
          publishedAt: now,
          version: { increment: 1 },
        },
      });
    } else if (entityType === 'BLOG_POST') {
      await tx.blogPost.update({
        where: { id: entityId },
        data: {
          slug: String(snap.slug),
          title: String(snap.title),
          excerpt: String(snap.excerpt),
          contentJson: snap.contentJson as Prisma.InputJsonValue,
          seoTitle: (snap.seoTitle as string | null) ?? null,
          seoDescription: (snap.seoDescription as string | null) ?? null,
          readingTime: Number(snap.readingTime ?? 3),
          publishedRevisionId: rev.id,
          status: 'PUBLISHED',
          publishedAt: now,
          version: { increment: 1 },
        },
      });
    } else if (entityType === 'EXPERIENCE') {
      await tx.experience.update({
        where: { id: entityId },
        data: {
          companyName: String(snap.companyName),
          companyWebsite: (snap.companyWebsite as string | null) ?? null,
          designation: String(snap.designation),
          employmentType: String(snap.employmentType),
          location: String(snap.location),
          isCurrent: Boolean(snap.isCurrent),
          summary: String(snap.summary),
          displayOrder: Number(snap.displayOrder ?? 0),
          publishedRevisionId: rev.id,
          status: 'PUBLISHED',
          publishedAt: now,
          version: { increment: 1 },
        },
      });
    } else if (entityType === 'EDUCATION') {
      await tx.education.update({
        where: { id: entityId },
        data: {
          institution: String(snap.institution),
          degree: String(snap.degree),
          specialization: String(snap.specialization),
          university: String(snap.university),
          location: String(snap.location),
          grade: (snap.grade as string | null) ?? null,
          description: (snap.description as string | null) ?? null,
          publishedRevisionId: rev.id,
          status: 'PUBLISHED',
          publishedAt: now,
          version: { increment: 1 },
        },
      });
    } else if (entityType === 'CERTIFICATION') {
      await tx.certification.update({
        where: { id: entityId },
        data: {
          title: String(snap.title),
          issuer: String(snap.issuer),
          credentialId: (snap.credentialId as string | null) ?? null,
          verificationUrl: (snap.verificationUrl as string | null) ?? null,
          description: (snap.description as string | null) ?? null,
          publishedRevisionId: rev.id,
          status: 'PUBLISHED',
          publishedAt: now,
          version: { increment: 1 },
        },
      });
    } else if (entityType === 'ACHIEVEMENT') {
      await tx.achievement.update({
        where: { id: entityId },
        data: {
          title: String(snap.title),
          description: (snap.description as string | null) ?? null,
          achievementType: snap.achievementType as AchievementType,
          numericValue: (snap.numericValue as number | null) ?? null,
          prefix: (snap.prefix as string | null) ?? null,
          suffix: (snap.suffix as string | null) ?? null,
          publishedRevisionId: rev.id,
          status: 'PUBLISHED',
          publishedAt: now,
          version: { increment: 1 },
        },
      });
    }

    await recordAuditLog(
      {
        userId,
        action: 'RESTORE_REVISION',
        entityType,
        entityId,
        description: `Restored ${entityType.toLowerCase()} to revision #${rev.revisionNumber}`,
        requestId,
      },
      tx,
    );
    return rev;
  });
}

/** Fetches active published snapshots for a list of entities, guaranteeing draft isolation. */
export async function getPublishedSnapshots<T>(
  entityType: PublishableEntityType,
  revisionIds: string[],
): Promise<Map<string, T>> {
  if (revisionIds.length === 0) return new Map();
  const revisions = await prisma.contentRevision.findMany({
    where: {
      entityType,
      id: { in: revisionIds },
    },
    select: { id: true, snapshotJson: true },
  });
  const map = new Map<string, T>();
  for (const rev of revisions) {
    map.set(rev.id, rev.snapshotJson as unknown as T);
  }
  return map;
}
