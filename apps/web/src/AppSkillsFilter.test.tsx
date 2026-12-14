import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

vi.mock('./lib/visitor-analytics', () => ({
  chooseAnalyticsConsent: vi.fn(),
  deleteVisitorAnalytics: vi.fn(),
  readAnalyticsConsent: vi.fn(() => 'rejected'),
  sendVisitorHeartbeat: vi.fn(),
  startVisitorSession: vi.fn(),
  trackVisitorEvent: vi.fn(),
}));

describe('Tools I use project filtering', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input);
        if (url === '/api/v1/public/portfolio') {
          return Promise.resolve({
            ok: true,
            json: async () => ({
              success: true,
              data: {
                profile: { fullName: 'Gagan Pandey', shortBio: 'Engineer' },
                projects: [
                  {
                    id: 'proj-1',
                    slug: 'happy-home',
                    title: 'Happy Home',
                    projectType: 'FREELANCE',
                    shortDescription: 'Real estate platform',
                    skills: [
                      { skillId: 'skill-react', skill: { id: 'skill-react', name: 'React.js' } },
                    ],
                  },
                  {
                    id: 'proj-2',
                    slug: 'attendify',
                    title: 'Attendify',
                    projectType: 'PERSONAL',
                    shortDescription: 'Attendance tool',
                    skills: [{ skillId: 'skill-jwt', skill: { id: 'skill-jwt', name: 'JWT' } }],
                  },
                ],
                skillCategories: [
                  {
                    id: 'cat-1',
                    name: 'Frontend',
                    skills: [
                      {
                        id: 'skill-react',
                        name: 'React.js',
                        associations: {
                          projects: [{ id: 'proj-1', slug: 'happy-home', title: 'Happy Home' }],
                          experiences: [],
                          caseStudies: [],
                        },
                      },
                      {
                        id: 'skill-dotnet',
                        name: '.NET',
                        description: 'Used across production APIs.',
                        associations: {
                          projects: [],
                          experiences: [
                            { id: 'exp-1', companyName: 'Virim Infotech', designation: 'JSE' },
                          ],
                          caseStudies: [],
                        },
                      },
                    ],
                  },
                ],
                sections: [],
                experiences: [],
                caseStudies: [],
                education: [],
                certifications: [],
                achievements: [],
                interests: [],
                learningItems: [],
                hasPublishedBlog: false,
                activeResume: null,
              },
            }),
          });
        }
        return Promise.resolve({
          ok: true,
          json: async () => ({ success: true, data: null }),
        });
      }),
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('filters projects when clicking a project-linked tool and shows usage details for experience-only tools', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Both projects initially visible
    expect(await screen.findByRole('link', { name: /Happy Home/i })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Attendify/i })).toBeTruthy();

    // Even if a stale search query was entered, clicking React.js in Tools I use filters to Happy Home
    await user.type(screen.getByLabelText('Search projects'), 'Attendify');
    expect(screen.queryByRole('link', { name: /Happy Home/i })).toBeNull();

    const skillsSection = document.getElementById('skills')!;
    const reactButton = Array.from(skillsSection.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('React.js'),
    )!;
    await user.click(reactButton);

    expect(screen.getByRole('link', { name: /Happy Home/i })).toBeTruthy();
    expect(screen.queryByRole('link', { name: /Attendify/i })).toBeNull();
    expect(screen.getByRole('button', { name: /Technology: React\.js/i })).toBeTruthy();

    // Clicking an experience-only skill shows inline usage details instead of empty project results
    const dotnetButton = Array.from(skillsSection.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('.NET'),
    )!;
    await user.click(dotnetButton);

    expect(screen.getByRole('region', { name: 'Skill usage' })).toBeTruthy();
    expect(screen.getByText(/Virim Infotech/i)).toBeTruthy();
    expect(
      screen.getByText(/No published personal projects are tagged with \.NET yet\./i),
    ).toBeTruthy();
  });
});
