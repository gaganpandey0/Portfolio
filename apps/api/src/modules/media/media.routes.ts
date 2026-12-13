import { Router } from 'express';
import multer from 'multer';
import { MAX_UPLOAD_SIZE_BYTES } from '@gp/shared';
import { requireAdmin, verifyCsrf } from '../../middleware/auth.js';
import { asyncHandler } from '../../middleware/validate.js';
import {
  deleteMediaHandler,
  listMediaHandler,
  updateMediaHandler,
  uploadMediaHandler,
} from './media.controller.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_SIZE_BYTES },
});

export const mediaAdminRouter = Router();

mediaAdminRouter.use(requireAdmin);
mediaAdminRouter.get('/', asyncHandler(listMediaHandler));
mediaAdminRouter.post(
  '/upload',
  verifyCsrf,
  upload.single('file'),
  asyncHandler(uploadMediaHandler),
);
mediaAdminRouter.patch('/:id', verifyCsrf, asyncHandler(updateMediaHandler));
mediaAdminRouter.delete('/:id', verifyCsrf, asyncHandler(deleteMediaHandler));
