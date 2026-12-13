import { Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import { env } from '../../config/env.js';
import { requireAdmin } from '../../middleware/auth.js';

const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Gagan Pandey Portfolio & GP Studio API',
    version: '1.0.0',
    description:
      'Versioned REST API for Gagan Pandey public portfolio, privacy-first visitor analytics, and GP Studio CMS.',
  },
  servers: [{ url: '/api/v1' }],
  paths: {
    '/health': { get: { summary: 'Liveness check', responses: { '200': { description: 'OK' } } } },
    '/ready': {
      get: {
        summary: 'Readiness check (PostgreSQL)',
        responses: { '200': { description: 'Ready' } },
      },
    },
    '/public/portfolio': {
      get: {
        summary: 'Aggregated published portfolio payload',
        responses: { '200': { description: 'Published portfolio sections and content' } },
      },
    },
    '/public/projects': {
      get: { summary: 'List published projects', responses: { '200': { description: 'OK' } } },
    },
    '/public/projects/{slug}': {
      get: {
        summary: 'Get published project by slug',
        parameters: [{ name: 'slug', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'OK' }, '404': { description: 'Not found' } },
      },
    },
    '/public/case-studies': {
      get: { summary: 'List published case studies', responses: { '200': { description: 'OK' } } },
    },
    '/public/case-studies/{slug}': {
      get: {
        summary: 'Get published case study by slug',
        parameters: [{ name: 'slug', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'OK' }, '404': { description: 'Not found' } },
      },
    },
    '/public/resume': {
      get: {
        summary: 'Get active published resume metadata',
        responses: { '200': { description: 'OK' } },
      },
    },
    '/public/resume/download': {
      get: {
        summary: 'Download active published resume PDF',
        responses: { '200': { description: 'PDF' } },
      },
    },
    '/public/contact': {
      post: { summary: 'Submit contact message', responses: { '201': { description: 'Created' } } },
    },
    '/analytics/consent': {
      post: {
        summary: 'Set analytics cookie consent',
        responses: { '200': { description: 'OK' } },
      },
      delete: {
        summary: 'Withdraw consent & clear cookies',
        responses: { '200': { description: 'OK' } },
      },
    },
    '/analytics/session': {
      post: {
        summary: 'Initialize or resume anonymous analytics session',
        responses: { '200': { description: 'OK' } },
      },
    },
    '/analytics/events': {
      post: {
        summary: 'Record validated analytics events',
        responses: { '201': { description: 'Recorded' } },
      },
    },
    '/auth/login': {
      post: {
        summary: 'Administrator login',
        responses: { '200': { description: 'Authenticated' } },
      },
    },
    '/auth/refresh': {
      post: { summary: 'Rotate refresh token', responses: { '200': { description: 'Rotated' } } },
    },
    '/admin/analytics/overview': {
      get: { summary: 'Admin analytics overview', responses: { '200': { description: 'OK' } } },
    },
  },
};

export const docsRouter = Router();

// Protect API docs in production so administrative endpoints aren't publicly exposed.
if (env.isProduction) {
  docsRouter.use(requireAdmin);
}

docsRouter.get('/openapi.json', (_req, res) => {
  res.json(openApiSpec);
});

docsRouter.use('/', swaggerUi.serve, swaggerUi.setup(openApiSpec));
