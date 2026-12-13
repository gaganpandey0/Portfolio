import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { v2 as cloudinary } from 'cloudinary';
import { ALLOWED_UPLOAD_MIME_TYPES } from '@gp/shared';
import { env } from '../../config/env.js';
import { BadRequestError, ConflictError, NotFoundError } from '../../errors/AppError.js';
import { recordAuditLog } from '../../lib/audit.js';
import { prisma } from '../../lib/prisma.js';

if (env.cloudinaryConfigured) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

const LOCAL_UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');

/** Verifies magic bytes match the declared MIME type to prevent spoofed file uploads. */
export function verifyFileSignature(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  switch (mimeType) {
    case 'application/pdf':
      return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
    case 'image/png':
      return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
    case 'image/jpeg':
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case 'image/webp':
      return (
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case 'image/avif':
      return buffer.subarray(4, 8).toString('ascii') === 'ftyp';
    default:
      return false;
  }
}

export async function uploadMediaAsset(
  file: Express.Multer.File,
  options: { altText?: string; caption?: string; folder?: string },
  userId: string,
  requestId?: string,
) {
  if (!ALLOWED_UPLOAD_MIME_TYPES.includes(file.mimetype as never)) {
    throw new BadRequestError('Unsupported file type', 'INVALID_FILE_TYPE');
  }
  if (!verifyFileSignature(file.buffer, file.mimetype)) {
    throw new BadRequestError(
      'File signature does not match declared MIME type',
      'INVALID_FILE_SIGNATURE',
    );
  }

  let storageProvider = 'local';
  let storageIdentifier = '';
  let url = '';
  let width: number | null = null;
  let height: number | null = null;

  if (env.cloudinaryConfigured) {
    const isPdf = file.mimetype === 'application/pdf';
    const uploaded = await new Promise<{
      public_id: string;
      secure_url: string;
      width?: number;
      height?: number;
    }>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `gagan-portfolio/${options.folder ?? 'general'}`,
          resource_type: isPdf ? 'raw' : 'image',
        },
        (error, result) => {
          if (error || !result) reject(error ?? new Error('Cloudinary upload failed'));
          else resolve(result);
        },
      );
      stream.end(file.buffer);
    });
    storageProvider = 'cloudinary';
    storageIdentifier = uploaded.public_id;
    url = uploaded.secure_url;
    width = uploaded.width ?? null;
    height = uploaded.height ?? null;
  } else {
    // shortcut: stores uploads on local disk when Cloudinary env vars are empty, configure CLOUDINARY_* for production
    await fs.mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
    const ext = path.extname(file.originalname).replace(/[^a-zA-Z0-9.]/g, '') || '.bin';
    const filename = `${crypto.randomUUID()}${ext}`;
    await fs.writeFile(path.join(LOCAL_UPLOAD_DIR, filename), file.buffer);
    storageIdentifier = filename;
    url = `/api/v1/public/media/${filename}`;
  }

  const asset = await prisma.mediaAsset.create({
    data: {
      storageProvider,
      storageIdentifier,
      url,
      originalFilename: file.originalname.slice(0, 255),
      mimeType: file.mimetype,
      fileSize: file.size,
      width,
      height,
      altText: options.altText ?? null,
      caption: options.caption ?? null,
    },
  });

  await recordAuditLog({
    userId,
    action: 'UPLOAD_MEDIA',
    entityType: 'MEDIA_ASSET',
    entityId: asset.id,
    description: `Uploaded media ${asset.originalFilename}`,
    requestId,
  });

  return asset;
}

export async function listMediaAssets(params: {
  search?: string;
  mimePrefix?: string;
  skip: number;
  take: number;
}) {
  const where = {
    ...(params.search
      ? {
          OR: [
            { originalFilename: { contains: params.search, mode: 'insensitive' as const } },
            { altText: { contains: params.search, mode: 'insensitive' as const } },
          ],
        }
      : {}),
    ...(params.mimePrefix ? { mimeType: { startsWith: params.mimePrefix } } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.mediaAsset.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: params.skip,
      take: params.take,
      include: {
        _count: {
          select: {
            profiles: true,
            experiences: true,
            projects: true,
            projectImages: true,
            caseStudies: true,
            education: true,
            certificationsIssuerLogo: true,
            certificationsMedia: true,
            achievements: true,
            personalInterests: true,
            blogPosts: true,
            resumeVersions: true,
          },
        },
      },
    }),
    prisma.mediaAsset.count({ where }),
  ]);

  return { items, total };
}

export async function updateMediaMetadata(
  id: string,
  data: { altText?: string | null; caption?: string | null },
  userId: string,
  requestId?: string,
) {
  const asset = await prisma.mediaAsset.update({
    where: { id },
    data: {
      ...(data.altText !== undefined ? { altText: data.altText } : {}),
      ...(data.caption !== undefined ? { caption: data.caption } : {}),
    },
  });
  await recordAuditLog({
    userId,
    action: 'UPDATE_MEDIA',
    entityType: 'MEDIA_ASSET',
    entityId: id,
    description: `Updated metadata for ${asset.originalFilename}`,
    requestId,
  });
  return asset;
}

export async function deleteMediaAsset(id: string, userId: string, requestId?: string) {
  const asset = await prisma.mediaAsset.findUnique({
    where: { id },
    include: {
      _count: {
        select: {
          profiles: true,
          experiences: true,
          projects: true,
          projectImages: true,
          caseStudies: true,
          education: true,
          certificationsIssuerLogo: true,
          certificationsMedia: true,
          achievements: true,
          personalInterests: true,
          blogPosts: true,
          resumeVersions: true,
        },
      },
    },
  });
  if (!asset) throw new NotFoundError('Media asset not found');

  const totalRefs = Object.values(asset._count).reduce<number>((sum, count) => sum + count, 0);
  if (totalRefs > 0) {
    throw new ConflictError(
      'Cannot delete media asset because it is referenced by portfolio content',
      'MEDIA_IN_USE',
    );
  }

  await prisma.mediaAsset.delete({ where: { id } });

  if (asset.storageProvider === 'cloudinary' && env.cloudinaryConfigured) {
    await cloudinary.uploader.destroy(asset.storageIdentifier).catch(() => undefined);
  } else if (asset.storageProvider === 'local') {
    await fs.unlink(path.join(LOCAL_UPLOAD_DIR, asset.storageIdentifier)).catch(() => undefined);
  }

  await recordAuditLog({
    userId,
    action: 'DELETE_MEDIA',
    entityType: 'MEDIA_ASSET',
    entityId: id,
    description: `Deleted media ${asset.originalFilename}`,
    requestId,
  });
}

export function resolveLocalUploadPath(filename: string): string | null {
  const safeName = path.basename(filename);
  if (safeName !== filename || safeName.includes('..')) return null;
  return path.join(LOCAL_UPLOAD_DIR, safeName);
}
