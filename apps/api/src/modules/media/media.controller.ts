import type { Request, Response } from 'express';
import { z } from 'zod';
import { BadRequestError } from '../../errors/AppError.js';
import { buildPaginationMeta, getPagination } from '../../lib/pagination.js';
import {
  deleteMediaAsset,
  listMediaAssets,
  updateMediaMetadata,
  uploadMediaAsset,
} from './media.service.js';

const updateMediaSchema = z.object({
  altText: z.string().trim().max(300).nullable().optional(),
  caption: z.string().trim().max(500).nullable().optional(),
});

export async function listMediaHandler(req: Request, res: Response): Promise<void> {
  const { page, pageSize, skip, take } = getPagination(req, 24);
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : undefined;
  const type = typeof req.query.type === 'string' ? req.query.type.trim() : undefined;
  const mimePrefix = type === 'image' ? 'image/' : type === 'pdf' ? 'application/pdf' : undefined;

  const { items, total } = await listMediaAssets({ search, mimePrefix, skip, take });
  res.json({
    success: true,
    data: items,
    pagination: buildPaginationMeta(page, pageSize, total),
  });
}

export async function uploadMediaHandler(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    throw new BadRequestError('No file provided', 'FILE_REQUIRED');
  }
  const altText = typeof req.body.altText === 'string' ? req.body.altText.trim() : undefined;
  const caption = typeof req.body.caption === 'string' ? req.body.caption.trim() : undefined;
  const folder = typeof req.body.folder === 'string' ? req.body.folder.trim() : undefined;

  const asset = await uploadMediaAsset(
    req.file,
    { altText, caption, folder },
    req.adminUser!.sub,
    req.requestId,
  );
  res.status(201).json({ success: true, data: asset, message: 'Media uploaded' });
}

export async function updateMediaHandler(req: Request, res: Response): Promise<void> {
  const parsed = updateMediaSchema.parse(req.body);
  const asset = await updateMediaMetadata(
    String(req.params.id),
    parsed,
    req.adminUser!.sub,
    req.requestId,
  );
  res.json({ success: true, data: asset });
}

export async function deleteMediaHandler(req: Request, res: Response): Promise<void> {
  await deleteMediaAsset(String(req.params.id), req.adminUser!.sub, req.requestId);
  res.json({ success: true, data: null, message: 'Media deleted' });
}
