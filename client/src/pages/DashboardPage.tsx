import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useAuthStore } from '../store/authStore';
import { HackathonSummary, TeamRequest, TeamSummary } from '../types';
import { toast } from '../store/toastStore';
import { errorMessage } from '../utils/format';
import TeamCard from '../components/TeamCard';
import RequestCard from '../components/RequestCard';
import EmptyState from '../components/EmptyState';

const DashboardPage: React.FC = () => {
  const { user } = useAuthStore();
  const [teams, setTeams] = useState<TeamSummary[]>([]);
  const [requests, setRequests] = useState<TeamRequest[]>([]);
  const [hackathons, setHackathons] = useState<HackathonSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [teamResponse, requestResponse, hackathonResponse] = await Promise.all([
        api.get('/teams', { params: { memberId: user._id, limit: 6 } }),
        api.get('/requests', { params: { direction: 'received', status: 'pending' } }),
        api.get('/hackathons', { params: { upcoming: 'true', limit: 3 }, cacheTtl: 60000 }),
      ]);
      setTeams(teamResponse.data.data.teams);
      setRequests(requestResponse.data.data);
      setHackathons(hackathonResponse.data.data.hackathons);
    } catch (error) {
      toast(errorMessage(error, 'Could not load your dashboard.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const respond = async (requestId: string, action: 'accept' | 'reject') => {
    try {
      await api.put(`/requests/${requestId}/respond`, { action });
      toast(action === 'accept' ? 'Teammate added to your team.' : 'Request declined.', 'success');
      await load();
    } catch (error) {
      toast(errorMessage(error, 'Could not respond to that request.'), 'error');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="skeleton h-7 w-40" />
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <div key={index} className="card p-5">
              <div className="skeleton h-4 w-16" />
              <div className="mt-4 skeleton h-5 w-3/4" />
              <div className="mt-2 skeleton h-3 w-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight text-fg">Dashboard</h1>

      <section aria-labelledby="your-teams">
        <div className="flex items-center justify-between gap-3">
          <h2 id="your-teams" className="text-lg font-semibold text-fg">
            Your teams
          </h2>
          <Link to="/teams/create" className="text-sm font-medium text-accent-text hover:underline">
            Host a team
          </Link>
        </div>

        {teams.length === 0 ? (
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
        {requests.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No pending join requests.</p>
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
          <Link to="/hackathons" className="text-sm font-medium text-accent-text hover:underline">
            View all
          </Link>
        </div>
        {hackathons.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No upcoming hackathons have been listed yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line rounded-lg border border-line bg-card">
            {hackathons.map((hackathon) => (
              <li key={hackathon._id}>
                <Link
                  to={`/hackathons/${hackathon._id}`}
                  className="flex flex-col gap-1 px-5 py-4 transition-colors hover:bg-subtle sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="text-sm font-medium text-fg">{hackathon.title}</span>
                  <span className="font-mono text-xs text-muted">{hackathon.date}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

export default DashboardPage;
