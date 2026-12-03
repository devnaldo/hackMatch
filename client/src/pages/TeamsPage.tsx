import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api';
import { Pagination as PaginationInfo, TeamSummary } from '../types';
import TeamCard from '../components/TeamCard';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';

const TeamsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const hackathonId = searchParams.get('hackathonId') || '';

  const [teams, setTeams] = useState<TeamSummary[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [skill, setSkill] = useState('');
  const [debouncedSkill, setDebouncedSkill] = useState('');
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
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await api.get('/teams', {
          params: {
            page,
            limit: 9,
            search: debouncedSearch || undefined,
            skill: debouncedSkill || undefined,
            hackathonId: hackathonId || undefined,
          },
          cacheTtl: 30000,
        });
        if (cancelled) return;
        setTeams(response.data.data.teams);
        setPagination(response.data.data.pagination);
      } catch {
        if (!cancelled) {
          setTeams([]);
          setError('Could not load teams. Try again in a moment.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, debouncedSkill, hackathonId, page]);

  const clearFilters = () => {
    setSearch('');
    setSkill('');
    setPage(1);
    if (hackathonId) {
      const next = new URLSearchParams(searchParams);
      next.delete('hackathonId');
      setSearchParams(next);
    }
  };

  const hasFilters = Boolean(search || skill || hackathonId);
  const createLink = hackathonId ? `/teams/create?hackathonId=${hackathonId}` : '/teams/create';

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-fg">Teams</h1>
          <p className="mt-1 text-sm text-muted">Find an open roster or start your own.</p>
        </div>
        <Link to={createLink} className="btn btn-primary">
          Host a team
        </Link>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="team-search" className="label">
            Search teams
          </label>
          <input
            id="team-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="input"
            placeholder="Team name or description"
          />
        </div>
        <div className="flex-1">
          <label htmlFor="team-skill" className="label">
            Skill
          </label>
          <input
            id="team-skill"
            type="search"
            value={skill}
            onChange={(event) => setSkill(event.target.value)}
            className="input"
            placeholder="React, Python, UI/UX Design"
          />
        </div>
      </div>

      {hackathonId && (
        <div className="mt-4 flex items-center gap-3 text-sm text-muted">
          <span>Showing teams for the selected hackathon.</span>
          <button type="button" onClick={clearFilters} className="font-medium text-accent-text hover:underline">
            Clear
          </button>
        </div>
      )}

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
              <div className="mt-2 skeleton h-3 w-full" />
              <div className="mt-4 skeleton h-3 w-5/6" />
            </div>
          ))}
        </div>
      ) : teams.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="No teams found"
            description={hasFilters ? 'Try a different search or skill.' : 'No teams have been posted yet.'}
            action={
              hasFilters ? (
                <button type="button" onClick={clearFilters} className="btn btn-secondary">
                  Clear filters
                </button>
              ) : (
                <Link to="/teams/create" className="btn btn-primary">
                  Host a team
                </Link>
              )
            }
          />
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {teams.map((team) => (
              <TeamCard key={team._id} team={team} />
            ))}
          </div>
          {pagination && <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />}
        </>
      )}
    </div>
  );
};

export default TeamsPage;
