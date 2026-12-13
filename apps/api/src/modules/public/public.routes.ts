import fs from 'node:fs';
import { Router, type Request, type Response } from 'express';
import { contactSubmitSchema } from '@gp/shared';
import { NotFoundError } from '../../errors/AppError.js';
import { contactRateLimiter } from '../../middleware/rateLimit.js';
import { asyncHandler, validateBody } from '../../middleware/validate.js';
import { publicContactSubmitHandler } from '../contact/contact.controller.js';
import { resolveLocalUploadPath } from '../media/media.service.js';
import { publicResumeDownloadHandler, publicResumeHandler } from '../resume/resume.controller.js';
import {
  getAggregatedPortfolio,
  getDeveloperActivity,
  getPublicAbout,
  getPublicAchievements,
  getPublicBlogPostBySlug,
  getPublicBlogPosts,
  getPublicCaseStudies,
  getPublicCaseStudyBySlug,
  getPublicCertifications,
  getPublicEducation,
  getPublicExperiences,
  getPublicProfile,
  getPublicProjectBySlug,
  getPublicProjects,
  getPublicSections,
  getPublicSettings,
  getPublicSkills,
} from './public.service.js';

export const publicRouter = Router();

publicRouter.get(
  '/portfolio',
  asyncHandler(async (_req: Request, res: Response) => {
    const data = await getAggregatedPortfolio();
    res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
    res.json({ success: true, data });
  }),
);

publicRouter.get(
  '/profile',
  asyncHandler(async (_req, res) => {
    res.json({ success: true, data: await getPublicProfile() });
  }),
);

publicRouter.get(
  '/sections',
  asyncHandler(async (_req, res) => {
    res.json({ success: true, data: await getPublicSections() });
  }),
);

publicRouter.get(
  '/experience',
  asyncHandler(async (_req, res) => {
    res.json({ success: true, data: await getPublicExperiences() });
  }),
);

publicRouter.get(
  '/projects',
  asyncHandler(async (req, res) => {
    const data = await getPublicProjects({
      featured: req.query.featured === 'true',
      type: typeof req.query.type === 'string' ? req.query.type : undefined,
      tech: typeof req.query.tech === 'string' ? req.query.tech : undefined,
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
    });
    res.json({ success: true, data });
  }),
);

publicRouter.get(
  '/projects/:slug',
  asyncHandler(async (req, res) => {
    const data = await getPublicProjectBySlug(String(req.params.slug));
    res.json({ success: true, data });
  }),
);

publicRouter.get(
  '/case-studies',
  asyncHandler(async (req, res) => {
    const data = await getPublicCaseStudies({ featured: req.query.featured === 'true' });
    res.json({ success: true, data });
  }),
);

publicRouter.get(
  '/case-studies/:slug',
  asyncHandler(async (req, res) => {
    const data = await getPublicCaseStudyBySlug(String(req.params.slug));
    res.json({ success: true, data });
  }),
);

publicRouter.get(
  '/skills',
  asyncHandler(async (_req, res) => {
    res.json({ success: true, data: await getPublicSkills() });
  }),
);

publicRouter.get(
  '/education',
  asyncHandler(async (_req, res) => {
    res.json({ success: true, data: await getPublicEducation() });
  }),
);

publicRouter.get(
  '/certifications',
  asyncHandler(async (_req, res) => {
    res.json({ success: true, data: await getPublicCertifications() });
  }),
);

publicRouter.get(
  '/achievements',
  asyncHandler(async (_req, res) => {
    res.json({ success: true, data: await getPublicAchievements() });
  }),
);

publicRouter.get(
  '/about',
  asyncHandler(async (_req, res) => {
    res.json({ success: true, data: await getPublicAbout() });
  }),
);

publicRouter.get(
  '/blog',
  asyncHandler(async (req, res) => {
    const data = await getPublicBlogPosts({
      category: typeof req.query.category === 'string' ? req.query.category : undefined,
      tag: typeof req.query.tag === 'string' ? req.query.tag : undefined,
    });
    res.json({ success: true, data });
  }),
);

publicRouter.get(
  '/blog/:slug',
  asyncHandler(async (req, res) => {
    const data = await getPublicBlogPostBySlug(String(req.params.slug));
    res.json({ success: true, data });
  }),
);

publicRouter.get('/resume', asyncHandler(publicResumeHandler));
publicRouter.get('/resume/download', asyncHandler(publicResumeDownloadHandler));

publicRouter.get(
  '/developer-activity',
  asyncHandler(async (_req, res) => {
    const data = await getDeveloperActivity();
    res.json({ success: true, data });
  }),
);

publicRouter.get(
  '/settings',
  asyncHandler(async (_req, res) => {
    res.json({ success: true, data: await getPublicSettings() });
  }),
);

publicRouter.get(
  '/media/:filename',
  asyncHandler(async (req, res) => {
    const filePath = resolveLocalUploadPath(String(req.params.filename));
    if (!filePath || !fs.existsSync(filePath)) {
      throw new NotFoundError('Media file not found');
    }
    res.sendFile(filePath);
  }),
);

publicRouter.post(
  '/contact',
  contactRateLimiter,
  validateBody(contactSubmitSchema),
  asyncHandler(publicContactSubmitHandler),
);
