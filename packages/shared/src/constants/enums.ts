import { z } from 'zod';

export const CONTENT_STATUSES = ['DRAFT', 'PUBLISHED', 'ARCHIVED'] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];
export const ContentStatusSchema = z.enum(CONTENT_STATUSES);

export const PROJECT_TYPES = ['PERSONAL', 'FREELANCE', 'TEAM', 'OPEN_SOURCE'] as const;
export type ProjectType = (typeof PROJECT_TYPES)[number];
export const ProjectTypeSchema = z.enum(PROJECT_TYPES);

export const PROJECT_LIFECYCLE_STATUSES = [
  'IN_PROGRESS',
  'COMPLETED',
  'MAINTAINED',
  'ARCHIVED',
] as const;
export type ProjectLifecycleStatus = (typeof PROJECT_LIFECYCLE_STATUSES)[number];
export const ProjectLifecycleStatusSchema = z.enum(PROJECT_LIFECYCLE_STATUSES);

export const LEARNING_STATUSES = ['CURRENTLY_LEARNING', 'EXPLORING', 'COMPLETED'] as const;
export type LearningStatus = (typeof LEARNING_STATUSES)[number];
export const LearningStatusSchema = z.enum(LEARNING_STATUSES);

export const ACHIEVEMENT_TYPES = ['METRIC', 'HACKATHON', 'CODING_BADGE', 'AWARD', 'OTHER'] as const;
export type AchievementType = (typeof ACHIEVEMENT_TYPES)[number];
export const AchievementTypeSchema = z.enum(ACHIEVEMENT_TYPES);

export const CONTACT_STATUSES = ['NEW', 'READ', 'REPLIED', 'ARCHIVED'] as const;
export type ContactStatus = (typeof CONTACT_STATUSES)[number];
export const ContactStatusSchema = z.enum(CONTACT_STATUSES);

export const PUBLISHABLE_ENTITY_TYPES = [
  'PROFILE',
  'EXPERIENCE',
  'PROJECT',
  'CASE_STUDY',
  'EDUCATION',
  'CERTIFICATION',
  'ACHIEVEMENT',
  'BLOG_POST',
] as const;
export type PublishableEntityType = (typeof PUBLISHABLE_ENTITY_TYPES)[number];
export const PublishableEntityTypeSchema = z.enum(PUBLISHABLE_ENTITY_TYPES);

export const AUDIT_ENTITY_TYPES = [
  ...PUBLISHABLE_ENTITY_TYPES,
  'AUTH',
  'RESUME_VERSION',
  'MEDIA_ASSET',
  'CONTACT_MESSAGE',
  'SITE_SETTING',
  'SKILL',
  'SKILL_CATEGORY',
  'CONTRIBUTION',
  'PERSONAL_INTEREST',
  'LEARNING_ITEM',
  'BLOG_CATEGORY',
  'TAG',
  'SECTION',
] as const;
export type AuditEntityType = (typeof AUDIT_ENTITY_TYPES)[number];
export const AuditEntityTypeSchema = z.enum(AUDIT_ENTITY_TYPES);

export const TRAFFIC_SOURCES = ['DIRECT', 'SEARCH', 'SOCIAL', 'REFERRAL', 'CAMPAIGN'] as const;
export type TrafficSource = (typeof TRAFFIC_SOURCES)[number];
export const TrafficSourceSchema = z.enum(TRAFFIC_SOURCES);

export const DEVICE_TYPES = ['DESKTOP', 'MOBILE', 'TABLET', 'OTHER'] as const;
export type DeviceType = (typeof DEVICE_TYPES)[number];
export const DeviceTypeSchema = z.enum(DEVICE_TYPES);

export const PORTFOLIO_SECTION_KEYS = [
  'hero',
  'impact',
  'experience',
  'projects',
  'case_studies',
  'skills',
  'developer_activity',
  'education',
  'certifications',
  'achievements',
  'about',
  'blog',
  'contact',
] as const;
export type PortfolioSectionKey = (typeof PORTFOLIO_SECTION_KEYS)[number];
export const PortfolioSectionKeySchema = z.enum(PORTFOLIO_SECTION_KEYS);

export const ANALYTICS_EVENT_TYPES = [
  'PAGE_VIEW',
  'SECTION_VIEW',
  'EXPERIENCE_EXPAND',
  'PROJECT_VIEW',
  'PROJECT_FILTER',
  'CASE_STUDY_VIEW',
  'SKILL_VIEW',
  'BLOG_VIEW',
  'RESUME_VIEW',
  'RESUME_DOWNLOAD',
  'SOCIAL_LINK_CLICK',
  'CONTACT_SUBMIT_SUCCESS',
  'CERTIFICATE_VIEW',
  'COMMAND_PALETTE_OPEN',
  'TERMINAL_OPEN',
  'ENGAGEMENT_HEARTBEAT',
] as const;
export type AnalyticsEventType = (typeof ANALYTICS_EVENT_TYPES)[number];
export const AnalyticsEventTypeSchema = z.enum(ANALYTICS_EVENT_TYPES);

export const DATE_RANGE_PRESETS = ['today', '7d', '30d', '90d', 'custom'] as const;
export type DateRangePreset = (typeof DATE_RANGE_PRESETS)[number];
export const DateRangePresetSchema = z.enum(DATE_RANGE_PRESETS);

export const DEFAULT_REPORTING_TIMEZONE = 'Asia/Kolkata';

export const ALLOWED_UPLOAD_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'application/pdf',
] as const;
export type AllowedUploadMimeType = (typeof ALLOWED_UPLOAD_MIME_TYPES)[number];

export const MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
