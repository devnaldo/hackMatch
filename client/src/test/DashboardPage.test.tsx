import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('../api', () => ({
  default: { get },
  clearApiCache: vi.fn(),
  setSessionExpiryHandler: vi.fn(),
}));

import DashboardPage from '../pages/DashboardPage';
import { useAuthStore } from '../store/authStore';

beforeEach(() => {
  get.mockReset();
  useAuthStore.setState({
    user: {
      _id: 'user-id', id: 'user-id', name: 'Priya Menon', college: 'MIT', branch: '',
      bio: '', skills: [], experience: 'advanced', isAvailable: true, hasAvatar: false,
    },
    token: 'token', isAuthenticated: true, initialized: true,
  });
});

describe('DashboardPage', () => {
  it('keeps healthy sections usable and retries only the failed section', async () => {
    let teamAttempts = 0;
    get.mockImplementation((url: string) => {
      if (url === '/teams') {
        teamAttempts += 1;
        if (teamAttempts === 1) return Promise.reject(new Error('Temporary outage'));
        return Promise.resolve({ data: { data: { teams: [] } } });
      }
      if (url === '/requests') return Promise.resolve({ data: { data: [] } });
      return Promise.resolve({ data: { data: {
        hackathons: [{
          _id: 'event-1', title: 'NovaHack 2027', date: '2027-02-12',
          mode: 'online', teamSize: { min: 2, max: 4 }, organizer: 'Nova Labs',
          description: 'Build developer tools together.', location: 'Online', tags: ['Web'],
        }],
        pagination: { page: 1, pages: 1, total: 1, limit: 6 },
      } } });
    });

    render(<MemoryRouter><DashboardPage /></MemoryRouter>);

    expect(await screen.findByText('Could not load your teams.')).toBeInTheDocument();
    expect(screen.getByText(/No pending join requests/)).toBeInTheDocument();
    expect(screen.getByText('NovaHack 2027')).toBeInTheDocument();
    expect(screen.getByText('Feb 12, 2027')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('You are not on a team yet')).toBeInTheDocument();
    await waitFor(() => expect(teamAttempts).toBe(2));
    expect(screen.getByText('NovaHack 2027')).toBeInTheDocument();
  });

  it('pages through six full event cards without refetching teams or requests', async () => {
    get.mockImplementation((url: string, options?: { params?: { page?: number } }) => {
      if (url === '/teams') return Promise.resolve({ data: { data: { teams: [] } } });
      if (url === '/requests') return Promise.resolve({ data: { data: [] } });
      const page = options?.params?.page || 1;
      return Promise.resolve({ data: { data: {
        hackathons: [{
          _id: `event-${page}`, title: `Event page ${page}`, date: '2027-02-12',
          mode: 'hybrid', teamSize: { min: 2, max: 4 }, organizer: 'Event Lab',
          description: 'Work with a team on a meaningful prototype.', location: 'Online', tags: ['Web'],
        }],
        pagination: { page, pages: 2, total: 12, limit: 6 },
      } } });
    });

    render(<MemoryRouter><DashboardPage /></MemoryRouter>);
    expect(await screen.findByText('Event page 1')).toBeInTheDocument();
    expect(screen.getByText('Work with a team on a meaningful prototype.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByText('Event page 2')).toBeInTheDocument();
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
    expect(get.mock.calls.filter(([url]) => url === '/teams')).toHaveLength(1);
    expect(get.mock.calls.filter(([url]) => url === '/requests')).toHaveLength(1);
  });
});
