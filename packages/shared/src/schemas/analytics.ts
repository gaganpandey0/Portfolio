import { z } from 'zod';
import {
  AuditEntityTypeSchema,
  DateRangePresetSchema,
  PortfolioSectionKeySchema,
  ProjectTypeSchema,
  type DeviceType,
  type TrafficSource,
} from '../constants/enums.js';
import { SafeRelativePathSchema, UuidSchema } from './common.js';

const EventBaseFields = {
  clientEventId: UuidSchema,
  pagePath: SafeRelativePathSchema,
  entityType: AuditEntityTypeSchema.optional(),
  entityId: UuidSchema.optional(),
};

export const AnalyticsEventInputSchema = z.discriminatedUnion('eventType', [
  z.object({
    ...EventBaseFields,
    eventType: z.literal('PAGE_VIEW'),
    metadata: z
      .object({
        title: z.string().max(120).optional(),
        referrerHost: z.string().max(120).optional(),
      })
      .strict()
      .default({}),
  }),
  z.object({
    ...EventBaseFields,
    eventType: z.literal('SECTION_VIEW'),
    metadata: z
      .object({
        sectionKey: PortfolioSectionKeySchema,
      })
      .strict(),
  }),
  z.object({
    ...EventBaseFields,
    eventType: z.literal('EXPERIENCE_EXPAND'),
    metadata: z
      .object({
        companyName: z.string().min(1).max(100),
        expanded: z.boolean(),
      })
      .strict(),
  }),
  z.object({
    ...EventBaseFields,
    eventType: z.literal('PROJECT_VIEW'),
    metadata: z
      .object({
        slug: z.string().min(1).max(120),
        title: z.string().min(1).max(150),
      })
      .strict(),
  }),
  z.object({
    ...EventBaseFields,
    eventType: z.literal('PROJECT_FILTER'),
    metadata: z
      .object({
        projectType: ProjectTypeSchema.optional(),
        skillSlug: z.string().max(80).optional(),
        queryLength: z.number().int().min(0).max(100).optional(),
      })
      .strict()
      .default({}),
  }),
  z.object({
    ...EventBaseFields,
    eventType: z.literal('CASE_STUDY_VIEW'),
    metadata: z
      .object({
        slug: z.string().min(1).max(120),
        title: z.string().min(1).max(150),
      })
      .strict(),
  }),
  z.object({
    ...EventBaseFields,
    eventType: z.literal('SKILL_VIEW'),
    metadata: z
      .object({
        skillSlug: z.string().min(1).max(80),
        categorySlug: z.string().max(80).optional(),
      })
      .strict(),
  }),
  z.object({
    ...EventBaseFields,
    eventType: z.literal('BLOG_VIEW'),
    metadata: z
      .object({
        slug: z.string().min(1).max(120),
        title: z.string().min(1).max(150),
      })
      .strict(),
  }),
  z.object({
    ...EventBaseFields,
    eventType: z.literal('RESUME_VIEW'),
    metadata: z
      .object({
        versionNumber: z.number().int().positive().optional(),
      })
      .strict()
      .default({}),
  }),
  z.object({
    ...EventBaseFields,
    eventType: z.literal('RESUME_DOWNLOAD'),
    metadata: z
      .object({
        versionNumber: z.number().int().positive().optional(),
        source: z.enum(['hero', 'resume_page', 'command_palette', 'terminal']),
      })
      .strict(),
  }),
  z.object({
    ...EventBaseFields,
    eventType: z.literal('SOCIAL_LINK_CLICK'),
    metadata: z
      .object({
        platform: z.string().min(1).max(40),
        source: z.enum(['hero', 'contact', 'footer', 'terminal']),
      })
      .strict(),
  }),
  z.object({
    ...EventBaseFields,
    eventType: z.literal('CONTACT_SUBMIT_SUCCESS'),
    metadata: z
      .object({
        source: z.enum(['home_section', 'contact_page']),
      })
      .strict(),
  }),
  z.object({
    ...EventBaseFields,
    eventType: z.literal('CERTIFICATE_VIEW'),
    metadata: z
      .object({
        title: z.string().min(1).max(150),
        issuer: z.string().min(1).max(100),
      })
      .strict(),
  }),
  z.object({
    ...EventBaseFields,
    eventType: z.literal('COMMAND_PALETTE_OPEN'),
    metadata: z
      .object({
        trigger: z.enum(['keyboard', 'header', 'mobile']),
      })
      .strict(),
  }),
  z.object({
    ...EventBaseFields,
    eventType: z.literal('TERMINAL_OPEN'),
    metadata: z
      .object({
        trigger: z.enum(['command_palette', 'button', 'shortcut']),
      })
      .strict(),
  }),
  z.object({
    ...EventBaseFields,
    eventType: z.literal('ENGAGEMENT_HEARTBEAT'),
    metadata: z
      .object({
        activeSeconds: z.number().int().min(1).max(60),
      })
      .strict(),
  }),
]);
export type AnalyticsEventInput = z.infer<typeof AnalyticsEventInputSchema>;

export const AnalyticsEventsBatchSchema = z.union([
  AnalyticsEventInputSchema,
  z.object({
    events: z.array(AnalyticsEventInputSchema).min(1).max(25),
  }),
]);
export type AnalyticsEventsBatchInput = z.infer<typeof AnalyticsEventsBatchSchema>;

export const AnalyticsConsentInputSchema = z.object({
  analyticsAccepted: z.boolean(),
});
export type AnalyticsConsentInput = z.infer<typeof AnalyticsConsentInputSchema>;

export const AnalyticsSessionInputSchema = z.object({
  landingPage: SafeRelativePathSchema,
  referrer: z.string().max(500).nullable().optional(),
  utmSource: z.string().max(100).nullable().optional(),
  utmMedium: z.string().max(100).nullable().optional(),
  utmCampaign: z.string().max(100).nullable().optional(),
});
export type AnalyticsSessionInput = z.infer<typeof AnalyticsSessionInputSchema>;

export const AnalyticsHeartbeatInputSchema = z.object({
  activeSeconds: z.number().int().min(1).max(60),
  pagePath: SafeRelativePathSchema.optional(),
});
export type AnalyticsHeartbeatInput = z.infer<typeof AnalyticsHeartbeatInputSchema>;

export const AnalyticsDateRangeQuerySchema = z.object({
  preset: DateRangePresetSchema.default('30d'),
  from: z.string().optional(),
  to: z.string().optional(),
  timezone: z.string().min(1).max(80).default('Asia/Kolkata'),
});
export type AnalyticsDateRangeQuery = z.infer<typeof AnalyticsDateRangeQuerySchema>;

export interface AnalyticsOverviewDto {
  range: { from: string; to: string; timezone: string; preset: string };
  totalVisitors: number;
  uniqueVisitors: number;
  returningVisitors: number;
  returningVisitorRate: number;
  sessions: number;
  pageViews: number;
  avgEngagementSeconds: number;
  resumeViews: number;
  resumeDownloads: number;
  projectViews: number;
  caseStudyViews: number;
  socialLinkClicks: number;
  contactConversions: number;
  unreadMessages: number;
  dailySeries: Array<{
    date: string;
    visitors: number;
    sessions: number;
    pageViews: number;
  }>;
}

export interface TrafficBreakdownDto {
  sources: Array<{
    source: TrafficSource;
    sessions: number;
    visitors: number;
    percentage: number;
  }>;
  topReferrers: Array<{ referrer: string; sessions: number }>;
  campaigns: Array<{
    utmSource: string | null;
    utmMedium: string | null;
    utmCampaign: string | null;
    sessions: number;
  }>;
}

export interface DeviceBreakdownDto {
  devices: Array<{ deviceType: DeviceType; sessions: number; percentage: number }>;
  browsers: Array<{ browser: string; sessions: number; percentage: number }>;
  operatingSystems: Array<{ operatingSystem: string; sessions: number; percentage: number }>;
}

export interface PageAnalyticsDto {
  pages: Array<{ pagePath: string; views: number; uniqueSessions: number }>;
  experiences: Array<{ companyName: string; expands: number }>;
  certificates: Array<{ title: string; issuer: string; views: number }>;
  articles: Array<{ slug: string; title: string; views: number }>;
}

export interface ProjectAnalyticsDto {
  projects: Array<{
    entityId: string | null;
    slug: string;
    title: string;
    views: number;
  }>;
  filters: Array<{
    projectType: string | null;
    skillSlug: string | null;
    count: number;
  }>;
}

export interface CaseStudyAnalyticsDto {
  caseStudies: Array<{
    entityId: string | null;
    slug: string;
    title: string;
    views: number;
  }>;
}

export interface ResumeAnalyticsDto {
  views: number;
  downloads: number;
  bySource: Array<{ source: string; count: number }>;
  byVersion: Array<{ versionNumber: number | null; downloads: number; views: number }>;
  trend: Array<{ date: string; views: number; downloads: number }>;
}

export interface VisitorListItemDto {
  id: string;
  pseudonym: string;
  isReturning: boolean;
  sessionCount: number;
  eventCount: number;
  lastDeviceType: DeviceType | null;
  lastBrowser: string | null;
  firstSeenAt: string;
  lastSeenAt: string;
}

export interface VisitorJourneyDto {
  id: string;
  pseudonym: string;
  isReturning: boolean;
  firstSeenAt: string;
  lastSeenAt: string;
  sessions: Array<{
    id: string;
    startedAt: string;
    lastActivityAt: string;
    landingPage: string;
    exitPage: string | null;
    trafficSource: TrafficSource;
    deviceType: DeviceType;
    browser: string;
    operatingSystem: string;
    engagementSeconds: number;
    events: Array<{
      id: string;
      eventType: string;
      pagePath: string;
      metadata: Record<string, unknown> | null;
      createdAt: string;
    }>;
  }>;
}

export interface SessionDetailDto {
  id: string;
  visitorPseudonym: string;
  startedAt: string;
  lastActivityAt: string;
  endedAt: string | null;
  landingPage: string;
  exitPage: string | null;
  referrer: string | null;
  trafficSource: TrafficSource;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  deviceType: DeviceType;
  browser: string;
  operatingSystem: string;
  engagementSeconds: number;
  events: Array<{
    id: string;
    eventType: string;
    pagePath: string;
    entityType: string | null;
    entityId: string | null;
    metadata: Record<string, unknown> | null;
    createdAt: string;
  }>;
}
