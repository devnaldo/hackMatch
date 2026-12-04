import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const apiMocks = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  delete: vi.fn(),
}));

vi.mock('../api', () => ({
  default: apiMocks,
  clearApiCache: vi.fn(),
  setSessionExpiryHandler: vi.fn(),
}));

import UserProfilePage from '../pages/UserProfilePage';
import { useAuthStore } from '../store/authStore';

const target = {
  _id: 'target',
  id: 'target',
  name: 'Marcus Lee',
  college: 'Stanford',
  branch: 'CS',
  bio: 'Backend engineer who likes reliable APIs.',
  skills: ['Node.js', 'Rust'],
  experience: 'advanced' as const,
  isAvailable: true,
  hasAvatar: false,
  followerCount: 2,
  followingCount: 1,
  isFollowing: false,
};

const follower = {
  _id: 'aisha',
  id: 'aisha',
  name: 'Aisha Rahman',
  college: 'MIT',
  branch: 'EECS',
  bio: '',
  skills: ['React'],
  experience: 'advanced' as const,
  isAvailable: true,
  hasAvatar: false,
};

function renderProfile() {
  return render(
    <MemoryRouter initialEntries={['/profile/target']}>
      <Routes>
        <Route path="/profile/:id" element={<UserProfilePage />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  apiMocks.get.mockReset();
  apiMocks.post.mockReset();
  apiMocks.delete.mockReset();

  apiMocks.get.mockImplementation((url: string) => {
    if (url === '/users/target/followers') {
      return Promise.resolve({
        data: {
          data: {
            users: [follower],
            pagination: { total: 1, page: 1, limit: 12, pages: 1 },
          },
        },
      });
    }
    return Promise.resolve({ data: { data: target } });
  });
  apiMocks.post.mockResolvedValue({ data: { data: { isFollowing: true } } });
  apiMocks.delete.mockResolvedValue({ data: { data: { isFollowing: false } } });

  useAuthStore.setState({
    user: {
      ...follower,
      _id: 'viewer',
      id: 'viewer',
      name: 'Viewer User',
    },
    token: 'token',
    isAuthenticated: true,
    initialized: true,
  });
});

describe('UserProfilePage follows', () => {
  it('follows and unfollows another profile and updates the counts', async () => {
    const user = userEvent.setup();
    renderProfile();

    const followButton = await screen.findByRole('button', { name: 'Follow' });
    expect(screen.getByText('2').closest('button')).toHaveTextContent('Followers');

    await user.click(followButton);
    await waitFor(() => expect(apiMocks.post).toHaveBeenCalledWith('/users/target/follow'));
    expect(await screen.findByRole('button', { name: 'Following' })).toBeInTheDocument();
    expect(screen.getByText('3').closest('button')).toHaveTextContent('Followers');

    await user.click(screen.getByRole('button', { name: 'Following' }));
    await waitFor(() => expect(apiMocks.delete).toHaveBeenCalledWith('/users/target/follow'));
    expect(await screen.findByRole('button', { name: 'Follow' })).toBeInTheDocument();
  });

  it('opens the paginated followers list', async () => {
    const user = userEvent.setup();
    renderProfile();

    await screen.findByRole('button', { name: 'Follow' });
    await user.click(screen.getByRole('button', { name: /Followers/ }));

    expect(await screen.findByRole('dialog', { name: 'Followers' })).toBeInTheDocument();
    expect(await screen.findByText('Aisha Rahman')).toBeInTheDocument();
    expect(apiMocks.get).toHaveBeenCalledWith(
      '/users/target/followers',
      expect.objectContaining({ params: { page: 1, limit: 12 } })
    );

    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog', { name: 'Followers' })).not.toBeInTheDocument();
  });

  it('does not show a follow button on your own profile', async () => {
    useAuthStore.setState({ user: { ...target, _id: 'viewer', id: 'viewer' } });
    apiMocks.get.mockResolvedValue({ data: { data: { ...target, _id: 'viewer', id: 'viewer' } } });

    renderProfile();

    expect(await screen.findByRole('link', { name: 'Edit profile' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Follow' })).not.toBeInTheDocument();
  });
});
