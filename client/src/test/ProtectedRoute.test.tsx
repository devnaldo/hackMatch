import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { useAuthStore } from '../store/authStore';

function renderAtSecret() {
  return render(
    <MemoryRouter initialEntries={['/secret']}>
      <Routes>
        <Route path="/login" element={<div>Login page</div>} />
        <Route
          path="/secret"
          element={
            <ProtectedRoute>
              <div>Secret dashboard</div>
            </ProtectedRoute>
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  useAuthStore.setState({
    user: null,
    token: null,
    isAuthenticated: false,
    initialized: true,
    loading: false,
    error: null,
  });
});

describe('ProtectedRoute', () => {
  it('redirects unauthenticated visitors to login', () => {
    renderAtSecret();
    expect(screen.getByText('Login page')).toBeInTheDocument();
    expect(screen.queryByText('Secret dashboard')).not.toBeInTheDocument();
  });

  it('renders protected content for authenticated users', () => {
    useAuthStore.setState({ isAuthenticated: true, token: 'token' });
    renderAtSecret();
    expect(screen.getByText('Secret dashboard')).toBeInTheDocument();
  });

  it('shows the loading fallback while auth is resolving', () => {
    useAuthStore.setState({ initialized: false });
    const { container } = renderAtSecret();
    expect(container.querySelector('.skeleton')).toBeTruthy();
  });
});
