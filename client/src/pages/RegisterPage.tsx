import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { safeNextPath } from '../utils/navigation';

const LEVELS = ['beginner', 'intermediate', 'advanced'] as const;

const RegisterPage: React.FC = () => {
  const { register, error, loading, clearError } = useAuthStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = safeNextPath(searchParams.get('next'));
  const loginLink = `/login?next=${encodeURIComponent(nextPath)}`;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [college, setCollege] = useState('');
  const [branch, setBranch] = useState('');
  const [experience, setExperience] = useState<(typeof LEVELS)[number]>('beginner');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    clearError();
  }, [clearError]);

  const validate = () => {
    const errors: Record<string, string> = {};
    if (!name.trim()) {
      errors.name = 'Full name is required';
    } else if (name.trim().length < 2) {
      errors.name = 'Name must be at least 2 characters';
    }

    if (!email.trim()) {
      errors.email = 'Email address is required';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      errors.email = 'Please provide a valid email format';
    }

    if (!password) {
      errors.password = 'Password is required';
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters';
    } else if (!/\d/.test(password)) {
      errors.password = 'Password must contain at least one number';
    }

    if (!college.trim()) {
      errors.college = 'College is required';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validate()) return;

    const success = await register({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      college: college.trim(),
      branch: branch.trim() || undefined,
      experience,
    });

    if (success) navigate(nextPath, { replace: true });
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-56px)] max-w-md flex-col justify-center px-4 py-12">
      <h1 className="text-xl font-semibold text-fg">Create an account</h1>
      <p className="mt-1 text-sm text-muted">Add the skills and experience teammates can search for.</p>

      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-danger bg-danger-soft p-3 text-sm text-danger">
          {error}
        </p>
      )}

      <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
        <div>
          <label htmlFor="name" className="label">
            Full name
          </label>
          <input
            id="name"
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={fieldErrors.name ? 'register-name-error' : undefined}
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="name"
            className="input"
            placeholder="Priya Menon"
          />
          {fieldErrors.name && <p id="register-name-error" className="mt-1 text-sm text-danger">{fieldErrors.name}</p>}
        </div>

        <div>
          <label htmlFor="email" className="label">
            Email address
          </label>
          <input
            id="email"
            type="email"
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'register-email-error' : undefined}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            className="input"
            placeholder="you@college.edu"
          />
          {fieldErrors.email && <p id="register-email-error" className="mt-1 text-sm text-danger">{fieldErrors.email}</p>}
        </div>

        <div>
          <label htmlFor="password" className="label">
            Password
          </label>
          <input
            id="password"
            type="password"
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? 'register-password-error' : undefined}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            className="input"
            placeholder="At least 8 characters, one number"
          />
          {fieldErrors.password && <p id="register-password-error" className="mt-1 text-sm text-danger">{fieldErrors.password}</p>}
        </div>

        <div>
          <label htmlFor="college" className="label">
            College
          </label>
          <input
            id="college"
            aria-invalid={Boolean(fieldErrors.college)}
            aria-describedby={fieldErrors.college ? 'register-college-error' : undefined}
            value={college}
            onChange={(event) => setCollege(event.target.value)}
            className="input"
            placeholder="MIT"
          />
          {fieldErrors.college && <p id="register-college-error" className="mt-1 text-sm text-danger">{fieldErrors.college}</p>}
        </div>

        <div>
          <label htmlFor="branch" className="label">
            Branch or field (optional)
          </label>
          <input
            id="branch"
            value={branch}
            onChange={(event) => setBranch(event.target.value)}
            className="input"
            placeholder="Computer Science"
          />
        </div>

        <div>
          <p className="label">Hackathon experience</p>
          <div className="grid grid-cols-3 gap-1 rounded-lg border border-line p-1">
            {LEVELS.map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setExperience(level)}
                className={`rounded-lg py-1.5 text-sm capitalize ${
                  experience === level ? 'bg-accent text-accent-fg' : 'text-muted hover:bg-subtle hover:text-fg'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        <button type="submit" disabled={loading} className="btn btn-primary w-full">
          {loading ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <p className="mt-6 text-sm text-muted">
        Already have an account?{' '}
        <Link to={loginLink} className="font-medium text-accent-text hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
};

export default RegisterPage;
