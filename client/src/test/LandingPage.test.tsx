import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const { get } = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock('../api', () => ({
  default: { get },
  clearApiCache: vi.fn(),
  setSessionExpiryHandler: vi.fn(),
  API_BASE_URL: 'http://localhost:5000',
}));

import LandingPage from '../pages/LandingPage';
import { useAuthStore } from '../store/authStore';

const hackathon = {
  _id: '22222222-2222-4222-8222-222222222221',
  id: '22222222-2222-4222-8222-222222222221',
  title: 'NovaHack 2027',
  date: '2027-02-12',
  registrationDeadline: '2027-02-05',
  location: 'Online',
  tags: ['AI', 'Web'],
};

beforeEach(() => {
  useAuthStore.setState({
    user: null,
    token: null,
    isAuthenticated: false,
    initialized: true,
    loading: false,
    error: null,
  });
  get.mockResolvedValue({
    data: { data: { hackathons: [hackathon] } },
  });
});

describe('LandingPage', () => {
  it('introduces the product and offers account actions to guests', async () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /find your hackathon team/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create account' })).toHaveAttribute('href', '/register');
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
    expect(screen.queryByRole('link', { name: 'Teams' })).not.toBeInTheDocument();
    expect(await screen.findByText('NovaHack 2027')).toBeInTheDocument();
    expect(screen.getByText('Registration closes Feb 5, 2027')).toBeInTheDocument();
    expect(screen.queryByText(/\$40,000/)).not.toBeInTheDocument();
  });

  it('shows the three how-it-works steps and no invented social proof', async () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    for (const title of ['Create a profile', 'Find a team', 'Build together']) {
      expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    }

    await screen.findByText('NovaHack 2027');
    expect(screen.queryByText(/140\+/)).not.toBeInTheDocument();
    expect(screen.queryByText(/project ideas/i)).not.toBeInTheDocument();
  });

  it('shows the signed-in calls to action after authentication', async () => {
    useAuthStore.setState({
      user: {
        _id: 'u1',
        id: 'u1',
        name: 'Priya Menon',
        college: 'MIT',
        branch: 'EECS',
        bio: '',
        skills: [],
        experience: 'advanced',
        isAvailable: true,
        hasAvatar: false,
      },
      token: 'token',
      isAuthenticated: true,
      initialized: true,
    });

    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: 'Find a team' })).toHaveAttribute('href', '/teams');
    expect(screen.getByRole('link', { name: 'Host a team' })).toHaveAttribute('href', '/teams/create');
    expect(screen.queryByRole('link', { name: 'Create account' })).not.toBeInTheDocument();
  });
});
