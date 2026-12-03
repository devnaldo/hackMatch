import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import TeamCard from '../components/TeamCard';
import { Team } from '../types';

const team: Team = {
  _id: '33333333-3333-4333-8333-333333333331',
  teamName: 'Neural Sync',
  description: 'Building a real-time AI pair-programming assistant.',
  leaderId: {
    _id: '11111111-1111-4111-8111-111111111112',
    name: 'Priya Menon',
    email: '',
    college: 'MIT',
    profilePicture: 'https://example.com/avatar.png',
    skills: ['React'],
    experience: 'advanced',
    isAvailable: true,
    teamsJoined: [],
    hackathonsInterested: [],
    badges: [],
    role: 'user',
    isBanned: false,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
  members: [
    { _id: '11111111-1111-4111-8111-111111111112', name: 'Priya Menon' },
    { _id: '11111111-1111-4111-8111-111111111113', name: 'Marcus Lee' },
  ] as any,
  requiredSkills: ['Node.js', 'PostgreSQL'],
  maxSize: 4,
  status: 'open',
  tags: ['AI'],
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

describe('TeamCard', () => {
  it('renders the team name, roster progress and a working link', () => {
    render(
      <MemoryRouter>
        <TeamCard team={team} />
      </MemoryRouter>
    );

    expect(screen.getByText('Neural Sync')).toBeInTheDocument();
    expect(screen.getByText('2/4 open')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '2');

    const link = screen.getByRole('link', { name: /view team/i });
    expect(link).toHaveAttribute('href', '/teams/33333333-3333-4333-8333-333333333331');
  });
});
