import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { adminRequest } from './lib/admin-api';
import ContentWorkbenchUI from './ContentWorkbenchUI';

vi.mock('./lib/admin-api', () => ({ adminRequest: vi.fn() }));

const requestMock = vi.mocked(adminRequest);

describe('simple portfolio content editor', () => {
  beforeEach(() => {
    requestMock.mockReset();
    requestMock.mockImplementation(async (path: string) => {
      if (path.startsWith('/admin/')) return [] as never;
      throw new Error(`Unexpected request: ${path}`);
    });
  });
  afterEach(() => cleanup());

  it('creates an education entry with form fields instead of JSON', async () => {
    const user = userEvent.setup();
    render(<ContentWorkbenchUI />);
    await user.selectOptions(await screen.findByLabelText('Content type'), 'education');
    await user.click(await screen.findByRole('button', { name: 'New item' }));
    await user.type(screen.getByLabelText('Institution'), 'Example University');
    await user.type(screen.getByLabelText('Degree'), 'Bachelor of Technology');
    await user.type(screen.getByLabelText('Location'), 'Indore');
    await user.type(screen.getByLabelText('Start date'), '2020-08-01');
    requestMock.mockImplementation(async (path: string, options?: RequestInit) => {
      if (path === '/admin/education' && options?.method === 'POST') return {} as never;
      if (path.startsWith('/admin/')) return [] as never;
      throw new Error(`Unexpected request: ${path}`);
    });
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() =>
      expect(requestMock).toHaveBeenCalledWith(
        '/admin/education',
        expect.objectContaining({ method: 'POST' }),
      ),
    );
    const createCall = requestMock.mock.calls.find(
      ([path, options]) => path === '/admin/education' && options?.method === 'POST',
    );
    const payload = JSON.parse(String(createCall?.[1]?.body));
    expect(payload).toMatchObject({
      institution: 'Example University',
      degree: 'Bachelor of Technology',
      location: 'Indore',
      startDate: '2020-08-01',
    });
    expect(payload).not.toHaveProperty('achievements');
  });
});
