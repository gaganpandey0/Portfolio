export const CONTENT_STATUSES = ['DRAFT', 'PUBLISHED', 'ARCHIVED'] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

export const PROJECT_TYPES = ['PERSONAL', 'FREELANCE', 'TEAM', 'OPEN_SOURCE'] as const;
export type ProjectType = (typeof PROJECT_TYPES)[number];

export const PROJECT_WORK_STATUSES = [
  'IN_PROGRESS',
  'COMPLETED',
  'MAINTAINED',
  'ARCHIVED',
] as const;
export type ProjectWorkStatus = (typeof PROJECT_WORK_STATUSES)[number];

export const CONTACT_STATUSES = ['NEW', 'READ', 'REPLIED', 'ARCHIVED'] as const;
export type ContactMessageStatus = (typeof CONTACT_STATUSES)[number];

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

export const TRAFFIC_SOURCES = ['DIRECT', 'SEARCH', 'SOCIAL', 'REFERRAL', 'CAMPAIGN'] as const;
export type TrafficSource = (typeof TRAFFIC_SOURCES)[number];

export const PUBLISHABLE_ENTITY_TYPES = [
  'EXPERIENCE',
  'PROJECT',
  'CASE_STUDY',
  'BLOG_POST',
  'EDUCATION',
  'CERTIFICATION',
  'ACHIEVEMENT',
] as const;
export type PublishableEntityType = (typeof PUBLISHABLE_ENTITY_TYPES)[number];

export const DEFAULT_REPORTING_TIMEZONE = 'Asia/Kolkata';

export const ALLOWED_UPLOAD_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'application/pdf',
] as const;

export const MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
