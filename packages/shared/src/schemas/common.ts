import { z } from 'zod';

export const UuidSchema = z.string().uuid();

export const SlugSchema = z
  .string()
  .trim()
  .min(1, 'Slug is required')
  .max(120, 'Slug must be at most 120 characters')
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must contain lowercase letters, numbers, and hyphens');

export const SafeExternalUrlSchema = z
  .string()
  .trim()
  .max(500, 'URL must be at most 500 characters')
  .refine((val) => {
    try {
      const parsed = new URL(val);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }, 'URL must use http:// or https://');

export const SafeSocialUrlSchema = z
  .string()
  .trim()
  .max(500, 'URL must be at most 500 characters')
  .refine((val) => {
    try {
      const parsed = new URL(val);
      return (
        parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:'
      );
    } catch {
      return false;
    }
  }, 'URL must use https://, http://, or mailto:');

export function isSafeUrl(raw: string): boolean {
  const value = raw.trim();
  if (!value) return false;
  if (value.startsWith('/') && !value.startsWith('//')) return true;
  try {
    const parsed = new URL(value);
    return (
      parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:'
    );
  } catch {
    return false;
  }
}

/** Neutralizes spreadsheet formula injection by prefixing dangerous leading characters. */
export function sanitizeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export const SafeRelativePathSchema = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .refine(
    (val) =>
      val.startsWith('/') && !val.startsWith('//') && !val.includes('..') && !val.includes('?'),
    'Path must be a sanitized relative path starting with / without query parameters',
  );

export const IsoDateStringSchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid date string');

export const PaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;

export const ReorderItemSchema = z.object({
  id: UuidSchema,
  displayOrder: z.number().int().min(0).max(10000),
});

export const ReorderInputSchema = z.object({
  items: z.array(ReorderItemSchema).min(1).max(200),
});
export type ReorderInput = z.infer<typeof ReorderInputSchema>;

export const RestoreRevisionInputSchema = z.object({
  mode: z.enum(['DRAFT', 'PUBLISH']).default('DRAFT'),
});
export type RestoreRevisionInput = z.infer<typeof RestoreRevisionInputSchema>;

// Interactive Architecture Diagram Schema (declarative JSON, no arbitrary code)
export const DiagramNodeSchema = z.object({
  id: z.string().min(1).max(40),
  label: z.string().min(1).max(60),
  sublabel: z.string().max(80).optional(),
  category: z.enum(['client', 'api', 'service', 'database', 'queue', 'external', 'storage']),
  x: z.number().min(0).max(1000),
  y: z.number().min(0).max(600),
  description: z.string().min(1).max(300),
});
export type DiagramNode = z.infer<typeof DiagramNodeSchema>;

export const DiagramEdgeSchema = z.object({
  id: z.string().min(1).max(40),
  from: z.string().min(1).max(40),
  to: z.string().min(1).max(40),
  label: z.string().max(60).optional(),
  animated: z.boolean().default(true),
  stepOrder: z.number().int().min(1).max(50),
});
export type DiagramEdge = z.infer<typeof DiagramEdgeSchema>;

export const DiagramStepSchema = z.object({
  step: z.number().int().min(1).max(50),
  title: z.string().min(1).max(80),
  description: z.string().min(1).max(300),
  highlightNodeIds: z.array(z.string()).default([]),
  highlightEdgeIds: z.array(z.string()).default([]),
});
export type DiagramStep = z.infer<typeof DiagramStepSchema>;

export const ArchitectureDiagramSchema = z.object({
  title: z.string().min(1).max(120),
  altText: z.string().min(1).max(400),
  viewBox: z
    .object({
      width: z.number().int().positive(),
      height: z.number().int().positive(),
    })
    .default({ width: 800, height: 360 }),
  nodes: z.array(DiagramNodeSchema).min(1).max(24),
  edges: z.array(DiagramEdgeSchema).max(40),
  steps: z.array(DiagramStepSchema).max(20).default([]),
});
export type ArchitectureDiagram = z.infer<typeof ArchitectureDiagramSchema>;

// Rich-text document schema (sanitized HTML and/or allowlisted Tiptap JSON + plain text fallback)
export interface RichTextMark {
  type: 'bold' | 'italic' | 'code' | 'link' | 'strike';
  attrs?: {
    href?: string;
    target?: string | null;
    rel?: string | null;
  };
}

export const RichTextMarkSchema: z.ZodType<RichTextMark> = z.object({
  type: z.enum(['bold', 'italic', 'code', 'link', 'strike']),
  attrs: z
    .object({
      href: SafeSocialUrlSchema.optional(),
      target: z.enum(['_blank', '_self']).nullable().optional(),
      rel: z.string().max(80).nullable().optional(),
    })
    .optional(),
});

export interface RichTextNode {
  type:
    | 'doc'
    | 'paragraph'
    | 'heading'
    | 'bulletList'
    | 'orderedList'
    | 'listItem'
    | 'blockquote'
    | 'codeBlock'
    | 'horizontalRule'
    | 'hardBreak'
    | 'text'
    | 'image';
  attrs?: Record<string, string | number | boolean | null>;
  text?: string;
  marks?: RichTextMark[];
  content?: RichTextNode[];
}

export const RichTextNodeSchema: z.ZodType<RichTextNode> = z.lazy(() =>
  z.object({
    type: z.enum([
      'doc',
      'paragraph',
      'heading',
      'bulletList',
      'orderedList',
      'listItem',
      'blockquote',
      'codeBlock',
      'horizontalRule',
      'hardBreak',
      'text',
      'image',
    ]),
    attrs: z
      .record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()]))
      .optional(),
    text: z.string().max(50000).optional(),
    marks: z.array(RichTextMarkSchema).max(10).optional(),
    content: z.array(RichTextNodeSchema).max(1000).optional(),
  }),
);

export const RichTextDocSchema = z
  .object({
    html: z.string().max(100_000).optional(),
    doc: RichTextNodeSchema.optional(),
    text: z.string().max(100_000).optional(),
  })
  .refine(
    (val) => Boolean(val.html || val.doc || val.text),
    'Rich text document must contain html, doc, or text content',
  );
export type RichTextDoc = z.infer<typeof RichTextDocSchema>;

// Case study structured content schema
export const CaseStudyContentSchema = z.object({
  problemStatement: z.string().max(10000).optional(),
  previousImplementation: z.string().max(10000).optional(),
  constraints: z.array(z.string().min(1).max(500)).max(20).optional(),
  proposedApproach: z.string().max(10000).optional(),
  architecture: z.string().max(10000).optional(),
  implementation: z.string().max(15000).optional(),
  tradeOffs: z.array(z.string().min(1).max(500)).max(20).optional(),
  results: z.string().max(10000).optional(),
  lessonsLearned: z.array(z.string().min(1).max(500)).max(20).optional(),
});
export type CaseStudyContent = z.infer<typeof CaseStudyContentSchema>;

// Site settings schemas
export const AppearanceSettingsSchema = z.object({
  defaultTheme: z.enum(['light', 'dark', 'system']).default('system'),
  showIndoreLocalTime: z.boolean().default(true),
  showAvailabilityBadge: z.boolean().default(true),
  accentPreset: z.enum(['forest', 'emerald', 'slate']).default('forest'),
});
export type AppearanceSettings = z.infer<typeof AppearanceSettingsSchema>;

export const AnalyticsSettingsSchema = z.object({
  enabled: z.boolean().default(true),
  sessionTimeoutMinutes: z.number().int().min(5).max(120).default(30),
  anonymizeVisitors: z.boolean().default(true),
});
export type AnalyticsSettings = z.infer<typeof AnalyticsSettingsSchema>;

export const RetentionSettingsSchema = z.object({
  analyticsEventRetentionDays: z.number().int().min(7).max(730).default(90),
  analyticsSessionRetentionDays: z.number().int().min(7).max(730).default(180),
  analyticsVisitorRetentionDays: z.number().int().min(7).max(730).default(180),
  contactRetentionDays: z.number().int().min(30).max(1825).default(365),
  auditLogRetentionDays: z.number().int().min(30).max(1825).default(365),
});
export type RetentionSettings = z.infer<typeof RetentionSettingsSchema>;

export const SeoSettingsSchema = z.object({
  siteTitle: z.string().min(1).max(120),
  siteDescription: z.string().min(1).max(320),
  siteUrl: SafeExternalUrlSchema,
  defaultOgImageUrl: SafeExternalUrlSchema.nullable().optional(),
  twitterHandle: z.string().max(60).nullable().optional(),
});
export type SeoSettings = z.infer<typeof SeoSettingsSchema>;

export const LeetCodeStatsSchema = z.object({
  profileUrl: SafeExternalUrlSchema,
  username: z.string().min(1).max(80),
  problemsSolved: z.number().int().min(0).max(10000),
  badges: z.array(z.string().min(1).max(80)).max(20),
  updatedAt: z.string().optional(),
});
export type LeetCodeStats = z.infer<typeof LeetCodeStatsSchema>;

export const SITE_SETTING_KEYS = [
  'appearance',
  'analytics',
  'retention',
  'seo',
  'leetcode_stats',
] as const;
export type SiteSettingKey = (typeof SITE_SETTING_KEYS)[number];
export const SiteSettingKeySchema = z.enum(SITE_SETTING_KEYS);

export const SiteSettingsSchemas = {
  appearance: AppearanceSettingsSchema,
  analytics: AnalyticsSettingsSchema,
  retention: RetentionSettingsSchema,
  seo: SeoSettingsSchema,
  leetcode_stats: LeetCodeStatsSchema,
} as const;

export const UpdateSiteSettingInputSchema = z.discriminatedUnion('key', [
  z.object({ key: z.literal('appearance'), value: AppearanceSettingsSchema }),
  z.object({ key: z.literal('analytics'), value: AnalyticsSettingsSchema }),
  z.object({ key: z.literal('retention'), value: RetentionSettingsSchema }),
  z.object({ key: z.literal('seo'), value: SeoSettingsSchema }),
  z.object({ key: z.literal('leetcode_stats'), value: LeetCodeStatsSchema }),
]);
export type UpdateSiteSettingInput = z.infer<typeof UpdateSiteSettingInputSchema>;
