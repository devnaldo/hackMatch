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

import RegisterPage from '../pages/RegisterPage';
import { useAuthStore } from '../store/authStore';

beforeEach(() => {
  post.mockReset();
  useAuthStore.setState({ user: null, token: null, isAuthenticated: false, initialized: true, loading: false, error: null });
});

describe('RegisterPage', () => {
  it('requires a full name', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByText('Full name is required')).toBeInTheDocument();
  });

  it('enforces the password number rule', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/^password$/i), 'passwordonly');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText('Password must contain at least one number')).toBeInTheDocument();
  });
});
