import { BadRequestError, NotFoundError } from '../../errors/AppError.js';
import { recordAuditLog } from '../../lib/audit.js';
import { prisma } from '../../lib/prisma.js';

export async function getActivePublicResume() {
  return prisma.resumeVersion.findFirst({
    where: { isActive: true, status: 'PUBLISHED' },
    include: { media: true },
  });
}

export async function listResumeVersions() {
  return prisma.resumeVersion.findMany({
    orderBy: { versionNumber: 'desc' },
    include: { media: true },
  });
}

export async function createResumeVersion(
  input: {
    mediaId: string;
    title: string;
    downloadFilename: string;
    activate?: boolean;
  },
  userId: string,
  requestId?: string,
) {
  const media = await prisma.mediaAsset.findUnique({ where: { id: input.mediaId } });
  if (!media) throw new NotFoundError('Media asset not found');
  if (media.mimeType !== 'application/pdf') {
    throw new BadRequestError('Resume file must be a PDF document', 'INVALID_RESUME_FILE');
  }

  return prisma.$transaction(async (tx) => {
    const latest = await tx.resumeVersion.findFirst({
      orderBy: { versionNumber: 'desc' },
      select: { versionNumber: true },
    });
    const nextVersion = (latest?.versionNumber ?? 0) + 1;
    const shouldActivate = input.activate ?? true;

    if (shouldActivate) {
      await tx.resumeVersion.updateMany({
        where: { isActive: true },
        data: { isActive: false },
      });
    }

    const version = await tx.resumeVersion.create({
      data: {
        mediaId: input.mediaId,
        versionNumber: nextVersion,
        title: input.title,
        downloadFilename: input.downloadFilename.endsWith('.pdf')
          ? input.downloadFilename
          : `${input.downloadFilename}.pdf`,
        isActive: shouldActivate,
        status: shouldActivate ? 'PUBLISHED' : 'DRAFT',
        publishedAt: shouldActivate ? new Date() : null,
      },
      include: { media: true },
    });

    await recordAuditLog(
      {
        userId,
        action: 'CREATE_RESUME_VERSION',
        entityType: 'RESUME_VERSION',
        entityId: version.id,
        description: `Created resume version v${version.versionNumber}${shouldActivate ? ' (active)' : ''}`,
        requestId,
      },
      tx,
    );

    return version;
  });
}

export async function activateResumeVersion(id: string, userId: string, requestId?: string) {
  return prisma.$transaction(async (tx) => {
    const target = await tx.resumeVersion.findUnique({ where: { id } });
    if (!target) throw new NotFoundError('Resume version not found');

    await tx.resumeVersion.updateMany({
      where: { isActive: true },
      data: { isActive: false },
    });

    const updated = await tx.resumeVersion.update({
      where: { id },
      data: {
        isActive: true,
        status: 'PUBLISHED',
        publishedAt: target.publishedAt ?? new Date(),
      },
      include: { media: true },
    });

    await recordAuditLog(
      {
        userId,
        action: 'ACTIVATE_RESUME',
        entityType: 'RESUME_VERSION',
        entityId: id,
        description: `Set resume v${updated.versionNumber} as active`,
        requestId,
      },
      tx,
    );
    return updated;
  });
}

export async function updateResumeVersion(
  id: string,
  data: { title?: string; downloadFilename?: string; status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED' },
  userId: string,
  requestId?: string,
) {
  const existing = await prisma.resumeVersion.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError('Resume version not found');

  const updated = await prisma.resumeVersion.update({
    where: { id },
    data: {
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.downloadFilename !== undefined
        ? {
            downloadFilename: data.downloadFilename.endsWith('.pdf')
              ? data.downloadFilename
              : `${data.downloadFilename}.pdf`,
          }
        : {}),
      ...(data.status !== undefined
        ? { status: data.status, ...(data.status === 'ARCHIVED' ? { isActive: false } : {}) }
        : {}),
    },
    include: { media: true },
  });

  await recordAuditLog({
    userId,
    action: 'UPDATE_RESUME',
    entityType: 'RESUME_VERSION',
    entityId: id,
    description: `Updated resume v${updated.versionNumber}`,
    requestId,
  });

  return updated;
}
