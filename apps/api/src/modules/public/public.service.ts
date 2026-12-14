import type { PublishableEntityType } from '@prisma/client';
import { NotFoundError } from '../../errors/AppError.js';
import { prisma } from '../../lib/prisma.js';
import { getPublishedSnapshots } from '../../lib/publish.js';
import { getDeveloperActivity } from '../integrations/github.service.js';
import { getActivePublicResume } from '../resume/resume.service.js';

async function loadPublishedEntities<T extends { id: string; publishedRevisionId: string | null }>(
  entityType: PublishableEntityType,
  rows: T[],
): Promise<Record<string, unknown>[]> {
  const revIds = rows.map((r) => r.publishedRevisionId).filter((id): id is string => Boolean(id));
  const map = await getPublishedSnapshots<Record<string, unknown>>(entityType, revIds);
  return rows
    .map((r) => (r.publishedRevisionId ? map.get(r.publishedRevisionId) : undefined))
    .filter((snap): snap is Record<string, unknown> => Boolean(snap));
}

export async function getPublicProfile() {
  const profile = await prisma.profile.findFirst({
    where: { status: 'PUBLISHED', publishedRevisionId: { not: null } },
    select: { publishedRevisionId: true },
  });
  if (!profile?.publishedRevisionId) return null;
  const snapshots = await getPublishedSnapshots<Record<string, unknown>>('PROFILE', [
    profile.publishedRevisionId,
  ]);
  return (
    (snapshots.get(profile.publishedRevisionId) as
      | {
          fullName: string;
          headline: string;
          designation: string;
          currentCompany: string | null;
          shortBio: string;
          longBio: string | null;
          location: string;
          email: string;
          profileMedia: Record<string, unknown> | null;
          availabilityStatus: string | null;
          showAvailability: boolean;
          socialLinks: Array<{ url: string; label: string; platform: string }>;
        }
      | undefined) ?? null
  );
}

export async function getPublicSections() {
  return prisma.portfolioSection.findMany({
    where: { isVisible: true },
    orderBy: { displayOrder: 'asc' },
  });
}

export async function getPublicExperiences() {
  const rows = await prisma.experience.findMany({
    where: { status: 'PUBLISHED', publishedRevisionId: { not: null } },
    orderBy: { displayOrder: 'asc' },
    select: { id: true, publishedRevisionId: true },
  });
  return loadPublishedEntities('EXPERIENCE', rows);
}

type SnapshotSkillEntry = {
  id?: string;
  skillId?: string;
  slug?: string;
  name?: string;
  skill?: { id?: string; slug?: string; name?: string };
};

function extractSkillInfo(entry: SnapshotSkillEntry): {
  id?: string;
  slug?: string;
  name?: string;
} {
  return {
    id: entry.skillId ?? entry.skill?.id ?? entry.id,
    slug: entry.skill?.slug ?? entry.slug,
    name: entry.skill?.name ?? entry.name,
  };
}

export async function getPublicProjects(filters?: {
  featured?: boolean;
  type?: string;
  tech?: string;
  search?: string;
}) {
  const rows = await prisma.project.findMany({
    where: { status: 'PUBLISHED', publishedRevisionId: { not: null } },
    orderBy: { displayOrder: 'asc' },
    select: { id: true, publishedRevisionId: true },
  });
  let items = await loadPublishedEntities('PROJECT', rows);

  if (filters?.featured) {
    items = items.filter((p) => Boolean(p.isFeatured));
  }
  if (filters?.type && filters.type !== 'ALL') {
    items = items.filter((p) => String(p.projectType) === filters.type);
  }
  if (filters?.tech) {
    const target = filters.tech.toLowerCase();
    items = items.filter((p) => {
      const skills = (p.skills as SnapshotSkillEntry[]) ?? [];
      return skills.some((raw) => {
        const skill = extractSkillInfo(raw);
        return skill.slug?.toLowerCase() === target || skill.name?.toLowerCase() === target;
      });
    });
  }
  if (filters?.search) {
    const q = filters.search.toLowerCase();
    items = items.filter(
      (p) =>
        String(p.title ?? '')
          .toLowerCase()
          .includes(q) ||
        String(p.shortDescription ?? '')
          .toLowerCase()
          .includes(q) ||
        String(p.description ?? '')
          .toLowerCase()
          .includes(q),
    );
  }
  return items;
}

export async function getPublicProjectBySlug(slug: string) {
  const row = await prisma.project.findFirst({
    where: { slug, status: 'PUBLISHED', publishedRevisionId: { not: null } },
    select: { id: true, publishedRevisionId: true },
  });
  if (!row?.publishedRevisionId) throw new NotFoundError('Project not found');
  const map = await getPublishedSnapshots<Record<string, unknown>>('PROJECT', [
    row.publishedRevisionId,
  ]);
  const snap = map.get(row.publishedRevisionId);
  if (!snap) throw new NotFoundError('Project not found');
  return snap;
}

export async function getPublicCaseStudies(filters?: { featured?: boolean }) {
  const rows = await prisma.caseStudy.findMany({
    where: { status: 'PUBLISHED', publishedRevisionId: { not: null } },
    orderBy: { displayOrder: 'asc' },
    select: { id: true, publishedRevisionId: true },
  });
  let items = await loadPublishedEntities('CASE_STUDY', rows);
  if (filters?.featured) {
    items = items.filter((c) => Boolean(c.isFeatured));
  }
  return items;
}

export async function getPublicCaseStudyBySlug(slug: string) {
  const row = await prisma.caseStudy.findFirst({
    where: { slug, status: 'PUBLISHED', publishedRevisionId: { not: null } },
    select: { id: true, publishedRevisionId: true },
  });
  if (!row?.publishedRevisionId) throw new NotFoundError('Case study not found');
  const map = await getPublishedSnapshots<Record<string, unknown>>('CASE_STUDY', [
    row.publishedRevisionId,
  ]);
  const snap = map.get(row.publishedRevisionId);
  if (!snap) throw new NotFoundError('Case study not found');
  return snap;
}

export async function getPublicSkills() {
  const [categories, projects, experiences, caseStudies] = await Promise.all([
    prisma.skillCategory.findMany({
      where: { isVisible: true, skills: { some: { isVisible: true } } },
      orderBy: { displayOrder: 'asc' },
      include: {
        skills: {
          where: { isVisible: true },
          orderBy: { displayOrder: 'asc' },
        },
      },
    }),
    getPublicProjects(),
    getPublicExperiences(),
    getPublicCaseStudies(),
  ]);

  const bySkill = new Map<
    string,
    {
      projects: Array<{ id: string; slug: string; title: string }>;
      experiences: Array<{ id: string; companyName: string; designation: string }>;
      caseStudies: Array<{ id: string; slug: string; title: string }>;
    }
  >();

  const ensure = (id: string) => {
    let entry = bySkill.get(id);
    if (!entry) {
      entry = { projects: [], experiences: [], caseStudies: [] };
      bySkill.set(id, entry);
    }
    return entry;
  };

  for (const p of projects) {
    const skills = (p.skills as SnapshotSkillEntry[]) ?? [];
    for (const s of skills) {
      const skillId = extractSkillInfo(s).id;
      if (!skillId) continue;
      ensure(skillId).projects.push({
        id: String(p.id),
        slug: String(p.slug),
        title: String(p.title),
      });
    }
  }
  for (const e of experiences) {
    const skills = (e.skills as SnapshotSkillEntry[]) ?? [];
    for (const s of skills) {
      const skillId = extractSkillInfo(s).id;
      if (!skillId) continue;
      ensure(skillId).experiences.push({
        id: String(e.id),
        companyName: String(e.companyName),
        designation: String(e.designation),
      });
    }
  }
  for (const c of caseStudies) {
    const skills = (c.skills as SnapshotSkillEntry[]) ?? [];
    for (const s of skills) {
      const skillId = extractSkillInfo(s).id;
      if (!skillId) continue;
      ensure(skillId).caseStudies.push({
        id: String(c.id),
        slug: String(c.slug),
        title: String(c.title),
      });
    }
  }

  return categories.map((cat) => ({
    ...cat,
    skills: cat.skills.map((skill) => ({
      ...skill,
      associations: bySkill.get(skill.id) ?? { projects: [], experiences: [], caseStudies: [] },
    })),
  }));
}

export async function getPublicEducation() {
  const rows = await prisma.education.findMany({
    where: { status: 'PUBLISHED', publishedRevisionId: { not: null } },
    orderBy: { displayOrder: 'asc' },
    select: { id: true, publishedRevisionId: true },
  });
  return loadPublishedEntities('EDUCATION', rows);
}

export async function getPublicCertifications() {
  const rows = await prisma.certification.findMany({
    where: { status: 'PUBLISHED', publishedRevisionId: { not: null } },
    orderBy: { displayOrder: 'asc' },
    select: { id: true, publishedRevisionId: true },
  });
  return loadPublishedEntities('CERTIFICATION', rows);
}

export async function getPublicAchievements() {
  const rows = await prisma.achievement.findMany({
    where: { status: 'PUBLISHED', publishedRevisionId: { not: null } },
    orderBy: { displayOrder: 'asc' },
    select: { id: true, publishedRevisionId: true },
  });
  return loadPublishedEntities('ACHIEVEMENT', rows);
}

export async function getPublicAbout() {
  const [profile, interests, learningItems] = await Promise.all([
    getPublicProfile(),
    prisma.personalInterest.findMany({
      where: { isVisible: true },
      orderBy: { displayOrder: 'asc' },
      include: { media: true },
    }),
    prisma.learningItem.findMany({
      where: { isVisible: true },
      orderBy: { displayOrder: 'asc' },
    }),
  ]);
  return { profile, interests, learningItems };
}

export async function getPublicBlogPosts(filters?: { category?: string; tag?: string }) {
  const rows = await prisma.blogPost.findMany({
    where: { status: 'PUBLISHED', publishedRevisionId: { not: null } },
    orderBy: { publishedAt: 'desc' },
    select: { id: true, publishedRevisionId: true },
  });
  let items = await loadPublishedEntities('BLOG_POST', rows);
  if (filters?.category) {
    items = items.filter(
      (b) => (b.category as { slug?: string } | null)?.slug === filters.category,
    );
  }
  if (filters?.tag) {
    items = items.filter((b) => {
      const tags = (b.tags as Array<{ tag?: { slug?: string } }>) ?? [];
      return tags.some((t) => t.tag?.slug === filters.tag);
    });
  }
  return items;
}

export async function getPublicBlogPostBySlug(slug: string) {
  const row = await prisma.blogPost.findFirst({
    where: { slug, status: 'PUBLISHED', publishedRevisionId: { not: null } },
    select: { id: true, publishedRevisionId: true },
  });
  if (!row?.publishedRevisionId) throw new NotFoundError('Article not found');
  const map = await getPublishedSnapshots<Record<string, unknown>>('BLOG_POST', [
    row.publishedRevisionId,
  ]);
  const snap = map.get(row.publishedRevisionId);
  if (!snap) throw new NotFoundError('Article not found');
  return snap;
}

export async function getPublicSettings(): Promise<Record<string, unknown>> {
  const rows = await prisma.siteSetting.findMany();
  const out: Record<string, unknown> = {};
  for (const row of rows) {
    if (!row.key.startsWith('private_')) {
      out[row.key] = row.valueJson;
    }
  }
  return out;
}

export async function getAggregatedPortfolio() {
  const [
    profile,
    sections,
    experiences,
    projects,
    caseStudies,
    skillCategories,
    education,
    certifications,
    achievements,
    aboutData,
    blogCount,
    activeResume,
    settings,
  ] = await Promise.all([
    getPublicProfile(),
    getPublicSections(),
    getPublicExperiences(),
    getPublicProjects(),
    getPublicCaseStudies(),
    getPublicSkills(),
    getPublicEducation(),
    getPublicCertifications(),
    getPublicAchievements(),
    getPublicAbout(),
    prisma.blogPost.count({ where: { status: 'PUBLISHED', publishedRevisionId: { not: null } } }),
    getActivePublicResume(),
    getPublicSettings(),
  ]);

  return {
    profile,
    sections,
    experiences,
    projects,
    caseStudies,
    skillCategories,
    education,
    certifications,
    achievements,
    interests: aboutData.interests,
    learningItems: aboutData.learningItems,
    hasPublishedBlog: blogCount > 0,
    activeResume: activeResume
      ? {
          id: activeResume.id,
          title: activeResume.title,
          downloadFilename: activeResume.downloadFilename,
          url: activeResume.media.url,
          updatedAt: (activeResume.publishedAt ?? activeResume.createdAt).toISOString(),
        }
      : null,
    settings,
  };
}

export { getDeveloperActivity };
