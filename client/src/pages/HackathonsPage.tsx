import React, { useEffect, useState } from 'react';
import api from '../api';
import { HackathonNewsItem, HackathonSummary, Pagination as PaginationInfo } from '../types';
import HackathonCard from '../components/HackathonCard';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import { formatRelativeTime } from '../utils/format';

const MODES = [
  { value: '', label: 'All modes' },
  { value: 'online', label: 'Online' },
  { value: 'offline', label: 'In person' },
  { value: 'hybrid', label: 'Hybrid' },
];

const CITY_STORAGE_KEY = 'hackmatch_city';

const HackathonsPage: React.FC = () => {
  const [hackathons, setHackathons] = useState<HackathonSummary[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [mode, setMode] = useState('');
  const [city, setCity] = useState(() => localStorage.getItem(CITY_STORAGE_KEY) || '');
  const [cities, setCities] = useState<string[]>([]);
  const [news, setNews] = useState<HackathonNewsItem[]>([]);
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

    api
      .get('/hackathons/cities', { cacheTtl: 300000 })
      .then((response) => {
        if (!cancelled) setCities(response.data?.data?.cities || []);
      })
      .catch(() => {
        if (!cancelled) setCities([]);
      });

    api
      .get('/hackathons/news', { cacheTtl: 600000 })
      .then((response) => {
        if (!cancelled) setNews(response.data?.data?.items || []);
      })
      .catch(() => {
        if (!cancelled) setNews([]);
      });

    return () => {
      cancelled = true;
    };
  }, []);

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
            city: city || undefined,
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
  }, [debouncedSearch, mode, city, page]);

  const changeCity = (value: string) => {
    setCity(value);
    setPage(1);
    if (value) {
      localStorage.setItem(CITY_STORAGE_KEY, value);
    } else {
      localStorage.removeItem(CITY_STORAGE_KEY);
    }
  };

  const clearFilters = () => {
    setSearch('');
    setMode('');
    changeCity('');
  };

  const hasFilters = Boolean(search || mode || city);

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
            placeholder="Event, organizer, or city"
          />
        </div>
        <div className="sm:w-44">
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
        <div className="sm:w-48">
          <label htmlFor="hackathon-city" className="label">
            City
          </label>
          <select id="hackathon-city" value={city} onChange={(event) => changeCity(event.target.value)} className="input">
            <option value="">All cities</option>
            {cities.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
            {city && !cities.includes(city) && <option value={city}>{city}</option>}
          </select>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-6 rounded-lg border border-danger bg-danger-soft p-3 text-sm text-danger">
          {error}
        </p>
      )}

      {news.length > 0 && (
        <section className="card mt-6 p-5" aria-labelledby="hackathon-news">
          <div className="flex items-center justify-between gap-3">
            <h2 id="hackathon-news" className="text-sm font-semibold text-fg">
              Community news
            </h2>
            <span className="font-mono text-xs text-muted">DEV Community</span>
          </div>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {news.map((item) => (
              <li key={item.url}>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-lg border border-line p-3 text-sm hover:bg-subtle"
                >
                  <span className="line-clamp-2 font-medium text-fg">{item.title}</span>
                  <span className="mt-1 block text-xs text-muted">
                    {item.source}
                    {item.publishedAt ? ` · ${formatRelativeTime(item.publishedAt)}` : ''}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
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
            description={hasFilters ? 'Try a different search, mode, or city.' : 'New events will appear here when they are listed.'}
            action={
              hasFilters ? (
                <button type="button" onClick={clearFilters} className="btn btn-secondary">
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
