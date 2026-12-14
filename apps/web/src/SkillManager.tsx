import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Activity,
  ArrowDown,
  ArrowUp,
  Boxes,
  Check,
  ChevronDown,
  ChevronRight,
  Code2,
  Database,
  FileCode2,
  GitBranch,
  Globe,
  GripVertical,
  Layers,
  ListFilter,
  Network,
  Pencil,
  Plus,
  Search,
  Server,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { adminRequest } from './lib/admin-api';

type Skill = {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string | null;
  iconKey: string | null;
  displayOrder: number;
  isVisible: boolean;
};
type SkillCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  displayOrder: number;
  isVisible: boolean;
  skills: Skill[];
};
type SkillFormValues = {
  name: string;
  slug: string;
  categoryId: string;
  description: string;
  iconKey: string;
  displayOrder: number;
  isVisible: boolean;
};
type CategoryFormValues = {
  name: string;
  slug: string;
  description: string;
  displayOrder: number;
  isVisible: boolean;
};

const skillSchema = z.object({
  name: z.string().trim().min(1, 'Enter a skill name.').max(100),
  slug: z
    .string()
    .trim()
    .min(1, 'Enter a slug.')
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens.'),
  categoryId: z.string().uuid('Choose a category.'),
  description: z.string().max(300),
  iconKey: z.string().max(60),
  displayOrder: z.number().int().min(0),
  isVisible: z.boolean(),
});
const categorySchema = z.object({
  name: z.string().trim().min(1, 'Enter a category name.').max(100),
  slug: z
    .string()
    .trim()
    .min(1, 'Enter a slug.')
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens.'),
  description: z.string().max(300),
  displayOrder: z.number().int().min(0),
  isVisible: z.boolean(),
});

const iconOptions: Array<{ key: string; label: string; Icon: LucideIcon }> = [
  { key: 'react', label: 'React', Icon: Code2 },
  { key: 'angular', label: 'Angular', Icon: Layers },
  { key: 'dotnet', label: '.NET', Icon: Server },
  { key: 'csharp', label: 'C#', Icon: FileCode2 },
  { key: 'nodejs', label: 'Node.js', Icon: Boxes },
  { key: 'postgresql', label: 'PostgreSQL', Icon: Database },
  { key: 'mongodb', label: 'MongoDB', Icon: Database },
  { key: 'docker', label: 'Docker', Icon: Boxes },
  { key: 'github', label: 'GitHub', Icon: GitBranch },
  { key: 'database', label: 'Database', Icon: Database },
  { key: 'network', label: 'API / Network', Icon: Network },
  { key: 'server', label: 'Server', Icon: Server },
  { key: 'shield-check', label: 'Security', Icon: ShieldCheck },
  { key: 'globe', label: 'Web', Icon: Globe },
  { key: 'activity', label: 'Activity', Icon: Activity },
  { key: 'code', label: 'Code', Icon: Code2 },
];
const slugify = (name: string) =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export default function SkillManager() {
  const [categories, setCategories] = useState<SkillCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [visibilityFilter, setVisibilityFilter] = useState('all');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [selected, setSelected] = useState<string[]>([]);
  const [skillEditor, setSkillEditor] = useState<Skill | null | false>(false);
  const [categoryEditor, setCategoryEditor] = useState<SkillCategory | null | false>(false);
  const [deletingCategory, setDeletingCategory] = useState<SkillCategory | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState('');
  const [iconQuery, setIconQuery] = useState('');
  const [dragging, setDragging] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const data = await adminRequest<SkillCategory[]>('/admin/skill-categories');
      setCategories(data.map((category) => ({ ...category, skills: category.skills ?? [] })));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load skills.');
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);

  const visibleCategories = useMemo(
    () =>
      categories
        .filter((category) => {
          if (categoryFilter !== 'all' && category.id !== categoryFilter) return false;
          if (visibilityFilter === 'visible' && !category.isVisible) return false;
          if (visibilityFilter === 'hidden' && category.isVisible) return false;
          return true;
        })
        .map((category) => ({
          ...category,
          skills: category.skills.filter((skill) => {
            const matchesText =
              !query ||
              `${skill.name} ${skill.slug} ${skill.description ?? ''}`
                .toLowerCase()
                .includes(query.toLowerCase());
            const matchesVisibility =
              visibilityFilter === 'all' || visibilityFilter === 'visible'
                ? skill.isVisible
                : !skill.isVisible;
            return matchesText && matchesVisibility;
          }),
        })),
    [categories, categoryFilter, query, visibilityFilter],
  );

  async function action(work: () => Promise<unknown>, success: string) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await work();
      setNotice(success);
      setSelected([]);
      setSkillEditor(false);
      setCategoryEditor(false);
      setDeletingCategory(null);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save changes.');
    } finally {
      setBusy(false);
    }
  }
  function openSkill(skill: Skill | null, categoryId = '') {
    setSkillEditor(
      skill ??
        ({
          id: '',
          categoryId,
          name: '',
          slug: '',
          description: null,
          iconKey: 'code',
          displayOrder: 0,
          isVisible: true,
        } as Skill),
    );
    setIconQuery('');
  }
  async function reorderCategories(fromId: string, toId: string) {
    const next = [...categories];
    const from = next.findIndex((item) => item.id === fromId);
    const to = next.findIndex((item) => item.id === toId);
    if (from < 0 || to < 0 || from === to) return;
    const [item] = next.splice(from, 1);
    if (!item) return;
    next.splice(to, 0, item);
    setCategories(next);
    await action(
      () =>
        adminRequest('/admin/skill-categories/reorder', {
          method: 'PATCH',
          body: JSON.stringify({
            items: next.map((category, displayOrder) => ({ id: category.id, displayOrder })),
          }),
        }),
      'Category order saved.',
    );
  }
  async function reorderSkills(sourceId: string, targetCategoryId: string, targetId?: string) {
    const next = categories.map((category) => ({ ...category, skills: [...category.skills] }));
    const sourceCategory = next.find((category) =>
      category.skills.some((skill) => skill.id === sourceId),
    );
    const targetCategory = next.find((category) => category.id === targetCategoryId);
    if (!sourceCategory || !targetCategory) return;
    const sourceIndex = sourceCategory.skills.findIndex((skill) => skill.id === sourceId);
    const [skill] = sourceCategory.skills.splice(sourceIndex, 1);
    if (!skill) return;
    skill.categoryId = targetCategoryId;
    const foundTargetIndex = targetId
      ? targetCategory.skills.findIndex((item) => item.id === targetId)
      : -1;
    targetCategory.skills.splice(
      foundTargetIndex < 0 ? targetCategory.skills.length : foundTargetIndex,
      0,
      skill,
    );
    next.forEach((category) =>
      category.skills.forEach((item, displayOrder) => {
        item.displayOrder = displayOrder;
      }),
    );
    setCategories(next);
    await action(
      () =>
        adminRequest('/admin/skills/reorder', {
          method: 'PATCH',
          body: JSON.stringify({
            items: next.flatMap((category) =>
              category.skills.map((item) => ({
                id: item.id,
                categoryId: category.id,
                displayOrder: item.displayOrder,
              })),
            ),
          }),
        }),
      'Skill order saved.',
    );
  }
  function toggleSelected(id: string) {
    setSelected((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }

  return (
    <section className="studio-content skill-manager">
      <div className="studio-page-title">
        <div>
          <p className="admin-kicker">CONTENT</p>
          <h1>Skills</h1>
          <p>Manage skill categories, visibility and portfolio ordering.</p>
        </div>
        <button className="admin-primary" onClick={() => setCategoryEditor(null)}>
          <Plus size={15} /> Add category
        </button>
      </div>
      <div className="skill-toolbar">
        <label className="skill-search">
          <Search size={15} />
          <input
            aria-label="Search skills"
            placeholder="Search skills"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label className="skill-filter">
          <ListFilter size={15} />
          <select
            aria-label="Filter category"
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
          >
            <option value="all">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label className="skill-filter">
          <select
            aria-label="Filter visibility"
            value={visibilityFilter}
            onChange={(event) => setVisibilityFilter(event.target.value)}
          >
            <option value="all">All visibility</option>
            <option value="visible">Visible</option>
            <option value="hidden">Hidden</option>
          </select>
        </label>
        <button className="quiet-button" onClick={() => void load()}>
          Refresh
        </button>
      </div>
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
      {selected.length > 0 && (
        <div className="skill-bulk-bar">
          <strong>{selected.length} selected</strong>
          <button
            className="admin-secondary"
            disabled={busy}
            onClick={() =>
              void action(
                () =>
                  adminRequest('/admin/skills/bulk', {
                    method: 'PATCH',
                    body: JSON.stringify({
                      action: 'visibility',
                      skillIds: selected,
                      isVisible: true,
                    }),
                  }),
                'Skills shown.',
              )
            }
          >
            Show
          </button>
          <button
            className="admin-secondary"
            disabled={busy}
            onClick={() =>
              void action(
                () =>
                  adminRequest('/admin/skills/bulk', {
                    method: 'PATCH',
                    body: JSON.stringify({
                      action: 'visibility',
                      skillIds: selected,
                      isVisible: false,
                    }),
                  }),
                'Skills hidden.',
              )
            }
          >
            Hide
          </button>
          <select
            aria-label="Move selected skills to category"
            defaultValue=""
            onChange={(event) => {
              const categoryId = event.target.value;
              if (categoryId)
                void action(
                  () =>
                    adminRequest('/admin/skills/bulk', {
                      method: 'PATCH',
                      body: JSON.stringify({ action: 'move', skillIds: selected, categoryId }),
                    }),
                  'Skills moved.',
                );
            }}
          >
            <option value="" disabled>
              Move to category
            </option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          <button
            className="admin-quiet"
            disabled={busy}
            onClick={() => {
              if (window.confirm(`Delete ${selected.length} selected skills?`))
                void action(
                  () =>
                    adminRequest('/admin/skills/bulk', {
                      method: 'PATCH',
                      body: JSON.stringify({ action: 'delete', skillIds: selected }),
                    }),
                  'Skills deleted.',
                );
            }}
          >
            Delete selected
          </button>
          <button className="admin-quiet" onClick={() => setSelected([])}>
            Clear
          </button>
        </div>
      )}
      {loading ? (
        <div className="skill-loading" aria-label="Loading skills">
          <i />
          <i />
          <i />
        </div>
      ) : visibleCategories.length === 0 ? (
        <div className="skill-empty">
          <Code2 size={24} />
          <h2>No matching skills</h2>
          <p>Create a category or change your filters.</p>
        </div>
      ) : (
        <div className="skill-category-list">
          {visibleCategories.map((category, categoryIndex) => (
            <article
              className="skill-category-card"
              key={category.id}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                if (dragging?.startsWith('category:'))
                  void reorderCategories(dragging.slice(9), category.id);
                else if (dragging) void reorderSkills(dragging, category.id);
                setDragging(null);
              }}
            >
              <header
                className="skill-category-heading"
                draggable
                onDragStart={() => setDragging(`category:${category.id}`)}
                onDragEnd={() => setDragging(null)}
              >
                <GripVertical size={15} aria-hidden="true" />
                <button
                  className="skill-expand"
                  aria-expanded={expanded[category.id] !== false}
                  aria-label={`${expanded[category.id] === false ? 'Expand' : 'Collapse'} ${category.name}`}
                  onClick={() =>
                    setExpanded((current) => ({
                      ...current,
                      [category.id]: current[category.id] === false,
                    }))
                  }
                >
                  {expanded[category.id] === false ? (
                    <ChevronRight size={16} />
                  ) : (
                    <ChevronDown size={16} />
                  )}
                </button>
                <div className="skill-category-title">
                  <strong>{category.name}</strong>
                  <small>
                    {categories.find((item) => item.id === category.id)?.skills.length ?? 0} skills
                    · {category.isVisible ? 'Visible' : 'Hidden'}
                  </small>
                </div>
                <div className="skill-row-actions">
                  <button
                    className="icon-button"
                    title="Move category up"
                    aria-label="Move category up"
                    disabled={categoryIndex === 0}
                    onClick={() => {
                      const neighbor = visibleCategories[categoryIndex - 1];
                      if (neighbor) void reorderCategories(category.id, neighbor.id);
                    }}
                  >
                    <ArrowUp size={15} />
                  </button>
                  <button
                    className="icon-button"
                    title="Move category down"
                    aria-label="Move category down"
                    disabled={categoryIndex === visibleCategories.length - 1}
                    onClick={() => {
                      const neighbor = visibleCategories[categoryIndex + 1];
                      if (neighbor) void reorderCategories(category.id, neighbor.id);
                    }}
                  >
                    <ArrowDown size={15} />
                  </button>
                  <button
                    className="icon-button"
                    title="Edit category"
                    aria-label="Edit category"
                    onClick={() => setCategoryEditor(category)}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    className="icon-button danger"
                    title="Delete category"
                    aria-label="Delete category"
                    onClick={() => {
                      const fullCategory =
                        categories.find((item) => item.id === category.id) ?? category;
                      setDeletingCategory(fullCategory);
                      setDeleteTargetId(
                        categories.find((item) => item.id !== category.id)?.id ?? '',
                      );
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                  <button className="admin-secondary" onClick={() => openSkill(null, category.id)}>
                    <Plus size={14} /> Add skill
                  </button>
                </div>
              </header>
              {expanded[category.id] !== false &&
                (category.skills.length ? (
                  <ul className="skill-list">
                    {category.skills.map((skill, skillIndex) => {
                      const option =
                        iconOptions.find((item) => item.key === skill.iconKey) ??
                        iconOptions[iconOptions.length - 1]!;
                      const Icon = option.Icon;
                      return (
                        <li
                          key={skill.id}
                          draggable
                          onDragStart={() => setDragging(skill.id)}
                          onDragEnd={() => setDragging(null)}
                          onDragOver={(event) => event.preventDefault()}
                          onDrop={(event) => {
                            event.stopPropagation();
                            event.preventDefault();
                            if (dragging && !dragging.startsWith('category:'))
                              void reorderSkills(dragging, category.id, skill.id);
                            setDragging(null);
                          }}
                        >
                          <GripVertical size={14} aria-hidden="true" />
                          <Icon size={17} aria-hidden="true" />
                          <span className="skill-name">
                            {skill.name}
                            <small>{skill.slug}</small>
                          </span>
                          <span className={`visibility-pill ${skill.isVisible ? 'visible' : ''}`}>
                            {skill.isVisible ? 'Visible' : 'Hidden'}
                          </span>
                          <input
                            type="checkbox"
                            aria-label={`Select ${skill.name}`}
                            checked={selected.includes(skill.id)}
                            onChange={() => toggleSelected(skill.id)}
                          />
                          <button
                            className="icon-button"
                            title="Move skill up"
                            aria-label={`Move ${skill.name} up`}
                            disabled={skillIndex === 0}
                            onClick={() => {
                              const neighbor = category.skills[skillIndex - 1];
                              if (neighbor) void reorderSkills(skill.id, category.id, neighbor.id);
                            }}
                          >
                            <ArrowUp size={14} />
                          </button>
                          <button
                            className="icon-button"
                            title="Move skill down"
                            aria-label={`Move ${skill.name} down`}
                            disabled={skillIndex === category.skills.length - 1}
                            onClick={() => {
                              const neighbor = category.skills[skillIndex + 2];
                              void reorderSkills(skill.id, category.id, neighbor?.id);
                            }}
                          >
                            <ArrowDown size={14} />
                          </button>
                          <button
                            className="icon-button"
                            title="Edit skill"
                            aria-label={`Edit ${skill.name}`}
                            onClick={() => openSkill(skill)}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            className="icon-button danger"
                            title="Delete skill"
                            aria-label={`Delete ${skill.name}`}
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Delete ${skill.name}? Skills linked to projects or experience cannot be deleted.`,
                                )
                              )
                                void action(
                                  () =>
                                    adminRequest(`/admin/skills/${skill.id}`, { method: 'DELETE' }),
                                  'Skill deleted.',
                                );
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="skill-category-empty">
                    No skills in this category yet.{' '}
                    <button className="admin-quiet" onClick={() => openSkill(null, category.id)}>
                      Add the first skill
                    </button>
                  </div>
                ))}
            </article>
          ))}
        </div>
      )}
      {skillEditor !== false && (
        <SkillEditor
          key={skillEditor?.id || 'new'}
          skill={skillEditor}
          categories={categories}
          busy={busy}
          iconQuery={iconQuery}
          setIconQuery={setIconQuery}
          onClose={() => setSkillEditor(false)}
          onSave={(values) =>
            void action(
              () =>
                adminRequest(`/admin/skills${skillEditor?.id ? `/${skillEditor.id}` : ''}`, {
                  method: skillEditor?.id ? 'PATCH' : 'POST',
                  body: JSON.stringify({
                    ...values,
                    description: values.description || null,
                    iconKey: values.iconKey || null,
                  }),
                }),
              skillEditor?.id ? 'Skill updated.' : 'Skill created.',
            )
          }
        />
      )}
      {categoryEditor !== false && (
        <CategoryEditor
          key={categoryEditor?.id || 'new'}
          category={categoryEditor}
          categories={categories}
          busy={busy}
          onClose={() => setCategoryEditor(false)}
          onSave={(values) =>
            void action(
              () =>
                adminRequest(
                  `/admin/skill-categories${categoryEditor?.id ? `/${categoryEditor.id}` : ''}`,
                  {
                    method: categoryEditor?.id ? 'PATCH' : 'POST',
                    body: JSON.stringify({ ...values, description: values.description || null }),
                  },
                ),
              categoryEditor?.id ? 'Category updated.' : 'Category created.',
            )
          }
        />
      )}
      {deletingCategory && (
        <div className="skill-dialog-backdrop">
          <section
            className="skill-editor"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-category-title"
          >
            <div className="editor-card-heading">
              <div>
                <h2 id="delete-category-title">Delete {deletingCategory.name}?</h2>
                <p>
                  {deletingCategory.skills.length
                    ? 'Move its skills into another category first.'
                    : 'This category is empty.'}
                </p>
              </div>
              <button
                className="icon-button"
                aria-label="Close"
                onClick={() => setDeletingCategory(null)}
              >
                <X size={17} />
              </button>
            </div>
            {deletingCategory.skills.length > 0 && (
              <label className="skill-field">
                Move skills to
                <select
                  value={deleteTargetId}
                  onChange={(event) => setDeleteTargetId(event.target.value)}
                >
                  <option value="">Choose a category</option>
                  {categories
                    .filter((item) => item.id !== deletingCategory.id)
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                </select>
              </label>
            )}
            <div className="editor-actions">
              <button className="admin-quiet" onClick={() => setDeletingCategory(null)}>
                Cancel
              </button>
              <button
                className="admin-primary"
                disabled={busy || (deletingCategory.skills.length > 0 && !deleteTargetId)}
                onClick={() =>
                  void action(
                    () =>
                      adminRequest(`/admin/skill-categories/${deletingCategory.id}`, {
                        method: 'DELETE',
                        body: JSON.stringify({ targetCategoryId: deleteTargetId || undefined }),
                      }),
                    'Category deleted.',
                  )
                }
              >
                Delete category
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}

function SkillEditor({
  skill,
  categories,
  busy,
  iconQuery,
  setIconQuery,
  onClose,
  onSave,
}: {
  skill: Skill | null;
  categories: SkillCategory[];
  busy: boolean;
  iconQuery: string;
  setIconQuery: (value: string) => void;
  onClose: () => void;
  onSave: (values: SkillFormValues) => void;
}) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isDirty },
  } = useForm<SkillFormValues>({
    resolver: zodResolver(skillSchema),
    defaultValues: {
      name: skill?.name ?? '',
      slug: skill?.slug ?? '',
      categoryId: skill?.categoryId ?? categories[0]?.id ?? '',
      description: skill?.description ?? '',
      iconKey: skill?.iconKey ?? 'code',
      displayOrder: skill?.displayOrder ?? 0,
      isVisible: skill?.isVisible ?? true,
    },
  });
  const iconKey = watch('iconKey');
  const name = watch('name');
  const [manualSlug, setManualSlug] = useState(Boolean(skill?.slug));
  useEffect(() => {
    if (!manualSlug) setValue('slug', slugify(name), { shouldDirty: true });
  }, [name, manualSlug, setValue]);
  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDirty]);
  const filteredIcons = iconOptions.filter((option) =>
    `${option.label} ${option.key}`.toLowerCase().includes(iconQuery.toLowerCase()),
  );
  const selectedIcon =
    iconOptions.find((option) => option.key === iconKey) ?? iconOptions[iconOptions.length - 1]!;
  const SelectedIcon = selectedIcon.Icon;
  function close() {
    if (isDirty && !window.confirm('Discard unsaved skill changes?')) return;
    reset();
    onClose();
  }
  return (
    <div className="skill-dialog-backdrop">
      <form
        className="skill-editor"
        onSubmit={handleSubmit(onSave)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') close();
        }}
      >
        <div className="editor-card-heading">
          <div>
            <h2>{skill?.id ? 'Edit skill' : 'Add skill'}</h2>
            <p>Choose a category and edit the public skill details.</p>
          </div>
          <button type="button" className="icon-button" aria-label="Close editor" onClick={close}>
            <X size={17} />
          </button>
        </div>
        <label className="skill-field">
          Skill name
          <input {...register('name')} autoFocus />
          {errors.name && <small className="field-error">{errors.name.message}</small>}
        </label>
        <label className="skill-field">
          Slug
          <input
            {...register('slug')}
            onChange={(event) => {
              setManualSlug(true);
              setValue('slug', event.target.value, { shouldDirty: true });
            }}
          />
          {errors.slug && <small className="field-error">{errors.slug.message}</small>}
        </label>
        <label className="skill-field">
          Category
          <select {...register('categoryId')}>
            <option value="">Choose a category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          {errors.categoryId && <small className="field-error">{errors.categoryId.message}</small>}
        </label>
        <label className="skill-field">
          Description
          <textarea rows={3} maxLength={300} {...register('description')} />
        </label>
        <div className="skill-field">
          <span>Technology icon</span>
          <div className="icon-preview">
            <SelectedIcon size={20} /> {selectedIcon.label}
          </div>
          <label className="skill-search">
            <Search size={14} />
            <input
              aria-label="Search technology icons"
              placeholder="Find an icon"
              value={iconQuery}
              onChange={(event) => setIconQuery(event.target.value)}
            />
          </label>
          <div className="icon-picker">
            {filteredIcons.map(({ key, label, Icon }) => (
              <button
                type="button"
                className={key === iconKey ? 'selected' : ''}
                key={key}
                onClick={() => setValue('iconKey', key, { shouldDirty: true })}
              >
                <Icon size={16} />
                <span>{label}</span>
                {key === iconKey && <Check size={13} />}
              </button>
            ))}
          </div>
          <input type="hidden" {...register('iconKey')} />
        </div>
        <div className="skill-form-row">
          <label className="skill-field">
            Display order
            <input type="number" min="0" {...register('displayOrder', { valueAsNumber: true })} />
          </label>
          <label className="skill-toggle">
            <input type="checkbox" {...register('isVisible')} /> Visible on portfolio
          </label>
        </div>
        <div className="editor-actions">
          <button type="button" className="admin-quiet" onClick={close}>
            Cancel
          </button>
          <button className="admin-primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save skill'}
          </button>
        </div>
      </form>
    </div>
  );
}

function CategoryEditor({
  category,
  categories,
  busy,
  onClose,
  onSave,
}: {
  category: SkillCategory | null;
  categories: SkillCategory[];
  busy: boolean;
  onClose: () => void;
  onSave: (values: CategoryFormValues) => void;
}) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isDirty },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: category?.name ?? '',
      slug: category?.slug ?? '',
      description: category?.description ?? '',
      displayOrder: category?.displayOrder ?? categories.length,
      isVisible: category?.isVisible ?? true,
    },
  });
  const name = watch('name');
  const [manualSlug, setManualSlug] = useState(Boolean(category?.slug));
  useEffect(() => {
    if (!manualSlug) setValue('slug', slugify(name), { shouldDirty: true });
  }, [name, manualSlug, setValue]);
  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDirty]);
  function close() {
    if (isDirty && !window.confirm('Discard unsaved category changes?')) return;
    reset();
    onClose();
  }
  return (
    <div className="skill-dialog-backdrop">
      <form className="skill-editor" onSubmit={handleSubmit(onSave)}>
        <div className="editor-card-heading">
          <div>
            <h2>{category?.id ? 'Edit category' : 'Add category'}</h2>
            <p>Categories organize visible skills on the portfolio.</p>
          </div>
          <button type="button" className="icon-button" aria-label="Close editor" onClick={close}>
            <X size={17} />
          </button>
        </div>
        <label className="skill-field">
          Name
          <input {...register('name')} autoFocus />
          {errors.name && <small className="field-error">{errors.name.message}</small>}
        </label>
        <label className="skill-field">
          Slug
          <input
            {...register('slug')}
            onChange={(event) => {
              setManualSlug(true);
              setValue('slug', event.target.value, { shouldDirty: true });
            }}
          />
          {errors.slug && <small className="field-error">{errors.slug.message}</small>}
        </label>
        <label className="skill-field">
          Description
          <textarea rows={3} maxLength={300} {...register('description')} />
        </label>
        <div className="skill-form-row">
          <label className="skill-field">
            Display order
            <input type="number" min="0" {...register('displayOrder', { valueAsNumber: true })} />
          </label>
          <label className="skill-toggle">
            <input type="checkbox" {...register('isVisible')} /> Visible on portfolio
          </label>
        </div>
        <div className="editor-actions">
          <button type="button" className="admin-quiet" onClick={close}>
            Cancel
          </button>
          <button className="admin-primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save category'}
          </button>
        </div>
      </form>
    </div>
  );
}
