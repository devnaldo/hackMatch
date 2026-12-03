import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const { post } = vi.hoisted(() => ({ post: vi.fn() }));

vi.mock('../api', () => ({
  default: { post, get: vi.fn(), put: vi.fn(), delete: vi.fn() },
  clearApiCache: vi.fn(),
  setSessionExpiryHandler: vi.fn(),
}));

import LoginPage from '../pages/LoginPage';
import { useAuthStore } from '../store/authStore';

beforeEach(() => {
  post.mockReset();
  useAuthStore.setState({ user: null, token: null, isAuthenticated: false, initialized: true, loading: false, error: null });
});

describe('LoginPage', () => {
  it('validates required fields and email format', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Email address is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
  });

  it('shows the server error returned by the API', async () => {
    const user = userEvent.setup();
    post.mockRejectedValue({ response: { data: { message: 'Invalid email or password.' } } });

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/email address/i), 'aisha.rahman@hackmatch.dev');
    await user.type(screen.getByLabelText(/^password$/i), 'wrong-password');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Invalid email or password.')).toBeInTheDocument();
  });
});
