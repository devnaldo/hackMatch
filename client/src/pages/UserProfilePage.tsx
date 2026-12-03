import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api';
import { useAuthStore } from '../store/authStore';
import { User } from '../types';
import Avatar from '../components/Avatar';
import SkillBadge from '../components/SkillBadge';

const UserProfilePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user: currentUser } = useAuthStore();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await api.get(`/users/${id}`, { cacheTtl: 30000 });
        if (!cancelled) setUser(response.data.data);
      } catch (loadError) {
        if (!cancelled) {
          const status = (loadError as { response?: { status?: number } }).response?.status;
          setError(status === 404 ? 'This profile could not be found.' : 'Could not load this profile.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <div className="flex items-center gap-4">
          <div className="skeleton h-16 w-16 rounded-full" />
          <div className="flex-1">
            <div className="skeleton h-6 w-1/2" />
            <div className="mt-2 skeleton h-4 w-1/3" />
          </div>
        </div>
        <div className="mt-8 skeleton h-4 w-full" />
        <div className="mt-2 skeleton h-4 w-5/6" />
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <p role="alert" className="rounded-lg border border-danger bg-danger-soft p-3 text-sm text-danger">
          {error || 'This profile could not be found.'}
        </p>
        <Link to="/people" className="mt-4 inline-block text-sm font-medium text-accent-text hover:underline">
          Back to people
        </Link>
      </div>
    );
  }

  const links = [
    { label: 'GitHub', href: user.githubUrl },
    { label: 'LinkedIn', href: user.linkedinUrl },
    { label: 'Portfolio', href: user.portfolioUrl },
  ].filter((link) => Boolean(link.href));

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <Link to="/people" className="text-sm text-muted hover:text-fg">
        Back to people
      </Link>

      <div className="mt-4 flex flex-wrap items-start gap-4">
        <Avatar user={user} size={64} />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight text-fg">{user.name}</h1>
          <p className="mt-1 text-sm text-muted">
            {user.branch ? `${user.branch}, ` : ''}
            {user.college}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="tag capitalize">{user.experience}</span>
            <span className="tag">{user.isAvailable ? 'Open to teams' : 'Not looking right now'}</span>
          </div>
        </div>
        {currentUser?._id === user._id && (
          <Link to="/profile" className="btn btn-secondary">
            Edit profile
          </Link>
        )}
      </div>

      {user.bio && (
        <section className="card mt-8 p-6">
          <h2 className="text-sm font-semibold text-fg">About</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">{user.bio}</p>
        </section>
      )}

      <section className="card mt-4 p-6">
        <h2 className="text-sm font-semibold text-fg">Skills</h2>
        {user.skills.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No skills listed yet.</p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {user.skills.map((skill) => (
              <SkillBadge key={skill} skill={skill} />
            ))}
          </div>
        )}
      </section>

      {links.length > 0 && (
        <section className="card mt-4 p-6">
          <h2 className="text-sm font-semibold text-fg">Links</h2>
          <ul className="mt-2 space-y-1.5">
            {links.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="text-sm font-medium text-accent-text hover:underline"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};

export default UserProfilePage;
