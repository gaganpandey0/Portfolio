import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { FilePlus2, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { adminRequest } from './lib/admin-api';

type Item = Record<string, unknown>;
type Option = { value: string; label: string; url?: string; altText?: string };
type FieldKind =
  | 'text'
  | 'textarea'
  | 'number'
  | 'date'
  | 'checkbox'
  | 'select'
  | 'multi'
  | 'lines'
  | 'achievements'
  | 'metrics';
type Field = {
  key: string;
  label: string;
  kind?: FieldKind;
  options?: Array<{ value: string; label: string }>;
  maxLength?: number;
  required?: boolean;
  wide?: boolean;
};

const resources = [
  ['experience', 'Experience'],
  ['contributions', 'Experience contributions'],
  ['case-studies', 'Case studies'],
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
const fields: Record<string, Field[]> = {
  experience: [
    { key: 'companyName', label: 'Company', required: true },
    { key: 'designation', label: 'Role', required: true },
    { key: 'employmentType', label: 'Employment type', required: true },
    { key: 'location', label: 'Location', required: true },
    { key: 'companyWebsite', label: 'Company website' },
    { key: 'startDate', label: 'Start date', kind: 'date', required: true },
    { key: 'endDate', label: 'End date', kind: 'date' },
    { key: 'isCurrent', label: 'Current role', kind: 'checkbox' },
    {
      key: 'summary',
      label: 'Summary',
      kind: 'textarea',
      wide: true,
      required: true,
      maxLength: 2000,
    },
    { key: 'achievements', label: 'Achievements', kind: 'achievements', wide: true },
    { key: 'skillIds', label: 'Skills', kind: 'multi', wide: true },
    { key: 'displayOrder', label: 'Display order', kind: 'number' },
  ],
  contributions: [
    { key: 'experienceId', label: 'Experience', kind: 'select', required: true },
    { key: 'title', label: 'Contribution title', required: true },
    { key: 'domain', label: 'Domain', required: true },
    { key: 'summary', label: 'Summary', kind: 'textarea', wide: true, required: true },
    { key: 'description', label: 'Details', kind: 'textarea', wide: true },
    { key: 'skillIds', label: 'Skills', kind: 'multi', wide: true },
    { key: 'displayOrder', label: 'Display order', kind: 'number' },
    { key: 'isVisible', label: 'Visible on portfolio', kind: 'checkbox' },
  ],
  'case-studies': [
    { key: 'title', label: 'Title', required: true },
    { key: 'slug', label: 'Slug', required: true },
    { key: 'engineeringDomain', label: 'Engineering domain', required: true },
    { key: 'summary', label: 'Summary', kind: 'textarea', wide: true, required: true },
    { key: 'experienceId', label: 'Related experience', kind: 'select' },
    { key: 'contributionId', label: 'Related contribution', kind: 'select' },
    { key: 'projectId', label: 'Related project', kind: 'select' },
    { key: 'coverMediaId', label: 'Cover image', kind: 'select' },
    { key: 'isFeatured', label: 'Featured', kind: 'checkbox' },
    { key: 'displayOrder', label: 'Display order', kind: 'number' },
    { key: 'caseContent', label: 'Case study sections', kind: 'textarea', wide: true },
    { key: 'metrics', label: 'Before and after metrics', kind: 'metrics', wide: true },
    { key: 'skillIds', label: 'Skills', kind: 'multi', wide: true },
  ],
  education: [
    { key: 'institution', label: 'Institution', required: true },
    { key: 'degree', label: 'Degree', required: true },
    { key: 'specialization', label: 'Specialization' },
    { key: 'university', label: 'University' },
    { key: 'location', label: 'Location', required: true },
    { key: 'startDate', label: 'Start date', kind: 'date', required: true },
    { key: 'endDate', label: 'End date', kind: 'date' },
    { key: 'grade', label: 'Grade' },
    { key: 'description', label: 'Description', kind: 'textarea', wide: true },
    { key: 'displayOrder', label: 'Display order', kind: 'number' },
  ],
  certifications: [
    { key: 'title', label: 'Certification', required: true },
    { key: 'issuer', label: 'Issuer', required: true },
    { key: 'issueDate', label: 'Issue date', kind: 'date', required: true },
    { key: 'expirationDate', label: 'Expiration date', kind: 'date' },
    { key: 'credentialId', label: 'Credential ID' },
    { key: 'verificationUrl', label: 'Verification URL' },
    { key: 'issuerLogoId', label: 'Issuer logo', kind: 'select' },
    { key: 'certificateMediaId', label: 'Certificate file', kind: 'select' },
    { key: 'description', label: 'Description', kind: 'textarea', wide: true },
    { key: 'displayOrder', label: 'Display order', kind: 'number' },
  ],
  achievements: [
    { key: 'title', label: 'Title', required: true },
    {
      key: 'achievementType',
      label: 'Type',
      kind: 'select',
      required: true,
      options: ['METRIC', 'HACKATHON', 'CODING_BADGE', 'AWARD', 'OTHER'].map((value) => ({
        value,
        label: value.replaceAll('_', ' '),
      })),
    },
    { key: 'description', label: 'Description', kind: 'textarea', wide: true },
    { key: 'numericValue', label: 'Value', kind: 'number' },
    { key: 'prefix', label: 'Value prefix' },
    { key: 'suffix', label: 'Value suffix' },
    { key: 'iconKey', label: 'Icon key' },
    { key: 'achievedAt', label: 'Date achieved', kind: 'date' },
    { key: 'caseStudyId', label: 'Related case study', kind: 'select' },
    { key: 'mediaId', label: 'Image', kind: 'select' },
    { key: 'displayOrder', label: 'Display order', kind: 'number' },
  ],
  interests: [
    { key: 'title', label: 'Title', required: true },
    { key: 'description', label: 'Description', kind: 'textarea', wide: true, required: true },
    { key: 'mediaId', label: 'Image', kind: 'select' },
    { key: 'displayOrder', label: 'Display order', kind: 'number' },
    { key: 'isVisible', label: 'Visible on portfolio', kind: 'checkbox' },
  ],
  learning: [
    { key: 'title', label: 'Topic', required: true },
    {
      key: 'status',
      label: 'Status',
      kind: 'select',
      options: ['CURRENTLY_LEARNING', 'EXPLORING', 'COMPLETED'].map((value) => ({
        value,
        label: value.replaceAll('_', ' '),
      })),
    },
    { key: 'description', label: 'Description', kind: 'textarea', wide: true },
    { key: 'displayOrder', label: 'Display order', kind: 'number' },
    { key: 'isVisible', label: 'Visible on portfolio', kind: 'checkbox' },
  ],
  blog: [
    { key: 'title', label: 'Title', required: true },
    { key: 'slug', label: 'Slug', required: true },
    { key: 'excerpt', label: 'Excerpt', kind: 'textarea', wide: true, required: true },
    {
      key: 'contentHtml',
      label: 'Article content',
      kind: 'textarea',
      wide: true,
      required: true,
      maxLength: 50000,
    },
    { key: 'categoryId', label: 'Category', kind: 'select' },
    { key: 'tagIds', label: 'Tags', kind: 'multi' },
    { key: 'coverMediaId', label: 'Cover image', kind: 'select' },
    { key: 'readingTime', label: 'Reading time (minutes)', kind: 'number' },
    { key: 'seoTitle', label: 'SEO title' },
    { key: 'seoDescription', label: 'SEO description', kind: 'textarea', wide: true },
  ],
  sections: [
    { key: 'heading', label: 'Section heading', required: true },
    { key: 'displayOrder', label: 'Display order', kind: 'number' },
    { key: 'description', label: 'Description', kind: 'textarea', wide: true },
    { key: 'isVisible', label: 'Visible on portfolio', kind: 'checkbox' },
    { key: 'showInNavigation', label: 'Show in navigation', kind: 'checkbox' },
  ],
};

const asRecord = (value: unknown): Item =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Item) : {};
const asList = (value: unknown): Item[] =>
  Array.isArray(value)
    ? value.filter((item): item is Item => Boolean(item && typeof item === 'object'))
    : [];
const stringValue = (value: unknown) =>
  value === null || value === undefined ? '' : String(value);
const inputDate = (value: unknown) => {
  const raw = stringValue(value);
  if (!raw) return '';
  const date = new Date(raw);
  return Number.isNaN(date.valueOf()) ? raw.slice(0, 10) : date.toISOString().slice(0, 10);
};
const lineList = (value: unknown) =>
  Array.isArray(value) ? value.map(String).join('\n') : stringValue(value);

export default function ContentWorkbenchUI() {
  const [resource, setResource] = useState<string>(resources[0][0]);
  const [items, setItems] = useState<Item[]>([]);
  const [selected, setSelected] = useState<Item | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<Item>({});
  const [options, setOptions] = useState<Record<string, Option[]>>({});
  const [busy, setBusy] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const data = await adminRequest<unknown>(`/admin/${resource}`);
      setItems(Array.isArray(data) ? (data as Item[]) : []);
      setSelected(null);
      setCreating(false);
      setForm({});
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load content.');
    }
  }, [resource]);
  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    let cancelled = false;
    const fetchOptions = async (path: string, label: (item: Item) => string): Promise<Option[]> => {
      try {
        const data = await adminRequest<unknown>(path);
        const records = Array.isArray(data) ? asList(data) : asList(asRecord(data).items);
        return records.map((item) => ({
          value: stringValue(item.id),
          label: label(item),
          ...(typeof item.url === 'string' ? { url: item.url } : {}),
          ...(typeof item.altText === 'string' ? { altText: item.altText } : {}),
        }));
      } catch {
        return [];
      }
    };
    void Promise.all([
      fetchOptions('/admin/skills', (item) => stringValue(item.name)),
      fetchOptions(
        '/admin/experience',
        (item) => `${stringValue(item.designation)} · ${stringValue(item.companyName)}`,
      ),
      adminRequest<unknown>('/admin/experience')
        .then(asList)
        .catch(() => []),
      fetchOptions('/admin/projects', (item) => stringValue(item.title)),
      fetchOptions('/admin/case-studies', (item) => stringValue(item.title)),
      fetchOptions('/admin/media', (item) =>
        stringValue(item.originalFilename || item.caption || item.id),
      ),
      fetchOptions('/admin/blog-categories', (item) => stringValue(item.name)),
      fetchOptions('/admin/tags', (item) => stringValue(item.name)),
    ]).then(
      ([
        skills,
        experience,
        experienceRecords,
        projects,
        caseStudies,
        media,
        blogCategories,
        tags,
      ]) => {
        if (!cancelled)
          setOptions({
            skillIds: skills,
            experienceId: experience,
            contributionId: experienceRecords.flatMap((company) =>
              asList(company.contributions).map((contribution) => ({
                value: stringValue(contribution.id),
                label: `${stringValue(contribution.title)} · ${stringValue(company.companyName)}`,
              })),
            ),
            projectId: projects,
            caseStudyId: caseStudies,
            mediaId: media,
            issuerLogoId: media,
            certificateMediaId: media,
            coverMediaId: media,
            categoryId: blogCategories,
            tagIds: tags,
          });
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedId = typeof selected?.id === 'string' ? selected.id : '';
  const isPublication = [
    'experience',
    'case-studies',
    'education',
    'certifications',
    'achievements',
    'blog',
  ].includes(resource);
  const canPublishParentExperience =
    resource === 'contributions' && Boolean(selected?.experienceId);
  const readOnly = resource === 'audit-logs';
  const set = (key: string, value: unknown) => setForm((current) => ({ ...current, [key]: value }));
  async function uploadAchievementImage(file: File) {
    setUploadingImage(true);
    setError('');
    setNotice('');
    try {
      const data = new FormData();
      data.set('file', file);
      data.set('folder', 'achievements');
      data.set('altText', stringValue(form.title) || file.name.replace(/\.[^.]+$/, ''));
      const asset = await adminRequest<Item>('/admin/media/upload', {
        method: 'POST',
        body: data,
      });
      set('mediaId', asset.id);
      setOptions((current) => ({
        ...current,
        mediaId: [
          {
            value: stringValue(asset.id),
            label: stringValue(asset.originalFilename),
            url: stringValue(asset.url),
            altText: stringValue(asset.altText),
          },
          ...(current.mediaId ?? []).filter((option) => option.value !== asset.id),
        ],
      }));
      setNotice(
        'Image uploaded. Save the achievement, then publish it to show it on your portfolio.',
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Image upload failed.');
    } finally {
      setUploadingImage(false);
    }
  }
  function beginNew() {
    const initial: Item = {};
    for (const field of fields[resource] ?? []) {
      if (field.kind === 'checkbox')
        initial[field.key] = field.key === 'isVisible' || field.key === 'showInNavigation';
      else if (field.kind === 'number') initial[field.key] = field.key === 'readingTime' ? 5 : 0;
      else if (field.kind === 'multi') initial[field.key] = [];
      else if (field.kind === 'achievements' || field.kind === 'metrics') initial[field.key] = [];
      else initial[field.key] = '';
    }
    if (resource === 'case-studies') {
      initial.caseContent = {
        problemStatement: '',
        previousImplementation: '',
        constraints: [],
        proposedApproach: '',
        architecture: '',
        implementation: '',
        tradeOffs: [],
        results: '',
        lessonsLearned: [],
      };
    }
    if (resource === 'settings') initial.valueJson = {};
    setSelected(null);
    setCreating(true);
    setForm(initial);
    setNotice('');
    setError('');
  }
  function choose(item: Item) {
    if (readOnly) {
      setSelected(item);
      setCreating(false);
      setForm({});
      return;
    }
    const next: Item = {};
    for (const field of fields[resource] ?? []) {
      const key = field.key;
      if (key === 'skillIds')
        next[key] = asList(item.skills)
          .map((skill) => stringValue(skill.id || asRecord(skill.skill).id))
          .filter(Boolean);
      else if (key === 'tagIds')
        next[key] = asList(item.tags)
          .map((tag) => stringValue(asRecord(tag.tag).id || tag.id))
          .filter(Boolean);
      else if (key === 'contentHtml')
        next[key] = stringValue(asRecord(item.contentJson).html || asRecord(item.contentJson).text);
      else if (key === 'achievements' && resource === 'experience')
        next[key] = asList(item.achievements).map((row) => ({
          title: stringValue(row.title),
          description: stringValue(row.description),
        }));
      else if (key === 'metrics')
        next[key] = asList(item.metrics).map((row) => ({
          label: stringValue(row.label),
          beforeValue: stringValue(row.beforeValue),
          afterValue: stringValue(row.afterValue),
          unit: stringValue(row.unit),
          description: stringValue(row.description),
        }));
      else if (field.kind === 'date') next[key] = inputDate(item[key]);
      else if (field.kind === 'multi') next[key] = Array.isArray(item[key]) ? item[key] : [];
      else if (field.kind === 'lines') next[key] = lineList(item[key]);
      else
        next[key] =
          item[key] ?? (field.kind === 'checkbox' ? false : field.kind === 'number' ? 0 : '');
    }
    if (resource === 'achievements' && item.media) {
      const media = asRecord(item.media);
      setOptions((current) => ({
        ...current,
        mediaId: [
          {
            value: stringValue(media.id),
            label: stringValue(media.originalFilename || media.caption || media.id),
            url: stringValue(media.url),
            altText: stringValue(media.altText),
          },
          ...(current.mediaId ?? []).filter((option) => option.value !== media.id),
        ],
      }));
    }
    if (resource === 'case-studies') next.caseContent = asRecord(item.contentJson);
    if (resource === 'settings') next.valueJson = item.valueJson ?? {};
    if (resource === 'experience' || resource === 'case-studies' || resource === 'blog')
      next.expectedVersion = item.version;
    setSelected(item);
    setCreating(false);
    setForm(next);
    setNotice('');
    setError('');
  }

  function buildPayload() {
    const body: Item = { ...form };
    for (const field of fields[resource] ?? []) {
      if (field.kind === 'date' && body[field.key] === '') body[field.key] = null;
      if (field.kind === 'number' && body[field.key] === null) delete body[field.key];
      if (!field.required && typeof body[field.key] === 'string' && body[field.key] === '')
        body[field.key] = null;
    }
    if (resource === 'experience')
      body.achievements = asList(form.achievements)
        .filter((row) => stringValue(row.title).trim())
        .map((row) => ({
          title: stringValue(row.title).trim(),
          description: stringValue(row.description).trim() || null,
        }));
    if (resource === 'case-studies') {
      body.contentJson = form.caseContent;
      body.metrics = asList(form.metrics)
        .filter((row) => stringValue(row.label).trim())
        .map(({ label, beforeValue, afterValue, unit, description }) => ({
          label,
          beforeValue,
          afterValue,
          unit: unit || null,
          description: description || null,
        }));
      delete body.caseContent;
    }
    if (resource === 'blog') {
      body.contentHtml = stringValue(form.contentHtml);
    }
    if (resource === 'settings') {
      body.valueJson = form.valueJson;
    }
    return body;
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (readOnly) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (resource === 'settings') {
        const key = stringValue(selected?.key);
        await adminRequest(`/admin/settings/${encodeURIComponent(key)}`, {
          method: 'PUT',
          body: JSON.stringify({ valueJson: form.valueJson }),
        });
      } else {
        if (resource === 'sections' && creating)
          throw new Error('Homepage sections are edited from their existing records.');
        const body = buildPayload();
        await adminRequest(
          `/admin/${resource}${selectedId ? `/${encodeURIComponent(selectedId)}` : ''}`,
          { method: selectedId ? 'PATCH' : 'POST', body: JSON.stringify(body) },
        );
      }
      setNotice('Saved successfully.');
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save content.');
    } finally {
      setBusy(false);
    }
  }

  async function updatePublication(action: 'publish' | 'unpublish') {
    if (!selectedId) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const publishResource = resource === 'contributions' ? 'experience' : resource;
      const publishId =
        resource === 'contributions' ? stringValue(selected?.experienceId) : selectedId;
      await adminRequest(`/admin/${publishResource}/${publishId}/${action}`, { method: 'POST' });
      setNotice(action === 'publish' ? 'Published.' : 'Unpublished.');
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not change publishing status.');
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (!selectedId || !window.confirm('Delete this portfolio item? This cannot be undone.'))
      return;
    setBusy(true);
    setError('');
    try {
      await adminRequest(`/admin/${resource}/${selectedId}`, { method: 'DELETE' });
      setNotice('Deleted.');
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not delete this item.');
    } finally {
      setBusy(false);
    }
  }

  const displayItems = useMemo(
    () =>
      items.map((item) => ({
        item,
        label: stringValue(item.title || item.name || item.sectionKey || item.key || item.id),
      })),
    [items],
  );

  return (
    <section className="studio-content">
      <div className="studio-page-title">
        <div>
          <p className="admin-kicker">CONTENT</p>
          <h1>Content workbench</h1>
          <p>Use forms to edit portfolio content and site settings.</p>
        </div>
        <button className="quiet-button" onClick={() => void load()}>
          <RotateCcw size={14} /> Refresh
        </button>
      </div>
      <label className="resource-picker">
        Content type
        <select
          value={resource}
          onChange={(event) => {
            setResource(event.target.value);
            setNotice('');
          }}
        >
          {resources.map(([path, label]) => (
            <option key={path} value={path}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <div className="workbench-layout">
        <aside className="resource-list">
          {!readOnly && resource !== 'sections' && resource !== 'settings' && (
            <button type="button" onClick={beginNew}>
              <FilePlus2 size={14} /> New item
            </button>
          )}
          {displayItems.map(({ item, label }, index) => (
            <button
              type="button"
              key={stringValue(item.id || item.key || index)}
              className={
                selectedId === item.id || (resource === 'settings' && selected?.key === item.key)
                  ? 'selected'
                  : ''
              }
              onClick={() => choose(item)}
            >
              <strong>{label || `Item ${index + 1}`}</strong>
              <small>{stringValue(item.status || item.action || '')}</small>
            </button>
          ))}
          {!displayItems.length && <p className="resource-empty">No records yet.</p>}
        </aside>
        <form className="editor-card content-form" onSubmit={save}>
          <div className="editor-card-heading">
            <div>
              <h2>{selected ? 'Edit item' : creating ? 'New item' : 'Choose or create an item'}</h2>
              <p>
                {readOnly
                  ? 'Audit entries are read-only.'
                  : 'Changes are validated by the API before saving.'}
              </p>
            </div>
          </div>
          {selected || creating ? (
            resource === 'settings' ? (
              <SettingsFields
                value={asRecord(form.valueJson)}
                onChange={(value) => set('valueJson', value)}
              />
            ) : resource === 'audit-logs' ? (
              selected && <AuditDetails item={selected} />
            ) : (
              <div className="content-fields">
                {(fields[resource] ?? []).map((field) => (
                  <ContentField
                    key={field.key}
                    field={field}
                    value={form[field.key]}
                    options={options[field.key] ?? []}
                    contentValue={asRecord(form.caseContent)}
                    onChange={(value) => set(field.key, value)}
                    onContentChange={(value) => set('caseContent', value)}
                    onUpload={
                      resource === 'achievements' && field.key === 'mediaId'
                        ? uploadAchievementImage
                        : undefined
                    }
                    uploading={uploadingImage}
                  />
                ))}
              </div>
            )
          ) : (
            <div className="content-empty">
              <FilePlus2 size={22} />
              <p>Select an item or start a new one.</p>
            </div>
          )}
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
          {!readOnly && (selected || creating) && (
            <div className="editor-actions">
              <button className="admin-primary" disabled={busy}>
                <Save size={14} />
                {busy ? 'Saving…' : 'Save changes'}
              </button>
              {(isPublication || canPublishParentExperience) && selectedId && (
                <>
                  <button
                    type="button"
                    className="admin-secondary"
                    disabled={busy}
                    onClick={() => void updatePublication('publish')}
                  >
                    Publish
                  </button>
                  <button
                    type="button"
                    className="admin-quiet"
                    disabled={busy}
                    onClick={() => void updatePublication('unpublish')}
                  >
                    Unpublish
                  </button>
                </>
              )}
              {selectedId && resource !== 'sections' && resource !== 'settings' && (
                <button
                  type="button"
                  className="admin-quiet danger-text"
                  disabled={busy}
                  onClick={() => void remove()}
                >
                  <Trash2 size={14} /> Delete
                </button>
              )}
            </div>
          )}
        </form>
      </div>
    </section>
  );
}

function ContentField({
  field,
  value,
  options,
  contentValue,
  onChange,
  onContentChange,
  onUpload,
  uploading = false,
}: {
  field: Field;
  value: unknown;
  options: Option[];
  contentValue: Item;
  onChange: (value: unknown) => void;
  onContentChange: (value: Item) => void;
  onUpload?: (file: File) => void;
  uploading?: boolean;
}) {
  if (field.key === 'caseContent')
    return (
      <fieldset className="content-field content-field-wide">
        <legend>Case study details</legend>
        {(
          [
            ['problemStatement', 'Problem statement'],
            ['previousImplementation', 'Previous implementation'],
            ['proposedApproach', 'Proposed approach'],
            ['architecture', 'Architecture'],
            ['implementation', 'Implementation'],
            ['results', 'Results'],
          ] as const
        ).map(([key, label]) => (
          <label key={key}>
            {label}
            <textarea
              rows={3}
              value={stringValue(contentValue[key])}
              onChange={(event) => onContentChange({ ...contentValue, [key]: event.target.value })}
            />
          </label>
        ))}
        {['constraints', 'tradeOffs', 'lessonsLearned'].map((key) => (
          <label key={key}>
            {key === 'tradeOffs'
              ? 'Trade-offs'
              : key === 'lessonsLearned'
                ? 'Lessons learned'
                : 'Constraints'}{' '}
            (one per line)
            <textarea
              rows={2}
              value={lineList(contentValue[key])}
              onChange={(event) =>
                onContentChange({
                  ...contentValue,
                  [key]: event.target.value
                    .split('\n')
                    .map((line) => line.trim())
                    .filter(Boolean),
                })
              }
            />
          </label>
        ))}
      </fieldset>
    );
  if (field.kind === 'achievements')
    return (
      <fieldset className={`content-field ${field.wide ? 'content-field-wide' : ''}`}>
        <legend>Achievements</legend>
        {asList(value).map((row, index) => (
          <div className="repeat-row" key={index}>
            <input
              aria-label={`Achievement ${index + 1} title`}
              placeholder="Achievement"
              value={stringValue(row.title)}
              onChange={(event) => {
                const next = asList(value).map((item) => ({ ...item }));
                next[index] = { ...next[index], title: event.target.value };
                onChange(next);
              }}
            />
            <input
              aria-label={`Achievement ${index + 1} details`}
              placeholder="Details (optional)"
              value={stringValue(row.description)}
              onChange={(event) => {
                const next = asList(value).map((item) => ({ ...item }));
                next[index] = { ...next[index], description: event.target.value };
                onChange(next);
              }}
            />
            <button
              type="button"
              className="admin-quiet"
              aria-label="Remove achievement"
              onClick={() => onChange(asList(value).filter((_, rowIndex) => rowIndex !== index))}
            >
              Remove
            </button>
          </div>
        ))}
        <button
          type="button"
          className="admin-secondary"
          onClick={() => onChange([...asList(value), { title: '', description: '' }])}
        >
          <Plus size={13} /> Add achievement
        </button>
      </fieldset>
    );
  if (field.kind === 'metrics')
    return (
      <fieldset className={`content-field ${field.wide ? 'content-field-wide' : ''}`}>
        <legend>Metrics</legend>
        {asList(value).map((row, index) => (
          <div className="metric-form-row" key={index}>
            {(['label', 'beforeValue', 'afterValue', 'unit', 'description'] as const).map((key) => (
              <label key={key}>
                {key === 'beforeValue'
                  ? 'Before'
                  : key === 'afterValue'
                    ? 'After'
                    : key === 'unit'
                      ? 'Unit'
                      : key === 'description'
                        ? 'Details'
                        : 'Metric'}
                <input
                  value={stringValue(row[key])}
                  onChange={(event) => {
                    const next = asList(value).map((item) => ({ ...item }));
                    next[index] = { ...next[index], [key]: event.target.value };
                    onChange(next);
                  }}
                />
              </label>
            ))}
            <button
              type="button"
              className="admin-quiet"
              onClick={() => onChange(asList(value).filter((_, rowIndex) => rowIndex !== index))}
            >
              Remove
            </button>
          </div>
        ))}
        <button
          type="button"
          className="admin-secondary"
          onClick={() =>
            onChange([
              ...asList(value),
              { label: '', beforeValue: '', afterValue: '', unit: '', description: '' },
            ])
          }
        >
          <Plus size={13} /> Add metric
        </button>
      </fieldset>
    );
  const klass = `content-field ${field.wide ? 'content-field-wide' : ''}`;
  if (field.kind === 'checkbox')
    return (
      <label className={`${klass} checkbox-field`}>
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(event) => onChange(event.target.checked)}
        />
        {field.label}
      </label>
    );
  if (field.kind === 'multi' || field.kind === 'select')
    return (
      <div className={klass}>
        <label>
          {field.label}
          <select
            multiple={field.kind === 'multi'}
            required={field.required}
            value={
              field.kind === 'multi'
                ? Array.isArray(value)
                  ? (value as string[])
                  : []
                : stringValue(value)
            }
            onChange={(event) =>
              onChange(
                field.kind === 'multi'
                  ? Array.from(event.currentTarget.selectedOptions, (option) => option.value)
                  : event.target.value || null,
              )
            }
          >
            <option value="">{field.kind === 'multi' ? 'Select one or more' : 'None'}</option>
            {(field.options ?? options).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        {field.kind === 'multi' && <small>Use Ctrl or Command to select multiple values.</small>}
        {onUpload && (
          <>
            {options.find((option) => option.value === value)?.url && (
              <img
                className="content-image-preview"
                src={options.find((option) => option.value === value)?.url}
                alt={options.find((option) => option.value === value)?.altText || 'Achievement'}
              />
            )}
            <label>
              Upload image
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                disabled={uploading}
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  if (file) onUpload(file);
                  event.currentTarget.value = '';
                }}
              />
            </label>
            <small>Uploads to Cloudinary when Cloudinary credentials are configured.</small>
          </>
        )}
      </div>
    );
  if (field.kind === 'lines')
    return (
      <label className={klass}>
        {field.label}
        <textarea
          rows={4}
          value={stringValue(value)}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
    );
  if (field.kind === 'textarea')
    return (
      <label className={klass}>
        {field.label}
        <textarea
          rows={field.key === 'contentHtml' ? 12 : 4}
          maxLength={field.maxLength}
          value={stringValue(value)}
          onChange={(event) => onChange(event.target.value)}
          required={field.required}
        />
      </label>
    );
  return (
    <label className={klass}>
      {field.label}
      <input
        type={
          field.kind === 'number'
            ? 'number'
            : field.kind === 'date'
              ? 'date'
              : field.key.toLowerCase().includes('url') ||
                  field.key.toLowerCase().includes('website')
                ? 'url'
                : 'text'
        }
        min={field.kind === 'number' ? 0 : undefined}
        maxLength={field.maxLength}
        value={field.kind === 'number' ? Number(value ?? 0) : stringValue(value)}
        onChange={(event) =>
          onChange(
            field.kind === 'number'
              ? event.target.value === ''
                ? null
                : Number(event.target.value)
              : event.target.value,
          )
        }
        required={field.required}
      />
    </label>
  );
}

function SettingsFields({ value, onChange }: { value: Item; onChange: (value: Item) => void }) {
  return (
    <div className="content-fields settings-fields">
      {Object.entries(value).map(([key, current]) => {
        const label = key
          .replace(/([A-Z])/g, ' $1')
          .replace(/^./, (letter) => letter.toUpperCase());
        if (typeof current === 'boolean')
          return (
            <label className="content-field checkbox-field" key={key}>
              <input
                type="checkbox"
                checked={current}
                onChange={(event) => onChange({ ...value, [key]: event.target.checked })}
              />
              {label}
            </label>
          );
        if (typeof current === 'number')
          return (
            <label className="content-field" key={key}>
              {label}
              <input
                type="number"
                value={current}
                onChange={(event) => onChange({ ...value, [key]: Number(event.target.value) })}
              />
            </label>
          );
        if (Array.isArray(current))
          return (
            <label className="content-field content-field-wide" key={key}>
              {label} (one per line)
              <textarea
                rows={3}
                value={lineList(current)}
                onChange={(event) =>
                  onChange({
                    ...value,
                    [key]: event.target.value
                      .split('\n')
                      .map((line) => line.trim())
                      .filter(Boolean),
                  })
                }
              />
            </label>
          );
        return (
          <label className="content-field" key={key}>
            {label}
            <input
              value={stringValue(current)}
              onChange={(event) => onChange({ ...value, [key]: event.target.value || null })}
            />
          </label>
        );
      })}
    </div>
  );
}

function AuditDetails({ item }: { item: Item }) {
  const details: Array<[string, unknown]> = [
    ['When', item.createdAt],
    ['Action', item.action],
    ['Entity', item.entityType],
    ['Description', item.description],
    ['Request ID', item.requestId],
  ];
  return (
    <dl className="audit-details">
      {details.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{stringValue(value) || '—'}</dd>
        </div>
      ))}
    </dl>
  );
}
