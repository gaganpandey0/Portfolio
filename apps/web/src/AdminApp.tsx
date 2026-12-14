import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import {
  ArrowUpRight,
  ChevronRight,
  CircleUserRound,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Plus,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Code2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { adminRequest, clearAdminSession } from './lib/admin-api';
import ContentWorkbenchUI from './ContentWorkbenchUI';
import SkillManager from './SkillManager';
import './admin.css';

type AdminUser = { id: string; email: string; displayName: string };
type Profile = {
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
  availabilityStatus: string | null;
  showAvailability: boolean;
  status: string;
  version: number;
};
type Project = {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  projectType: string;
  projectStatus: string;
  role: string;
  description: string;
  githubUrl: string | null;
  liveUrl: string | null;
  isFeatured: boolean;
  displayOrder: number;
  skillIds?: string[];
  skills?: Array<{ id?: string; skillId?: string; skill?: { id?: string; name?: string } }>;
  status: string;
  version: number;
};
type Revision = {
  id: string;
  revisionNumber: number;
  publishedAt: string | null;
  createdAt: string;
};
type AdminPage = 'overview' | 'profile' | 'projects' | 'skills' | 'content' | 'operations';

const blankProject: Omit<Project, 'id' | 'status' | 'version'> = {
  slug: '',
  title: '',
  shortDescription: '',
  projectType: 'PERSONAL',
  projectStatus: 'IN_PROGRESS',
  role: '',
  description: '',
  githubUrl: '',
  liveUrl: '',
  isFeatured: false,
  displayOrder: 0,
  skillIds: [],
};

const blankProfile: Profile = {
  id: '',
  fullName: '',
  headline: '',
  designation: '',
  currentCompany: '',
  shortBio: '',
  longBio: '',
  location: '',
  email: '',
  profileMediaId: null,
  availabilityStatus: '',
  showAvailability: true,
  status: 'DRAFT',
  version: 1,
};

export default function AdminApp() {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [loginError, setLoginError] = useState('');

  useEffect(() => {
    adminRequest<{ user: AdminUser }>('/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setCheckingSession(false));
  }, []);

  async function login(email: string, password: string) {
    setLoginError('');
    try {
      await adminRequest('/auth/csrf');
      const result = await adminRequest<{ user: AdminUser }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setUser(result.user);
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : 'Sign in failed.');
    }
  }

  async function logout() {
    try {
      await adminRequest('/auth/logout', { method: 'POST' });
    } finally {
      clearAdminSession();
      setUser(null);
    }
  }

  if (checkingSession) return <div className="admin-loading">Checking your session…</div>;
  if (!user) return <AdminLogin onLogin={login} error={loginError} />;
  return <AdminWorkspace user={user} onLogout={logout} />;
}

function AdminLogin({
  onLogin,
  error,
}: {
  onLogin: (email: string, password: string) => void;
  error: string;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    await onLogin(email, password);
    setBusy(false);
  }
  return (
    <main className="login-screen">
      <a className="studio-mark" href="/">
        GP<span>.</span>
        <small>STUDIO</small>
      </a>
      <form className="login-card" onSubmit={submit}>
        <div className="admin-icon">
          <ShieldCheck size={20} />
        </div>
        <p className="admin-kicker">PRIVATE WORKSPACE</p>
        <h1>Welcome back.</h1>
        <p className="login-intro">Sign in to manage your portfolio.</p>
        <label>
          Email address
          <input
            autoComplete="username"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>
        <label>
          Password
          <input
            autoComplete="current-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
        {error && (
          <p className="admin-error" role="alert">
            {error}
          </p>
        )}
        <button className="admin-primary full-width" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'} <ArrowUpRight size={16} />
        </button>
      </form>
      <a className="return-link" href="/">
        ← Return to portfolio
      </a>
    </main>
  );
}

function AdminWorkspace({ user, onLogout }: { user: AdminUser; onLogout: () => void }) {
  const [page, setPage] = useState<AdminPage>(() =>
    window.location.pathname === '/admin/skills' ? 'skills' : 'overview',
  );
  const [profile, setProfile] = useState<Profile | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loadError, setLoadError] = useState('');

  async function loadOverview() {
    setLoadError('');
    try {
      const [profileResult, projectResult] = await Promise.all([
        adminRequest<Profile | null>('/admin/profile'),
        adminRequest<Project[]>('/admin/projects'),
      ]);
      setProfile(profileResult);
      setProjects(projectResult);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Could not load dashboard data.');
    }
  }

  useEffect(() => {
    void loadOverview();
  }, []);

  useEffect(() => {
    const syncPage = () =>
      setPage(window.location.pathname === '/admin/skills' ? 'skills' : 'overview');
    window.addEventListener('popstate', syncPage);
    return () => window.removeEventListener('popstate', syncPage);
  }, []);

  function navigate(nextPage: AdminPage) {
    window.history.pushState(null, '', nextPage === 'skills' ? '/admin/skills' : '/admin');
    setPage(nextPage);
  }

  return (
    <div className="studio-layout">
      <aside className="studio-sidebar">
        <a className="studio-mark" href="/">
          GP<span>.</span>
          <small>STUDIO</small>
        </a>
        <p className="sidebar-label">WORKSPACE</p>
        <nav aria-label="Studio navigation">
          <SidebarItem
            active={page === 'overview'}
            icon={<LayoutDashboard size={17} />}
            onClick={() => navigate('overview')}
          >
            Overview
          </SidebarItem>
          <SidebarItem
            active={page === 'profile'}
            icon={<CircleUserRound size={17} />}
            onClick={() => navigate('profile')}
          >
            Profile
          </SidebarItem>
          <SidebarItem
            active={page === 'projects'}
            icon={<FolderKanban size={17} />}
            onClick={() => navigate('projects')}
          >
            Projects
          </SidebarItem>
          <SidebarItem
            active={page === 'skills'}
            icon={<Code2 size={17} />}
            onClick={() => navigate('skills')}
          >
            Skills
          </SidebarItem>
          <SidebarItem
            active={page === 'content'}
            icon={<FileText size={17} />}
            onClick={() => navigate('content')}
          >
            Content
          </SidebarItem>
          <SidebarItem
            active={page === 'operations'}
            icon={<LayoutDashboard size={17} />}
            onClick={() => navigate('operations')}
          >
            Inbox & tools
          </SidebarItem>
        </nav>
        <div className="sidebar-bottom">
          <div className="signed-in">
            <span className="avatar">{user.displayName.slice(0, 1).toUpperCase()}</span>
            <span>
              <strong>{user.displayName}</strong>
              <small>{user.email}</small>
            </span>
          </div>
          <button className="logout-button" onClick={onLogout}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>
      <main className="studio-main">
        <header className="studio-topbar">
          <div>
            <span>GP STUDIO</span>
            <ChevronRight size={13} />
            <strong>
              {page === 'overview'
                ? 'Overview'
                : page === 'profile'
                  ? 'Profile'
                  : page === 'projects'
                    ? 'Projects'
                    : page === 'skills'
                      ? 'Skills'
                      : page === 'content'
                        ? 'Content'
                        : 'Inbox & tools'}
            </strong>
          </div>
          <a href="/" target="_blank" rel="noreferrer">
            View portfolio <ArrowUpRight size={14} />
          </a>
        </header>
        {loadError && (
          <p className="admin-banner" role="alert">
            {loadError}
          </p>
        )}
        {page === 'overview' && (
          <Overview
            profile={profile}
            projects={projects}
            onNavigate={setPage}
            onRefresh={loadOverview}
          />
        )}
        {page === 'profile' && <ProfileEditor onSaved={loadOverview} />}
        {page === 'projects' && <ProjectsEditor projects={projects} onRefresh={loadOverview} />}
        {page === 'skills' && <SkillManager />}
        {page === 'content' && <ContentWorkbench />}
        {page === 'operations' && <OperationsWorkbench />}
      </main>
    </div>
  );
}

const contentResources = [
  ['experience', 'Experience'],
  ['case-studies', 'Case studies'],
  ['skills', 'Skills'],
  ['skill-categories', 'Skill categories'],
  ['education', 'Education'],
  ['certifications', 'Certifications'],
  ['achievements', 'Achievements'],
  ['interests', 'Interests'],
  ['learning', 'Learning'],
  ['blog', 'Blog posts'],
  ['sections', 'Homepage sections'],
  ['settings', 'Site settings'],
  ['audit-logs', 'Audit log'],
] as const;

function ContentWorkbench() {
  const [advanced, setAdvanced] = useState(false);
  return (
    <div className="content-mode-wrap">
      <div className="content-mode-switch">
        <span>{advanced ? 'Advanced JSON editor' : 'Simple content editor'}</span>
        <button className="admin-quiet" onClick={() => setAdvanced((value) => !value)}>
          {advanced ? 'Use simple editor' : 'Open advanced JSON editor'}
        </button>
      </div>
      {advanced ? <AdvancedContentWorkbench /> : <ContentWorkbenchUI />}
    </div>
  );
}

function AdvancedContentWorkbench() {
  const [resource, setResource] = useState<string>(contentResources[0][0]);
  const [items, setItems] = useState<unknown[]>([]);
  const [selected, setSelected] = useState<Record<string, unknown> | null>(null);
  const [json, setJson] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setError('');
    setMessage('');
    try {
      const data = await adminRequest<unknown>(`/admin/${resource}`);
      setItems(Array.isArray(data) ? data : data && typeof data === 'object' ? [data] : []);
      setSelected(null);
      setJson('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load content.');
    }
  }, [resource]);
  useEffect(() => {
    void load();
  }, [load]);
  function choose(item: unknown) {
    if (!item || typeof item !== 'object') return;
    const value = item as Record<string, unknown>;
    setSelected(value);
    setJson(JSON.stringify(value, null, 2));
    setMessage('');
    setError('');
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const body = JSON.parse(json) as Record<string, unknown>;
      if (!body || Array.isArray(body) || typeof body !== 'object')
        throw new Error('Content must be a JSON object.');
      const id = typeof body.id === 'string' ? body.id : '';
      if (resource === 'audit-logs') throw new Error('Audit logs are read-only.');
      if (resource === 'settings') {
        const key = typeof body.key === 'string' ? body.key : '';
        if (!key) throw new Error('A setting key is required.');
        await adminRequest(`/admin/settings/${encodeURIComponent(key)}`, {
          method: 'PUT',
          body: JSON.stringify({ valueJson: body.valueJson }),
        });
      } else {
        if (resource === 'sections' && !id)
          throw new Error('Homepage sections cannot be created here.');
        await adminRequest(`/admin/${resource}${id ? `/${encodeURIComponent(id)}` : ''}`, {
          method: id ? 'PATCH' : 'POST',
          body: JSON.stringify(body),
        });
      }
      setMessage('Saved. Publishing status is managed separately.');
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save content.');
    } finally {
      setBusy(false);
    }
  }
  async function publish(action: 'publish' | 'unpublish') {
    const id = selected?.id;
    if (typeof id !== 'string') return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await adminRequest(`/admin/${resource}/${encodeURIComponent(id)}/${action}`, {
        method: 'POST',
      });
      setMessage(action === 'publish' ? 'Published.' : 'Unpublished.');
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update publishing status.');
    } finally {
      setBusy(false);
    }
  }
  const selectedId = selected && typeof selected.id === 'string' ? selected.id : '';
  const isPublication = [
    'experience',
    'case-studies',
    'education',
    'certifications',
    'achievements',
    'blog',
  ].includes(resource);
  return (
    <section className="studio-content">
      <div className="studio-page-title">
        <div>
          <p className="admin-kicker">CONTENT</p>
          <h1>Content workbench</h1>
          <p>Validated API backed editor for portfolio sections and site settings.</p>
        </div>
        <button className="quiet-button" onClick={() => void load()}>
          Refresh
        </button>
      </div>
      <label className="resource-picker">
        Content type
        <select value={resource} onChange={(event) => setResource(event.target.value)}>
          {contentResources.map(([path, label]) => (
            <option key={path} value={path}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <div className="workbench-layout">
        <aside className="resource-list">
          <button
            type="button"
            onClick={() => {
              setSelected(null);
              setJson('{}');
              setMessage('');
              setError('');
            }}
          >
            ＋ New item
          </button>
          {items.map((item, index) => {
            const row = item as Record<string, unknown>;
            const label = String(
              row.title ?? row.name ?? row.sectionKey ?? row.key ?? row.id ?? `Item ${index + 1}`,
            );
            return (
              <button
                type="button"
                key={String(row.id ?? index)}
                className={selectedId === row.id ? 'selected' : ''}
                onClick={() => choose(item)}
              >
                <strong>{label}</strong>
                <small>{String(row.status ?? row.action ?? '')}</small>
              </button>
            );
          })}
        </aside>
        <form className="editor-card json-editor" onSubmit={save}>
          <div className="editor-card-heading">
            <div>
              <h2>{selected ? 'Edit item' : 'New item'}</h2>
              <p>JSON is checked by the API schema before it is saved.</p>
            </div>
          </div>
          <label>
            Item JSON
            <textarea
              rows={22}
              spellCheck={false}
              value={json}
              onChange={(event) => setJson(event.target.value)}
            />
          </label>
          {error && (
            <p className="admin-error" role="alert">
              {error}
            </p>
          )}
          {message && (
            <p className="admin-success" role="status">
              {message}
            </p>
          )}
          <div className="editor-actions">
            <button className="admin-primary" disabled={busy}>
              {busy ? 'Saving…' : 'Save'}
            </button>
            {isPublication && selectedId && (
              <>
                <button
                  type="button"
                  className="admin-secondary"
                  disabled={busy}
                  onClick={() => void publish('publish')}
                >
                  Publish
                </button>
                <button
                  type="button"
                  className="admin-quiet"
                  disabled={busy}
                  onClick={() => void publish('unpublish')}
                >
                  Unpublish
                </button>
              </>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}

function OperationsWorkbench() {
  const [tool, setTool] = useState<'media' | 'resume' | 'messages' | 'analytics'>('messages');
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [selected, setSelected] = useState<Record<string, unknown> | null>(null);
  const [overview, setOverview] = useState<Record<string, unknown> | null>(null);
  const [traffic, setTraffic] = useState<Record<string, unknown> | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [resumeTitle, setResumeTitle] = useState('Resume');
  const [resumeFileName, setResumeFileName] = useState('gagan-pandey-resume.pdf');
  const [resumeMediaId, setResumeMediaId] = useState('');
  const [altText, setAltText] = useState('');
  const load = useCallback(async () => {
    setError('');
    setNotice('');
    setSelected(null);
    try {
      if (tool === 'analytics') {
        const [summary, breakdown] = await Promise.all([
          adminRequest<Record<string, unknown>>('/admin/analytics/overview'),
          adminRequest<Record<string, unknown>>('/admin/analytics/traffic'),
        ]);
        setOverview(summary);
        setTraffic(breakdown);
        setItems([]);
        return;
      }
      const path =
        tool === 'media' ? '/admin/media' : tool === 'resume' ? '/admin/resume' : '/admin/messages';
      const result = await adminRequest<unknown>(path);
      setItems(Array.isArray(result) ? (result as Record<string, unknown>[]) : []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load records.');
    }
  }, [tool]);
  useEffect(() => {
    void load();
  }, [load]);
  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const file = new FormData(form).get('file');
    if (!(file instanceof File)) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const data = new FormData();
      data.set('file', file);
      data.set('altText', altText);
      await adminRequest('/admin/media/upload', { method: 'POST', body: data });
      form.reset();
      setAltText('');
      setNotice('Media uploaded.');
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  }
  async function createResume(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const file = new FormData(form).get('resumeFile');
    if (!resumeMediaId && (!(file instanceof File) || file.size === 0)) {
      setError('Choose a PDF file to upload.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      let mediaId = resumeMediaId;
      if (!mediaId) {
        const data = new FormData();
        data.set('file', file as File);
        data.set('folder', 'resumes');
        const media = await adminRequest<Record<string, unknown>>('/admin/media/upload', {
          method: 'POST',
          body: data,
        });
        mediaId = String(media.id ?? '');
        if (!mediaId) throw new Error('The PDF upload did not return a media ID.');
        setResumeMediaId(mediaId);
      }
      await adminRequest('/admin/resume', {
        method: 'POST',
        body: JSON.stringify({
          mediaId,
          title: resumeTitle,
          downloadFilename: resumeFileName,
          activate: true,
        }),
      });
      form.reset();
      setResumeMediaId('');
      setResumeTitle('Resume');
      setResumeFileName('gagan-pandey-resume.pdf');
      await load();
      setNotice('Resume uploaded and published.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Resume could not be created.');
    } finally {
      setBusy(false);
    }
  }
  async function updateMessage(status: string) {
    if (typeof selected?.id !== 'string') return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await adminRequest(`/admin/messages/${encodeURIComponent(selected.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, ...(status === 'READ' ? { isRead: true } : {}) }),
      });
      setNotice(`Message marked ${status.toLowerCase()}.`);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Message could not be updated.');
    } finally {
      setBusy(false);
    }
  }
  async function activateResume(id: string) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await adminRequest(`/admin/resume/${encodeURIComponent(id)}/activate`, { method: 'POST' });
      setNotice('Active resume updated.');
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Resume could not be activated.');
    } finally {
      setBusy(false);
    }
  }
  const label = (item: Record<string, unknown>, index: number) =>
    String(
      item.subject ?? item.originalFilename ?? item.title ?? item.name ?? `${tool} ${index + 1}`,
    );
  return (
    <section className="studio-content">
      <div className="studio-page-title">
        <div>
          <p className="admin-kicker">OPERATIONS</p>
          <h1>Inbox & tools</h1>
          <p>Manage contact messages, media files, resume versions, and visitor analytics.</p>
        </div>
        <button className="quiet-button" onClick={() => void load()}>
          Refresh
        </button>
      </div>
      <label className="resource-picker">
        Workspace
        <select value={tool} onChange={(event) => setTool(event.target.value as typeof tool)}>
          <option value="messages">Contact inbox</option>
          <option value="media">Media library</option>
          <option value="resume">Resume versions</option>
          <option value="analytics">Analytics overview</option>
        </select>
      </label>
      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="admin-success" role="status">
          {notice}
        </p>
      )}
      <div className={`workbench-layout${tool === 'analytics' ? ' analytics-workbench' : ''}`}>
        {tool !== 'analytics' && (
          <aside className="resource-list">
            {items.map((item, index) => (
              <button
                type="button"
                key={String(item.id ?? index)}
                className={selected?.id === item.id ? 'selected' : ''}
                onClick={() => setSelected(item)}
              >
                <strong>{label(item, index)}</strong>
                <small>{String(item.status ?? (item.isActive ? 'ACTIVE' : ''))}</small>
              </button>
            ))}
            {!items.length && <p className="admin-muted">No records yet.</p>}
          </aside>
        )}
        <div
          className={`editor-card json-editor${tool === 'analytics' ? ' analytics-editor' : ''}`}
        >
          <div className="editor-card-heading">
            <div>
              <h2>
                {selected
                  ? label(selected, 0)
                  : tool === 'messages'
                    ? 'Contact inbox'
                    : tool === 'media'
                      ? 'Upload media'
                      : tool === 'resume'
                        ? 'Resume library'
                        : 'Analytics overview'}
              </h2>
              <p>
                {selected
                  ? 'Record details and available actions.'
                  : 'Choose a record or use the form below.'}
              </p>
            </div>
          </div>
          {selected && <pre className="record-preview">{JSON.stringify(selected, null, 2)}</pre>}
          {tool === 'media' && (
            <form onSubmit={(event) => void upload(event)} className="admin-form-grid">
              <label className="wide">
                File
                <input
                  type="file"
                  name="file"
                  accept="image/jpeg,image/png,image/webp,image/avif,application/pdf"
                  required
                />
              </label>
              <label className="wide">
                Alt text (for images)
                <input
                  value={altText}
                  onChange={(event) => setAltText(event.target.value)}
                  maxLength={300}
                />
              </label>
              <button className="admin-primary" disabled={busy}>
                {busy ? 'Uploading…' : 'Upload file'}
              </button>
            </form>
          )}
          {tool === 'resume' && (
            <form onSubmit={(event) => void createResume(event)} className="admin-form-grid">
              <label className="wide">
                Resume PDF
                <input
                  type="file"
                  name="resumeFile"
                  accept="application/pdf,.pdf"
                  required={!resumeMediaId}
                  onChange={() => setResumeMediaId('')}
                />
              </label>
              <label>
                Version title
                <input
                  required
                  value={resumeTitle}
                  onChange={(event) => setResumeTitle(event.target.value)}
                />
              </label>
              <label>
                Download filename
                <input
                  required
                  value={resumeFileName}
                  onChange={(event) => setResumeFileName(event.target.value)}
                />
              </label>
              <p className="wide admin-muted">
                Choose a PDF to upload and publish it as the active resume version.
              </p>
              <button className="admin-primary" disabled={busy}>
                {busy ? 'Uploading and publishing…' : 'Upload and publish PDF'}
              </button>
            </form>
          )}
          {tool === 'messages' && selected && (
            <div className="editor-actions">
              <a
                className="admin-secondary"
                href={`mailto:${String(selected.email ?? '')}?subject=${encodeURIComponent(String(selected.subject ?? ''))}`}
              >
                Reply by email
              </a>
              <button
                className="admin-secondary"
                disabled={busy}
                onClick={() => void updateMessage('READ')}
              >
                Mark read
              </button>
              <button
                className="admin-quiet"
                disabled={busy}
                onClick={() => void updateMessage('ARCHIVED')}
              >
                Archive
              </button>
            </div>
          )}
          {tool === 'resume' &&
            selected &&
            typeof selected.id === 'string' &&
            !selected.isActive && (
              <div className="editor-actions">
                <button
                  className="admin-primary"
                  disabled={busy}
                  onClick={() => void activateResume(selected.id as string)}
                >
                  Make active
                </button>
              </div>
            )}
          {tool === 'analytics' && <AnalyticsGraphs overview={overview} traffic={traffic} />}
        </div>
      </div>
    </section>
  );
}

function AnalyticsGraphs({
  overview,
  traffic,
}: {
  overview: Record<string, unknown> | null;
  traffic: Record<string, unknown> | null;
}) {
  const activity = Array.isArray(overview?.activitySeries)
    ? (overview.activitySeries as Array<{ date: string; sessions: number; pageViews: number }>)
    : [];
  const sources = Array.isArray(traffic?.sources)
    ? (traffic.sources as Array<{ name: string; count: number }>)
    : [];
  const devices = Array.isArray(traffic?.devices)
    ? (traffic.devices as Array<{ name: string; count: number }>)
    : [];
  const metrics: Array<[string, string]> = [
    ['Visitors', String(overview?.uniqueVisitors ?? 0)],
    ['Sessions', String(overview?.totalSessions ?? 0)],
    ['Page views', String(overview?.pageViews ?? 0)],
    ['Avg. engagement', `${overview?.avgEngagementSeconds ?? 0}s`],
  ];
  return (
    <div className="analytics-dashboard">
      <div className="analytics-metrics">
        {metrics.map(([label, value]) => (
          <article className="analytics-metric" key={String(label)}>
            <span>{label}</span>
            <strong>{value}</strong>
          </article>
        ))}
      </div>
      <div className="analytics-charts">
        <section className="analytics-chart analytics-chart-wide">
          <h3>Sessions and page views</h3>
          {activity.length ? (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={activity} margin={{ top: 12, right: 12, bottom: 4, left: -18 }}>
                <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tick={{ fill: 'var(--muted)', fontSize: 10 }}
                  tickFormatter={(date: string) => date.slice(5)}
                />
                <YAxis allowDecimals={false} tick={{ fill: 'var(--muted)', fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    background: 'var(--surface)',
                    borderColor: 'var(--line)',
                    color: 'var(--text)',
                    fontSize: 11,
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="sessions"
                  stroke="var(--green)"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="pageViews"
                  stroke="#8a9d87"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="chart-empty">No consented activity in this period yet.</p>
          )}
        </section>
        <section className="analytics-chart">
          <h3>Traffic sources</h3>
          {sources.length ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={sources} margin={{ top: 12, right: 8, bottom: 4, left: -20 }}>
                <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fill: 'var(--muted)', fontSize: 9 }} />
                <YAxis allowDecimals={false} tick={{ fill: 'var(--muted)', fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    background: 'var(--surface)',
                    borderColor: 'var(--line)',
                    color: 'var(--text)',
                    fontSize: 11,
                  }}
                />
                <Bar dataKey="count" fill="var(--green)" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="chart-empty">No source data in this period yet.</p>
          )}
        </section>
        <section className="analytics-chart">
          <h3>Devices</h3>
          {devices.length ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={devices}
                  dataKey="count"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={88}
                  paddingAngle={3}
                >
                  {devices.map((device, index) => (
                    <Cell
                      key={device.name}
                      fill={['var(--green)', '#8a9d87', '#c8a96b', '#a5a9a1'][index % 4]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: 'var(--surface)',
                    borderColor: 'var(--line)',
                    color: 'var(--text)',
                    fontSize: 11,
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="chart-empty">No device data in this period yet.</p>
          )}
        </section>
      </div>
      <a className="button-link analytics-export" href="/api/v1/admin/analytics/export">
        Export CSV <ArrowUpRight size={15} />
      </a>
    </div>
  );
}

function SidebarItem({
  active,
  icon,
  onClick,
  children,
}: {
  active: boolean;
  icon: ReactNode;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button className={`sidebar-item${active ? ' active' : ''}`} onClick={onClick}>
      {icon}
      {children}
    </button>
  );
}

function Overview({
  profile,
  projects,
  onNavigate,
  onRefresh,
}: {
  profile: Profile | null;
  projects: Project[];
  onNavigate: (page: AdminPage) => void;
  onRefresh: () => Promise<void>;
}) {
  const published = projects.filter((project) => project.status === 'PUBLISHED').length;
  return (
    <section className="studio-content">
      <div className="studio-page-title">
        <div>
          <p className="admin-kicker">YOUR PORTFOLIO</p>
          <h1>Good work starts here.</h1>
          <p>Manage your public profile and selected work.</p>
        </div>
        <button className="quiet-button" onClick={() => void onRefresh()}>
          Refresh
        </button>
      </div>
      <div className="stats-grid">
        <StatCard
          label="Profile"
          value={profile?.status ?? 'Not set'}
          detail={profile?.fullName ?? 'Add your introduction'}
        />
        <StatCard
          label="Projects"
          value={String(projects.length)}
          detail={`${published} published`}
        />
        <StatCard
          label="Drafts"
          value={String(projects.filter((project) => project.status === 'DRAFT').length)}
          detail="Only visible in Studio"
        />
      </div>
      <div className="quick-actions">
        <h2>Continue editing</h2>
        <button onClick={() => onNavigate('profile')}>
          <span className="quick-icon">
            <CircleUserRound size={18} />
          </span>
          <span>
            <strong>Profile</strong>
            <small>Update your introduction and availability</small>
          </span>
          <ChevronRight size={17} />
        </button>
        <button onClick={() => onNavigate('projects')}>
          <span className="quick-icon">
            <FolderKanban size={18} />
          </span>
          <span>
            <strong>Projects</strong>
            <small>Create, edit, and publish selected work</small>
          </span>
          <ChevronRight size={17} />
        </button>
      </div>
    </section>
  );
}

function StatCard({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <article className="stat-card">
      <p>{label}</p>
      <strong>{value}</strong>
      <span>{detail}</span>
    </article>
  );
}

const profileFields: Array<[keyof Profile, string, boolean?]> = [
  ['fullName', 'Full name'],
  ['designation', 'Role / designation'],
  ['headline', 'Headline'],
  ['currentCompany', 'Current company'],
  ['email', 'Public email'],
  ['location', 'Location'],
  ['availabilityStatus', 'Availability'],
  ['shortBio', 'Short introduction', true],
  ['longBio', 'About', true],
];

function ProfileEditor({ onSaved }: { onSaved: () => Promise<void> }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const result = await adminRequest<Profile | null>('/admin/profile');
      setProfile(result);
      if (result?.id)
        setRevisions(await adminRequest<Revision[]>(`/admin/profile/${result.id}/revisions`));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load profile.');
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!profile) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const data = Object.fromEntries(profileFields.map(([key]) => [key, profile[key] ?? '']));
      const result = await adminRequest<Profile>('/admin/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          ...data,
          profileMediaId: profile.profileMediaId,
          showAvailability: profile.showAvailability,
        }),
      });
      setProfile(result);
      setMessage('Changes saved as a draft.');
      await onSaved();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save profile.');
    } finally {
      setBusy(false);
    }
  }

  async function action(actionName: 'publish' | 'unpublish') {
    if (!profile) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await adminRequest(`/admin/profile/${profile.id}/${actionName}`, { method: 'POST' });
      setMessage(actionName === 'publish' ? 'Profile published.' : 'Profile moved to draft.');
      await load();
      await onSaved();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update publishing status.');
    } finally {
      setBusy(false);
    }
  }

  async function restore(revisionId: string) {
    if (!profile || !window.confirm('Restore this revision and publish it?')) return;
    setBusy(true);
    setError('');
    try {
      await adminRequest(`/admin/profile/${profile.id}/revisions/${revisionId}/restore`, {
        method: 'POST',
      });
      setMessage('Revision restored and published.');
      await load();
      await onSaved();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not restore revision.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="studio-content">
      <div className="studio-page-title">
        <div>
          <p className="admin-kicker">CONTENT</p>
          <h1>Profile</h1>
          <p>Edit your public introduction. Changes stay in draft until published.</p>
        </div>
        <StatusBadge status={profile?.status ?? 'NOT SET'} />
      </div>
      {loading ? (
        <p className="admin-muted">Loading profile…</p>
      ) : !profile ? (
        <div className="editor-empty">
          <CircleUserRound size={25} />
          <h2>No profile yet</h2>
          <p>Create a draft to begin building the public introduction.</p>
          <button className="admin-primary" onClick={() => setProfile(blankProfile)}>
            Create profile draft
          </button>
        </div>
      ) : (
        <div className="editor-layout">
          <form className="editor-card" onSubmit={save}>
            <div className="editor-card-heading">
              <div>
                <h2>Introduction</h2>
                <p>These details appear on your portfolio homepage.</p>
              </div>
              <span>v{profile.version}</span>
            </div>
            <div className="admin-form-grid">
              {profileFields.map(([key, label, multiline]) => (
                <label className={multiline ? 'wide' : ''} key={key}>
                  {label}
                  {multiline ? (
                    <textarea
                      rows={key === 'longBio' ? 6 : 3}
                      value={String(profile[key] ?? '')}
                      onChange={(event) => setProfile({ ...profile, [key]: event.target.value })}
                      required
                    />
                  ) : (
                    <input
                      value={String(profile[key] ?? '')}
                      onChange={(event) => setProfile({ ...profile, [key]: event.target.value })}
                      required={!['currentCompany', 'availabilityStatus'].includes(key)}
                    />
                  )}
                </label>
              ))}
              <label className="wide check-field">
                <input
                  type="checkbox"
                  checked={profile.showAvailability}
                  onChange={(event) =>
                    setProfile({ ...profile, showAvailability: event.target.checked })
                  }
                />{' '}
                Show availability on the public portfolio
              </label>
            </div>
            {error && (
              <p className="admin-error" role="alert">
                {error}
              </p>
            )}
            {message && (
              <p className="admin-success" role="status">
                {message}
              </p>
            )}
            <div className="editor-actions">
              <button className="admin-primary" disabled={busy}>
                <Save size={15} /> {busy ? 'Saving…' : 'Save draft'}
              </button>
              <button
                type="button"
                className="admin-secondary"
                disabled={busy || !profile.id || profile.status === 'PUBLISHED'}
                onClick={() => void action('publish')}
              >
                <Send size={15} /> Publish
              </button>
              {profile.status === 'PUBLISHED' && (
                <button
                  type="button"
                  className="admin-quiet"
                  disabled={busy}
                  onClick={() => void action('unpublish')}
                >
                  Unpublish
                </button>
              )}
            </div>
          </form>
          <RevisionPanel revisions={revisions} busy={busy} onRestore={restore} />
        </div>
      )}
    </section>
  );
}

function ProjectsEditor({
  projects,
  onRefresh,
}: {
  projects: Project[];
  onRefresh: () => Promise<void>;
}) {
  const [selectedId, setSelectedId] = useState('');
  const [project, setProject] = useState<Project | null>(null);
  const [availableSkills, setAvailableSkills] = useState<Array<{ id: string; name: string }>>([]);
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<unknown>(null);

  useEffect(() => {
    adminRequest<Array<{ id: string; name: string }>>('/admin/skills')
      .then((list) => setAvailableSkills(Array.isArray(list) ? list : []))
      .catch(() => undefined);
  }, []);

  async function selectProject(id: string) {
    setSelectedId(id);
    setError('');
    setMessage('');
    setLoading(true);
    try {
      if (!id) {
        setProject({ ...blankProject, id: '', status: 'DRAFT', version: 0 });
        setRevisions([]);
        return;
      }
      const result = await adminRequest<Project>(`/admin/projects/${id}`);
      const skillIds = (result.skills ?? [])
        .map((s) => s.skillId ?? s.skill?.id ?? s.id ?? '')
        .filter(Boolean);
      setProject({ ...result, skillIds });
      setRevisions(await adminRequest<Revision[]>(`/admin/projects/${id}/revisions`));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load project.');
    } finally {
      setLoading(false);
    }
  }

  function patchProject<K extends keyof Project>(key: K, value: Project[K]) {
    setProject((current) => (current ? { ...current, [key]: value } : current));
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!project) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const payload = {
        slug: project.slug,
        title: project.title,
        shortDescription: project.shortDescription,
        projectType: project.projectType,
        projectStatus: project.projectStatus,
        role: project.role,
        description: project.description,
        githubUrl: project.githubUrl || null,
        liveUrl: project.liveUrl || null,
        isFeatured: project.isFeatured,
        displayOrder: project.displayOrder,
        skillIds: project.skillIds ?? [],
        ...(project.id ? { expectedVersion: project.version } : {}),
      };
      const result = await adminRequest<Project>(
        project.id ? `/admin/projects/${project.id}` : '/admin/projects',
        {
          method: project.id ? 'PATCH' : 'POST',
          body: JSON.stringify(payload),
        },
      );
      const skillIds = (result.skills ?? [])
        .map((s) => s.skillId ?? s.skill?.id ?? s.id ?? '')
        .filter(Boolean);
      setProject({ ...result, skillIds });
      setSelectedId(result.id);
      setMessage('Project saved as a draft.');
      await onRefresh();
      setRevisions(await adminRequest<Revision[]>(`/admin/projects/${result.id}/revisions`));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save project.');
    } finally {
      setBusy(false);
    }
  }

  async function publish() {
    if (!project?.id) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await adminRequest(`/admin/projects/${project.id}/publish`, { method: 'POST' });
      setMessage('Project published.');
      await onRefresh();
      await selectProject(project.id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not publish project.');
    } finally {
      setBusy(false);
    }
  }

  async function unpublish() {
    if (!project?.id || !window.confirm('Move this project back to draft?')) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await adminRequest(`/admin/projects/${project.id}/unpublish`, { method: 'POST' });
      setMessage('Project moved to draft.');
      await onRefresh();
      await selectProject(project.id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not unpublish project.');
    } finally {
      setBusy(false);
    }
  }

  async function restore(revisionId: string) {
    if (!project?.id || !window.confirm('Restore this revision and publish it?')) return;
    setBusy(true);
    setError('');
    try {
      await adminRequest(`/admin/projects/${project.id}/revisions/${revisionId}/restore`, {
        method: 'POST',
      });
      setMessage('Revision restored and published.');
      await onRefresh();
      await selectProject(project.id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not restore revision.');
    } finally {
      setBusy(false);
    }
  }

  async function showPreview() {
    if (!project?.id) return;
    try {
      setPreview(await adminRequest(`/admin/projects/${project.id}/preview`));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load preview.');
    }
  }

  return (
    <section className="studio-content">
      <div className="studio-page-title">
        <div>
          <p className="admin-kicker">CONTENT</p>
          <h1>Projects</h1>
          <p>Keep your selected work current and ready to share.</p>
        </div>
        <button className="admin-primary" onClick={() => void selectProject('')}>
          <Plus size={16} /> New project
        </button>
      </div>
      <div className="projects-workspace">
        <aside className="project-list-card">
          <div className="list-card-heading">
            <h2>All projects</h2>
            <span>{projects.length}</span>
          </div>
          {projects.length ? (
            projects.map((item) => (
              <button
                className={`project-list-item${selectedId === item.id ? ' selected' : ''}`}
                key={item.id}
                onClick={() => void selectProject(item.id)}
              >
                <span>
                  <strong>{item.title}</strong>
                  <small>{item.slug}</small>
                </span>
                <StatusBadge status={item.status} />
              </button>
            ))
          ) : (
            <p className="admin-muted list-empty">No projects yet. Start with a new draft.</p>
          )}
        </aside>
        <div className="project-editor-area">
          {!project && !loading && (
            <div className="editor-empty">
              <FolderKanban size={25} />
              <h2>Select a project</h2>
              <p>Choose a project to edit or create a new draft.</p>
            </div>
          )}
          {loading && <p className="admin-muted">Loading project…</p>}
          {project && !loading && (
            <div className="editor-layout project-editor-layout">
              <form className="editor-card" onSubmit={save}>
                <div className="editor-card-heading">
                  <div>
                    <h2>{project.id ? 'Project details' : 'New project'}</h2>
                    <p>Save a draft, then publish when it is ready.</p>
                  </div>
                  {project.id && <StatusBadge status={project.status} />}
                </div>
                <div className="admin-form-grid">
                  <label>
                    Title
                    <input
                      required
                      minLength={2}
                      value={project.title}
                      onChange={(event) => patchProject('title', event.target.value)}
                    />
                  </label>
                  <label>
                    Slug
                    <input
                      required
                      pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                      value={project.slug}
                      onChange={(event) => patchProject('slug', event.target.value)}
                    />
                  </label>
                  <label>
                    Project type
                    <select
                      value={project.projectType}
                      onChange={(event) => patchProject('projectType', event.target.value)}
                    >
                      <option value="PERSONAL">Personal</option>
                      <option value="FREELANCE">Freelance</option>
                      <option value="TEAM">Team</option>
                      <option value="OPEN_SOURCE">Open source</option>
                    </select>
                  </label>
                  <label>
                    Lifecycle
                    <select
                      value={project.projectStatus}
                      onChange={(event) => patchProject('projectStatus', event.target.value)}
                    >
                      <option value="IN_PROGRESS">In progress</option>
                      <option value="COMPLETED">Completed</option>
                      <option value="MAINTAINED">Maintained</option>
                      <option value="ARCHIVED">Archived</option>
                    </select>
                  </label>
                  <label className="wide">
                    Short description
                    <textarea
                      rows={2}
                      required
                      minLength={10}
                      maxLength={320}
                      value={project.shortDescription}
                      onChange={(event) => patchProject('shortDescription', event.target.value)}
                    />
                  </label>
                  <label>
                    Role
                    <input
                      required
                      value={project.role}
                      onChange={(event) => patchProject('role', event.target.value)}
                    />
                  </label>
                  <label>
                    Display order
                    <input
                      type="number"
                      min={0}
                      value={project.displayOrder}
                      onChange={(event) => patchProject('displayOrder', Number(event.target.value))}
                    />
                  </label>
                  <label className="wide">
                    Project details
                    <textarea
                      rows={5}
                      required
                      minLength={10}
                      value={project.description}
                      onChange={(event) => patchProject('description', event.target.value)}
                    />
                  </label>
                  <label>
                    GitHub URL
                    <input
                      type="url"
                      value={project.githubUrl ?? ''}
                      onChange={(event) => patchProject('githubUrl', event.target.value)}
                    />
                  </label>
                  <label>
                    Live URL
                    <input
                      type="url"
                      value={project.liveUrl ?? ''}
                      onChange={(event) => patchProject('liveUrl', event.target.value)}
                    />
                  </label>
                  <label className="wide check-field">
                    <input
                      type="checkbox"
                      checked={project.isFeatured}
                      onChange={(event) => patchProject('isFeatured', event.target.checked)}
                    />{' '}
                    Feature this project
                  </label>
                  {availableSkills.length > 0 && (
                    <fieldset className="wide multi-field">
                      <legend>Skills used</legend>
                      <div className="multi-grid">
                        {availableSkills.map((skill) => {
                          const selectedIds = project.skillIds ?? [];
                          const checked = selectedIds.includes(skill.id);
                          return (
                            <label className="check-field" key={skill.id}>
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(event) => {
                                  const next = event.target.checked
                                    ? [...selectedIds, skill.id]
                                    : selectedIds.filter((entry) => entry !== skill.id);
                                  patchProject('skillIds', next);
                                }}
                              />
                              {skill.name}
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>
                  )}
                </div>
                {error && (
                  <p className="admin-error" role="alert">
                    {error}
                  </p>
                )}
                {message && (
                  <p className="admin-success" role="status">
                    {message}
                  </p>
                )}
                <div className="editor-actions">
                  <button className="admin-primary" disabled={busy}>
                    <Save size={15} /> {busy ? 'Saving…' : 'Save draft'}
                  </button>
                  {project.id && (
                    <>
                      <button
                        type="button"
                        className="admin-secondary"
                        disabled={busy}
                        onClick={() => void publish()}
                      >
                        <Send size={15} />{' '}
                        {project.status === 'PUBLISHED' ? 'Publish changes' : 'Publish'}
                      </button>
                      {project.status === 'PUBLISHED' && (
                        <button
                          type="button"
                          className="admin-quiet"
                          disabled={busy}
                          onClick={() => void unpublish()}
                        >
                          Unpublish
                        </button>
                      )}
                      <button
                        type="button"
                        className="admin-quiet"
                        disabled={busy}
                        onClick={() => void showPreview()}
                      >
                        <FileText size={15} /> Preview data
                      </button>
                    </>
                  )}
                </div>
              </form>
              {project.id && (
                <RevisionPanel revisions={revisions} busy={busy} onRestore={restore} />
              )}
            </div>
          )}
        </div>
      </div>
      {preview !== null && (
        <div className="preview-backdrop" role="presentation" onClick={() => setPreview(null)}>
          <section
            className="preview-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="preview-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div>
              <h2 id="preview-title">Project preview data</h2>
              <button className="admin-quiet" onClick={() => setPreview(null)}>
                Close
              </button>
            </div>
            <pre>{JSON.stringify(preview, null, 2)}</pre>
          </section>
        </div>
      )}
    </section>
  );
}

function RevisionPanel({
  revisions,
  busy,
  onRestore,
}: {
  revisions: Revision[];
  busy: boolean;
  onRestore: (id: string) => void;
}) {
  return (
    <aside className="revision-card">
      <div className="list-card-heading">
        <h2>Revision history</h2>
        <span>{revisions.length}</span>
      </div>
      {revisions.length ? (
        <ol>
          {revisions.map((revision) => (
            <li key={revision.id}>
              <div>
                <strong>Revision {revision.revisionNumber}</strong>
                <small>
                  {revision.publishedAt
                    ? new Date(revision.publishedAt).toLocaleString()
                    : new Date(revision.createdAt).toLocaleString()}
                </small>
              </div>
              <button
                title="Restore and publish this revision"
                aria-label={`Restore revision ${revision.revisionNumber}`}
                disabled={busy || !revision.publishedAt}
                onClick={() => onRestore(revision.id)}
              >
                <RotateCcw size={15} />
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <p className="admin-muted">Published revisions will appear here.</p>
      )}
    </aside>
  );
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`status-badge ${status.toLowerCase().replaceAll('_', '-')}`}>
      {status.toLowerCase().replaceAll('_', ' ')}
    </span>
  );
}
