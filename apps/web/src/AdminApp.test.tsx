import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { adminRequest } from './lib/admin-api';
import AdminApp from './AdminApp';

vi.mock('./lib/admin-api', () => ({ adminRequest: vi.fn(), clearAdminSession: vi.fn() }));
vi.mock('recharts', async () => {
  const React = await import('react');
  const Container = ({ children }: { children?: React.ReactNode }) =>
    React.createElement('div', null, children);
  const Empty = () => null;
  return {
    ResponsiveContainer: Container,
    BarChart: Container,
    LineChart: Container,
    PieChart: Container,
    Bar: Empty,
    CartesianGrid: Empty,
    Cell: Empty,
    Legend: Empty,
    Line: Empty,
    Pie: Empty,
    Tooltip: Empty,
    XAxis: Empty,
    YAxis: Empty,
  };
});

const requestMock = vi.mocked(adminRequest);
const user = { id: 'admin-1', email: 'owner@example.com', displayName: 'Portfolio Owner' };

function mockLoggedOutApi(loginSucceeds: boolean) {
  requestMock.mockImplementation(async (path: string) => {
    if (path === '/auth/me') throw new Error('Authentication required');
    if (path === '/auth/csrf') return { csrfToken: 'csrf-token' } as never;
    if (path === '/auth/login') {
      if (!loginSucceeds) throw new Error('Invalid email or password');
      return { user } as never;
    }
    if (path === '/admin/profile') return null as never;
    if (path === '/admin/projects') return [] as never;
    throw new Error(`Unexpected request: ${path}`);
  });
}

describe('GP Studio login', () => {
  beforeEach(() => {
    requestMock.mockReset();
  });
  afterEach(() => cleanup());

  it('opens the dashboard after a successful sign in', async () => {
    mockLoggedOutApi(true);
    const userInput = userEvent.setup();
    render(<AdminApp />);

    await userInput.type(await screen.findByLabelText('Email address'), user.email);
    await userInput.type(screen.getByLabelText('Password'), 'correct-password');
    await userInput.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('heading', { name: 'Good work starts here.' })).toBeTruthy();
    expect(requestMock).toHaveBeenCalledWith('/auth/csrf');
    expect(requestMock).toHaveBeenCalledWith(
      '/auth/login',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('shows rejected credentials without entering the workspace', async () => {
    mockLoggedOutApi(false);
    const userInput = userEvent.setup();
    render(<AdminApp />);

    await userInput.type(await screen.findByLabelText('Email address'), user.email);
    await userInput.type(screen.getByLabelText('Password'), 'incorrect-password');
    await userInput.click(screen.getByRole('button', { name: 'Sign in' }));

    expect((await screen.findByRole('alert')).textContent).toContain('Invalid email or password');
  });
});

describe('GP Studio analytics', () => {
  beforeEach(() => {
    requestMock.mockReset();
    requestMock.mockImplementation(async (path: string) => {
      if (path === '/auth/me') return { user } as never;
      if (path === '/admin/profile') return null as never;
      if (path === '/admin/projects') return [] as never;
      if (path === '/admin/analytics/overview')
        return {
          uniqueVisitors: 12,
          totalSessions: 16,
          pageViews: 34,
          avgEngagementSeconds: 52,
          activitySeries: [{ date: '2026-12-12', sessions: 8, pageViews: 20 }],
        } as never;
      if (path === '/admin/analytics/traffic')
        return {
          sources: [{ name: 'DIRECT', count: 9 }],
          devices: [{ name: 'DESKTOP', count: 12 }],
        } as never;
      throw new Error(`Unexpected request: ${path}`);
    });
  });
  afterEach(() => cleanup());

  it('renders visitor analytics as charts and summary metrics', async () => {
    const userInput = userEvent.setup();
    render(<AdminApp />);
    await userInput.click(await screen.findByRole('button', { name: /Inbox & tools/ }));
    await userInput.selectOptions(screen.getByLabelText('Workspace'), 'analytics');

    expect(await screen.findByRole('heading', { name: 'Sessions and page views' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Traffic sources' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Devices' })).toBeTruthy();
    expect(screen.getByText('12')).toBeTruthy();
  });
});
