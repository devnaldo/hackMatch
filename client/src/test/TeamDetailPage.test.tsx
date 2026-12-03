import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('../api', () => ({
  default: { get, post: vi.fn(), put: vi.fn() },
  clearApiCache: vi.fn(),
  setSessionExpiryHandler: vi.fn(),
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
      <Routes><Route path="/teams/:id" element={<TeamDetailPage />} /></Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  get.mockReset();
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
});
