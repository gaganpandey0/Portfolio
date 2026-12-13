import { Router } from 'express';
import { contactUpdateSchema } from '@gp/shared';
import { requireAdmin, verifyCsrf } from '../../middleware/auth.js';
import { asyncHandler, validateBody } from '../../middleware/validate.js';
import {
  deleteMessageAdminHandler,
  getMessageAdminHandler,
  listMessagesAdminHandler,
  updateMessageAdminHandler,
} from './contact.controller.js';

export const contactAdminRouter = Router();

contactAdminRouter.use(requireAdmin);
contactAdminRouter.get('/', asyncHandler(listMessagesAdminHandler));
contactAdminRouter.get('/:id', asyncHandler(getMessageAdminHandler));
contactAdminRouter.patch(
  '/:id',
  verifyCsrf,
  validateBody(contactUpdateSchema),
  asyncHandler(updateMessageAdminHandler),
);
contactAdminRouter.delete('/:id', verifyCsrf, asyncHandler(deleteMessageAdminHandler));
