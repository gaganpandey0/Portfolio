import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  Briefcase,
  Building2,
  FileText,
  GraduationCap,
  Heart,
  Mail,
  Trophy,
  UserRound,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

type Entry = Record<string, unknown>;

export type NavigationPortfolio = {
  profile: Entry | null;
  experiences: Entry[];
  projects: Entry[];
  caseStudies: Entry[];
  skillCategories: Entry[];
  education: Entry[];
  certifications: Entry[];
  achievements: Entry[];
  interests: Entry[];
  learningItems: Entry[];
  sections: Entry[];
  hasPublishedBlog: boolean;
};

export type NavigationSection = { id: string; label: string; icon: LucideIcon };

export const emptyNavigationPortfolio: NavigationPortfolio = {
  profile: null,
  experiences: [],
  projects: [],
  caseStudies: [],
  skillCategories: [],
  education: [],
  certifications: [],
  achievements: [],
  interests: [],
  learningItems: [],
  sections: [],
  hasPublishedBlog: false,
};

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

export function createNavigationSections(
  portfolio: NavigationPortfolio,
  developerActivity: Entry | null,
  hasBlogPosts: boolean,
): NavigationSection[] {
  const sectionConfig = (key: string) =>
    portfolio.sections.find((section) => text(section.sectionKey) === key);
  const sectionVisible = (key: string) => sectionConfig(key)?.isVisible !== false;
  const sectionHeading = (key: string, fallback: string) =>
    text(sectionConfig(key)?.heading, fallback);
  const navigationSections: NavigationSection[] = [];

  if (sectionVisible('projects') && portfolio.projects.length)
    navigationSections.push({ id: 'work', label: 'Work', icon: Briefcase });
  if (sectionVisible('case_studies') && portfolio.caseStudies.length)
    navigationSections.push({
      id: 'engineering',
      label: sectionHeading('case_studies', 'Engineering notes'),
      icon: Wrench,
    });
  const hasImpact = portfolio.achievements.some(
    (achievement) => text(achievement.achievementType) === 'METRIC',
  );
  const hasAchievements = portfolio.achievements.some(
    (achievement) => text(achievement.achievementType) !== 'METRIC',
  );
  if (sectionVisible('impact') && hasImpact)
    navigationSections.push({ id: 'impact', label: 'Impact', icon: BarChart3 });
  if (sectionVisible('experience') && portfolio.experiences.length)
    navigationSections.push({
      id: 'experience',
      label: sectionHeading('experience', 'Experience'),
      icon: Building2,
    });
  const hasAboutContent = Boolean(
    text(portfolio.profile?.shortBio) ||
      text(portfolio.profile?.longBio) ||
      text(portfolio.profile?.headline) ||
      (sectionVisible('education') && portfolio.education.length) ||
      (sectionVisible('skills') && portfolio.skillCategories.length) ||
      portfolio.interests.length ||
      portfolio.learningItems.length,
  );
  if (sectionVisible('about') && hasAboutContent)
    navigationSections.push({
      id: 'about',
      label: sectionHeading('about', 'About'),
      icon: UserRound,
    });
  if (sectionVisible('about') && sectionVisible('education') && portfolio.education.length)
    navigationSections.push({ id: 'education', label: 'Education', icon: GraduationCap });
  if (sectionVisible('about') && sectionVisible('skills') && portfolio.skillCategories.length)
    navigationSections.push({
      id: 'skills',
      label: sectionHeading('skills', 'Skills'),
      icon: Wrench,
    });
  if (sectionVisible('about') && portfolio.interests.length)
    navigationSections.push({ id: 'interests', label: 'Interests', icon: Heart });
  if (sectionVisible('about') && portfolio.learningItems.length)
    navigationSections.push({ id: 'learning', label: 'Learning', icon: BookOpen });
  if (sectionVisible('certifications') && portfolio.certifications.length)
    navigationSections.push({
      id: 'certifications',
      label: sectionHeading('certifications', 'Certifications'),
      icon: Award,
    });
  if (sectionVisible('achievements') && hasAchievements)
    navigationSections.push({
      id: 'achievements',
      label: sectionHeading('achievements', 'Achievements'),
      icon: Trophy,
    });
  if (
    sectionVisible('developer_activity') &&
    (developerActivity?.github || developerActivity?.leetcode)
  )
    navigationSections.push({
      id: 'developer-activity',
      label: sectionHeading('developer_activity', 'Developer activity'),
      icon: Activity,
    });
  if (sectionVisible('blog') && portfolio.hasPublishedBlog && hasBlogPosts)
    navigationSections.push({
      id: 'blog',
      label: sectionHeading('blog', 'Writing'),
      icon: FileText,
    });
  if (sectionVisible('contact'))
    navigationSections.push({ id: 'contact', label: 'Contact', icon: Mail });

  return navigationSections;
}
