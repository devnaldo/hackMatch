import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import api from '../api';
import { useAuthStore } from '../store/authStore';
import { HackathonSummary, Pagination as PaginationInfo, TeamRequest, TeamSummary } from '../types';
import { toast } from '../store/toastStore';
import { errorMessage } from '../utils/format';
import TeamCard from '../components/TeamCard';
import RequestCard from '../components/RequestCard';
import EmptyState from '../components/EmptyState';
import HackathonCard from '../components/HackathonCard';
import Pagination from '../components/Pagination';

const SectionSkeleton: React.FC = () => (
  <div className="card mt-4 space-y-3 p-5" role="status" aria-label="Loading section">
    <div className="skeleton h-4 w-1/3" />
    <div className="skeleton h-4 w-2/3" />
  </div>
);

const SectionError: React.FC<{ message: string; onRetry: () => void }> = ({ message, onRetry }) => (
  <div className="card mt-4 flex flex-wrap items-center justify-between gap-3 p-4" role="alert">
    <p className="text-sm text-danger">{message}</p>
    <button type="button" className="btn btn-secondary" onClick={onRetry}>Retry</button>
  </div>
);

const DashboardPage: React.FC = () => {
  const { user } = useAuthStore();
  const [teams, setTeams] = useState<TeamSummary[]>([]);
  const [requests, setRequests] = useState<TeamRequest[]>([]);
  const [hackathons, setHackathons] = useState<HackathonSummary[]>([]);
  const [eventPage, setEventPage] = useState(1);
  const [eventPagination, setEventPagination] = useState<PaginationInfo | null>(null);
  const [loading, setLoading] = useState({ teams: true, requests: true, hackathons: true });
  const [errors, setErrors] = useState({ teams: '', requests: '', hackathons: '' });

  const loadTeams = useCallback(async () => {
    if (!user) return;
    setLoading((current) => ({ ...current, teams: true }));
    setErrors((current) => ({ ...current, teams: '' }));
    try {
      const response = await api.get('/teams', { params: { memberId: user._id, limit: 6 } });
      setTeams(response.data.data.teams);
    } catch {
      setErrors((current) => ({ ...current, teams: 'Could not load your teams.' }));
    } finally {
      setLoading((current) => ({ ...current, teams: false }));
    }
  }, [user]);

  const loadRequests = useCallback(async () => {
    setLoading((current) => ({ ...current, requests: true }));
    setErrors((current) => ({ ...current, requests: '' }));
    try {
      const response = await api.get('/requests', { params: { direction: 'received', status: 'pending' } });
      setRequests(response.data.data);
    } catch {
      setErrors((current) => ({ ...current, requests: 'Could not load join requests.' }));
    } finally {
      setLoading((current) => ({ ...current, requests: false }));
    }
  }, []);

  const loadHackathons = useCallback(async () => {
    setLoading((current) => ({ ...current, hackathons: true }));
    setErrors((current) => ({ ...current, hackathons: '' }));
    try {
      const response = await api.get('/hackathons', {
        params: { upcoming: 'true', page: eventPage, limit: 6 },
        cacheTtl: 60000,
      });
      setHackathons(response.data.data.hackathons);
      setEventPagination(response.data.data.pagination);
    } catch {
      setErrors((current) => ({ ...current, hackathons: 'Could not load upcoming hackathons.' }));
    } finally {
      setLoading((current) => ({ ...current, hackathons: false }));
    }
  }, [eventPage]);

  useEffect(() => {
    loadTeams();
    loadRequests();
  }, [loadTeams, loadRequests]);

  useEffect(() => {
    loadHackathons();
  }, [loadHackathons]);

  const respond = async (requestId: string, action: 'accept' | 'reject') => {
    try {
      await api.put(`/requests/${requestId}/respond`, { action });
      toast(action === 'accept' ? 'Teammate added to your team.' : 'Request declined.', 'success');
      await Promise.all([loadRequests(), loadTeams()]);
    } catch (error) {
      toast(errorMessage(error, 'Could not respond to that request.'), 'error');
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6">
      <div className="rounded-xl border border-line bg-card p-6 sm:p-8">
        <p className="font-mono text-xs uppercase tracking-widest text-accent-text">Your workspace / HackMatch</p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-5">
          <div>
            <h1 className="font-mono text-xs font-medium uppercase tracking-widest text-muted">Dashboard</h1>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-fg sm:text-3xl">
              Ready to build, {user?.name.split(' ')[0]}?
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
              Your teams, incoming requests, and the next events worth showing up for — all in one place.
            </p>
          </div>
          <Link to="/teams" className="btn btn-secondary gap-2">
            Explore teams <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <section aria-labelledby="your-teams">
        <div className="flex items-center justify-between gap-3">
          <h2 id="your-teams" className="text-lg font-semibold text-fg">
            Your teams
          </h2>
          <Link to="/teams/create" className="tap-link text-sm font-medium text-accent-text hover:underline">
            Host a team
          </Link>
        </div>

        {errors.teams ? (
          <SectionError message={errors.teams} onRetry={loadTeams} />
        ) : loading.teams ? (
          <SectionSkeleton />
        ) : teams.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="You are not on a team yet"
              description="Browse open teams or start your own for an upcoming hackathon."
              action={
                <Link to="/teams" className="btn btn-primary">
                  Find a team
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {teams.map((team) => (
              <TeamCard key={team._id} team={team} />
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="join-requests">
        <h2 id="join-requests" className="text-lg font-semibold text-fg">
          Join requests
        </h2>
        {errors.requests ? (
          <SectionError message={errors.requests} onRetry={loadRequests} />
        ) : loading.requests ? (
          <SectionSkeleton />
        ) : requests.length === 0 ? (
          <p className="card mt-4 p-5 text-sm text-muted">No pending join requests. You’re all caught up.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {requests.map((request) => (
              <RequestCard key={request._id} request={request} onRespond={respond} />
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="upcoming-events">
        <div className="flex items-center justify-between gap-3">
          <h2 id="upcoming-events" className="text-lg font-semibold text-fg">
            Upcoming hackathons
          </h2>
          <Link to="/hackathons" className="tap-link text-sm font-medium text-accent-text hover:underline">
            View all
          </Link>
        </div>
        {errors.hackathons ? (
          <SectionError message={errors.hackathons} onRetry={loadHackathons} />
        ) : loading.hackathons ? (
          <SectionSkeleton />
        ) : hackathons.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No upcoming hackathons have been listed yet.</p>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {hackathons.map((hackathon) => (
              <HackathonCard key={hackathon._id} hackathon={hackathon} />
            ))}
          </div>
        )}
        {!errors.hackathons && !loading.hackathons && eventPagination && (
          <Pagination page={eventPagination.page} pages={eventPagination.pages} onChange={setEventPage} />
        )}
      </section>
    </div>
  );
};

export default DashboardPage;
