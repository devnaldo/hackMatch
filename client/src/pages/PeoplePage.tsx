import React, { useEffect, useState } from 'react';
import api from '../api';
import { Pagination as PaginationInfo, User } from '../types';
import UserCard from '../components/UserCard';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';

const PeoplePage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [skill, setSkill] = useState('');
  const [debouncedSkill, setDebouncedSkill] = useState('');
  const [followingOnly, setFollowingOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setDebouncedSkill(skill.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, skill]);

  useEffect(() => {
    setPage(1);
  }, [followingOnly]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await api.get('/users', {
          params: {
            page,
            limit: 9,
            search: debouncedSearch || undefined,
            skill: debouncedSkill || undefined,
            following: followingOnly ? 'true' : undefined,
          },
          cacheTtl: 30000,
        });
        if (cancelled) return;
        setUsers(response.data.data.users);
        setPagination(response.data.data.pagination);
      } catch {
        if (!cancelled) {
          setUsers([]);
          setError('Could not load people. Try again in a moment.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, debouncedSkill, followingOnly, page]);

  const hasFilters = Boolean(search || skill || followingOnly);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight text-fg">People</h1>
      <p className="mt-1 text-sm text-muted">Search teammates by name, college, or skill.</p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="people-search" className="label">
            Search people
          </label>
          <input
            id="people-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="input"
            placeholder="Name, college, or bio"
          />
        </div>
        <div className="flex-1">
          <label htmlFor="people-skill" className="label">
            Skill
          </label>
          <input
            id="people-skill"
            type="search"
            value={skill}
            onChange={(event) => setSkill(event.target.value)}
            className="input"
            placeholder="React, Python, UI Design"
          />
        </div>
      </div>

      <label className="mt-3 flex items-center gap-2 text-sm text-fg">
        <input
          type="checkbox"
          checked={followingOnly}
          onChange={(event) => setFollowingOnly(event.target.checked)}
          className="h-4 w-4 accent-[var(--accent)]"
        />
        Only people I follow
      </label>

      {error && (
        <p role="alert" className="mt-6 rounded-lg border border-danger bg-danger-soft p-3 text-sm text-danger">
          {error}
        </p>
      )}

      {loading ? (
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <div key={index} className="card p-5">
              <div className="flex items-center gap-3">
                <div className="skeleton h-10 w-10 rounded-full" />
                <div className="flex-1">
                  <div className="skeleton h-4 w-3/4" />
                  <div className="mt-2 skeleton h-3 w-1/2" />
                </div>
              </div>
              <div className="mt-4 skeleton h-3 w-full" />
              <div className="mt-2 skeleton h-3 w-5/6" />
            </div>
          ))}
        </div>
      ) : users.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="No people found"
            description={hasFilters ? 'Try a different search or skill.' : 'New profiles will appear here.'}
            action={
              hasFilters ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setSkill('');
                    setFollowingOnly(false);
                    setPage(1);
                  }}
                  className="btn btn-secondary"
                >
                  Clear filters
                </button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {users.map((user) => (
              <UserCard key={user._id} user={user} />
            ))}
          </div>
          {pagination && <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />}
        </>
      )}
    </div>
  );
};

export default PeoplePage;
