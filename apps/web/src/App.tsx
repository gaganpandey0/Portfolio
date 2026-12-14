import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUpRight, FileText, Mail, Search, X } from 'lucide-react';
import { CommandPalette, DeveloperTerminal, TerminalButton } from './InteractiveFeatures';
import { SiteHeader } from './SiteHeader';
import { createNavigationSections } from './siteNavigation';
import { projectHasSkill } from './projectFilters';
import {
  chooseAnalyticsConsent,
  deleteVisitorAnalytics,
  readAnalyticsConsent,
  sendVisitorHeartbeat,
  startVisitorSession,
  trackVisitorEvent,
} from './lib/visitor-analytics';

type Entry = Record<string, unknown>;
type SkillFilter = { id: string; name: string };
type Portfolio = {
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
  activeResume: {
    id?: string;
    title: string;
    url: string;
    downloadFilename: string;
    updatedAt?: string;
  } | null;
};

const emptyPortfolio: Portfolio = {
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
  activeResume: null,
};

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function entries(value: unknown): Entry[] {
  return Array.isArray(value)
    ? value.filter((item): item is Entry => !!item && typeof item === 'object')
    : [];
}

function dateRange(start: unknown, end: unknown, current?: unknown) {
  const year = (value: unknown) => {
    if (typeof value !== 'string') return '';
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? value : String(parsed.getFullYear());
  };
  const from = year(start);
  const to = current === true ? 'Present' : year(end);
  return [from, to].filter(Boolean).join(' — ');
}

async function loadPortfolio(): Promise<Portfolio> {
  const response = await fetch('/api/v1/public/portfolio');
  if (!response.ok)
    throw new Error('Portfolio content could not be loaded. Please try again later.');
  const result = (await response.json()) as { success?: boolean; data?: Partial<Portfolio> };
  if (!result.success || !result.data) throw new Error('The portfolio response was not valid.');
  return { ...emptyPortfolio, ...result.data };
}

export default function App() {
  const [portfolio, setPortfolio] = useState<Portfolio>(emptyPortfolio);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [contactState, setContactState] = useState('');
  const [sending, setSending] = useState(false);
  const [cookiePreferencesOpen, setCookiePreferencesOpen] = useState(false);
  const [consent, setConsent] = useState<'accepted' | 'rejected' | null>(() =>
    readAnalyticsConsent(),
  );
  const [cookieMessage, setCookieMessage] = useState('');
  const [projectQuery, setProjectQuery] = useState('');
  const [projectType, setProjectType] = useState('ALL');
  const [skillFilter, setSkillFilter] = useState<SkillFilter | null>(null);
  const [selectedSkillDetail, setSelectedSkillDetail] = useState<Entry | null>(null);
  const [blogPosts, setBlogPosts] = useState<Entry[]>([]);
  const [developerActivity, setDeveloperActivity] = useState<Entry | null>(null);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const pageViewSent = useRef(false);
  const viewedSections = useRef(new Set<string>());
  const profile = portfolio.profile;
  const sectionConfig = (key: string) =>
    portfolio.sections.find((section) => text(section.sectionKey) === key);
  const sectionVisible = (key: string) => sectionConfig(key)?.isVisible !== false;
  const sectionHeading = (key: string, fallback: string) =>
    text(sectionConfig(key)?.heading, fallback);
  const sectionDescription = (key: string, fallback: string) =>
    text(sectionConfig(key)?.description, fallback);
  const navigationSections = createNavigationSections(
    portfolio,
    developerActivity,
    blogPosts.length > 0,
  );
  const filteredProjects = useMemo(
    () =>
      portfolio.projects.filter((project) => {
        const matchesType = projectType === 'ALL' || text(project.projectType) === projectType;
        const matchesSkill = !skillFilter || projectHasSkill(project, skillFilter.id);
        const matchesQuery =
          !projectQuery ||
          `${text(project.title)} ${text(project.shortDescription)} ${text(project.description)}`
            .toLowerCase()
            .includes(projectQuery.toLowerCase());
        return matchesType && matchesSkill && matchesQuery;
      }),
    [portfolio.projects, projectQuery, projectType, skillFilter],
  );

  useEffect(() => {
    let active = true;
    loadPortfolio()
      .then((data) => active && setPortfolio(data))
      .catch(
        (error: unknown) =>
          active &&
          setLoadError(
            error instanceof Error ? error.message : 'Portfolio content could not be loaded.',
          ),
      )
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (portfolio.hasPublishedBlog)
      void fetch('/api/v1/public/blog')
        .then((response) => response.json())
        .then((result: { success?: boolean; data?: Entry[] }) => {
          if (result.success && result.data) setBlogPosts(result.data);
        })
        .catch(() => undefined);
    void fetch('/api/v1/public/developer-activity')
      .then((response) => response.json())
      .then((result: { success?: boolean; data?: Entry }) => {
        if (result.success && result.data) setDeveloperActivity(result.data);
      })
      .catch(() => undefined);
  }, [portfolio.hasPublishedBlog]);

  useEffect(() => {
    if (consent !== 'accepted') return;
    void startVisitorSession().then(() => {
      if (!pageViewSent.current) {
        pageViewSent.current = true;
        trackVisitorEvent({
          eventType: 'PAGE_VIEW',
          pagePath: window.location.pathname,
          metadata: { title: document.title },
        });
      }
    });
    const sections = document.querySelectorAll<HTMLElement>('main section[id]');
    const observer = new IntersectionObserver(
      (observations) =>
        observations.forEach((item) => {
          const sectionKey = (item.target as HTMLElement).id;
          if (item.isIntersecting && sectionKey && !viewedSections.current.has(sectionKey)) {
            viewedSections.current.add(sectionKey);
            trackVisitorEvent({
              eventType: 'SECTION_VIEW',
              pagePath: window.location.pathname,
              metadata: { sectionKey },
            });
          }
        }),
      { threshold: 0.35 },
    );
    sections.forEach((section) => observer.observe(section));
    let lastActivity = Date.now();
    const activity = () => {
      lastActivity = Date.now();
    };
    window.addEventListener('pointerdown', activity, { passive: true });
    window.addEventListener('keydown', activity);
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && Date.now() - lastActivity < 60_000)
        sendVisitorHeartbeat(window.location.pathname);
    }, 30_000);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
      window.removeEventListener('pointerdown', activity);
      window.removeEventListener('keydown', activity);
    };
  }, [consent]);

  useEffect(() => {
    const update = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(scrollable > 0 ? window.scrollY / scrollable : 0);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  async function submitContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setSending(true);
    setContactState('');
    const form = new FormData(formElement);
    try {
      const response = await fetch('/api/v1/public/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.get('name'),
          email: form.get('email'),
          subject: form.get('subject'),
          message: form.get('message'),
          website: form.get('website'),
        }),
      });
      const result = (await response.json()) as { message?: string; error?: { message?: string } };
      if (!response.ok) throw new Error(result.error?.message ?? 'Your message could not be sent.');
      formElement.reset();
      setContactState(result.message ?? 'Message sent. Thank you for reaching out.');
      trackVisitorEvent({
        eventType: 'CONTACT_SUBMIT_SUCCESS',
        pagePath: window.location.pathname,
        metadata: { source: 'home_section' },
      });
    } catch (error) {
      setContactState(error instanceof Error ? error.message : 'Your message could not be sent.');
    } finally {
      setSending(false);
    }
  }

  async function saveConsent(accepted: boolean) {
    setCookieMessage('');
    try {
      const next = await chooseAnalyticsConsent(accepted);
      setConsent(next);
      setCookiePreferencesOpen(false);
    } catch (error) {
      setCookieMessage(
        error instanceof Error ? error.message : 'Cookie preference could not be saved.',
      );
    }
  }

  function selectTechnologyFilter(
    skill: Entry | undefined,
    relation?: Entry,
    options?: { fromSkillsSection?: boolean; forceProjectFilter?: boolean },
  ) {
    const id = text(skill?.id, text(relation?.skillId));
    if (!id) return;
    const name = text(skill?.name, text(relation?.name));
    const hasProjects = portfolio.projects.some((project) => projectHasSkill(project, id));

    if (options?.fromSkillsSection && !options.forceProjectFilter && !hasProjects) {
      setSelectedSkillDetail(skill ?? null);
      trackVisitorEvent({
        eventType: 'SKILL_VIEW',
        pagePath: '/',
        metadata: { skillId: id, skillName: name },
      });
      return;
    }

    setSelectedSkillDetail(null);
    if (options?.fromSkillsSection) {
      setProjectQuery('');
      setProjectType('ALL');
    }
    setSkillFilter({ id, name });
    document.querySelector('#work')?.scrollIntoView({ behavior: 'smooth' });
    trackVisitorEvent({
      eventType: 'SKILL_VIEW',
      pagePath: '/',
      metadata: { skillId: id, skillName: name },
    });
  }

  async function deleteAnalyticsData() {
    setCookieMessage('');
    try {
      await deleteVisitorAnalytics();
      setConsent('rejected');
      setCookieMessage('Anonymous analytics data for this browser was deleted.');
    } catch (error) {
      setCookieMessage(
        error instanceof Error ? error.message : 'Visitor data could not be deleted.',
      );
    }
  }

  return (
    <>
      <div
        className="scroll-progress"
        aria-hidden="true"
        style={{ transform: `scaleX(${scrollProgress})` }}
      />
      <SiteHeader
        items={navigationSections.map(({ id, label, icon }) => ({
          id,
          label,
          href: `#${id}`,
          icon,
        }))}
        actions={
          <>
            <CommandPalette
              sections={navigationSections}
              onOpenTerminal={() => setTerminalOpen(true)}
            />
            <TerminalButton onClick={() => setTerminalOpen(true)} />
            <a className="resume-nav" href="/resume" aria-label="View resume" title="View resume">
              <FileText size={17} />
            </a>
          </>
        }
      />

      <main id="top">
        <section className="hero page-width" aria-labelledby="hero-title">
          <p className="eyebrow">
            <span className="status-dot" /> SOFTWARE ENGINEER
            {profile?.location ? ` · ${text(profile.location).toUpperCase()}` : ''}
          </p>
          <h1 id="hero-title">
            {text(profile?.fullName, 'Gagan Pandey')}
            <br />
            <span>{text(profile?.designation, 'Building useful software.')}</span>
          </h1>
          <div className="hero-bottom">
            <p className="hero-copy">
              {text(
                profile?.shortBio,
                loading
                  ? 'Loading portfolio…'
                  : 'Thoughtful engineering, from first sketch to production.',
              )}
            </p>
            <a className="text-link" href="#work">
              Explore selected work <ArrowDown size={16} />
            </a>
          </div>
          {profile?.showAvailability === true && text(profile.availabilityStatus) && (
            <p className="availability">{text(profile.availabilityStatus)}</p>
          )}
          <div className="hero-rule" />
          {loadError && (
            <p className="inline-error" role="alert">
              {loadError}
            </p>
          )}
        </section>

        <section className="section page-width" id="work" hidden={!sectionVisible('projects')}>
          <SectionHeading
            number="01"
            title={sectionHeading('projects', 'Selected work')}
            intro={sectionDescription('projects', 'A few things I’ve worked on and learned from.')}
          />
          <div className="project-filters">
            <label className="project-search">
              <Search size={16} />
              <input
                value={projectQuery}
                onChange={(event) => {
                  setProjectQuery(event.target.value);
                  trackVisitorEvent({
                    eventType: 'PROJECT_FILTER',
                    pagePath: '/',
                    metadata: { search: event.target.value.slice(0, 80) || undefined },
                  });
                }}
                placeholder="Search projects"
                aria-label="Search projects"
              />
            </label>
            <label className="visually-hidden" htmlFor="project-type">
              Filter by project type
            </label>
            <select
              id="project-type"
              value={projectType}
              onChange={(event) => {
                setProjectType(event.target.value);
                trackVisitorEvent({
                  eventType: 'PROJECT_FILTER',
                  pagePath: '/',
                  metadata: { projectType: event.target.value },
                });
              }}
            >
              <option value="ALL">All project types</option>
              <option value="PERSONAL">Personal</option>
              <option value="FREELANCE">Freelance</option>
              <option value="TEAM">Team</option>
              <option value="OPEN_SOURCE">Open source</option>
            </select>
            {skillFilter && (
              <button type="button" className="filter-chip" onClick={() => setSkillFilter(null)}>
                Technology: {skillFilter.name} <X size={13} />
              </button>
            )}
          </div>
          {loading ? (
            <p className="muted">Loading projects…</p>
          ) : filteredProjects.length ? (
            <div className="project-list">
              {filteredProjects.map((project, index) => (
                <article
                  className="project-row"
                  key={text(project.id, text(project.slug, String(index)))}
                >
                  <span className="item-index">0{index + 1}</span>
                  <div className="project-content">
                    <div className="project-title-line">
                      <h3>
                        <a href={`/projects/${encodeURIComponent(text(project.slug))}`}>
                          {text(project.title, 'Untitled project')} <ArrowUpRight size={15} />
                        </a>
                      </h3>
                      <span>{text(project.projectType).replaceAll('_', ' ').toLowerCase()}</span>
                    </div>
                    <p>{text(project.shortDescription, text(project.description))}</p>
                    {Boolean(project.coverMedia) && (
                      <a
                        className="project-cover-link"
                        href={`/projects/${encodeURIComponent(text(project.slug))}`}
                      >
                        <img
                          src={text((project.coverMedia as Entry).url)}
                          alt={text((project.coverMedia as Entry).altText, text(project.title))}
                          loading="lazy"
                        />
                      </a>
                    )}
                    {entries(project.skills).length > 0 && (
                      <ul className="tag-list">
                        {entries(project.skills).map((item, i) => {
                          const skill = item.skill as Entry | undefined;
                          return (
                            <li key={text(skill?.id, String(i))}>
                              <button
                                type="button"
                                onClick={() => {
                                  selectTechnologyFilter(skill, item);
                                }}
                              >
                                {text(skill?.name, text(item.name))}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                  {text(project.liveUrl) && (
                    <a
                      className="icon-link"
                      href={text(project.liveUrl)}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Visit ${text(project.title)}`}
                    >
                      <ArrowUpRight size={18} />
                    </a>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-filter-state">
              <EmptyState
                loading={loading}
                label={
                  portfolio.projects.length
                    ? 'No projects match those filters.'
                    : 'Published projects will appear here.'
                }
              />
              {(Boolean(projectQuery) || projectType !== 'ALL' || Boolean(skillFilter)) && (
                <button
                  type="button"
                  className="filter-chip"
                  onClick={() => {
                    setProjectQuery('');
                    setProjectType('ALL');
                    setSkillFilter(null);
                  }}
                >
                  Reset filters <X size={13} />
                </button>
              )}
            </div>
          )}
        </section>

        {sectionVisible('case_studies') && portfolio.caseStudies.length > 0 && (
          <section className="section page-width" id="engineering">
            <SectionHeading
              number="02"
              title={sectionHeading('case_studies', 'Engineering notes')}
              intro={sectionDescription(
                'case_studies',
                'Selected problems, approaches, and trade-offs.',
              )}
            />
            <div className="case-grid">
              {portfolio.caseStudies.map((study, index) => (
                <article className="case-item" key={text(study.id, String(index))}>
                  <p className="eyebrow">{text(study.engineeringDomain, 'CASE STUDY')}</p>
                  <h3>
                    <a href={`/engineering/${encodeURIComponent(text(study.slug))}`}>
                      {text(study.title)} <ArrowUpRight size={15} />
                    </a>
                  </h3>
                  <p>{text(study.summary)}</p>
                </article>
              ))}
            </div>
          </section>
        )}

        {sectionVisible('impact') &&
          portfolio.achievements.some(
            (achievement) => text(achievement.achievementType) === 'METRIC',
          ) && (
            <section
              className="impact-strip page-width"
              id="impact"
              aria-label="Engineering impact"
            >
              <p className="eyebrow">SELECTED IMPACT</p>
              <div>
                {portfolio.achievements
                  .filter((achievement) => text(achievement.achievementType) === 'METRIC')
                  .slice(0, 4)
                  .map((metric, index) => {
                    const media = metric.media as Entry | undefined;
                    return (
                      <article key={text(metric.id, String(index))}>
                        {typeof media?.url === 'string' && (
                          <img
                            className="achievement-metric-image"
                            src={text(media.url)}
                            alt={text(media.altText, text(metric.title))}
                            loading="lazy"
                          />
                        )}
                        <strong>
                          {text(metric.prefix)}
                          {metric.numericValue === null || metric.numericValue === undefined
                            ? ''
                            : String(metric.numericValue)}
                          {text(metric.suffix)}
                        </strong>
                        <span>{text(metric.title)}</span>
                      </article>
                    );
                  })}
              </div>
            </section>
          )}

        <section
          className="section page-width"
          id="experience"
          hidden={!sectionVisible('experience')}
        >
          <SectionHeading
            number="03"
            title={sectionHeading('experience', 'Experience')}
            intro={sectionDescription(
              'experience',
              'Where I’ve contributed and what I’ve learned.',
            )}
          />
          {portfolio.experiences.length ? (
            <div className="experience-list">
              {portfolio.experiences.map((job, index) => (
                <article className="experience-row" key={text(job.id, String(index))}>
                  <p className="date-label">
                    {dateRange(job.startDate, job.endDate, job.isCurrent)}
                  </p>
                  <div className="experience-main">
                    {Boolean(job.companyLogo) && (
                      <img
                        className="company-logo"
                        src={text((job.companyLogo as Entry).url)}
                        alt={text((job.companyLogo as Entry).altText, text(job.companyName))}
                        loading="lazy"
                      />
                    )}
                    <h3>{text(job.designation)}</h3>
                    <p className="company-line">
                      {text(job.companyName)}
                      {job.location ? ` · ${text(job.location)}` : ''}
                    </p>
                    <p>{text(job.summary)}</p>
                    {entries(job.achievements).length > 0 && (
                      <ul className="plain-list">
                        {entries(job.achievements).map((achievement, i) => (
                          <li key={text(achievement.id, String(i))}>
                            {text(achievement.title, text(achievement.description))}
                          </li>
                        ))}
                      </ul>
                    )}
                    {entries(job.contributions).length > 0 && (
                      <details
                        className="experience-details"
                        onToggle={(event) => {
                          if ((event.currentTarget as HTMLDetailsElement).open)
                            trackVisitorEvent({
                              eventType: 'EXPERIENCE_EXPAND',
                              pagePath: '/',
                              metadata: {
                                experienceId: text(job.id),
                                company: text(job.companyName),
                              },
                            });
                        }}
                      >
                        <summary>More about this role</summary>
                        {entries(job.contributions).map((contribution, contributionIndex) => (
                          <div
                            className="contribution"
                            key={text(contribution.id, String(contributionIndex))}
                          >
                            <h4>{text(contribution.title)}</h4>
                            <p>{text(contribution.summary, text(contribution.description))}</p>
                          </div>
                        ))}
                      </details>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState loading={loading} label="Published experience will appear here." />
          )}
        </section>

        <section className="section page-width" id="about" hidden={!sectionVisible('about')}>
          <SectionHeading
            number="04"
            title={sectionHeading('about', 'A little about me')}
            intro={sectionDescription(
              'about',
              text(profile?.headline, 'The person behind the work.'),
            )}
          />
          <div className="about-grid">
            <div className="about-copy">
              <p>
                {text(
                  profile?.longBio,
                  text(
                    profile?.shortBio,
                    loading ? 'Loading…' : 'More about Gagan will be added here.',
                  ),
                )}
              </p>
              {portfolio.learningItems.length > 0 && (
                <div className="about-subsection" id="learning">
                  <h3>Currently learning</h3>
                  {portfolio.learningItems.map((item, i) => (
                    <p key={text(item.id, String(i))}>
                      {text(item.title)}
                      {item.description ? ` — ${text(item.description)}` : ''}
                    </p>
                  ))}
                </div>
              )}
              {sectionVisible('education') && portfolio.education.length > 0 && (
                <div className="about-subsection" id="education">
                  <h3>Education</h3>
                  {portfolio.education.map((item, i) => (
                    <p key={text(item.id, String(i))}>
                      <strong>{text(item.degree)}</strong>
                      <br />
                      {text(item.institution)}
                      {item.endDate ? ` · ${dateRange(undefined, item.endDate)}` : ''}
                    </p>
                  ))}
                </div>
              )}
            </div>
            <div className="about-side">
              {sectionVisible('skills') && portfolio.skillCategories.length > 0 && (
                <div className="about-subsection skill-section" id="skills">
                  <h3>{sectionHeading('skills', 'Tools I use')}</h3>
                  {portfolio.skillCategories.map((category, i) => (
                    <div className="skill-group" key={text(category.id, String(i))}>
                      <span>{text(category.name)}</span>
                      <div className="skill-buttons">
                        {entries(category.skills).map((skill, skillIndex) => {
                          const sid = text(skill.id);
                          const isActive =
                            skillFilter?.id === sid || text(selectedSkillDetail?.id) === sid;
                          const matchedProjectCount = portfolio.projects.filter((project) =>
                            projectHasSkill(project, sid),
                          ).length;
                          return (
                            <button
                              key={sid || String(skillIndex)}
                              type="button"
                              className={isActive ? 'active' : undefined}
                              aria-pressed={isActive}
                              onClick={() => {
                                selectTechnologyFilter(skill, undefined, {
                                  fromSkillsSection: true,
                                });
                              }}
                            >
                              {text(skill.name)}
                              {matchedProjectCount > 0 && <small>{matchedProjectCount}</small>}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                  {selectedSkillDetail && (
                    <div className="skill-detail-card" role="region" aria-label="Skill usage">
                      <div className="skill-detail-head">
                        <strong>{text(selectedSkillDetail.name)}</strong>
                        <button
                          type="button"
                          className="filter-chip"
                          onClick={() => setSelectedSkillDetail(null)}
                          aria-label="Close skill details"
                        >
                          <X size={13} />
                        </button>
                      </div>
                      {text(selectedSkillDetail.description) && (
                        <p>{text(selectedSkillDetail.description)}</p>
                      )}
                      {(() => {
                        const assoc = selectedSkillDetail.associations as Entry | undefined;
                        const exps = entries(assoc?.experiences);
                        const studies = entries(assoc?.caseStudies);
                        return (
                          <>
                            {(exps.length > 0 || studies.length > 0) && (
                              <div className="skill-detail-links">
                                {exps.map((exp, idx) => (
                                  <a key={text(exp.id, String(idx))} href="#experience">
                                    {text(exp.companyName)} · {text(exp.designation)}
                                  </a>
                                ))}
                                {studies.map((cs, idx) => (
                                  <a
                                    key={text(cs.id, String(idx))}
                                    href={`/engineering/${encodeURIComponent(text(cs.slug))}`}
                                  >
                                    {text(cs.title)} <ArrowUpRight size={13} />
                                  </a>
                                ))}
                              </div>
                            )}
                            <p className="skill-detail-note">
                              No published personal projects are tagged with{' '}
                              {text(selectedSkillDetail.name)} yet.
                            </p>
                          </>
                        );
                      })()}
                    </div>
                  )}
                </div>
              )}
              {portfolio.interests.length > 0 && (
                <div className="about-subsection" id="interests">
                  <h3>Outside the editor</h3>
                  {portfolio.interests.map((interest, i) => (
                    <p key={text(interest.id, String(i))}>
                      {text(interest.title)}
                      {interest.description ? ` — ${text(interest.description)}` : ''}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {sectionVisible('certifications') && portfolio.certifications.length > 0 && (
          <section className="section page-width" id="certifications">
            <SectionHeading
              number="05"
              title={sectionHeading('certifications', 'Certifications')}
              intro={sectionDescription('certifications', 'Credentials and ongoing learning.')}
            />
            <div className="credential-list">
              {portfolio.certifications.map((item, index) => (
                <article key={text(item.id, String(index))}>
                  <span className="item-index">0{index + 1}</span>
                  <div>
                    <h3>{text(item.title)}</h3>
                    <p>
                      {text(item.issuer)}
                      {item.issueDate ? ` · ${new Date(text(item.issueDate)).getFullYear()}` : ''}
                    </p>
                  </div>
                  {text(item.verificationUrl) && (
                    <a
                      href={text(item.verificationUrl)}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Verify ${text(item.title)}`}
                      onClick={() =>
                        trackVisitorEvent({
                          eventType: 'CERTIFICATE_VIEW',
                          pagePath: '/',
                          metadata: { certificationId: text(item.id), title: text(item.title) },
                        })
                      }
                    >
                      <ArrowUpRight size={16} />
                    </a>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}

        {sectionVisible('achievements') &&
          portfolio.achievements.some((item) => text(item.achievementType) !== 'METRIC') && (
            <section className="section page-width" id="achievements">
              <SectionHeading
                number="06"
                title={sectionHeading('achievements', 'Achievements')}
                intro={sectionDescription('achievements', 'Milestones and recognition.')}
              />
              <div className="achievement-list">
                {portfolio.achievements
                  .filter((item) => text(item.achievementType) !== 'METRIC')
                  .map((item, index) => {
                    const media = item.media as Entry | undefined;
                    return (
                      <article key={text(item.id, String(index))}>
                        {typeof media?.url === 'string' ? (
                          <img
                            className="achievement-image"
                            src={text(media.url)}
                            alt={text(media.altText, text(item.title))}
                            loading="lazy"
                          />
                        ) : (
                          <span className="item-index">0{index + 1}</span>
                        )}
                        <div>
                          <h3>{text(item.title)}</h3>
                          <p>{text(item.description)}</p>
                        </div>
                      </article>
                    );
                  })}
              </div>
            </section>
          )}

        {sectionVisible('developer_activity') &&
          developerActivity &&
          Boolean(developerActivity.github || developerActivity.leetcode) && (
            <section className="section page-width" id="developer-activity">
              <SectionHeading
                number="07"
                title={sectionHeading('developer_activity', 'Developer activity')}
                intro={sectionDescription(
                  'developer_activity',
                  'Recent public activity from developer platforms.',
                )}
              />
              <div className="activity-grid">
                {Boolean(developerActivity.github) && (
                  <article className="activity-card">
                    <p className="eyebrow">
                      GITHUB · {text((developerActivity.github as Entry).status).toUpperCase()}
                    </p>
                    <h3>{text((developerActivity.github as Entry).username)}</h3>
                    <p>
                      {(developerActivity.github as Entry).publicRepos === null
                        ? '—'
                        : String((developerActivity.github as Entry).publicRepos)}{' '}
                      public repositories
                    </p>
                    <a
                      href={text((developerActivity.github as Entry).profileUrl)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      View profile <ArrowUpRight size={14} />
                    </a>
                    {entries((developerActivity.github as Entry).repositories)
                      .slice(0, 4)
                      .map((repo, index) => (
                        <p className="repo-line" key={text(repo.name, String(index))}>
                          <strong>{text(repo.name)}</strong>
                          {text(repo.description) ? ` — ${text(repo.description)}` : ''}
                        </p>
                      ))}
                  </article>
                )}
                {Boolean(developerActivity.leetcode) && (
                  <article className="activity-card">
                    <p className="eyebrow">LEETCODE</p>
                    <h3>{text((developerActivity.leetcode as Entry).username)}</h3>
                    <p>
                      {String((developerActivity.leetcode as Entry).problemsSolved ?? 0)} problems
                      solved
                    </p>
                    <a
                      href={text((developerActivity.leetcode as Entry).profileUrl)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      View profile <ArrowUpRight size={14} />
                    </a>
                  </article>
                )}
              </div>
            </section>
          )}

        {sectionVisible('blog') && portfolio.hasPublishedBlog && blogPosts.length > 0 && (
          <section className="section page-width" id="blog">
            <SectionHeading
              number="08"
              title={sectionHeading('blog', 'Engineering notes')}
              intro={sectionDescription(
                'blog',
                'Writing on backend systems, architecture, and the work around them.',
              )}
            />
            <div className="case-grid">
              {blogPosts.slice(0, 3).map((post, index) => (
                <article className="case-item" key={text(post.id, String(index))}>
                  <p className="eyebrow">
                    {text((post.category as Entry | null)?.name, 'ARTICLE')} ·{' '}
                    {text(post.readingTime)} MIN
                  </p>
                  <h3>
                    <a href={`/blog/${encodeURIComponent(text(post.slug))}`}>
                      {text(post.title)} <ArrowUpRight size={14} />
                    </a>
                  </h3>
                  <p>{text(post.excerpt)}</p>
                </article>
              ))}
            </div>
            <a className="text-link all-writing" href="/blog">
              All writing <ArrowUpRight size={15} />
            </a>
          </section>
        )}

        {portfolio.activeResume && (
          <section className="resume-callout page-width">
            <div>
              <p className="eyebrow">MORE DETAIL</p>
              <h2>Want the full story?</h2>
            </div>
            <a className="button-link" href="/resume">
              {portfolio.activeResume.title || 'View résumé'} <ArrowUpRight size={16} />
            </a>
          </section>
        )}

        <section
          className="section contact-section page-width"
          id="contact"
          hidden={!sectionVisible('contact')}
        >
          <SectionHeading
            number="04"
            title="Let’s talk"
            intro="Have a project or opportunity in mind? Send a note."
          />
          <div className="contact-grid">
            <div>
              <p className="contact-note">
                I’m always open to thoughtful conversations about software, engineering, and good
                work.
              </p>
              {text(profile?.email) && (
                <a className="contact-email" href={`mailto:${text(profile?.email)}`}>
                  <Mail size={17} />
                  {text(profile?.email)}
                </a>
              )}
              <div className="social-links">
                {entries(profile?.socialLinks)
                  .filter((social) => text(social.url))
                  .map((social, index) => (
                    <a
                      key={text(social.id, String(index))}
                      href={text(social.url)}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() =>
                        trackVisitorEvent({
                          eventType: 'SOCIAL_LINK_CLICK',
                          pagePath: '/',
                          metadata: {
                            platform: text(social.platform),
                            label: text(social.label) || undefined,
                          },
                        })
                      }
                    >
                      {text(social.label, text(social.platform))}
                      <ArrowUpRight size={14} />
                    </a>
                  ))}
              </div>
            </div>
            <form className="contact-form" onSubmit={submitContact}>
              <label>
                Name
                <input name="name" autoComplete="name" required minLength={2} maxLength={120} />
              </label>
              <label>
                Email
                <input name="email" type="email" autoComplete="email" required maxLength={254} />
              </label>
              <label>
                Subject
                <input name="subject" required minLength={2} maxLength={200} />
              </label>
              <label>
                Message
                <textarea name="message" rows={4} required minLength={10} maxLength={5000} />
              </label>
              <label className="honeypot" aria-hidden="true">
                Website
                <input name="website" tabIndex={-1} autoComplete="off" />
              </label>
              <button className="submit-button" type="submit" disabled={sending}>
                {sending ? 'Sending…' : 'Send message'} <ArrowUpRight size={16} />
              </button>
              {contactState && (
                <p className="form-status" role="status">
                  {contactState}
                </p>
              )}
            </form>
          </div>
        </section>
      </main>

      <footer className="site-footer page-width">
        <a className="wordmark" href="#top">
          GP<span>.</span>
        </a>
        <p>Designed and built with care.</p>
        <div>
          <button
            className="footer-link"
            type="button"
            onClick={() => setCookiePreferencesOpen(true)}
          >
            Cookie preferences
          </button>
          <a href="/privacy">Privacy</a>
          <a href="#top">Back to top ↑</a>
        </div>
      </footer>
      {consent === null && (
        <aside className="cookie-banner" aria-label="Cookie consent">
          <div>
            <strong>Your privacy matters.</strong>
            <p>
              Optional analytics help understand which parts of the portfolio are useful. They stay
              off unless you accept.
            </p>
            <a href="/privacy">Read the privacy details</a>
          </div>
          <div>
            <button type="button" className="cookie-reject" onClick={() => void saveConsent(false)}>
              Reject
            </button>
            <button
              type="button"
              className="cookie-manage"
              onClick={() => setCookiePreferencesOpen(true)}
            >
              Manage
            </button>
            <button type="button" className="cookie-accept" onClick={() => void saveConsent(true)}>
              Accept analytics
            </button>
          </div>
        </aside>
      )}
      {cookiePreferencesOpen && (
        <div
          className="overlay-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setCookiePreferencesOpen(false);
          }}
        >
          <section
            className="cookie-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cookie-title"
          >
            <button
              className="dialog-close"
              type="button"
              onClick={() => setCookiePreferencesOpen(false)}
              aria-label="Close cookie preferences"
            >
              <X size={18} />
            </button>
            <p className="eyebrow">YOUR CHOICE</p>
            <h2 id="cookie-title">Cookie preferences</h2>
            <p>
              Essential cookies support sign-in and remember this choice. Optional analytics use a
              pseudonymous visitor and session cookie to count page views and selected interactions.
              Rejecting analytics leaves all public pages and forms available.
            </p>
            <div className="cookie-actions">
              <button
                type="button"
                className="cookie-reject"
                onClick={() => void saveConsent(false)}
              >
                Reject analytics
              </button>
              <button
                type="button"
                className="cookie-accept"
                onClick={() => void saveConsent(true)}
              >
                Accept analytics
              </button>
            </div>
            {consent === 'accepted' && (
              <button
                className="delete-analytics"
                type="button"
                onClick={() => void deleteAnalyticsData()}
              >
                Delete analytics data for this browser
              </button>
            )}
            {cookieMessage && (
              <p className="form-status" role="status">
                {cookieMessage}
              </p>
            )}
            <a href="/privacy">
              Read the privacy details <ArrowUpRight size={13} />
            </a>
          </section>
        </div>
      )}
      <DeveloperTerminal open={terminalOpen} onClose={() => setTerminalOpen(false)} />
    </>
  );
}

function SectionHeading({
  number,
  title,
  intro,
}: {
  number: string;
  title: string;
  intro: string;
}) {
  return (
    <div className="section-heading">
      <span className="section-number">{number}</span>
      <div>
        <h2>{title}</h2>
        <p>{intro}</p>
      </div>
    </div>
  );
}

function EmptyState({ loading, label }: { loading: boolean; label: string }) {
  return <p className="muted">{loading ? 'Loading…' : label}</p>;
}
