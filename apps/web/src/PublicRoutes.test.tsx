import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PublicRoutes from './PublicRoutes';

vi.mock('./lib/visitor-analytics', () => ({ trackVisitorEvent: vi.fn() }));

describe('project detail route', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/projects/demo');
    localStorage.clear();
    const responses: Record<string, unknown> = {
      '/api/v1/public/portfolio': {
        profile: { shortBio: 'About me.' },
        experiences: [{ id: 'experience-1' }],
        projects: [{ id: 'project-1' }],
        caseStudies: [{ id: 'case-1' }],
        skillCategories: [{ id: 'skills-1' }],
        education: [{ id: 'education-1' }],
        certifications: [{ id: 'certification-1' }],
        achievements: [{ achievementType: 'METRIC' }, { achievementType: 'AWARD' }],
        interests: [{ id: 'interest-1' }],
        learningItems: [{ id: 'learning-1' }],
        sections: [],
        hasPublishedBlog: true,
      },
      '/api/v1/public/developer-activity': { github: { username: 'developer' } },
      '/api/v1/public/blog': [{ id: 'post-1' }],
      '/api/v1/public/projects/demo': {
        id: 'project-1',
        title: 'Rental platform',
        projectType: 'FREELANCE',
        projectStatus: 'IN_PROGRESS',
        role: 'Full-stack developer',
        shortDescription: 'A project overview.',
        description:
          '## Overview A clear overview. ## Key features - Inventory. - Client matching. ## Technology stack React, Node.js',
      },
    };
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) =>
        Promise.resolve({
          ok: true,
          json: async () => ({ success: true, data: responses[String(input)] }),
        }),
      ),
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    localStorage.clear();
    window.history.replaceState({}, '', '/');
  });

  it('uses the homepage icon menu and formats inline Markdown sections', async () => {
    render(<PublicRoutes />);

    expect(await screen.findByRole('heading', { name: 'Overview' })).toBeTruthy();
    expect(screen.getByText('A clear overview.')).toBeTruthy();
    expect(screen.getByText('Inventory.', { exact: true })).toBeTruthy();
    expect(screen.getByText('Client matching.', { exact: true })).toBeTruthy();
    expect(screen.getByText('React', { exact: true })).toBeTruthy();
    expect(screen.queryByText(/## Overview/)).toBeNull();
    await screen.findByRole('link', { name: 'Writing' });
    const navigation = screen.getByRole('navigation', { name: 'Main navigation' });
    expect(
      Array.from(navigation.querySelectorAll('a')).map((link) => link.getAttribute('aria-label')),
    ).toEqual([
      'Work',
      'Engineering notes',
      'Impact',
      'Experience',
      'About',
      'Education',
      'Skills',
      'Interests',
      'Learning',
      'Certifications',
      'Achievements',
      'Developer activity',
      'Writing',
      'Contact',
    ]);
  });
});
