import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { adminRequest } from './lib/admin-api';
import SkillManager from './SkillManager';

vi.mock('./lib/admin-api', () => ({ adminRequest: vi.fn() }));

const requestMock = vi.mocked(adminRequest);
const categoryId = '11111111-1111-4111-8111-111111111111';

describe('skill management', () => {
  beforeEach(() => {
    requestMock.mockReset();
    let categories: Array<Record<string, unknown>> = [];
    requestMock.mockImplementation(async (path: string, options?: RequestInit) => {
      if (path === '/admin/skill-categories' && !options?.method) return categories as never;
      if (path === '/admin/skill-categories' && options?.method === 'POST') {
        categories = [{ id: categoryId, ...JSON.parse(String(options.body)), skills: [] }];
        return categories[0] as never;
      }
      if (path === '/admin/skills' && options?.method === 'POST') {
        const body = JSON.parse(String(options.body));
        categories = categories.map((category) =>
          category.id === body.categoryId
            ? { ...category, skills: [{ id: '22222222-2222-4222-8222-222222222222', ...body }] }
            : category,
        );
        return body as never;
      }
      throw new Error(`Unexpected request: ${path}`);
    });
  });
  afterEach(() => cleanup());

  it('creates a category and skill without exposing category UUIDs', async () => {
    const user = userEvent.setup();
    render(<SkillManager />);
    await user.click(await screen.findByRole('button', { name: 'Add category' }));
    await user.type(screen.getByLabelText('Name'), 'Frontend Development');
    expect((screen.getByLabelText('Slug') as HTMLInputElement).value).toBe('frontend-development');
    await user.click(screen.getByRole('button', { name: 'Save category' }));
    await screen.findAllByText('Frontend Development');

    await user.click(screen.getByRole('button', { name: 'Add skill' }));
    await user.type(screen.getByLabelText('Skill name'), 'React');
    expect((screen.getByLabelText('Slug') as HTMLInputElement).value).toBe('react');
    await user.click(screen.getByRole('button', { name: 'Save skill' }));

    await waitFor(() =>
      expect(requestMock).toHaveBeenCalledWith(
        '/admin/skills',
        expect.objectContaining({ method: 'POST' }),
      ),
    );
    const skillRequest = requestMock.mock.calls.find(
      ([path, options]) => path === '/admin/skills' && options?.method === 'POST',
    );
    expect(JSON.parse(String(skillRequest?.[1]?.body))).toMatchObject({
      name: 'React',
      slug: 'react',
      categoryId,
    });
  });
});
