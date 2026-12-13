import fs from 'node:fs';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { NotFoundError } from '../../errors/AppError.js';
import { resolveLocalUploadPath } from '../media/media.service.js';
import {
  activateResumeVersion,
  createResumeVersion,
  getActivePublicResume,
  listResumeVersions,
  updateResumeVersion,
} from './resume.service.js';

const createResumeSchema = z.object({
  mediaId: z.string().uuid(),
  title: z.string().trim().min(2).max(140),
  downloadFilename: z.string().trim().min(2).max(160),
  activate: z.boolean().optional(),
});

const updateResumeSchema = z.object({
  title: z.string().trim().min(2).max(140).optional(),
  downloadFilename: z.string().trim().min(2).max(160).optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).optional(),
});

export async function publicResumeHandler(_req: Request, res: Response): Promise<void> {
  const resume = await getActivePublicResume();
  if (!resume) {
    res.json({ success: true, data: null });
    return;
  }
  res.json({
    success: true,
    data: {
      id: resume.id,
      title: resume.title,
      versionNumber: resume.versionNumber,
      downloadFilename: resume.downloadFilename,
      url: resume.media.url,
      fileSize: resume.media.fileSize,
      updatedAt: (resume.publishedAt ?? resume.createdAt).toISOString(),
    },
  });
}

export async function publicResumeDownloadHandler(req: Request, res: Response): Promise<void> {
  const resume = await getActivePublicResume();
  if (!resume) {
    throw new NotFoundError('No active resume is currently published');
  }

  const safeFilename = resume.downloadFilename.replace(/[^a-zA-Z0-9._-]/g, '_');
  const disposition = req.query.inline === '1' ? 'inline' : 'attachment';

  if (resume.media.storageProvider === 'local') {
    const filePath = resolveLocalUploadPath(resume.media.storageIdentifier);
    if (!filePath || !fs.existsSync(filePath)) {
      throw new NotFoundError('Resume file unavailable');
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `${disposition}; filename="${safeFilename}"`);
    res.sendFile(filePath);
    return;
  }

  // Cloudinary / external HTTPS URL
  res.redirect(302, resume.media.url);
}

export async function listResumeAdminHandler(_req: Request, res: Response): Promise<void> {
  const versions = await listResumeVersions();
  res.json({ success: true, data: versions });
}

export async function createResumeAdminHandler(req: Request, res: Response): Promise<void> {
  const body = createResumeSchema.parse(req.body);
  const version = await createResumeVersion(body, req.adminUser!.sub, req.requestId);
  res.status(201).json({ success: true, data: version, message: 'Resume version created' });
}

export async function activateResumeAdminHandler(req: Request, res: Response): Promise<void> {
  const version = await activateResumeVersion(
    String(req.params.id),
    req.adminUser!.sub,
    req.requestId,
  );
  res.json({ success: true, data: version, message: 'Active resume updated' });
}

export async function updateResumeAdminHandler(req: Request, res: Response): Promise<void> {
  const body = updateResumeSchema.parse(req.body);
  const version = await updateResumeVersion(
    String(req.params.id),
    body,
    req.adminUser!.sub,
    req.requestId,
  );
  res.json({ success: true, data: version });
}
