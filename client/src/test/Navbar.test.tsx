import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useAuthStore } from '../store/authStore';

beforeEach(() => {
  document.documentElement.dataset.theme = 'light';
  useAuthStore.setState({
    user: null,
    token: null,
    isAuthenticated: false,
    initialized: true,
    loading: false,
    error: null,
  });
});

describe('Navbar', () => {
  it('shows only public actions to guests', () => {
    render(
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: 'HackMatch home' })).toHaveAttribute('href', '/');
    expect(screen.queryByRole('link', { name: 'Teams' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'People' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Sign in' }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: 'Create account' }).length).toBeGreaterThan(0);
  });

  it('shows the app links once a verified user is signed in', () => {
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
        <Navbar />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: 'HackMatch home' })).toHaveAttribute('href', '/dashboard');
    expect(screen.getByRole('link', { name: 'Hackathons' })).toHaveAttribute('href', '/hackathons');
    expect(screen.getByRole('link', { name: 'Teams' })).toHaveAttribute('href', '/teams');
    expect(screen.getByRole('link', { name: 'People' })).toHaveAttribute('href', '/people');
    expect(screen.queryByRole('link', { name: 'Create account' })).not.toBeInTheDocument();
  });
});
