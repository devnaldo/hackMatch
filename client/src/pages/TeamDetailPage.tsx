import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import api from '../api';
import { useAuthStore } from '../store/authStore';
import { Team, TeamRequest } from '../types';
import { errorMessage } from '../utils/format';
import { toast } from '../store/toastStore';
import Avatar from '../components/Avatar';
import SkillBadge from '../components/SkillBadge';
import SkillSelector from '../components/SkillSelector';
import RequestCard from '../components/RequestCard';

const ChatPanel = lazy(() => import('../components/ChatPanel'));

const TeamDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuthStore();
  const [team, setTeam] = useState<Team | null>(null);
  const [requests, setRequests] = useState<TeamRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [myRequestStatus, setMyRequestStatus] = useState<string | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [statusError, setStatusError] = useState(false);
  const [tab, setTab] = useState<'chat' | 'info'>(searchParams.get('tab') === 'chat' ? 'chat' : 'info');
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editMaxSize, setEditMaxSize] = useState(4);
  const [editSkills, setEditSkills] = useState<string[]>([]);
  const [editError, setEditError] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  const loadTeam = useCallback(async () => {
    const response = await api.get(`/teams/${id}`, { cacheTtl: 15000 });
    setTeam(response.data.data);
    return response.data.data as Team;
  }, [id]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await api.get(`/teams/${id}`, { cacheTtl: 15000 });
        if (!cancelled) setTeam(response.data.data);
      } catch (loadError) {
        if (!cancelled) {
          const status = (loadError as { response?: { status?: number } }).response?.status;
          setError(status === 404 ? 'This team could not be found.' : 'Could not load this team.');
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

  const isLeader = Boolean(user && team && team.leader?._id === user._id);
  const isMember = Boolean(user && team?.members.some((member) => member._id === user._id));
  const isFull = Boolean(team && team.memberCount >= team.maxSize);

  const loadMyRequest = useCallback(async () => {
    if (!team || !user || isLeader || isMember) {
      setStatusLoading(false);
      return;
    }
    setStatusLoading(true);
    setStatusError(false);
    try {
      const response = await api.get(`/requests/team/${team._id}/mine`);
      setMyRequestStatus(response.data.data.status);
    } catch {
      setStatusError(true);
    } finally {
      setStatusLoading(false);
    }
  }, [team, user, isLeader, isMember]);

  useEffect(() => {
    loadMyRequest();
  }, [loadMyRequest]);

  const loadRequests = useCallback(async () => {
    if (!team || !isLeader) {
      setRequests([]);
      return;
    }
    try {
      const response = await api.get(`/requests/team/${team._id}`);
      setRequests(response.data.data);
    } catch {
      setRequests([]);
    }
  }, [team, isLeader]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const submitRequest = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!team) return;
    setSending(true);
    setRequestError('');
    try {
      await api.post('/requests', { teamId: team._id, message: message.trim() || undefined });
      setMessage('');
      setMyRequestStatus('pending');
      toast('Join request sent to the team leader.', 'success');
    } catch (submitError) {
      setRequestError(errorMessage(submitError, 'Could not send that request.'));
    } finally {
      setSending(false);
    }
  };

  const respond = async (requestId: string, action: 'accept' | 'reject') => {
    try {
      await api.put(`/requests/${requestId}/respond`, { action });
      toast(action === 'accept' ? 'Teammate added.' : 'Request declined.', 'success');
      await Promise.all([loadTeam(), loadRequests()]);
    } catch (respondError) {
      toast(errorMessage(respondError, 'Could not respond to that request.'), 'error');
    }
  };

  const canChat = Boolean(user && team && (isLeader || isMember));

  const openEditor = () => {
    if (!team) return;
    setEditName(team.teamName);
    setEditDescription(team.description);
    setEditMaxSize(team.maxSize);
    setEditSkills(team.requiredSkills);
    setEditError('');
    setEditOpen(true);
  };

  const saveTeam = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!team) return;
    setEditSaving(true);
    setEditError('');
    try {
      await api.put(`/teams/${team._id}`, {
        teamName: editName.trim(),
        description: editDescription.trim(),
        maxSize: editMaxSize,
        requiredSkills: editSkills,
      });
      await loadTeam();
      toast('Team updated.', 'success');
      setEditOpen(false);
    } catch (saveError) {
      setEditError(errorMessage(saveError, 'Could not update this team.'));
    } finally {
      setEditSaving(false);
    }
  };

  const leaveTeam = async () => {
    if (!team) return;
    if (!window.confirm('Leave this team? You will lose access to its chat.')) return;
    try {
      await api.delete(`/teams/${team._id}/leave`);
      toast('You left the team.', 'success');
      navigate('/teams');
    } catch (leaveError) {
      toast(errorMessage(leaveError, 'Could not leave this team.'), 'error');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="skeleton h-4 w-24" />
        <div className="mt-4 skeleton h-8 w-1/2" />
        <div className="mt-3 skeleton h-4 w-1/3" />
        <div className="mt-8 skeleton h-32 w-full" />
      </div>
    );
  }

  if (error || !team) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <p role="alert" className="rounded-lg border border-danger bg-danger-soft p-3 text-sm text-danger">
          {error || 'This team could not be found.'}
        </p>
        <Link to="/teams" className="mt-4 inline-block text-sm font-medium text-accent-text hover:underline">
          Back to teams
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link to="/teams" className="text-sm text-muted hover:text-fg">
        Back to teams
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className={`tag ${isFull ? '' : 'text-accent-text'}`}>{isFull ? 'Full' : 'Open'}</span>
        <span className="font-mono text-xs text-muted">
          {team.memberCount}/{team.maxSize} members
        </span>
      </div>

      <h1 className="mt-4 text-2xl font-semibold tracking-tight text-fg sm:text-3xl">{team.teamName}</h1>
      {team.hackathon && (
        <p className="mt-1 text-sm text-muted">
          For{' '}
          <Link to={`/hackathons/${team.hackathon._id}`} className="text-accent-text hover:underline">
            {team.hackathon.title}
          </Link>
        </p>
      )}
      {isLeader ? (
        <button type="button" onClick={openEditor} className="btn btn-secondary mt-3">
          Edit team
        </button>
      ) : isMember ? (
        <button type="button" onClick={() => void leaveTeam()} className="btn btn-secondary mt-3">
          Leave team
        </button>
      ) : null}

      <section className="card mt-6 p-6">
        <h2 className="text-sm font-semibold text-fg">About the team</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">{team.description}</p>

        {team.requiredSkills.length > 0 && (
          <div className="mt-5">
            <p className="label">Skills wanted</p>
            <div className="flex flex-wrap gap-1.5">
              {team.requiredSkills.map((skill) => (
                <SkillBadge key={skill} skill={skill} />
              ))}
            </div>
          </div>
        )}
      </section>

      {editOpen && (
        <form onSubmit={saveTeam} className="card mt-6 space-y-4 p-6" aria-labelledby="edit-team">
          <h2 id="edit-team" className="text-sm font-semibold text-fg">
            Edit team
          </h2>
          {editError && (
            <p role="alert" className="rounded-lg border border-danger bg-danger-soft p-2 text-sm text-danger">
              {editError}
            </p>
          )}
          <div>
            <label htmlFor="edit-team-name" className="label">Team name</label>
            <input id="edit-team-name" value={editName} onChange={(event) => setEditName(event.target.value)} className="input" />
          </div>
          <div>
            <label htmlFor="edit-team-description" className="label">Description</label>
            <textarea
              id="edit-team-description"
              value={editDescription}
              onChange={(event) => setEditDescription(event.target.value)}
              maxLength={600}
              className="input"
            />
          </div>
          <div>
            <label htmlFor="edit-team-size" className="label">Team size</label>
            <input
              id="edit-team-size"
              type="number"
              min={2}
              max={8}
              value={editMaxSize}
              onChange={(event) => setEditMaxSize(Number(event.target.value))}
              className="input sm:w-32"
            />
          </div>
          <div>
            <p className="label">Skills wanted</p>
            <SkillSelector selectedSkills={editSkills} onChange={setEditSkills} />
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={editSaving} className="btn btn-primary">
              {editSaving ? 'Saving…' : 'Save team'}
            </button>
            <button type="button" onClick={() => setEditOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      )}

      <section className="mt-8" aria-labelledby="team-members">
        <h2 id="team-members" className="text-lg font-semibold text-fg">
          Members
        </h2>
        <ul className="mt-4 divide-y divide-line rounded-lg border border-line bg-card">
          {team.members.map((member) => (
            <li key={member._id} className="flex items-center gap-3 px-5 py-3">
              <Avatar user={member} size={36} />
              <div className="min-w-0 flex-1">
                <Link to={`/profile/${member._id}`} className="block truncate text-sm font-medium text-fg hover:text-accent-text">
                  {member.name}
                </Link>
                <p className="truncate text-xs text-muted">{member.college}</p>
              </div>
              {member._id === team.leader?._id && <span className="tag">Leader</span>}
            </li>
          ))}
        </ul>
      </section>

      {isLeader && (
        <section className="mt-8" aria-labelledby="team-requests">
          <h2 id="team-requests" className="text-lg font-semibold text-fg">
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
      )}

      {!isMember && !isLeader && (
        <section className="card mt-8 p-6" aria-labelledby="join-team">
          <h2 id="join-team" className="text-sm font-semibold text-fg">
            Join this team
          </h2>

          {!isAuthenticated ? (
            <p className="mt-2 text-sm text-muted">
              <Link to="/login" className="font-medium text-accent-text hover:underline">
                Sign in
              </Link>{' '}
              to send a join request.
            </p>
          ) : statusLoading ? (
            <p className="mt-3 text-sm text-muted" role="status">Checking your request status…</p>
          ) : statusError ? (
            <div role="alert" className="mt-3 flex flex-wrap items-center gap-3 text-sm text-danger">
              Could not check your request status.
              <button type="button" onClick={loadMyRequest} className="btn btn-secondary">Retry</button>
            </div>
          ) : myRequestStatus === 'pending' ? (
            <button type="button" disabled className="btn btn-secondary mt-4">Request pending</button>
          ) : myRequestStatus === 'rejected' ? (
            <p className="mt-3 text-sm text-muted">Declined. The team leader did not accept your request.</p>
          ) : myRequestStatus === 'accepted' ? (
            <p className="mt-3 text-sm text-muted">You are a member. Refresh the page to see the updated roster.</p>
          ) : isFull ? (
            <p className="mt-2 text-sm text-muted">This team is full.</p>
          ) : team.status !== 'open' ? (
            <p className="mt-2 text-sm text-muted">This team is not accepting requests.</p>
          ) : (
            <form className="mt-4 space-y-3" onSubmit={submitRequest}>
              <div>
                <label htmlFor="join-message" className="label">
                  Message to the leader (optional)
                </label>
                <textarea
                  id="join-message"
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  maxLength={300}
                  className="input"
                  placeholder="What can you bring to the team?"
                />
              </div>
              {requestError && (
                <p role="alert" className="text-sm text-danger">
                  {requestError}
                </p>
              )}
              <button type="submit" disabled={sending} className="btn btn-primary">
                {sending ? 'Sending…' : 'Send join request'}
              </button>
            </form>
          )}
        </section>
      )}

      {canChat && (
        <section className="card mt-8 p-4 sm:p-6" aria-label="Team member area">
          <div role="tablist" aria-label="Team member views" className="flex gap-1 border-b border-line">
            <button
              type="button"
              role="tab"
              id="team-tab-chat"
              aria-selected={tab === 'chat'}
              aria-controls="team-panel-chat"
              onClick={() => setTab('chat')}
              className={`-mb-px border-b-2 px-3 py-2 text-sm ${
                tab === 'chat' ? 'border-accent font-medium text-fg' : 'border-transparent text-muted hover:text-fg'
              }`}
            >
              Chat
            </button>
            <button
              type="button"
              role="tab"
              id="team-tab-info"
              aria-selected={tab === 'info'}
              aria-controls="team-panel-info"
              onClick={() => setTab('info')}
              className={`-mb-px border-b-2 px-3 py-2 text-sm ${
                tab === 'info' ? 'border-accent font-medium text-fg' : 'border-transparent text-muted hover:text-fg'
              }`}
            >
              Team info
            </button>
          </div>

          {tab === 'chat' ? (
            <div role="tabpanel" id="team-panel-chat" aria-labelledby="team-tab-chat" className="mt-4">
              <Suspense fallback={<div className="skeleton h-64 w-full" />}>
                <ChatPanel teamId={team._id} />
              </Suspense>
            </div>
          ) : (
            <div role="tabpanel" id="team-panel-info" aria-labelledby="team-tab-info" className="mt-4">
              <p className="rounded-lg border border-line bg-subtle p-3 text-sm text-muted">
                You are on this team.{' '}
                {isLeader
                  ? 'Manage join requests above and keep the roster in sync.'
                  : 'The leader manages new join requests.'}
              </p>
              <button type="button" onClick={() => setTab('chat')} className="btn btn-secondary mt-3">
                Open team chat
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export default TeamDetailPage;
