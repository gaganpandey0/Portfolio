import { Router } from 'express';
import { changePasswordSchema, loginSchema } from '@gp/shared';
import { requireAdmin, verifyCsrf } from '../../middleware/auth.js';
import { loginRateLimiter } from '../../middleware/rateLimit.js';
import { asyncHandler, validateBody } from '../../middleware/validate.js';
import {
  changePasswordHandler,
  csrfHandler,
  loginHandler,
  logoutAllHandler,
  logoutHandler,
  meHandler,
  refreshHandler,
} from './auth.controller.js';

export const authRouter = Router();

authRouter.get('/csrf', asyncHandler(csrfHandler));
authRouter.post('/login', loginRateLimiter, validateBody(loginSchema), asyncHandler(loginHandler));
authRouter.post('/refresh', asyncHandler(refreshHandler));
authRouter.post('/logout', verifyCsrf, asyncHandler(logoutHandler));
authRouter.post('/logout-all', requireAdmin, verifyCsrf, asyncHandler(logoutAllHandler));
authRouter.post(
  '/change-password',
  requireAdmin,
  verifyCsrf,
  validateBody(changePasswordSchema),
  asyncHandler(changePasswordHandler),
);
authRouter.get('/me', requireAdmin, asyncHandler(meHandler));
