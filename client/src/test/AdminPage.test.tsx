import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const apiMocks = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  delete: vi.fn(),
}));

vi.mock('../api', () => ({
  default: apiMocks,
  clearApiCache: vi.fn(),
  setSessionExpiryHandler: vi.fn(),
}));

import AdminPage from '../pages/AdminPage';
import { useAuthStore } from '../store/authStore';

const hackathon = {
  _id: 'h1',
  id: 'h1',
  title: 'Admin Summit',
  organizer: 'HackMatch',
  description: 'An admin-created hackathon.',
  date: '2027-08-01',
  endDate: '2027-08-03',
  registrationDeadline: '2027-07-20',
  location: 'Lisbon',
  city: 'Lisbon',
  mode: 'hybrid',
  prizePool: '$5,000',
  websiteUrl: 'https://example.com',
  teamSize: { min: 1, max: 4 },
  tags: ['Test'],
  isActive: true,
  isExternal: false,
  isEditedByAdmin: true,
};

const adminUser = {
  _id: 'u1',
  id: 'u1',
  name: 'HackMatch Admin',
  email: 'admin@hackmatch.dev',
  college: 'HackMatch',
  branch: 'Operations',
  bio: '',
  skills: [],
  experience: 'advanced' as const,
  isAvailable: true,
  hasAvatar: false,
  role: 'admin',
  isBanned: false,
  teamsLed: 0,
};

const newcomer = {
  ...adminUser,
  _id: 'u2',
  id: 'u2',
  name: 'Admin Newcomer',
  email: 'newcomer@example.com',
  role: 'user',
  teamsLed: 1,
};

function signIn(role: 'admin' | 'user' = 'admin') {
  useAuthStore.setState({
    user: {
      ...adminUser,
      role,
      _id: 'u1',
    },
    token: 'token',
    isAuthenticated: true,
    initialized: true,
  });
}

function renderAdmin() {
  return render(
    <MemoryRouter>
      <AdminPage />
    </MemoryRouter>
  );
}

beforeEach(() => {
  apiMocks.get.mockReset();
  apiMocks.post.mockReset();
  apiMocks.put.mockReset();
  apiMocks.delete.mockReset();

  apiMocks.get.mockImplementation((url: string) => {
    if (url === '/admin/hackathons/sync-status') {
      return Promise.resolve({ data: { data: { lastSyncAt: null, lastError: '', lastDurationMs: null } } });
    }
    if (url === '/admin/hackathons') {
      return Promise.resolve({
        data: { data: { hackathons: [hackathon], pagination: { total: 1, page: 1, limit: 10, pages: 1 } } },
      });
    }
    if (url === '/admin/users') {
      return Promise.resolve({
        data: {
          data: {
            users: [adminUser, newcomer],
            pagination: { total: 2, page: 1, limit: 10, pages: 1 },
          },
        },
      });
    }
    if (url === '/admin/teams') {
      return Promise.resolve({
        data: { data: { teams: [], pagination: { total: 0, page: 1, limit: 10, pages: 0 } } },
      });
    }
    return Promise.resolve({ data: { data: [] } });
  });

  apiMocks.delete.mockResolvedValue({ data: { success: true } });
  apiMocks.post.mockResolvedValue({ data: { success: true } });
  apiMocks.put.mockResolvedValue({ data: { success: true } });
});

describe('AdminPage', () => {
  it('blocks non-admins with an explanatory screen', () => {
    signIn('user');
    renderAdmin();

    expect(screen.getByText('Admins only')).toBeInTheDocument();
    expect(screen.queryByRole('tablist', { name: 'Admin sections' })).not.toBeInTheDocument();
  });

  it('deletes a hackathon after confirmation', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    signIn();
    const user = userEvent.setup();
    renderAdmin();

    expect(await screen.findByText('Admin Summit')).toBeInTheDocument();
    expect(screen.getByText('No sync has run yet.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete Admin Summit' }));
    expect(confirm).toHaveBeenCalled();
    await waitFor(() => expect(apiMocks.delete).toHaveBeenCalledWith('/admin/hackathons/h1'));

    confirm.mockRestore();
  });

  it('promotes a user from the Users tab and shows the admin tabs', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    signIn();
    const user = userEvent.setup();
    renderAdmin();

    expect(await screen.findByRole('tab', { name: 'Hackathons' })).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Users' }));

    expect(await screen.findByText('newcomer@example.com')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Promote Admin Newcomer' }));
    await waitFor(() => expect(apiMocks.post).toHaveBeenCalledWith('/admin/users/u2/promote'));

    confirm.mockRestore();
  });
});
