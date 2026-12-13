import type {
  AnalyticsEventType,
  ContactMessageStatus,
  ContentStatus,
  ProjectType,
  ProjectWorkStatus,
  TrafficSource,
} from './constants.js';

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface ApiPaginatedResponse<T> {
  success: true;
  data: T[];
  pagination: PaginationMeta;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown[];
  };
  requestId?: string;
}

export interface DiagramNode {
  id: string;
  label: string;
  role?: string;
  description: string;
  x: number;
  y: number;
  layer: 'client' | 'api' | 'worker' | 'data' | 'external';
}

export interface DiagramEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
}

export interface DiagramStep {
  title: string;
  description: string;
  activeNodeIds: string[];
  activeEdgeIds: string[];
}

export interface DiagramConfig {
  title: string;
  summary: string;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  steps: DiagramStep[];
}

export interface MediaAssetDto {
  id: string;
  url: string;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  width: number | null;
  height: number | null;
  altText: string | null;
  caption: string | null;
  createdAt: string;
}

export interface SkillSummaryDto {
  id: string;
  name: string;
  slug: string;
  iconKey: string | null;
  description: string | null;
}

export interface SocialLinkDto {
  id: string;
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
  currentCompany: string;
  shortBio: string;
  longBio: string;
  location: string;
  email: string;
  profileMedia: MediaAssetDto | null;
  availabilityStatus: string;
  showAvailability: boolean;
  socialLinks: SocialLinkDto[];
}

export interface PortfolioSectionDto {
  id: string;
  sectionKey: string;
  heading: string;
  description: string | null;
  displayOrder: number;
  isVisible: boolean;
  showInNavigation: boolean;
  configurationJson: Record<string, unknown>;
}

export interface PublicPortfolioData {
  profile: ProfileDto | null;
  sections: PortfolioSectionDto[];
  experiences: unknown[];
  projects: unknown[];
  caseStudies: unknown[];
  skillCategories: unknown[];
  education: unknown[];
  certifications: unknown[];
  achievements: unknown[];
  interests: unknown[];
  learningItems: unknown[];
  hasPublishedBlog: boolean;
  activeResume: {
    id: string;
    title: string;
    downloadFilename: string;
    url: string;
    updatedAt: string;
  } | null;
  settings: Record<string, unknown>;
}

export type {
  AnalyticsEventType,
  ContactMessageStatus,
  ContentStatus,
  ProjectType,
  ProjectWorkStatus,
  TrafficSource,
};
