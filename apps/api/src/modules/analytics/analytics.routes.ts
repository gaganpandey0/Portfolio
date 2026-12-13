import { Router } from 'express';
import {
  analyticsBatchSchema,
  consentSchema,
  heartbeatSchema,
  sessionInitSchema,
} from '@gp/shared';
import { optionalAdmin, requireAdmin } from '../../middleware/auth.js';
import { analyticsRateLimiter } from '../../middleware/rateLimit.js';
import { asyncHandler, validateBody } from '../../middleware/validate.js';
import {
  adminAnalyticsExportHandler,
  adminContentAnalyticsHandler,
  adminOverviewHandler,
  adminResumeAnalyticsHandler,
  adminSessionDetailHandler,
  adminTrafficHandler,
  adminVisitorDetailHandler,
  adminVisitorsHandler,
  consentHandler,
  deleteVisitorDataHandler,
  eventsHandler,
  heartbeatHandler,
  sessionHandler,
  withdrawConsentHandler,
} from './analytics.controller.js';

export const analyticsPublicRouter = Router();
analyticsPublicRouter.use(analyticsRateLimiter);
analyticsPublicRouter.post('/consent', validateBody(consentSchema), asyncHandler(consentHandler));
analyticsPublicRouter.delete('/consent', asyncHandler(withdrawConsentHandler));
analyticsPublicRouter.delete('/visitor-data', asyncHandler(deleteVisitorDataHandler));
analyticsPublicRouter.post(
  '/session',
  optionalAdmin,
  validateBody(sessionInitSchema),
  asyncHandler(sessionHandler),
);
analyticsPublicRouter.post(
  '/events',
  optionalAdmin,
  validateBody(analyticsBatchSchema),
  asyncHandler(eventsHandler),
);
analyticsPublicRouter.post(
  '/heartbeat',
  optionalAdmin,
  validateBody(heartbeatSchema),
  asyncHandler(heartbeatHandler),
);

export const analyticsAdminRouter = Router();
analyticsAdminRouter.use(requireAdmin);
analyticsAdminRouter.get('/overview', asyncHandler(adminOverviewHandler));
analyticsAdminRouter.get('/traffic', asyncHandler(adminTrafficHandler));
analyticsAdminRouter.get('/devices', asyncHandler(adminTrafficHandler));
analyticsAdminRouter.get('/pages', asyncHandler(adminContentAnalyticsHandler));
analyticsAdminRouter.get('/projects', asyncHandler(adminContentAnalyticsHandler));
analyticsAdminRouter.get('/case-studies', asyncHandler(adminContentAnalyticsHandler));
analyticsAdminRouter.get('/resume', asyncHandler(adminResumeAnalyticsHandler));
analyticsAdminRouter.get('/visitors', asyncHandler(adminVisitorsHandler));
analyticsAdminRouter.get('/visitors/:id', asyncHandler(adminVisitorDetailHandler));
analyticsAdminRouter.get('/sessions/:id', asyncHandler(adminSessionDetailHandler));
analyticsAdminRouter.get('/export', asyncHandler(adminAnalyticsExportHandler));
