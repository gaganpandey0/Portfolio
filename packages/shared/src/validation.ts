import { z } from 'zod';
import {
  ANALYTICS_EVENT_TYPES,
  CONTACT_STATUSES,
  CONTENT_STATUSES,
  PROJECT_TYPES,
  PROJECT_WORK_STATUSES,
} from './constants.js';

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isSafeUrl(raw: string): boolean {
  const value = raw.trim();
  if (!value) return false;
  if (value.startsWith('/') && !value.startsWith('//')) return true;
  try {
    const parsed = new URL(value);
    return ['http:', 'https:', 'mailto:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}

export const safeUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .refine(isSafeUrl, 'URL must use http, https, mailto, or a safe relative path');

export const optionalSafeUrlSchema = z
  .union([safeUrlSchema, z.literal(''), z.null(), z.undefined()])
  .transform((val) => (val === '' || val === undefined ? null : val));

export const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(120)
  .regex(SLUG_REGEX, 'Slug must contain lowercase letters, numbers, and hyphens only');

/** Neutralizes spreadsheet formula injection by prefixing dangerous leading characters. */
export function sanitizeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(128),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z
    .string()
    .min(12, 'Password must be at least 12 characters')
    .max(128)
    .regex(/[A-Z]/, 'Password must include an uppercase letter')
    .regex(/[a-z]/, 'Password must include a lowercase letter')
    .regex(/[0-9]/, 'Password must include a number'),
});

export const contactSubmitSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  subject: z.string().trim().min(2).max(200),
  message: z.string().trim().min(10).max(5000),
  website: z.string().max(0).optional(), // Honeypot: must stay empty
});

export const contactUpdateSchema = z.object({
  status: z.enum(CONTACT_STATUSES).optional(),
  isRead: z.boolean().optional(),
});

export const consentSchema = z.object({
  analyticsAccepted: z.boolean(),
});

export const sessionInitSchema = z.object({
  landingPage: z.string().trim().min(1).max(256).startsWith('/'),
  referrer: z.string().trim().max(512).optional().nullable(),
  utmSource: z.string().trim().max(64).optional().nullable(),
  utmMedium: z.string().trim().max(64).optional().nullable(),
  utmCampaign: z.string().trim().max(64).optional().nullable(),
});

const eventMetadataSchemas = {
  PAGE_VIEW: z.object({ title: z.string().max(160).optional() }),
  SECTION_VIEW: z.object({ sectionKey: z.string().max(64) }),
  EXPERIENCE_EXPAND: z.object({ experienceId: z.string().uuid(), company: z.string().max(120) }),
  PROJECT_VIEW: z.object({ projectId: z.string().uuid().optional(), slug: z.string().max(120) }),
  PROJECT_FILTER: z.object({
    projectType: z.string().max(40).optional(),
    technology: z.string().max(60).optional(),
    search: z.string().max(80).optional(),
  }),
  CASE_STUDY_VIEW: z.object({
    caseStudyId: z.string().uuid().optional(),
    slug: z.string().max(120),
  }),
  SKILL_VIEW: z.object({ skillId: z.string().uuid().optional(), skillName: z.string().max(80) }),
  BLOG_VIEW: z.object({ postId: z.string().uuid().optional(), slug: z.string().max(120) }),
  RESUME_VIEW: z.object({
    resumeId: z.string().uuid().optional(),
    source: z.string().max(64).optional(),
  }),
  RESUME_DOWNLOAD: z.object({
    resumeId: z.string().uuid().optional(),
    source: z.string().max(64).optional(),
  }),
  SOCIAL_LINK_CLICK: z.object({
    platform: z.string().max(40),
    label: z.string().max(80).optional(),
  }),
  CONTACT_SUBMIT_SUCCESS: z.object({ source: z.string().max(64).optional() }),
  CERTIFICATE_VIEW: z.object({ certificationId: z.string().uuid(), title: z.string().max(160) }),
  COMMAND_PALETTE_OPEN: z.object({ trigger: z.enum(['shortcut', 'button', 'mobile']).optional() }),
  TERMINAL_OPEN: z.object({ trigger: z.string().max(40).optional() }),
  ENGAGEMENT_HEARTBEAT: z.object({ seconds: z.number().int().min(1).max(60) }),
} as const;

export const analyticsEventSchema = z
  .object({
    clientEventId: z.string().uuid(),
    eventType: z.enum(ANALYTICS_EVENT_TYPES),
    pagePath: z.string().trim().min(1).max(256).startsWith('/'),
    entityType: z.string().trim().max(40).optional().nullable(),
    entityId: z.string().uuid().optional().nullable(),
    metadata: z.record(z.unknown()).optional(),
  })
  .superRefine((data, ctx) => {
    const schema = eventMetadataSchemas[data.eventType];
    const parsed = schema.safeParse(data.metadata ?? {});
    if (!parsed.success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['metadata'],
        message: `Invalid metadata for ${data.eventType}`,
      });
    }
  });

export const analyticsBatchSchema = z.object({
  events: z.array(analyticsEventSchema).min(1).max(25),
});

export const heartbeatSchema = z.object({
  pagePath: z.string().trim().min(1).max(256).startsWith('/'),
  seconds: z.number().int().min(1).max(60),
});

export const diagramNodeSchema = z.object({
  id: z.string().trim().min(1).max(40),
  label: z.string().trim().min(1).max(80),
  role: z.string().trim().max(120).optional(),
  description: z.string().trim().max(300),
  x: z.number().min(0).max(1000),
  y: z.number().min(0).max(600),
  layer: z.enum(['client', 'api', 'worker', 'data', 'external']).default('api'),
});

export const diagramEdgeSchema = z.object({
  id: z.string().trim().min(1).max(40),
  from: z.string().trim().min(1).max(40),
  to: z.string().trim().min(1).max(40),
  label: z.string().trim().max(80).optional(),
});

export const diagramConfigSchema = z.object({
  title: z.string().trim().min(1).max(120),
  summary: z.string().trim().max(300),
  nodes: z.array(diagramNodeSchema).min(2).max(16),
  edges: z.array(diagramEdgeSchema).min(1).max(24),
  steps: z
    .array(
      z.object({
        title: z.string().trim().max(80),
        description: z.string().trim().max(260),
        activeNodeIds: z.array(z.string()).min(1),
        activeEdgeIds: z.array(z.string()).default([]),
      }),
    )
    .default([]),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  headline: z.string().trim().min(2).max(200),
  designation: z.string().trim().min(2).max(120),
  currentCompany: z.string().trim().max(120),
  shortBio: z.string().trim().min(10).max(600),
  longBio: z.string().trim().min(10).max(5000),
  location: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  profileMediaId: z.string().uuid().nullable().optional(),
  availabilityStatus: z.string().trim().max(120),
  showAvailability: z.boolean(),
});

export const socialLinkSchema = z.object({
  platform: z.string().trim().min(1).max(40),
  label: z.string().trim().min(1).max(80),
  url: safeUrlSchema,
  icon: z.string().trim().max(40).default('link'),
  displayOrder: z.number().int().min(0).default(0),
  isVisible: z.boolean().default(true),
});

export const sectionUpdateSchema = z.object({
  heading: z.string().trim().min(1).max(120),
  description: z.string().trim().max(400).nullable().optional(),
  displayOrder: z.number().int().min(0).optional(),
  isVisible: z.boolean().optional(),
  showInNavigation: z.boolean().optional(),
  configurationJson: z.record(z.unknown()).optional(),
});

export const projectInputSchema = z.object({
  slug: slugSchema,
  title: z.string().trim().min(2).max(140),
  shortDescription: z.string().trim().min(10).max(320),
  projectType: z.enum(PROJECT_TYPES),
  projectStatus: z.enum(PROJECT_WORK_STATUSES),
  role: z.string().trim().min(2).max(120),
  coverMediaId: z.string().uuid().nullable().optional(),
  problemStatement: z.string().trim().max(3000).nullable().optional(),
  solution: z.string().trim().max(3000).nullable().optional(),
  description: z.string().trim().min(10).max(10000),
  architectureJson: diagramConfigSchema.nullable().optional(),
  challengesJson: z
    .array(
      z.object({
        challenge: z.string().trim().min(2).max(400),
        solution: z.string().trim().min(2).max(600),
        tradeOff: z.string().trim().max(400).optional(),
      }),
    )
    .optional(),
  results: z.string().trim().max(2000).nullable().optional(),
  githubUrl: optionalSafeUrlSchema,
  liveUrl: optionalSafeUrlSchema,
  isFeatured: z.boolean().default(false),
  displayOrder: z.number().int().min(0).default(0),
  skillIds: z.array(z.string().uuid()).optional(),
  features: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(120),
        description: z.string().trim().min(1).max(400),
      }),
    )
    .optional(),
  imageIds: z
    .array(
      z.object({
        mediaId: z.string().uuid(),
        caption: z.string().trim().max(200).optional(),
      }),
    )
    .optional(),
  expectedVersion: z.number().int().optional(),
});

export const caseStudyInputSchema = z.object({
  slug: slugSchema,
  title: z.string().trim().min(3).max(160),
  summary: z.string().trim().min(10).max(400),
  engineeringDomain: z.string().trim().min(2).max(100),
  experienceId: z.string().uuid().nullable().optional(),
  contributionId: z.string().uuid().nullable().optional(),
  projectId: z.string().uuid().nullable().optional(),
  coverMediaId: z.string().uuid().nullable().optional(),
  contentJson: z.object({
    problemStatement: z.string().trim().min(10).max(4000),
    previousImplementation: z.string().trim().max(3000).optional(),
    constraints: z.array(z.string().trim().max(300)).optional(),
    proposedApproach: z.string().trim().min(10).max(4000),
    implementation: z.string().trim().max(6000).optional(),
    technicalTradeOffs: z.array(z.string().trim().max(400)).optional(),
    results: z.string().trim().max(3000).optional(),
    lessonsLearned: z.array(z.string().trim().max(400)).optional(),
  }),
  architectureJson: diagramConfigSchema.nullable().optional(),
  isFeatured: z.boolean().default(false),
  displayOrder: z.number().int().min(0).default(0),
  skillIds: z.array(z.string().uuid()).optional(),
  metrics: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(120),
        beforeValue: z.string().trim().min(1).max(60),
        afterValue: z.string().trim().min(1).max(60),
        unit: z.string().trim().max(40).optional(),
        description: z.string().trim().max(300).optional(),
      }),
    )
    .optional(),
  expectedVersion: z.number().int().optional(),
});

export const experienceInputSchema = z.object({
  companyName: z.string().trim().min(2).max(120),
  companyWebsite: optionalSafeUrlSchema,
  companyLogoId: z.string().uuid().nullable().optional(),
  designation: z.string().trim().min(2).max(120),
  employmentType: z.string().trim().min(2).max(60),
  location: z.string().trim().min(2).max(120),
  startDate: z.coerce.date(),
  endDate: z.coerce.date().nullable().optional(),
  isCurrent: z.boolean().default(false),
  summary: z.string().trim().min(10).max(1000),
  displayOrder: z.number().int().min(0).default(0),
  skillIds: z.array(z.string().uuid()).optional(),
  achievements: z
    .array(
      z.object({
        title: z.string().trim().min(2).max(160),
        description: z.string().trim().max(500).optional(),
      }),
    )
    .optional(),
  expectedVersion: z.number().int().optional(),
});

export const contributionInputSchema = z.object({
  experienceId: z.string().uuid(),
  title: z.string().trim().min(2).max(140),
  domain: z.string().trim().min(2).max(140),
  summary: z.string().trim().min(5).max(500),
  description: z.string().trim().min(5).max(4000),
  highlights: z.array(z.string().trim().min(2).max(300)).default([]),
  displayOrder: z.number().int().min(0).default(0),
  isVisible: z.boolean().default(true),
  skillIds: z.array(z.string().uuid()).optional(),
});

export const blogPostInputSchema = z.object({
  slug: slugSchema,
  title: z.string().trim().min(3).max(180),
  excerpt: z.string().trim().min(10).max(400),
  contentHtml: z.string().trim().min(10).max(50000),
  coverMediaId: z.string().uuid().nullable().optional(),
  categoryId: z.string().uuid().nullable().optional(),
  seoTitle: z.string().trim().max(120).nullable().optional(),
  seoDescription: z.string().trim().max(240).nullable().optional(),
  tagIds: z.array(z.string().uuid()).optional(),
  expectedVersion: z.number().int().optional(),
});

export const reorderSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().uuid(),
        displayOrder: z.number().int().min(0),
      }),
    )
    .min(1),
});

export const statusEnumSchema = z.enum(CONTENT_STATUSES);
