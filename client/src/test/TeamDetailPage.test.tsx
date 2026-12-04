import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const { get, remove } = vi.hoisted(() => ({ get: vi.fn(), remove: vi.fn() }));
vi.mock('../api', () => ({
  default: { get, post: vi.fn(), put: vi.fn(), delete: remove },
  clearApiCache: vi.fn(),
  setSessionExpiryHandler: vi.fn(),
}));
vi.mock('../components/ChatPanel', () => ({
  default: ({ teamId }: { teamId: string }) => <div>Chat panel for {teamId}</div>,
}));

import TeamDetailPage from '../pages/TeamDetailPage';
import { useAuthStore } from '../store/authStore';

const leader = { _id: 'leader-id', name: 'Priya Menon', college: 'MIT', hasAvatar: false };
const applicant = { _id: 'applicant-id', name: 'Yuki Tanaka', college: 'Tokyo', hasAvatar: false };
const team = {
  _id: 'team-id', teamName: 'Neural Sync', description: 'Build a collaborative editor together.',
  memberCount: 1, maxSize: 4, requiredSkills: [], status: 'open',
  leader, members: [leader], hackathon: null,
};

function openTeam() {
  return render(
    <MemoryRouter initialEntries={['/teams/team-id']}>
      <Routes>
        <Route path="/teams" element={<div>Teams list</div>} />
        <Route path="/teams/:id" element={<TeamDetailPage />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  get.mockReset();
  remove.mockReset();
  remove.mockResolvedValue({ data: { success: true } });
  useAuthStore.setState({
    user: { ...applicant, id: 'applicant-id', branch: '', bio: '', skills: [], experience: 'beginner', isAvailable: true },
    token: 'token', isAuthenticated: true, initialized: true,
  });
});

describe('TeamDetailPage', () => {
  it('shows a pending request after revisiting instead of another submit form', async () => {
    get.mockImplementation((url: string) => Promise.resolve({ data: { data: url.endsWith('/mine') ? { status: 'pending' } : team } }));
    openTeam();
    expect(await screen.findByRole('button', { name: 'Request pending' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Send join request' })).not.toBeInTheDocument();
  });

  it('shows a declined request from the server', async () => {
    get.mockImplementation((url: string) => Promise.resolve({ data: { data: url.endsWith('/mine') ? { status: 'rejected' } : team } }));
    openTeam();
    expect(await screen.findByText(/Declined\. The team leader/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send join request' })).not.toBeInTheDocument();
  });

  it('shows membership when the roster contains the signed-in user', async () => {
    get.mockResolvedValue({ data: { data: { ...team, members: [leader, applicant], memberCount: 2 } } });
    openTeam();
    expect(await screen.findByText(/You are on this team/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send join request' })).not.toBeInTheDocument();
  });

  it('shows the chat tab only to members and opens it from the query string', async () => {
    useAuthStore.setState({
      user: { ...leader, id: 'leader-id', branch: '', bio: '', skills: [], experience: 'advanced', isAvailable: true },
      token: 'token', isAuthenticated: true, initialized: true,
    });
    get.mockImplementation((url: string) =>
      Promise.resolve({ data: { data: url.endsWith(`/requests/team/${team._id}`) ? [] : team } })
    );

    render(
      <MemoryRouter initialEntries={[`/teams/${team._id}?tab=chat`]}>
        <Routes><Route path="/teams/:id" element={<TeamDetailPage />} /></Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole('tab', { name: 'Chat' })).toBeInTheDocument();
    expect(await screen.findByText(`Chat panel for ${team._id}`)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('tab', { name: 'Team info' }));
    expect(screen.getByText(/You are on this team/)).toBeInTheDocument();
    expect(screen.queryByText(`Chat panel for ${team._id}`)).not.toBeInTheDocument();
  });

  it('hides the chat tab from non-members', async () => {
    get.mockImplementation((url: string) =>
      Promise.resolve({ data: { data: url.endsWith('/mine') ? { status: 'pending' } : team } })
    );
    openTeam();
    await screen.findByRole('button', { name: 'Request pending' });
    expect(screen.queryByRole('tab', { name: 'Chat' })).not.toBeInTheDocument();
  });

  it('lets a member leave after confirmation', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    get.mockResolvedValue({ data: { data: { ...team, members: [leader, applicant], memberCount: 2 } } });
    const user = userEvent.setup();

    openTeam();
    await user.click(await screen.findByRole('button', { name: 'Leave team' }));

    expect(confirm).toHaveBeenCalled();
    expect(remove).toHaveBeenCalledWith('/teams/team-id/leave');
    expect(await screen.findByText('Teams list')).toBeInTheDocument();
    confirm.mockRestore();
  });
});
