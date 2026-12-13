import { z } from 'zod';
import {
  AchievementTypeSchema,
  AuditEntityTypeSchema,
  ContactStatusSchema,
  ContentStatusSchema,
  LearningStatusSchema,
  ProjectLifecycleStatusSchema,
  ProjectTypeSchema,
  type AchievementType,
  type AuditEntityType,
  type ContactStatus,
  type ContentStatus,
  type LearningStatus,
  type PortfolioSectionKey,
  type ProjectLifecycleStatus,
  type ProjectType,
  type PublishableEntityType,
} from '../constants/enums.js';
import {
  ArchitectureDiagramSchema,
  CaseStudyContentSchema,
  IsoDateStringSchema,
  PaginationQuerySchema,
  RichTextDocSchema,
  SafeExternalUrlSchema,
  SafeSocialUrlSchema,
  SlugSchema,
  UuidSchema,
  type AppearanceSettings,
  type ArchitectureDiagram,
  type CaseStudyContent,
  type LeetCodeStats,
  type RichTextDoc,
  type SeoSettings,
} from './common.js';
import type { AnalyticsOverviewDto } from './analytics.js';

// ============================================================================
// Auth
// ============================================================================

export const LoginInputSchema = z.object({
  email: z.string().trim().email('Valid email is required').max(160),
  password: z.string().min(1, 'Password is required').max(200),
});
export type LoginInput = z.infer<typeof LoginInputSchema>;

export const ChangePasswordInputSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required').max(200),
  newPassword: z.string().min(12, 'New password must be at least 12 characters').max(200),
});
export type ChangePasswordInput = z.infer<typeof ChangePasswordInputSchema>;

export interface AuthUserDto {
  id: string;
  email: string;
  displayName: string;
  lastLoginAt: string | null;
}

export interface CsrfResponseDto {
  csrfToken: string;
}

// ============================================================================
// Media Assets
// ============================================================================

export const UpdateMediaInputSchema = z.object({
  altText: z.string().trim().max(300).nullable().optional(),
  caption: z.string().trim().max(500).nullable().optional(),
});
export type UpdateMediaInput = z.infer<typeof UpdateMediaInputSchema>;

export const MediaListQuerySchema = PaginationQuerySchema.extend({
  search: z.string().trim().max(120).optional(),
  mimeType: z.string().trim().max(120).optional(),
});
export type MediaListQuery = z.infer<typeof MediaListQuerySchema>;

export interface MediaAssetDto {
  id: string;
  storageProvider: string;
  storageIdentifier: string;
  url: string;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  width: number | null;
  height: number | null;
  altText: string | null;
  caption: string | null;
  createdAt: string;
  usageCount?: number;
}

export interface PublicMediaDto {
  id: string;
  url: string;
  mimeType: string;
  width: number | null;
  height: number | null;
  altText: string | null;
  caption: string | null;
}

// ============================================================================
// Revisions
// ============================================================================

export interface ContentRevisionDto {
  id: string;
  entityType: PublishableEntityType;
  entityId: string;
  revisionNumber: number;
  snapshotJson: Record<string, unknown>;
  createdBy: string | null;
  createdAt: string;
  publishedAt: string | null;
}

// ============================================================================
// Profile & Social Links
// ============================================================================

export const SocialLinkInputSchema = z.object({
  id: UuidSchema.optional(),
  platform: z.string().trim().min(1).max(40),
  label: z.string().trim().min(1).max(80),
  url: SafeSocialUrlSchema,
  icon: z.string().trim().min(1).max(60),
  displayOrder: z.number().int().min(0).max(1000).default(0),
  isVisible: z.boolean().default(true),
});
export type SocialLinkInput = z.infer<typeof SocialLinkInputSchema>;

export const UpdateProfileInputSchema = z.object({
  version: z.number().int().positive(),
  fullName: z.string().trim().min(1).max(120),
  headline: z.string().trim().min(1).max(200),
  designation: z.string().trim().min(1).max(120),
  currentCompany: z.string().trim().max(120).nullable().optional(),
  shortBio: z.string().trim().min(1).max(1000),
  longBio: z.string().trim().max(10000).nullable().optional(),
  location: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(160),
  profileMediaId: UuidSchema.nullable().optional(),
  availabilityStatus: z.string().trim().max(120).nullable().optional(),
  showAvailability: z.boolean().default(true),
  socialLinks: z.array(SocialLinkInputSchema).max(20).optional(),
});
export type UpdateProfileInput = z.infer<typeof UpdateProfileInputSchema>;

export interface SocialLinkDto {
  id: string;
  profileId: string;
  platform: string;
  label: string;
  url: string;
  icon: string;
  displayOrder: number;
  isVisible: boolean;
}

export interface ProfileDto {
  id: string;
  fullName: string;
  headline: string;
  designation: string;
  currentCompany: string | null;
  shortBio: string;
  longBio: string | null;
  location: string;
  email: string;
  profileMediaId: string | null;
  profileMedia: PublicMediaDto | null;
  availabilityStatus: string | null;
  showAvailability: boolean;
  status: ContentStatus;
  version: number;
  publishedRevisionId: string | null;
  publishedAt: string | null;
  hasUnpublishedChanges: boolean;
  createdAt: string;
  updatedAt: string;
  socialLinks: SocialLinkDto[];
}

export interface PublicProfileDto {
  id: string;
  fullName: string;
  headline: string;
  designation: string;
  currentCompany: string | null;
  shortBio: string;
  longBio: string | null;
  location: string;
  email: string;
  profileMedia: PublicMediaDto | null;
  availabilityStatus: string | null;
  showAvailability: boolean;
  socialLinks: Array<Omit<SocialLinkDto, 'profileId'>>;
  publishedAt: string;
}

// ============================================================================
// Skills
// ============================================================================

export const CreateSkillCategoryInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  slug: SlugSchema,
  description: z.string().trim().max(500).nullable().optional(),
  displayOrder: z.number().int().min(0).max(1000).default(0),
  isVisible: z.boolean().default(true),
});
export type CreateSkillCategoryInput = z.infer<typeof CreateSkillCategoryInputSchema>;

export const UpdateSkillCategoryInputSchema = CreateSkillCategoryInputSchema.partial();
export type UpdateSkillCategoryInput = z.infer<typeof UpdateSkillCategoryInputSchema>;

export interface SkillCategoryDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  displayOrder: number;
  isVisible: boolean;
}

export const CreateSkillInputSchema = z.object({
  categoryId: UuidSchema,
  name: z.string().trim().min(1).max(80),
  slug: SlugSchema,
  description: z.string().trim().max(500).nullable().optional(),
  iconKey: z.string().trim().max(60).nullable().optional(),
  displayOrder: z.number().int().min(0).max(1000).default(0),
  isVisible: z.boolean().default(true),
});
export type CreateSkillInput = z.infer<typeof CreateSkillInputSchema>;

export const UpdateSkillInputSchema = CreateSkillInputSchema.partial();
export type UpdateSkillInput = z.infer<typeof UpdateSkillInputSchema>;

export interface SkillDto {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string | null;
  iconKey: string | null;
  displayOrder: number;
  isVisible: boolean;
}

export interface PublicSkillWorkRefDto {
  id: string;
  slug?: string;
  title: string;
  subtitle?: string;
}

export interface PublicSkillDto extends SkillDto {
  projects: PublicSkillWorkRefDto[];
  experiences: PublicSkillWorkRefDto[];
  caseStudies: PublicSkillWorkRefDto[];
}

export interface PublicSkillCategoryDto extends SkillCategoryDto {
  skills: PublicSkillDto[];
}

// ============================================================================
// Experience & Contributions
// ============================================================================

export const ExperienceAchievementInputSchema = z.object({
  id: UuidSchema.optional(),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(1000).nullable().optional(),
  displayOrder: z.number().int().min(0).max(1000).default(0),
});

export const ContributionInputSchema = z.object({
  experienceId: UuidSchema,
  title: z.string().trim().min(1).max(160),
  domain: z.string().trim().min(1).max(160),
  summary: z.string().trim().min(1).max(1000),
  description: z.string().trim().max(10000).nullable().optional(),
  displayOrder: z.number().int().min(0).max(1000).default(0),
  isVisible: z.boolean().default(true),
  skillIds: z.array(UuidSchema).max(50).default([]),
});
export type ContributionInput = z.infer<typeof ContributionInputSchema>;

export const UpdateContributionInputSchema = ContributionInputSchema.partial();
export type UpdateContributionInput = z.infer<typeof UpdateContributionInputSchema>;

export interface ExperienceAchievementDto {
  id: string;
  experienceId: string;
  title: string;
  description: string | null;
  displayOrder: number;
}

export interface ContributionDto {
  id: string;
  experienceId: string;
  title: string;
  domain: string;
  summary: string;
  description: string | null;
  displayOrder: number;
  isVisible: boolean;
  skills: SkillDto[];
}

export const CreateExperienceInputSchema = z
  .object({
    companyName: z.string().trim().min(1).max(160),
    companyWebsite: SafeExternalUrlSchema.nullable().optional(),
    companyLogoId: UuidSchema.nullable().optional(),
    designation: z.string().trim().min(1).max(160),
    employmentType: z.string().trim().min(1).max(80),
    location: z.string().trim().min(1).max(160),
    startDate: IsoDateStringSchema,
    endDate: IsoDateStringSchema.nullable().optional(),
    isCurrent: z.boolean().default(false),
    summary: z.string().trim().min(1).max(2000),
    displayOrder: z.number().int().min(0).max(1000).default(0),
    achievements: z.array(ExperienceAchievementInputSchema).max(30).default([]),
    skillIds: z.array(UuidSchema).max(50).default([]),
  })
  .refine((data) => !data.endDate || new Date(data.endDate) >= new Date(data.startDate), {
    message: 'End date must be on or after start date',
    path: ['endDate'],
  });
export type CreateExperienceInput = z.infer<typeof CreateExperienceInputSchema>;

export const UpdateExperienceInputSchema = z
  .object({
    version: z.number().int().positive(),
    companyName: z.string().trim().min(1).max(160).optional(),
    companyWebsite: SafeExternalUrlSchema.nullable().optional(),
    companyLogoId: UuidSchema.nullable().optional(),
    designation: z.string().trim().min(1).max(160).optional(),
    employmentType: z.string().trim().min(1).max(80).optional(),
    location: z.string().trim().min(1).max(160).optional(),
    startDate: IsoDateStringSchema.optional(),
    endDate: IsoDateStringSchema.nullable().optional(),
    isCurrent: z.boolean().optional(),
    summary: z.string().trim().min(1).max(2000).optional(),
    displayOrder: z.number().int().min(0).max(1000).optional(),
    achievements: z.array(ExperienceAchievementInputSchema).max(30).optional(),
    skillIds: z.array(UuidSchema).max(50).optional(),
  })
  .refine(
    (data) =>
      !data.startDate || !data.endDate || new Date(data.endDate) >= new Date(data.startDate),
    { message: 'End date must be on or after start date', path: ['endDate'] },
  );
export type UpdateExperienceInput = z.infer<typeof UpdateExperienceInputSchema>;

export interface ExperienceDto {
  id: string;
  companyName: string;
  companyWebsite: string | null;
  companyLogoId: string | null;
  companyLogo: PublicMediaDto | null;
  designation: string;
  employmentType: string;
  location: string;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
  summary: string;
  status: ContentStatus;
  version: number;
  publishedRevisionId: string | null;
  publishedAt: string | null;
  hasUnpublishedChanges: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
  achievements: ExperienceAchievementDto[];
  contributions: ContributionDto[];
  skills: SkillDto[];
}

export interface PublicCaseStudySummaryDto {
  id: string;
  slug: string;
  title: string;
  summary: string;
  engineeringDomain: string;
  contributionId: string | null;
  projectId: string | null;
}

export interface PublicExperienceDto {
  id: string;
  companyName: string;
  companyWebsite: string | null;
  companyLogo: PublicMediaDto | null;
  designation: string;
  employmentType: string;
  location: string;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
  summary: string;
  displayOrder: number;
  achievements: ExperienceAchievementDto[];
  contributions: ContributionDto[];
  skills: SkillDto[];
  caseStudies: PublicCaseStudySummaryDto[];
}

// ============================================================================
// Projects
// ============================================================================

export const ProjectFeatureInputSchema = z.object({
  id: UuidSchema.optional(),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(1000).nullable().optional(),
  displayOrder: z.number().int().min(0).max(1000).default(0),
});

export const ProjectImageInputSchema = z.object({
  id: UuidSchema.optional(),
  mediaId: UuidSchema,
  caption: z.string().trim().max(300).nullable().optional(),
  displayOrder: z.number().int().min(0).max(1000).default(0),
});

export const CreateProjectInputSchema = z.object({
  slug: SlugSchema,
  title: z.string().trim().min(1).max(160),
  shortDescription: z.string().trim().min(1).max(500),
  projectType: ProjectTypeSchema,
  projectStatus: ProjectLifecycleStatusSchema,
  role: z.string().trim().min(1).max(120),
  coverMediaId: UuidSchema.nullable().optional(),
  problemStatement: z.string().trim().max(8000).nullable().optional(),
  solution: z.string().trim().max(8000).nullable().optional(),
  description: z.string().trim().max(15000).nullable().optional(),
  architectureJson: ArchitectureDiagramSchema.nullable().optional(),
  challengesJson: z
    .array(
      z.object({
        challenge: z.string().trim().min(1).max(500),
        resolution: z.string().trim().min(1).max(1000),
      }),
    )
    .max(20)
    .nullable()
    .optional(),
  results: z.string().trim().max(5000).nullable().optional(),
  githubUrl: SafeExternalUrlSchema.nullable().optional(),
  liveUrl: SafeExternalUrlSchema.nullable().optional(),
  isFeatured: z.boolean().default(false),
  displayOrder: z.number().int().min(0).max(1000).default(0),
  features: z.array(ProjectFeatureInputSchema).max(30).default([]),
  images: z.array(ProjectImageInputSchema).max(20).default([]),
  skillIds: z.array(UuidSchema).max(50).default([]),
});
export type CreateProjectInput = z.infer<typeof CreateProjectInputSchema>;

export const UpdateProjectInputSchema = CreateProjectInputSchema.partial().extend({
  version: z.number().int().positive(),
});
export type UpdateProjectInput = z.infer<typeof UpdateProjectInputSchema>;

export const ProjectListQuerySchema = PaginationQuerySchema.extend({
  type: ProjectTypeSchema.optional(),
  skill: z.string().trim().max(80).optional(),
  search: z.string().trim().max(100).optional(),
  featured: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((v) => v === true || v === 'true')
    .optional(),
  status: ContentStatusSchema.optional(),
});
export type ProjectListQuery = z.infer<typeof ProjectListQuerySchema>;

export interface ProjectFeatureDto {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  displayOrder: number;
}

export interface ProjectImageDto {
  id: string;
  projectId: string;
  mediaId: string;
  media: PublicMediaDto;
  caption: string | null;
  displayOrder: number;
}

export interface ProjectChallengeDto {
  challenge: string;
  resolution: string;
}

export interface ProjectDto {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  projectType: ProjectType;
  projectStatus: ProjectLifecycleStatus;
  role: string;
  coverMediaId: string | null;
  coverMedia: PublicMediaDto | null;
  problemStatement: string | null;
  solution: string | null;
  description: string | null;
  architectureJson: ArchitectureDiagram | null;
  challengesJson: ProjectChallengeDto[] | null;
  results: string | null;
  githubUrl: string | null;
  liveUrl: string | null;
  isFeatured: boolean;
  displayOrder: number;
  status: ContentStatus;
  version: number;
  publishedRevisionId: string | null;
  publishedAt: string | null;
  hasUnpublishedChanges: boolean;
  createdAt: string;
  updatedAt: string;
  features: ProjectFeatureDto[];
  images: ProjectImageDto[];
  skills: SkillDto[];
}

export interface PublicProjectDto {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  projectType: ProjectType;
  projectStatus: ProjectLifecycleStatus;
  role: string;
  coverMedia: PublicMediaDto | null;
  problemStatement: string | null;
  solution: string | null;
  description: string | null;
  architectureJson: ArchitectureDiagram | null;
  challengesJson: ProjectChallengeDto[] | null;
  results: string | null;
  githubUrl: string | null;
  liveUrl: string | null;
  isFeatured: boolean;
  displayOrder: number;
  publishedAt: string;
  features: ProjectFeatureDto[];
  images: ProjectImageDto[];
  skills: SkillDto[];
  caseStudies?: PublicCaseStudySummaryDto[];
  relatedProjects?: Array<{
    id: string;
    slug: string;
    title: string;
    shortDescription: string;
    projectType: ProjectType;
  }>;
}

// ============================================================================
// Case Studies
// ============================================================================

export const CaseStudyMetricInputSchema = z.object({
  id: UuidSchema.optional(),
  label: z.string().trim().min(1).max(160),
  beforeValue: z.string().trim().min(1).max(80),
  afterValue: z.string().trim().min(1).max(80),
  unit: z.string().trim().max(40).nullable().optional(),
  description: z.string().trim().max(500).nullable().optional(),
  displayOrder: z.number().int().min(0).max(1000).default(0),
});

export const CreateCaseStudyInputSchema = z.object({
  slug: SlugSchema,
  title: z.string().trim().min(1).max(200),
  summary: z.string().trim().min(1).max(1000),
  engineeringDomain: z.string().trim().min(1).max(160),
  experienceId: UuidSchema.nullable().optional(),
  contributionId: UuidSchema.nullable().optional(),
  projectId: UuidSchema.nullable().optional(),
  coverMediaId: UuidSchema.nullable().optional(),
  contentJson: CaseStudyContentSchema,
  architectureJson: ArchitectureDiagramSchema.nullable().optional(),
  isFeatured: z.boolean().default(false),
  displayOrder: z.number().int().min(0).max(1000).default(0),
  metrics: z.array(CaseStudyMetricInputSchema).max(20).default([]),
  skillIds: z.array(UuidSchema).max(50).default([]),
});
export type CreateCaseStudyInput = z.infer<typeof CreateCaseStudyInputSchema>;

export const UpdateCaseStudyInputSchema = CreateCaseStudyInputSchema.partial().extend({
  version: z.number().int().positive(),
});
export type UpdateCaseStudyInput = z.infer<typeof UpdateCaseStudyInputSchema>;

export const CaseStudyListQuerySchema = PaginationQuerySchema.extend({
  domain: z.string().trim().max(120).optional(),
  featured: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((v) => v === true || v === 'true')
    .optional(),
  status: ContentStatusSchema.optional(),
});
export type CaseStudyListQuery = z.infer<typeof CaseStudyListQuerySchema>;

export interface CaseStudyMetricDto {
  id: string;
  caseStudyId: string;
  label: string;
  beforeValue: string;
  afterValue: string;
  unit: string | null;
  description: string | null;
  displayOrder: number;
}

export interface CaseStudyDto {
  id: string;
  slug: string;
  title: string;
  summary: string;
  engineeringDomain: string;
  experienceId: string | null;
  contributionId: string | null;
  projectId: string | null;
  coverMediaId: string | null;
  coverMedia: PublicMediaDto | null;
  contentJson: CaseStudyContent;
  architectureJson: ArchitectureDiagram | null;
  isFeatured: boolean;
  displayOrder: number;
  status: ContentStatus;
  version: number;
  publishedRevisionId: string | null;
  publishedAt: string | null;
  hasUnpublishedChanges: boolean;
  createdAt: string;
  updatedAt: string;
  metrics: CaseStudyMetricDto[];
  skills: SkillDto[];
}

export interface PublicCaseStudyDto {
  id: string;
  slug: string;
  title: string;
  summary: string;
  engineeringDomain: string;
  experienceId: string | null;
  contributionId: string | null;
  projectId: string | null;
  coverMedia: PublicMediaDto | null;
  contentJson: CaseStudyContent;
  architectureJson: ArchitectureDiagram | null;
  isFeatured: boolean;
  displayOrder: number;
  publishedAt: string;
  metrics: CaseStudyMetricDto[];
  skills: SkillDto[];
  relatedCaseStudies?: PublicCaseStudySummaryDto[];
}

// ============================================================================
// Education
// ============================================================================

export const CreateEducationInputSchema = z
  .object({
    institution: z.string().trim().min(1).max(200),
    institutionLogoId: UuidSchema.nullable().optional(),
    degree: z.string().trim().min(1).max(160),
    specialization: z.string().trim().max(160).nullable().optional(),
    university: z.string().trim().max(160).nullable().optional(),
    location: z.string().trim().min(1).max(160),
    startDate: IsoDateStringSchema,
    endDate: IsoDateStringSchema.nullable().optional(),
    grade: z.string().trim().max(80).nullable().optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    displayOrder: z.number().int().min(0).max(1000).default(0),
  })
  .refine((data) => !data.endDate || new Date(data.endDate) >= new Date(data.startDate), {
    message: 'End date must be on or after start date',
    path: ['endDate'],
  });
export type CreateEducationInput = z.infer<typeof CreateEducationInputSchema>;

export const UpdateEducationInputSchema = z
  .object({
    version: z.number().int().positive(),
    institution: z.string().trim().min(1).max(200).optional(),
    institutionLogoId: UuidSchema.nullable().optional(),
    degree: z.string().trim().min(1).max(160).optional(),
    specialization: z.string().trim().max(160).nullable().optional(),
    university: z.string().trim().max(160).nullable().optional(),
    location: z.string().trim().min(1).max(160).optional(),
    startDate: IsoDateStringSchema.optional(),
    endDate: IsoDateStringSchema.nullable().optional(),
    grade: z.string().trim().max(80).nullable().optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    displayOrder: z.number().int().min(0).max(1000).optional(),
  })
  .refine(
    (data) =>
      !data.startDate || !data.endDate || new Date(data.endDate) >= new Date(data.startDate),
    { message: 'End date must be on or after start date', path: ['endDate'] },
  );
export type UpdateEducationInput = z.infer<typeof UpdateEducationInputSchema>;

export interface EducationDto {
  id: string;
  institution: string;
  institutionLogoId: string | null;
  institutionLogo: PublicMediaDto | null;
  degree: string;
  specialization: string | null;
  university: string | null;
  location: string;
  startDate: string;
  endDate: string | null;
  grade: string | null;
  description: string | null;
  displayOrder: number;
  status: ContentStatus;
  version: number;
  publishedRevisionId: string | null;
  publishedAt: string | null;
  hasUnpublishedChanges: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PublicEducationDto = Omit<
  EducationDto,
  | 'version'
  | 'publishedRevisionId'
  | 'hasUnpublishedChanges'
  | 'status'
  | 'createdAt'
  | 'updatedAt'
  | 'institutionLogoId'
>;

// ============================================================================
// Certifications
// ============================================================================

export const CreateCertificationInputSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    issuer: z.string().trim().min(1).max(160),
    issuerLogoId: UuidSchema.nullable().optional(),
    issueDate: IsoDateStringSchema,
    expirationDate: IsoDateStringSchema.nullable().optional(),
    credentialId: z.string().trim().max(120).nullable().optional(),
    verificationUrl: SafeExternalUrlSchema.nullable().optional(),
    certificateMediaId: UuidSchema.nullable().optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    displayOrder: z.number().int().min(0).max(1000).default(0),
  })
  .refine(
    (data) => !data.expirationDate || new Date(data.expirationDate) >= new Date(data.issueDate),
    {
      message: 'Expiration date must be on or after issue date',
      path: ['expirationDate'],
    },
  );
export type CreateCertificationInput = z.infer<typeof CreateCertificationInputSchema>;

export const UpdateCertificationInputSchema = z
  .object({
    version: z.number().int().positive(),
    title: z.string().trim().min(1).max(200).optional(),
    issuer: z.string().trim().min(1).max(160).optional(),
    issuerLogoId: UuidSchema.nullable().optional(),
    issueDate: IsoDateStringSchema.optional(),
    expirationDate: IsoDateStringSchema.nullable().optional(),
    credentialId: z.string().trim().max(120).nullable().optional(),
    verificationUrl: SafeExternalUrlSchema.nullable().optional(),
    certificateMediaId: UuidSchema.nullable().optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    displayOrder: z.number().int().min(0).max(1000).optional(),
  })
  .refine(
    (data) =>
      !data.issueDate ||
      !data.expirationDate ||
      new Date(data.expirationDate) >= new Date(data.issueDate),
    {
      message: 'Expiration date must be on or after issue date',
      path: ['expirationDate'],
    },
  );
export type UpdateCertificationInput = z.infer<typeof UpdateCertificationInputSchema>;

export interface CertificationDto {
  id: string;
  title: string;
  issuer: string;
  issuerLogoId: string | null;
  issuerLogo: PublicMediaDto | null;
  issueDate: string;
  expirationDate: string | null;
  credentialId: string | null;
  verificationUrl: string | null;
  certificateMediaId: string | null;
  certificateMedia: PublicMediaDto | null;
  description: string | null;
  displayOrder: number;
  status: ContentStatus;
  version: number;
  publishedRevisionId: string | null;
  publishedAt: string | null;
  hasUnpublishedChanges: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PublicCertificationDto = Omit<
  CertificationDto,
  | 'version'
  | 'publishedRevisionId'
  | 'hasUnpublishedChanges'
  | 'status'
  | 'createdAt'
  | 'updatedAt'
  | 'issuerLogoId'
  | 'certificateMediaId'
>;

// ============================================================================
// Achievements & Impact Metrics
// ============================================================================

export const CreateAchievementInputSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).nullable().optional(),
  achievementType: AchievementTypeSchema,
  numericValue: z.number().int().min(0).nullable().optional(),
  prefix: z.string().trim().max(20).nullable().optional(),
  suffix: z.string().trim().max(20).nullable().optional(),
  iconKey: z.string().trim().max(60).nullable().optional(),
  mediaId: UuidSchema.nullable().optional(),
  caseStudyId: UuidSchema.nullable().optional(),
  achievedAt: IsoDateStringSchema.nullable().optional(),
  displayOrder: z.number().int().min(0).max(1000).default(0),
});
export type CreateAchievementInput = z.infer<typeof CreateAchievementInputSchema>;

export const UpdateAchievementInputSchema = CreateAchievementInputSchema.partial().extend({
  version: z.number().int().positive(),
});
export type UpdateAchievementInput = z.infer<typeof UpdateAchievementInputSchema>;

export interface AchievementDto {
  id: string;
  title: string;
  description: string | null;
  achievementType: AchievementType;
  numericValue: number | null;
  prefix: string | null;
  suffix: string | null;
  iconKey: string | null;
  mediaId: string | null;
  media: PublicMediaDto | null;
  caseStudyId: string | null;
  caseStudySlug?: string | null;
  achievedAt: string | null;
  displayOrder: number;
  status: ContentStatus;
  version: number;
  publishedRevisionId: string | null;
  publishedAt: string | null;
  hasUnpublishedChanges: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PublicAchievementDto = Omit<
  AchievementDto,
  | 'version'
  | 'publishedRevisionId'
  | 'hasUnpublishedChanges'
  | 'status'
  | 'createdAt'
  | 'updatedAt'
  | 'mediaId'
>;

// ============================================================================
// About (Personal Interests & Learning Items)
// ============================================================================

export const CreateInterestInputSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(2000),
  mediaId: UuidSchema.nullable().optional(),
  displayOrder: z.number().int().min(0).max(1000).default(0),
  isVisible: z.boolean().default(true),
});
export type CreateInterestInput = z.infer<typeof CreateInterestInputSchema>;

export const UpdateInterestInputSchema = CreateInterestInputSchema.partial();
export type UpdateInterestInput = z.infer<typeof UpdateInterestInputSchema>;

export interface PersonalInterestDto {
  id: string;
  title: string;
  description: string;
  mediaId: string | null;
  media: PublicMediaDto | null;
  displayOrder: number;
  isVisible: boolean;
}

export const CreateLearningItemInputSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(1000).nullable().optional(),
  status: LearningStatusSchema.default('CURRENTLY_LEARNING'),
  displayOrder: z.number().int().min(0).max(1000).default(0),
  isVisible: z.boolean().default(true),
});
export type CreateLearningItemInput = z.infer<typeof CreateLearningItemInputSchema>;

export const UpdateLearningItemInputSchema = CreateLearningItemInputSchema.partial();
export type UpdateLearningItemInput = z.infer<typeof UpdateLearningItemInputSchema>;

export interface LearningItemDto {
  id: string;
  title: string;
  description: string | null;
  status: LearningStatus;
  displayOrder: number;
  isVisible: boolean;
}

export interface PublicAboutDto {
  profile: Pick<
    PublicProfileDto,
    'fullName' | 'shortBio' | 'longBio' | 'location' | 'profileMedia'
  > | null;
  interests: PersonalInterestDto[];
  learningItems: LearningItemDto[];
}

// ============================================================================
// Blog
// ============================================================================

export const CreateBlogCategoryInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  slug: SlugSchema,
});
export type CreateBlogCategoryInput = z.infer<typeof CreateBlogCategoryInputSchema>;

export const UpdateBlogCategoryInputSchema = CreateBlogCategoryInputSchema.partial();
export type UpdateBlogCategoryInput = z.infer<typeof UpdateBlogCategoryInputSchema>;

export interface BlogCategoryDto {
  id: string;
  name: string;
  slug: string;
}

export const CreateTagInputSchema = z.object({
  name: z.string().trim().min(1).max(60),
  slug: SlugSchema,
});
export type CreateTagInput = z.infer<typeof CreateTagInputSchema>;

export const UpdateTagInputSchema = CreateTagInputSchema.partial();
export type UpdateTagInput = z.infer<typeof UpdateTagInputSchema>;

export interface TagDto {
  id: string;
  name: string;
  slug: string;
}

export const CreateBlogPostInputSchema = z.object({
  slug: SlugSchema,
  title: z.string().trim().min(1).max(200),
  excerpt: z.string().trim().min(1).max(600),
  contentJson: RichTextDocSchema,
  coverMediaId: UuidSchema.nullable().optional(),
  categoryId: UuidSchema.nullable().optional(),
  seoTitle: z.string().trim().max(120).nullable().optional(),
  seoDescription: z.string().trim().max(320).nullable().optional(),
  readingTime: z.number().int().min(0).max(180).default(5),
  tagIds: z.array(UuidSchema).max(20).default([]),
});
export type CreateBlogPostInput = z.infer<typeof CreateBlogPostInputSchema>;

export const UpdateBlogPostInputSchema = CreateBlogPostInputSchema.partial().extend({
  version: z.number().int().positive(),
});
export type UpdateBlogPostInput = z.infer<typeof UpdateBlogPostInputSchema>;

export const BlogListQuerySchema = PaginationQuerySchema.extend({
  category: z.string().trim().max(80).optional(),
  tag: z.string().trim().max(80).optional(),
  search: z.string().trim().max(100).optional(),
  status: ContentStatusSchema.optional(),
});
export type BlogListQuery = z.infer<typeof BlogListQuerySchema>;

export interface BlogPostDto {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  contentJson: RichTextDoc;
  coverMediaId: string | null;
  coverMedia: PublicMediaDto | null;
  categoryId: string | null;
  category: BlogCategoryDto | null;
  seoTitle: string | null;
  seoDescription: string | null;
  readingTime: number;
  status: ContentStatus;
  version: number;
  publishedRevisionId: string | null;
  publishedAt: string | null;
  hasUnpublishedChanges: boolean;
  createdAt: string;
  updatedAt: string;
  tags: TagDto[];
}

export interface PublicBlogPostDto {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  contentJson: RichTextDoc;
  coverMedia: PublicMediaDto | null;
  category: BlogCategoryDto | null;
  seoTitle: string | null;
  seoDescription: string | null;
  readingTime: number;
  publishedAt: string;
  updatedAt: string;
  tags: TagDto[];
  relatedPosts?: Array<{
    id: string;
    slug: string;
    title: string;
    excerpt: string;
    readingTime: number;
    publishedAt: string;
  }>;
}

// ============================================================================
// Resume
// ============================================================================

export const CreateResumeVersionInputSchema = z.object({
  mediaId: UuidSchema,
  title: z.string().trim().min(1).max(160),
  downloadFilename: z
    .string()
    .trim()
    .min(1)
    .max(160)
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      'Download filename may only contain letters, numbers, dots, underscores, and hyphens',
    ),
});
export type CreateResumeVersionInput = z.infer<typeof CreateResumeVersionInputSchema>;

export const UpdateResumeVersionInputSchema = z.object({
  version: z.number().int().positive(),
  title: z.string().trim().min(1).max(160).optional(),
  downloadFilename: z
    .string()
    .trim()
    .min(1)
    .max(160)
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      'Download filename may only contain letters, numbers, dots, underscores, and hyphens',
    )
    .optional(),
});
export type UpdateResumeVersionInput = z.infer<typeof UpdateResumeVersionInputSchema>;

export interface ResumeVersionDto {
  id: string;
  mediaId: string;
  media: PublicMediaDto;
  versionNumber: number;
  title: string;
  downloadFilename: string;
  isActive: boolean;
  status: ContentStatus;
  version: number;
  createdAt: string;
  publishedAt: string | null;
}

export interface PublicResumeDto {
  id: string;
  versionNumber: number;
  title: string;
  downloadFilename: string;
  url: string;
  fileSize: number;
  publishedAt: string | null;
}

// ============================================================================
// Sections
// ============================================================================

export const UpdateSectionInputSchema = z.object({
  heading: z.string().trim().min(1).max(160).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  displayOrder: z.number().int().min(0).max(1000).optional(),
  isVisible: z.boolean().optional(),
  showInNavigation: z.boolean().optional(),
  configurationJson: z.record(z.string(), z.unknown()).nullable().optional(),
});
export type UpdateSectionInput = z.infer<typeof UpdateSectionInputSchema>;

export interface PortfolioSectionDto {
  id: string;
  sectionKey: PortfolioSectionKey;
  heading: string;
  description: string | null;
  displayOrder: number;
  isVisible: boolean;
  showInNavigation: boolean;
  configurationJson: Record<string, unknown> | null;
}

export type PublicSectionDto = PortfolioSectionDto;

// ============================================================================
// Contact Messages
// ============================================================================

export const CreateContactInputSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(100),
  email: z.string().trim().email('Valid email is required').max(160),
  subject: z.string().trim().min(2, 'Subject is required').max(160),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(5000),
  website: z.string().max(0, 'Invalid submission').optional(),
  source: z.enum(['home_section', 'contact_page']).optional(),
});
export type CreateContactInput = z.infer<typeof CreateContactInputSchema>;

export const UpdateContactMessageInputSchema = z.object({
  status: ContactStatusSchema.optional(),
  isRead: z.boolean().optional(),
});
export type UpdateContactMessageInput = z.infer<typeof UpdateContactMessageInputSchema>;

export const ContactListQuerySchema = PaginationQuerySchema.extend({
  status: ContactStatusSchema.optional(),
  unreadOnly: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((v) => v === true || v === 'true')
    .optional(),
  search: z.string().trim().max(100).optional(),
});
export type ContactListQuery = z.infer<typeof ContactListQuerySchema>;

export interface ContactMessageDto {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: ContactStatus;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// Audit Logs & Search & Dashboard
// ============================================================================

export const AuditLogListQuerySchema = PaginationQuerySchema.extend({
  entityType: AuditEntityTypeSchema.optional(),
  action: z.string().trim().max(80).optional(),
});
export type AuditLogListQuery = z.infer<typeof AuditLogListQuerySchema>;

export interface AuditLogDto {
  id: string;
  userId: string | null;
  userEmail?: string | null;
  action: string;
  entityType: AuditEntityType;
  entityId: string | null;
  description: string;
  changesJson: Record<string, unknown> | null;
  requestId: string;
  createdAt: string;
}

export interface AdminSearchResultItemDto {
  entityType: AuditEntityType;
  id: string;
  title: string;
  subtitle: string | null;
  status: ContentStatus | null;
  route: string;
}

export interface PublishResponseDto<T> {
  item: T;
  revision: ContentRevisionDto;
}

export interface AdminDashboardDto {
  analytics: AnalyticsOverviewDto;
  recentMessages: ContactMessageDto[];
  recentAuditLogs: AuditLogDto[];
  contentSummary: {
    projects: { total: number; published: number; draft: number };
    caseStudies: { total: number; published: number; draft: number };
    blogPosts: { total: number; published: number; draft: number };
    experiences: { total: number; published: number; draft: number };
    hasActiveResume: boolean;
  };
}

// ============================================================================
// Developer Activity & Public Settings & Aggregated Portfolio
// ============================================================================

export interface GitHubRepoSummaryDto {
  name: string;
  fullName: string;
  description: string | null;
  htmlUrl: string;
  language: string | null;
  stargazersCount: number;
  forksCount: number;
  updatedAt: string;
}

export interface DeveloperActivityDto {
  github: {
    username: string;
    profileUrl: string;
    avatarUrl: string | null;
    publicReposCount: number;
    followersCount: number;
    repositories: GitHubRepoSummaryDto[];
    lastSyncedAt: string | null;
    status: 'ok' | 'cached' | 'unavailable';
  };
  leetcode: LeetCodeStats;
}

export interface PublicSettingsDto {
  appearance: AppearanceSettings;
  analyticsEnabled: boolean;
  seo: SeoSettings;
}

export interface PublicPortfolioDto {
  profile: PublicProfileDto | null;
  sections: PublicSectionDto[];
  impactMetrics: PublicAchievementDto[];
  experiences: PublicExperienceDto[];
  featuredProjects: PublicProjectDto[];
  featuredCaseStudies: PublicCaseStudyDto[];
  skillCategories: PublicSkillCategoryDto[];
  developerActivity: DeveloperActivityDto | null;
  education: PublicEducationDto[];
  certifications: PublicCertificationDto[];
  highlights: PublicAchievementDto[];
  about: PublicAboutDto;
  publishedBlogCount: number;
  resume: PublicResumeDto | null;
  settings: PublicSettingsDto;
}

// Re-export inferred setting types for convenience
export type { AppearanceSettings, SeoSettings, LeetCodeStats };
