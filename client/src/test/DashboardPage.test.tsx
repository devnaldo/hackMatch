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
      return Promise.resolve({ data: { data: { hackathons: [{
        _id: 'event-1', title: 'NovaHack 2027', date: '2027-02-12',
      }] } } });
    });

    render(<MemoryRouter><DashboardPage /></MemoryRouter>);

    expect(await screen.findByText('Could not load your teams.')).toBeInTheDocument();
    expect(screen.getByText('No pending join requests.')).toBeInTheDocument();
    expect(screen.getByText('NovaHack 2027')).toBeInTheDocument();
    expect(screen.getByText('Feb 12, 2027')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('You are not on a team yet')).toBeInTheDocument();
    await waitFor(() => expect(teamAttempts).toBe(2));
    expect(screen.getByText('NovaHack 2027')).toBeInTheDocument();
  });
});
