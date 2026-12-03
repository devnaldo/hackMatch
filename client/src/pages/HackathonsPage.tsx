import React, { useEffect, useState } from 'react';
import api from '../api';
import { HackathonSummary, Pagination as PaginationInfo } from '../types';
import HackathonCard from '../components/HackathonCard';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';

const MODES = [
  { value: '', label: 'All modes' },
  { value: 'online', label: 'Online' },
  { value: 'offline', label: 'In person' },
  { value: 'hybrid', label: 'Hybrid' },
];

const HackathonsPage: React.FC = () => {
  const [hackathons, setHackathons] = useState<HackathonSummary[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [mode, setMode] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await api.get('/hackathons', {
          params: {
            page,
            limit: 9,
            search: debouncedSearch || undefined,
            mode: mode || undefined,
          },
          cacheTtl: 30000,
        });
        if (cancelled) return;
        setHackathons(response.data.data.hackathons);
        setPagination(response.data.data.pagination);
      } catch {
        if (!cancelled) {
          setHackathons([]);
          setError('Could not load hackathons. Try again in a moment.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, mode, page]);

  const hasFilters = Boolean(search || mode);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-fg">Hackathons</h1>
          <p className="mt-1 text-sm text-muted">Pick an event, then find a team that fits.</p>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="hackathon-search" className="label">
            Search hackathons
          </label>
          <input
            id="hackathon-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="input"
            placeholder="Event or organizer"
          />
        </div>
        <div className="sm:w-48">
          <label htmlFor="hackathon-mode" className="label">
            Mode
          </label>
          <select
            id="hackathon-mode"
            value={mode}
            onChange={(event) => {
              setMode(event.target.value);
              setPage(1);
            }}
            className="input"
          >
            {MODES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-6 rounded-lg border border-danger bg-danger-soft p-3 text-sm text-danger">
          {error}
        </p>
      )}

      {loading ? (
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <div key={index} className="card p-5">
              <div className="skeleton h-4 w-16" />
              <div className="mt-4 skeleton h-5 w-3/4" />
              <div className="mt-2 skeleton h-3 w-1/2" />
              <div className="mt-4 skeleton h-3 w-full" />
              <div className="mt-2 skeleton h-3 w-5/6" />
            </div>
          ))}
        </div>
      ) : hackathons.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="No hackathons found"
            description={hasFilters ? 'Try a different search or mode.' : 'New events will appear here when they are listed.'}
            action={
              hasFilters ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setMode('');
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
            {hackathons.map((hackathon) => (
              <HackathonCard key={hackathon._id} hackathon={hackathon} />
            ))}
          </div>
          {pagination && <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />}
        </>
      )}
    </div>
  );
};

export default HackathonsPage;
