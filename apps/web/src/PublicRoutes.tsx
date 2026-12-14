import { lazy, Suspense, useEffect, useState } from 'react';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { trackVisitorEvent } from './lib/visitor-analytics';
import { SiteHeader, type SiteHeaderItem } from './SiteHeader';
import {
  createNavigationSections,
  emptyNavigationPortfolio,
  type NavigationPortfolio,
  type NavigationSection,
} from './siteNavigation';

type RecordValue = Record<string, unknown>;
type Payload<T> = { success?: boolean; data?: T; error?: { message?: string } };
const ResumePdfViewer = lazy(() => import('./ResumePdfViewer'));

function value(input: unknown, fallback = ''): string {
  return typeof input === 'string' ? input : fallback;
}
function list(input: unknown): RecordValue[] {
  return Array.isArray(input)
    ? input.filter((item): item is RecordValue => !!item && typeof item === 'object')
    : [];
}
async function get<T>(path: string): Promise<T> {
  const response = await fetch(`/api/v1/public${path}`);
  const result = (await response.json()) as Payload<T>;
  if (!response.ok || !result.success)
    throw new Error(result.error?.message ?? 'This page could not be loaded.');
  return result.data as T;
}

function PageFrame({ children }: { children: React.ReactNode }) {
  const [navigationSections, setNavigationSections] = useState<NavigationSection[]>(() =>
    createNavigationSections(emptyNavigationPortfolio, null, false),
  );
  const [navigationError, setNavigationError] = useState('');
  useEffect(() => {
    let active = true;
    async function loadNavigation() {
      const partialPortfolio = await get<Partial<NavigationPortfolio>>('/portfolio');
      const portfolio = { ...emptyNavigationPortfolio, ...partialPortfolio };
      const [activityResult, blogResult] = await Promise.allSettled([
        get<RecordValue | null>('/developer-activity'),
        portfolio.hasPublishedBlog ? get<RecordValue[]>('/blog') : Promise.resolve([]),
      ]);
      const developerActivity = activityResult.status === 'fulfilled' ? activityResult.value : null;
      const blogPosts = blogResult.status === 'fulfilled' ? blogResult.value : [];
      if (active) {
        setNavigationSections(
          createNavigationSections(portfolio, developerActivity, blogPosts.length > 0),
        );
        if (activityResult.status === 'rejected' || blogResult.status === 'rejected')
          setNavigationError('Some navigation links could not be loaded.');
      }
    }
    loadNavigation().catch((cause: unknown) => {
      if (active)
        setNavigationError(
          cause instanceof Error ? cause.message : 'Navigation could not be loaded.',
        );
    });
    return () => {
      active = false;
    };
  }, []);
  const navigationItems: SiteHeaderItem[] = navigationSections.map(({ id, label, icon }) => ({
    id,
    label,
    href: `/#${id}`,
    icon,
  }));

  return (
    <>
      <SiteHeader items={navigationItems} homeHref="/#top" />
      {navigationError && (
        <p className="navigation-error page-width" role="alert">
          {navigationError}
        </p>
      )}
      <main className="route-main page-width">{children}</main>
      <footer className="site-footer page-width">
        <a className="wordmark" href="/#top">
          GP<span>.</span>
        </a>
        <p>Designed and built with care.</p>
        <a href="/privacy">Privacy & cookies</a>
      </footer>
    </>
  );
}

export default function PublicRoutes() {
  const pathname = decodeURIComponent(window.location.pathname);
  if (pathname === '/projects' || pathname === '/engineering' || pathname === '/404')
    return (
      <ListingRoute
        kind={
          pathname === '/engineering'
            ? 'case-studies'
            : pathname === '/404'
              ? 'missing'
              : 'projects'
        }
      />
    );
  if (pathname.startsWith('/projects/'))
    return <ProjectRoute slug={pathname.split('/').filter(Boolean)[1] ?? ''} />;
  if (pathname.startsWith('/engineering/'))
    return <CaseStudyRoute slug={pathname.split('/').filter(Boolean)[1] ?? ''} />;
  if (pathname === '/blog' || pathname.startsWith('/blog/'))
    return <BlogRoute slug={pathname.split('/').filter(Boolean)[1]} />;
  if (pathname === '/resume') return <ResumeRoute />;
  if (pathname === '/privacy') return <PrivacyRoute />;
  return (
    <PageFrame>
      <div className="route-empty">
        <h1>Page not found</h1>
        <a href="/">
          Return home <ArrowUpRight size={15} />
        </a>
      </div>
    </PageFrame>
  );
}

function ListingRoute({ kind }: { kind: 'projects' | 'case-studies' | 'missing' }) {
  const [items, setItems] = useState<RecordValue[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    if (kind !== 'missing')
      get<RecordValue[]>(`/${kind}`)
        .then(setItems)
        .catch((cause: unknown) =>
          setError(cause instanceof Error ? cause.message : 'Content could not be loaded.'),
        );
  }, [kind]);
  if (kind === 'missing')
    return (
      <PageFrame>
        <RouteError message="The page you requested does not exist." />
      </PageFrame>
    );
  const projects = kind === 'projects';
  return (
    <PageFrame>
      <section className="detail-page">
        <a className="back-link" href="/">
          <ArrowLeft size={15} /> Home
        </a>
        <p className="eyebrow">{projects ? 'SELECTED WORK' : 'ENGINEERING'}</p>
        <h1>{projects ? 'Projects' : 'Engineering notes'}</h1>
        {error ? (
          <RouteError message={error} />
        ) : (
          <div className="article-list">
            {items.map((item) => (
              <a key={value(item.id)} href={`/${kind}/${encodeURIComponent(value(item.slug))}`}>
                <span>{value(item.projectType ?? item.engineeringDomain)}</span>
                <h2>{value(item.title)}</h2>
                <p>{value(item.shortDescription ?? item.summary)}</p>
                <small>
                  Read more <ArrowUpRight size={14} />
                </small>
              </a>
            ))}
          </div>
        )}
        {!error && !items.length && <p className="route-loading">No published items yet.</p>}
      </section>
    </PageFrame>
  );
}

function ProjectRoute({ slug }: { slug: string }) {
  const [project, setProject] = useState<RecordValue | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    get<RecordValue>(`/projects/${encodeURIComponent(slug)}`)
      .then((data) => {
        setProject(data);
        trackVisitorEvent({
          eventType: 'PROJECT_VIEW',
          pagePath: location.pathname,
          metadata: { slug, projectId: value(data.id) || undefined },
        });
      })
      .catch((cause: unknown) =>
        setError(cause instanceof Error ? cause.message : 'Project not found.'),
      );
  }, [slug]);
  return (
    <PageFrame>
      {error ? (
        <RouteError message={error} />
      ) : !project ? (
        <p className="route-loading">Loading project…</p>
      ) : (
        <article className="detail-page">
          <a className="back-link" href="/#work">
            <ArrowLeft size={15} /> All work
          </a>
          <p className="eyebrow">
            {value(project.projectType).replaceAll('_', ' ')} ·{' '}
            {value(project.projectStatus).replaceAll('_', ' ')}
          </p>
          <h1>{value(project.title)}</h1>
          <p className="detail-lede">{value(project.shortDescription)}</p>
          {imageUrl(project.coverMedia) && (
            <img
              className="detail-cover"
              src={imageUrl(project.coverMedia)}
              alt={value((project.coverMedia as RecordValue).altText, value(project.title))}
            />
          )}
          <div className="detail-meta">
            <span>Role</span>
            <strong>{value(project.role)}</strong>
            {value(project.githubUrl) && (
              <a href={value(project.githubUrl)} target="_blank" rel="noreferrer">
                Source code <ArrowUpRight size={14} />
              </a>
            )}
            {value(project.liveUrl) && (
              <a href={value(project.liveUrl)} target="_blank" rel="noreferrer">
                Visit project <ArrowUpRight size={14} />
              </a>
            )}
          </div>
          <div className="detail-copy">
            <ProjectDescription content={value(project.description)} />
            {value(project.problemStatement) && (
              <DetailSection title="The problem" content={value(project.problemStatement)} />
            )}
            {value(project.solution) && (
              <DetailSection title="The approach" content={value(project.solution)} />
            )}
            {value(project.results) && (
              <DetailSection title="Results" content={value(project.results)} />
            )}
          </div>
          {list(project.features).length > 0 && (
            <DetailSection
              title="What it does"
              content={list(project.features)
                .map((feature) => value(feature.title))
                .filter(Boolean)
                .join('\n')}
            />
          )}
          {skillTags(project)}
        </article>
      )}
    </PageFrame>
  );
}

function CaseStudyRoute({ slug }: { slug: string }) {
  const [study, setStudy] = useState<RecordValue | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    get<RecordValue>(`/case-studies/${encodeURIComponent(slug)}`)
      .then((data) => {
        setStudy(data);
        trackVisitorEvent({
          eventType: 'CASE_STUDY_VIEW',
          pagePath: location.pathname,
          metadata: { slug, caseStudyId: value(data.id) || undefined },
        });
      })
      .catch((cause: unknown) =>
        setError(cause instanceof Error ? cause.message : 'Case study not found.'),
      );
  }, [slug]);
  const content = study?.contentJson as RecordValue | undefined;
  return (
    <PageFrame>
      {error ? (
        <RouteError message={error} />
      ) : !study ? (
        <p className="route-loading">Loading engineering notes…</p>
      ) : (
        <article className="detail-page">
          <a className="back-link" href="/#engineering">
            <ArrowLeft size={15} /> Engineering notes
          </a>
          <p className="eyebrow">{value(study.engineeringDomain, 'ENGINEERING CASE STUDY')}</p>
          <h1>{value(study.title)}</h1>
          <p className="detail-lede">{value(study.summary)}</p>
          <div className="detail-copy">
            {content &&
              Object.entries(content).map(([key, item]) =>
                typeof item === 'string' && item ? (
                  <DetailSection key={key} title={titleCase(key)} content={item} />
                ) : Array.isArray(item) && item.length ? (
                  <DetailSection
                    key={key}
                    title={titleCase(key)}
                    content={item.map(String).join('\n')}
                  />
                ) : null,
              )}
          </div>
          <ArchitectureView diagram={study.architectureJson} />
          {skillTags(study)}
        </article>
      )}
    </PageFrame>
  );
}

function BlogRoute({ slug }: { slug?: string }) {
  const [items, setItems] = useState<RecordValue[]>([]);
  const [selected, setSelected] = useState<RecordValue | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (slug)
      get<RecordValue>(`/blog/${encodeURIComponent(slug)}`)
        .then((post) => {
          setSelected(post);
          trackVisitorEvent({
            eventType: 'BLOG_VIEW',
            pagePath: location.pathname,
            metadata: { slug, postId: value(post.id) || undefined },
          });
        })
        .catch((cause: unknown) =>
          setError(cause instanceof Error ? cause.message : 'Article not found.'),
        );
    else
      get<RecordValue[]>('/blog')
        .then(setItems)
        .catch((cause: unknown) =>
          setError(cause instanceof Error ? cause.message : 'Articles could not be loaded.'),
        );
  }, [slug]);
  const content = selected?.contentJson as RecordValue | undefined;
  return (
    <PageFrame>
      {error ? (
        <RouteError message={error} />
      ) : slug && !selected ? (
        <p className="route-loading">Loading article…</p>
      ) : selected ? (
        <article className="detail-page">
          <a className="back-link" href="/blog">
            <ArrowLeft size={15} /> All writing
          </a>
          <p className="eyebrow">
            {value((selected.category as RecordValue | null)?.name, 'ENGINEERING NOTES')} ·{' '}
            {value(selected.readingTime)} MIN READ
          </p>
          <h1>{value(selected.title)}</h1>
          <p className="detail-lede">{value(selected.excerpt)}</p>
          <div className="detail-copy">{value(content?.text) && <p>{value(content?.text)}</p>}</div>
        </article>
      ) : (
        <section className="detail-page">
          <a className="back-link" href="/">
            <ArrowLeft size={15} /> Home
          </a>
          <p className="eyebrow">WRITING</p>
          <h1>Engineering notes</h1>
          <div className="article-list">
            {items.map((post) => (
              <a key={value(post.id)} href={`/blog/${encodeURIComponent(value(post.slug))}`}>
                <span>{value((post.category as RecordValue | null)?.name, 'Engineering')}</span>
                <h2>{value(post.title)}</h2>
                <p>{value(post.excerpt)}</p>
                <small>
                  {value(post.readingTime)} min read <ArrowUpRight size={14} />
                </small>
              </a>
            ))}
          </div>
          {!items.length && <p className="route-loading">No published articles yet.</p>}
        </section>
      )}
    </PageFrame>
  );
}

function ResumeRoute() {
  const [resume, setResume] = useState<RecordValue | null>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    get<RecordValue | null>('/resume')
      .then((data) => {
        setResume(data);
        if (data)
          trackVisitorEvent({
            eventType: 'RESUME_VIEW',
            pagePath: '/resume',
            metadata: { resumeId: value(data.id) || undefined, source: 'resume_page' },
          });
      })
      .finally(() => setLoaded(true));
  }, []);
  return (
    <PageFrame>
      <section className="detail-page resume-page">
        <a className="back-link" href="/">
          <ArrowLeft size={15} /> Home
        </a>
        <p className="eyebrow">RESUME</p>
        <h1>Experience at a glance.</h1>
        {resume ? (
          <>
            <p className="detail-lede">
              {value(resume.title)}
              {resume.updatedAt
                ? ` · Updated ${new Date(value(resume.updatedAt)).toLocaleDateString()}`
                : ''}
            </p>
            <div className="resume-actions">
              <a
                className="button-link"
                href="/api/v1/public/resume/download"
                onClick={() =>
                  trackVisitorEvent({
                    eventType: 'RESUME_DOWNLOAD',
                    pagePath: '/resume',
                    metadata: { resumeId: value(resume.id) || undefined, source: 'resume_page' },
                  })
                }
              >
                Download PDF <ArrowUpRight size={16} />
              </a>
            </div>
            <Suspense fallback={<p className="resume-pdf-message">Loading PDF viewer…</p>}>
              <ResumePdfViewer file="/api/v1/public/resume/download?inline=1" />
            </Suspense>
          </>
        ) : (
          <p className="route-loading">
            {loaded ? 'A resume is not available yet.' : 'Loading resume…'}
          </p>
        )}
      </section>
    </PageFrame>
  );
}

function PrivacyRoute() {
  return (
    <PageFrame>
      <article className="detail-page">
        <a className="back-link" href="/">
          <ArrowLeft size={15} /> Home
        </a>
        <p className="eyebrow">PRIVACY</p>
        <h1>Privacy & cookies</h1>
        <div className="detail-copy">
          <p>
            This portfolio stores a preference cookie so it can remember whether optional analytics
            are accepted or rejected. Optional analytics start only after consent.
          </p>
          <DetailSection
            title="What analytics record"
            content="With consent, the site records pseudonymous browser and session identifiers, visited page paths, broad device/browser categories, referring source, and selected interactions such as project views and resume downloads. It does not collect names, contact form text, keystrokes, browser fingerprints, or raw IP addresses."
          />
          <DetailSection
            title="Your choices"
            content="Use Cookie preferences in the page footer to accept or reject optional analytics. You can also request deletion of the analytics data tied to this browser's visitor cookie. Contact form messages are stored separately so the site owner can reply."
          />
          <DetailSection
            title="Retention"
            content="Analytics events, sessions, visitors, and contact messages are deleted according to the retention settings configured by the site owner."
          />
        </div>
      </article>
    </PageFrame>
  );
}

function RouteError({ message }: { message: string }) {
  return (
    <div className="route-empty">
      <h1>We couldn’t open that page.</h1>
      <p>{message}</p>
      <a href="/">
        Return home <ArrowUpRight size={15} />
      </a>
    </div>
  );
}
function DetailSection({ title, content }: { title: string; content: string }) {
  return (
    <section className="detail-section">
      <h2>{title}</h2>
      {content.split('\n').map((line, i) => (
        <p key={`${i}-${line}`}>{line}</p>
      ))}
    </section>
  );
}
function ProjectDescription({ content }: { content: string }) {
  // shortcut: named project sections and inline lists only; use a Markdown parser if content expands.
  const sections = content
    .replace(
      /#{1,3}\s*(Overview|Problem statement|Solution|Key features|My contributions|Technology stack|Outcome)\s*/gi,
      '\n@@PROJECT_SECTION@@$1\n',
    )
    .split('\n@@PROJECT_SECTION@@')
    .map((section) => {
      const [firstLine, ...rest] = section.trim().split(/\r?\n/);
      const heading = firstLine?.match(
        /^(Overview|Problem statement|Solution|Key features|My contributions|Technology stack|Outcome)$/i,
      );
      return {
        title: heading?.[1],
        content: (heading ? rest.join('\n') : section).trim(),
      };
    })
    .filter((section) => section.content);

  return (
    <div className="project-description">
      {sections.map(({ title, content: sectionContent }, index) => {
        const isList = /^(Key features|My contributions)$/i.test(title ?? '');
        const isTechStack = /^Technology stack$/i.test(title ?? '');
        const items = isTechStack
          ? sectionContent.split(',')
          : isList
            ? sectionContent.split(/\s+-\s+/)
            : [];

        return (
          <section className="project-description-section" key={`${title ?? 'intro'}-${index}`}>
            {title && <h2>{title}</h2>}
            {items.length > 0 ? (
              <ul className={isTechStack ? 'project-tech-tags' : undefined}>
                {items.map((item, itemIndex) => (
                  <li key={`${itemIndex}-${item}`}>{item.trim().replace(/^-+\s*/, '')}</li>
                ))}
              </ul>
            ) : (
              sectionContent
                .split(/\n+/)
                .filter(Boolean)
                .map((paragraph, paragraphIndex) => (
                  <p key={`${paragraphIndex}-${paragraph}`}>{paragraph.trim()}</p>
                ))
            )}
          </section>
        );
      })}
    </div>
  );
}
function titleCase(key: string) {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replaceAll('_', ' ')
    .replace(/^./, (letter) => letter.toUpperCase());
}
function imageUrl(input: unknown) {
  return value((input as RecordValue | null)?.url);
}
function skillTags(item: RecordValue) {
  const values = list(item.skills)
    .map((link) => value((link.skill as RecordValue | undefined)?.name, value(link.name)))
    .filter(Boolean);
  return values.length ? (
    <ul className="tag-list">
      {values.map((skill) => (
        <li key={skill}>{skill}</li>
      ))}
    </ul>
  ) : null;
}

function ArchitectureView({ diagram }: { diagram: unknown }) {
  if (!diagram || typeof diagram !== 'object') return null;
  const data = diagram as RecordValue;
  const nodes = list(data.nodes);
  return (
    <section className="detail-section architecture-view">
      <h2>{value(data.title, 'Architecture')}</h2>
      <p>{value(data.altText)}</p>
      <ol>
        {nodes.map((node, index) => (
          <li key={value(node.id, String(index))}>
            <strong>{value(node.label)}</strong>
            {value(node.sublabel) && <span>{value(node.sublabel)}</span>}
            <p>{value(node.description)}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
