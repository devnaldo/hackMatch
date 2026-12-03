import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { safeNextPath } from '../utils/navigation';

const LoginPage: React.FC = () => {
  const { login, error, loading, clearError, expiredPath } = useAuthStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const nextPath = safeNextPath(searchParams.get('next'));
  const registerLink = `/register?next=${encodeURIComponent(nextPath)}`;

  useEffect(() => {
    clearError();
  }, [clearError]);

  const validate = () => {
    const errors: { email?: string; password?: string } = {};
    if (!email.trim()) {
      errors.email = 'Email address is required';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      errors.email = 'Please provide a valid email format';
    }
    if (!password) {
      errors.password = 'Password is required';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validate()) return;
    if (await login(email.trim().toLowerCase(), password)) {
      navigate(nextPath, { replace: true });
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-56px)] max-w-sm flex-col justify-center px-4 py-12">
      <h1 className="text-xl font-semibold text-fg">Sign in</h1>
      <p className="mt-1 text-sm text-muted">
        {nextPath === '/dashboard' ? 'Find your next hackathon team.' : 'Sign in to continue where you left off.'}
      </p>

      {(searchParams.get('expired') === 'true' || expiredPath !== null) && (
        <p className="mt-4 rounded-lg border border-line bg-subtle p-3 text-sm text-muted">
          Session expired, please sign in again.
        </p>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-danger bg-danger-soft p-3 text-sm text-danger">
          {error}
        </p>
      )}

      <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
        <div>
          <label htmlFor="email" className="label">
            Email address
          </label>
          <input
            id="email"
            type="email"
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (fieldErrors.email) setFieldErrors((current) => ({ ...current, email: undefined }));
            }}
            autoComplete="email"
            className="input"
            placeholder="you@college.edu"
          />
          {fieldErrors.email && <p id="login-email-error" className="mt-1 text-sm text-danger">{fieldErrors.email}</p>}
        </div>

        <div>
          <label htmlFor="password" className="label">
            Password
          </label>
          <input
            id="password"
            type="password"
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              if (fieldErrors.password) setFieldErrors((current) => ({ ...current, password: undefined }));
            }}
            autoComplete="current-password"
            className="input"
            placeholder="••••••••"
          />
          {fieldErrors.password && <p id="login-password-error" className="mt-1 text-sm text-danger">{fieldErrors.password}</p>}
        </div>

        <button type="submit" disabled={loading} className="btn btn-primary w-full">
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <p className="mt-6 text-sm text-muted">
        New here?{' '}
        <Link to={registerLink} className="font-medium text-accent-text hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
};

export default LoginPage;
