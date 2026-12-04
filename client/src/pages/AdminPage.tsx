import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, RefreshCw, Shield, ShieldOff, Trash2 } from 'lucide-react';
import api from '../api';
import { useAuthStore } from '../store/authStore';
import { toast } from '../store/toastStore';
import { errorMessage, formatDate, formatRelativeTime } from '../utils/format';
import {
  ApiResponse,
  AuditLogEntry,
  HackathonSummary,
  Pagination as PaginationInfo,
  TeamSummary,
  User,
} from '../types';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';

type Tab = 'hackathons' | 'teams' | 'users' | 'admins' | 'audit';

interface AdminUser extends User {
  email: string;
  isBanned: boolean;
  teamsLed: number;
}

interface SyncStatus {
  lastSyncAt: string | null;
  lastError: string;
  lastDurationMs: number | null;
}

interface HackathonFormState {
  title: string;
  description: string;
  organizer: string;
  date: string;
  endDate: string;
  registrationDeadline: string;
  mode: 'online' | 'offline' | 'hybrid';
  city: string;
  websiteUrl: string;
  prizePool: string;
  tags: string;
  isActive: boolean;
}

const EMPTY_FORM: HackathonFormState = {
  title: '',
  description: '',
  organizer: '',
  date: '',
  endDate: '',
  registrationDeadline: '',
  mode: 'online',
  city: '',
  websiteUrl: '',
  prizePool: '',
  tags: '',
  isActive: true,
};

const TABS: { id: Tab; label: string }[] = [
  { id: 'hackathons', label: 'Hackathons' },
  { id: 'teams', label: 'Teams' },
  { id: 'users', label: 'Users' },
  { id: 'admins', label: 'Admins' },
  { id: 'audit', label: 'Audit log' },
];

const AdminPage: React.FC = () => {
  const { user: currentUser } = useAuthStore();
  const [tab, setTab] = useState<Tab>('hackathons');

  if (currentUser?.role !== 'admin') {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <div className="card p-8 text-center">
          <h1 className="text-xl font-semibold text-fg">Admins only</h1>
          <p className="mt-2 text-sm text-muted">This area is limited to HackMatch administrators.</p>
          <Link to="/dashboard" className="btn btn-primary mt-5">
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight text-fg">Admin</h1>
      <p className="mt-1 text-sm text-muted">Manage hackathons, teams, and people. Actions are recorded in the audit log.</p>

      <div role="tablist" aria-label="Admin sections" className="mt-6 flex flex-wrap gap-1 border-b border-line">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`admin-tab-${item.id}`}
            aria-selected={tab === item.id}
            aria-controls={`admin-panel-${item.id}`}
            onClick={() => setTab(item.id)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm ${
              tab === item.id
                ? 'border-accent font-medium text-fg'
                : 'border-transparent text-muted hover:text-fg'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`admin-panel-${tab}`}
        aria-labelledby={`admin-tab-${tab}`}
        className="mt-6"
      >
        {tab === 'hackathons' && <HackathonsTab />}
        {tab === 'teams' && <TeamsTab />}
        {tab === 'users' && <UsersTab currentUserId={currentUser._id} />}
        {tab === 'admins' && <AdminsTab currentUserId={currentUser._id} />}
        {tab === 'audit' && <AuditTab />}
      </div>
    </div>
  );
};

const SearchInput: React.FC<{ value: string; onChange: (value: string) => void; label: string }> = ({
  value,
  onChange,
  label,
}) => (
  <div className="flex-1">
    <label htmlFor={`admin-search-${label}`} className="label">
      {label}
    </label>
    <input
      id={`admin-search-${label}`}
      type="search"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="input"
      placeholder="Search"
    />
  </div>
);

const HackathonsTab: React.FC = () => {
  const [hackathons, setHackathons] = useState<HackathonSummary[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sync, setSync] = useState<SyncStatus | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<HackathonSummary | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get<ApiResponse<{ hackathons: HackathonSummary[]; pagination: PaginationInfo }>>(
        '/admin/hackathons',
        { params: { page, limit: 10, search: debounced || undefined } }
      );
      setHackathons(response.data.data.hackathons);
      setPagination(response.data.data.pagination);
    } catch (loadError) {
      setHackathons([]);
      setError(errorMessage(loadError, 'Could not load hackathons.'));
    } finally {
      setLoading(false);
    }
  }, [page, debounced]);

  const loadSync = useCallback(async () => {
    try {
      const response = await api.get<ApiResponse<SyncStatus>>('/admin/hackathons/sync-status');
      setSync(response.data.data);
    } catch {
      setSync(null);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    void loadSync();
  }, [loadSync]);

  const runSync = async () => {
    setSyncing(true);
    try {
      const response = await api.post<ApiResponse<{ created: number; updated: number; skipped: number; errors: string[] }>>(
        '/admin/hackathons/sync'
      );
      const data = response.data.data;
      toast(`Sync done: ${data.created} new, ${data.updated} updated, ${data.skipped} skipped.`, 'success');
      if (data.errors.length) toast(data.errors.join('; '), 'error');
      await Promise.all([load(), loadSync()]);
    } catch (syncError) {
      toast(errorMessage(syncError, 'Sync failed.'), 'error');
    } finally {
      setSyncing(false);
    }
  };

  const remove = async (hackathon: HackathonSummary) => {
    if (!window.confirm(`Delete "${hackathon.title}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/admin/hackathons/${hackathon._id}`);
      toast('Hackathon deleted.', 'success');
      await load();
    } catch (deleteError) {
      toast(errorMessage(deleteError, 'Could not delete that hackathon.'), 'error');
    }
  };

  const toggleActive = async (hackathon: HackathonSummary) => {
    try {
      await api.put(`/admin/hackathons/${hackathon._id}`, { isActive: !hackathon.isActive });
      toast(hackathon.isActive ? 'Hackathon hidden.' : 'Hackathon restored.', 'success');
      await load();
    } catch (updateError) {
      toast(errorMessage(updateError, 'Could not update that hackathon.'), 'error');
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-end">
          <SearchInput value={search} onChange={setSearch} label="Search hackathons" />
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void runSync()} disabled={syncing} className="btn btn-secondary">
            <RefreshCw size={15} className={syncing ? 'animate-spin' : ''} />
            {syncing ? 'Syncing…' : 'Sync now'}
          </button>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className="btn btn-primary"
          >
            <Plus size={15} /> New hackathon
          </button>
        </div>
      </div>

      <p className="mt-3 text-xs text-muted" role="status">
        {sync?.lastSyncAt
          ? `Last sync ${formatRelativeTime(sync.lastSyncAt)}${
              sync.lastDurationMs ? ` (${Math.round(sync.lastDurationMs / 1000)}s)` : ''
            }.`
          : 'No sync has run yet.'}
        {sync?.lastError ? ` Last error: ${sync.lastError}` : ''}
      </p>

      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-danger bg-danger-soft p-3 text-sm text-danger">
          {error}
        </p>
      )}

      {formOpen && (
        <HackathonForm
          initial={editing}
          onCancel={() => setFormOpen(false)}
          onSaved={async () => {
            setFormOpen(false);
            await load();
          }}
        />
      )}

      {loading ? (
        <div className="mt-4 space-y-2">
          {[0, 1, 2].map((index) => (
            <div key={index} className="skeleton h-12 w-full" />
          ))}
        </div>
      ) : hackathons.length === 0 ? (
        <div className="mt-4">
          <EmptyState title="No hackathons" description="Create one here or run a sync to import public events." />
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead className="bg-subtle text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-3 py-2 font-medium">Event</th>
                <th className="px-3 py-2 font-medium">Date</th>
                <th className="px-3 py-2 font-medium">Mode</th>
                <th className="px-3 py-2 font-medium">Source</th>
                <th className="px-3 py-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {hackathons.map((hackathon) => (
                <tr key={hackathon._id}>
                  <td className="px-3 py-2">
                    <p className="font-medium text-fg">{hackathon.title}</p>
                    <p className="text-xs text-muted">{hackathon.organizer}</p>
                  </td>
                  <td className="px-3 py-2 text-muted">{formatDate(hackathon.date)}</td>
                  <td className="px-3 py-2 capitalize text-muted">{hackathon.mode}</td>
                  <td className="px-3 py-2 text-xs text-muted">
                    {hackathon.isExternal ? hackathon.source || 'external' : 'manual'}
                    {!hackathon.isActive && <span className="ml-2 tag">Hidden</span>}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(hackathon);
                          setFormOpen(true);
                        }}
                        className="btn btn-secondary !min-h-9 !px-2"
                        aria-label={`Edit ${hackathon.title}`}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleActive(hackathon)}
                        className="btn btn-secondary !min-h-9 !px-2"
                      >
                        {hackathon.isActive ? 'Hide' : 'Restore'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void remove(hackathon)}
                        className="btn btn-secondary !min-h-9 !px-2 text-danger"
                        aria-label={`Delete ${hackathon.title}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pagination && <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />}
    </div>
  );
};

const HackathonForm: React.FC<{
  initial: HackathonSummary | null;
  onCancel: () => void;
  onSaved: () => void;
}> = ({ initial, onCancel, onSaved }) => {
  const [form, setForm] = useState<HackathonFormState>(
    initial
      ? {
          title: initial.title,
          description: initial.description,
          organizer: initial.organizer,
          date: initial.date,
          endDate: initial.endDate || '',
          registrationDeadline: initial.registrationDeadline,
          mode: initial.mode,
          city: initial.city || '',
          websiteUrl: initial.websiteUrl || '',
          prizePool: initial.prizePool,
          tags: initial.tags.join(', '),
          isActive: initial.isActive,
        }
      : EMPTY_FORM
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const update = (key: keyof HackathonFormState, value: string | boolean) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      organizer: form.organizer.trim() || undefined,
      date: form.date,
      endDate: form.endDate || '',
      registrationDeadline: form.registrationDeadline,
      mode: form.mode,
      city: form.city.trim(),
      websiteUrl: form.websiteUrl.trim(),
      prizePool: form.prizePool.trim() || undefined,
      tags: form.tags
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
      isActive: form.isActive,
    };

    try {
      if (initial) {
        await api.put(`/admin/hackathons/${initial._id}`, payload);
        toast('Hackathon updated.', 'success');
      } else {
        await api.post('/admin/hackathons', payload);
        toast('Hackathon created.', 'success');
      }
      onSaved();
    } catch (saveError) {
      setError(errorMessage(saveError, 'Could not save that hackathon.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="card mt-4 space-y-4 p-5">
      <h2 className="text-sm font-semibold text-fg">{initial ? 'Edit hackathon' : 'New hackathon'}</h2>

      {error && (
        <p role="alert" className="rounded-lg border border-danger bg-danger-soft p-2 text-sm text-danger">
          {error}
        </p>
      )}

      <div>
        <label htmlFor="admin-hack-title" className="label">Title</label>
        <input id="admin-hack-title" value={form.title} onChange={(event) => update('title', event.target.value)} className="input" />
      </div>

      <div>
        <label htmlFor="admin-hack-description" className="label">Description</label>
        <textarea
          id="admin-hack-description"
          value={form.description}
          onChange={(event) => update('description', event.target.value)}
          maxLength={2000}
          className="input"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="admin-hack-organizer" className="label">Organizer</label>
          <input id="admin-hack-organizer" value={form.organizer} onChange={(event) => update('organizer', event.target.value)} className="input" />
        </div>
        <div>
          <label htmlFor="admin-hack-mode" className="label">Mode</label>
          <select
            id="admin-hack-mode"
            value={form.mode}
            onChange={(event) => update('mode', event.target.value)}
            className="input"
          >
            <option value="online">Online</option>
            <option value="offline">In person</option>
            <option value="hybrid">Hybrid</option>
          </select>
        </div>
        <div>
          <label htmlFor="admin-hack-date" className="label">Start date</label>
          <input id="admin-hack-date" type="date" value={form.date} onChange={(event) => update('date', event.target.value)} className="input" />
        </div>
        <div>
          <label htmlFor="admin-hack-end" className="label">End date</label>
          <input id="admin-hack-end" type="date" value={form.endDate} onChange={(event) => update('endDate', event.target.value)} className="input" />
        </div>
        <div>
          <label htmlFor="admin-hack-deadline" className="label">Registration deadline</label>
          <input
            id="admin-hack-deadline"
            type="date"
            value={form.registrationDeadline}
            onChange={(event) => update('registrationDeadline', event.target.value)}
            className="input"
          />
        </div>
        <div>
          <label htmlFor="admin-hack-city" className="label">City</label>
          <input id="admin-hack-city" value={form.city} onChange={(event) => update('city', event.target.value)} className="input" placeholder="Online or a city" />
        </div>
        <div>
          <label htmlFor="admin-hack-website" className="label">Official website</label>
          <input id="admin-hack-website" value={form.websiteUrl} onChange={(event) => update('websiteUrl', event.target.value)} className="input" placeholder="https://" />
        </div>
        <div>
          <label htmlFor="admin-hack-prize" className="label">Prize pool</label>
          <input id="admin-hack-prize" value={form.prizePool} onChange={(event) => update('prizePool', event.target.value)} className="input" />
        </div>
      </div>

      <div>
        <label htmlFor="admin-hack-tags" className="label">Tags (comma separated)</label>
        <input id="admin-hack-tags" value={form.tags} onChange={(event) => update('tags', event.target.value)} className="input" />
      </div>

      <label className="flex items-center gap-2 text-sm text-fg">
        <input
          type="checkbox"
          checked={form.isActive}
          onChange={(event) => update('isActive', event.target.checked)}
          className="h-4 w-4 accent-[var(--accent)]"
        />
        Visible to everyone
      </label>

      <div className="flex gap-2">
        <button type="submit" disabled={saving} className="btn btn-primary">
          {saving ? 'Saving…' : initial ? 'Save changes' : 'Create hackathon'}
        </button>
        <button type="button" onClick={onCancel} className="btn btn-secondary">
          Cancel
        </button>
      </div>
    </form>
  );
};

const TeamsTab: React.FC = () => {
  const [teams, setTeams] = useState<TeamSummary[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get<ApiResponse<{ teams: TeamSummary[]; pagination: PaginationInfo }>>('/admin/teams', {
        params: { page, limit: 10, search: debounced || undefined },
      });
      setTeams(response.data.data.teams);
      setPagination(response.data.data.pagination);
    } catch (loadError) {
      setTeams([]);
      setError(errorMessage(loadError, 'Could not load teams.'));
    } finally {
      setLoading(false);
    }
  }, [page, debounced]);

  useEffect(() => {
    void load();
  }, [load]);

  const remove = async (team: TeamSummary) => {
    if (!window.confirm(`Delete team "${team.teamName}"? This also removes its chat.`)) return;
    try {
      await api.delete(`/admin/teams/${team._id}`);
      toast('Team deleted.', 'success');
      await load();
    } catch (deleteError) {
      toast(errorMessage(deleteError, 'Could not delete that team.'), 'error');
    }
  };

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <SearchInput value={search} onChange={setSearch} label="Search teams" />
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-danger bg-danger-soft p-3 text-sm text-danger">
          {error}
        </p>
      )}

      {loading ? (
        <div className="mt-4 space-y-2">
          {[0, 1, 2].map((index) => (
            <div key={index} className="skeleton h-12 w-full" />
          ))}
        </div>
      ) : teams.length === 0 ? (
        <div className="mt-4">
          <EmptyState title="No teams" description="No teams match this search." />
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead className="bg-subtle text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-3 py-2 font-medium">Team</th>
                <th className="px-3 py-2 font-medium">Leader</th>
                <th className="px-3 py-2 font-medium">Members</th>
                <th className="px-3 py-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {teams.map((team) => (
                <tr key={team._id}>
                  <td className="px-3 py-2">
                    <Link to={`/teams/${team._id}`} className="font-medium text-fg hover:text-accent-text">
                      {team.teamName}
                    </Link>
                    <p className="text-xs text-muted">{team.hackathon?.title || 'No hackathon'}</p>
                  </td>
                  <td className="px-3 py-2 text-muted">{team.leader?.name || '—'}</td>
                  <td className="px-3 py-2 text-muted">{team.memberCount}/{team.maxSize}</td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => void remove(team)}
                      className="btn btn-secondary !min-h-9 !px-2 text-danger"
                      aria-label={`Delete ${team.teamName}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pagination && <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />}
    </div>
  );
};

const UsersTab: React.FC<{ currentUserId: string }> = ({ currentUserId }) => {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get<ApiResponse<{ users: AdminUser[]; pagination: PaginationInfo }>>('/admin/users', {
        params: { page, limit: 10, search: debounced || undefined },
      });
      setUsers(response.data.data.users);
      setPagination(response.data.data.pagination);
    } catch (loadError) {
      setUsers([]);
      setError(errorMessage(loadError, 'Could not load users.'));
    } finally {
      setLoading(false);
    }
  }, [page, debounced]);

  useEffect(() => {
    void load();
  }, [load]);

  const remove = async (user: AdminUser) => {
    if (!window.confirm(`Delete ${user.name} (${user.email})? This removes their teams, requests, and messages.`)) return;
    try {
      await api.delete(`/admin/users/${user._id}`);
      toast('User deleted.', 'success');
      await load();
    } catch (deleteError) {
      toast(errorMessage(deleteError, 'Could not delete that user.'), 'error');
    }
  };

  const promote = async (user: AdminUser) => {
    if (!window.confirm(`Promote ${user.name} to admin?`)) return;
    try {
      await api.post(`/admin/users/${user._id}/promote`);
      toast('User promoted to admin.', 'success');
      await load();
    } catch (promoteError) {
      toast(errorMessage(promoteError, 'Could not promote that user.'), 'error');
    }
  };

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <SearchInput value={search} onChange={setSearch} label="Search users" />
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-danger bg-danger-soft p-3 text-sm text-danger">
          {error}
        </p>
      )}

      {loading ? (
        <div className="mt-4 space-y-2">
          {[0, 1, 2].map((index) => (
            <div key={index} className="skeleton h-12 w-full" />
          ))}
        </div>
      ) : users.length === 0 ? (
        <div className="mt-4">
          <EmptyState title="No users" description="No users match this search." />
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[680px] border-collapse text-sm">
            <thead className="bg-subtle text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-3 py-2 font-medium">Person</th>
                <th className="px-3 py-2 font-medium">Role</th>
                <th className="px-3 py-2 font-medium">Teams led</th>
                <th className="px-3 py-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {users.map((user) => (
                <tr key={user._id}>
                  <td className="px-3 py-2">
                    <Link to={`/profile/${user._id}`} className="font-medium text-fg hover:text-accent-text">
                      {user.name}
                    </Link>
                    <p className="text-xs text-muted">{user.email}</p>
                  </td>
                  <td className="px-3 py-2">
                    <span className="tag capitalize">{user.role || 'user'}</span>
                  </td>
                  <td className="px-3 py-2 text-muted">{user.teamsLed}</td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap justify-end gap-1">
                      {user.role !== 'admin' ? (
                        <button
                          type="button"
                          onClick={() => void promote(user)}
                          className="btn btn-secondary !min-h-9 !px-2"
                          aria-label={`Promote ${user.name}`}
                        >
                          <Shield size={14} /> Promote
                        </button>
                      ) : (
                        <span className="tag">Admin</span>
                      )}
                      <button
                        type="button"
                        onClick={() => void remove(user)}
                        disabled={user._id === currentUserId}
                        className="btn btn-secondary !min-h-9 !px-2 text-danger"
                        aria-label={`Delete ${user.name}`}
                        title={user._id === currentUserId ? 'You cannot delete your own account here.' : undefined}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pagination && <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />}
    </div>
  );
};

const AdminsTab: React.FC<{ currentUserId: string }> = ({ currentUserId }) => {
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get<ApiResponse<{ users: AdminUser[] }>>('/admin/users', {
        params: { page: 1, limit: 100 },
      });
      setAdmins(response.data.data.users.filter((user) => user.role === 'admin'));
    } catch (loadError) {
      setAdmins([]);
      setError(errorMessage(loadError, 'Could not load admins.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const demote = async (user: AdminUser) => {
    if (!window.confirm(`Remove admin access from ${user.name}?`)) return;
    try {
      await api.post(`/admin/users/${user._id}/demote`);
      toast('Admin demoted.', 'success');
      await load();
    } catch (demoteError) {
      toast(errorMessage(demoteError, 'Could not demote that admin.'), 'error');
    }
  };

  return (
    <div>
      <p className="text-sm text-muted">Promote people from the Users tab. The last admin cannot be demoted or deleted.</p>

      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-danger bg-danger-soft p-3 text-sm text-danger">
          {error}
        </p>
      )}

      {loading ? (
        <div className="mt-4 skeleton h-16 w-full" />
      ) : (
        <ul className="mt-4 divide-y divide-line rounded-lg border border-line">
          {admins.map((admin) => (
            <li key={admin._id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-fg">
                  {admin.name} {admin._id === currentUserId && <span className="tag ml-1">You</span>}
                </p>
                <p className="truncate text-xs text-muted">{admin.email}</p>
              </div>
              <button
                type="button"
                onClick={() => void demote(admin)}
                disabled={admins.length <= 1}
                className="btn btn-secondary !min-h-9 !px-2"
              >
                <ShieldOff size={14} /> Demote
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const AuditTab: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await api.get<ApiResponse<AuditLogEntry[]>>('/admin/audit');
        if (!cancelled) setLogs(response.data.data);
      } catch (loadError) {
        if (!cancelled) setError(errorMessage(loadError, 'Could not load the audit log.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div>
      <p className="text-sm text-muted">The 50 most recent admin actions.</p>

      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-danger bg-danger-soft p-3 text-sm text-danger">
          {error}
        </p>
      )}

      {loading ? (
        <div className="mt-4 space-y-2">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="skeleton h-10 w-full" />
          ))}
        </div>
      ) : logs.length === 0 ? (
        <div className="mt-4">
          <EmptyState title="No admin actions yet" description="Create, edit, delete, role, and sync actions appear here." />
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-line rounded-lg border border-line">
          {logs.map((log) => (
            <li key={log._id} className="px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-fg">{log.action}</p>
                <span className="font-mono text-xs text-muted">{formatRelativeTime(log.createdAt)}</span>
              </div>
              <p className="mt-0.5 text-xs text-muted">
                {log.actor?.name || 'Deleted admin'} · {log.targetType}
                {log.details ? ` · ${log.details}` : ''}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default AdminPage;
