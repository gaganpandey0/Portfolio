import { Router } from 'express';
import { requireAdmin, verifyCsrf } from '../../middleware/auth.js';
import { asyncHandler } from '../../middleware/validate.js';
import {
  activateResumeAdminHandler,
  createResumeAdminHandler,
  listResumeAdminHandler,
  updateResumeAdminHandler,
} from './resume.controller.js';

export const resumeAdminRouter = Router();

resumeAdminRouter.use(requireAdmin);
resumeAdminRouter.get('/', asyncHandler(listResumeAdminHandler));
resumeAdminRouter.post('/', verifyCsrf, asyncHandler(createResumeAdminHandler));
resumeAdminRouter.patch('/:id', verifyCsrf, asyncHandler(updateResumeAdminHandler));
resumeAdminRouter.post('/:id/activate', verifyCsrf, asyncHandler(activateResumeAdminHandler));
resumeAdminRouter.post('/:id/restore', verifyCsrf, asyncHandler(activateResumeAdminHandler));
