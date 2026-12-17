import fs from 'node:fs';
import path from 'node:path';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { prisma } from './lib/prisma.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { requestIdMiddleware } from './middleware/requestId.js';
import {
  analyticsAdminRouter,
  analyticsPublicRouter,
} from './modules/analytics/analytics.routes.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { contactAdminRouter } from './modules/contact/contact.routes.js';
import { contentAdminRouter } from './modules/content/content.admin.routes.js';
import { docsRouter } from './modules/docs/openapi.js';
import { mediaAdminRouter } from './modules/media/media.routes.js';
import { publicRouter } from './modules/public/public.routes.js';
import { resumeAdminRouter } from './modules/resume/resume.routes.js';
import { seoRouter, serveDynamicSeoHtml } from './modules/seo/seo.routes.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', env.TRUST_PROXY ? 1 : false);
  app.use(requestIdMiddleware);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'https://res.cloudinary.com', 'blob:'],
          fontSrc: ["'self'", 'data:'],
          connectSrc: ["'self'"],
          frameSrc: ["'self'", 'https://res.cloudinary.com'],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          frameAncestors: ["'self'"],
        },
      },
      crossOriginEmbedderPolicy: false,
    }),
  );

  app.use(
    cors((req, callback) => {
      const origin = req.header('Origin');
      const host = req.header('Host');
      // Same-host Origin headers are sent by browsers on <script crossorigin> / <link crossorigin>.
      const isSameHost = Boolean(
        origin && host && (origin === `https://${host}` || origin === `http://${host}`),
      );
      if (!origin || isSameHost || env.allowedOrigins.includes(origin)) {
        callback(null, { origin: true, credentials: true });
      } else {
        callback(new Error('Origin not allowed by CORS'));
      }
    }),
  );

  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  if (!env.isTest) {
    app.use(
      pinoHttp({
        logger,
        genReqId: (req) => (req as express.Request).requestId,
      }),
    );
  }

  // Operational routes
  app.get('/api/v1/health', (_req, res) => {
    res.json({ success: true, data: { status: 'ok', timestamp: new Date().toISOString() } });
  });

  app.get('/api/v1/ready', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ success: true, data: { status: 'ready', database: 'connected' } });
    } catch {
      res.status(503).json({
        success: false,
        error: { code: 'DB_UNAVAILABLE', message: 'Database connection check failed' },
      });
    }
  });

  // API v1
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/public', publicRouter);
  app.use('/api/v1/analytics', analyticsPublicRouter);
  app.use('/api/v1/admin/analytics', analyticsAdminRouter);
  app.use('/api/v1/admin/messages', contactAdminRouter);
  app.use('/api/v1/admin/media', mediaAdminRouter);
  app.use('/api/v1/admin/resume', resumeAdminRouter);
  app.use('/api/v1/admin', contentAdminRouter);
  app.use('/api/v1/api-docs', docsRouter);

  // SEO endpoints
  app.use('/', seoRouter);

  // Serve built frontend in production (or when dist exists) with dynamic DB-backed SEO injection
  const webDistDir = path.resolve(process.cwd(), '../web/dist');
  if (fs.existsSync(webDistDir)) {
    app.use(
      express.static(webDistDir, {
        index: false,
        maxAge: '7d',
      }),
    );
    app.get('*', async (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const served = await serveDynamicSeoHtml(webDistDir, req, res);
      if (!served) next();
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
