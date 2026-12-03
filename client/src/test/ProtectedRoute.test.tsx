import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { useAuthStore } from '../store/authStore';

function LoginLocation() {
  const location = useLocation();
  return <div>Login page {location.search}</div>;
}

function renderAtSecret() {
  return render(
    <MemoryRouter initialEntries={['/secret?tab=teams']}>
      <Routes>
        <Route path="/login" element={<LoginLocation />} />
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
  it('redirects unauthenticated visitors to login with a return path', () => {
    renderAtSecret();
    expect(screen.getByText('Login page ?next=%2Fsecret%3Ftab%3Dteams')).toBeInTheDocument();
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
