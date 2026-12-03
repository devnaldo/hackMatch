import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import TeamCard from '../components/TeamCard';
import { TeamSummary } from '../types';

const leader: TeamSummary['leader'] = {
  _id: '11111111-1111-4111-8111-111111111112',
  id: '11111111-1111-4111-8111-111111111112',
  name: 'Priya Menon',
  college: 'MIT',
  branch: 'EECS',
  bio: '',
  skills: ['React'],
  experience: 'advanced',
  isAvailable: true,
  hasAvatar: false,
};

const team: TeamSummary = {
  _id: '33333333-3333-4333-8333-333333333331',
  id: '33333333-3333-4333-8333-333333333331',
  teamName: 'Neural Sync',
  description: 'Building a real-time AI pair-programming assistant.',
  leader,
  memberCount: 2,
  maxSize: 4,
  requiredSkills: ['Node.js', 'PostgreSQL'],
  hackathon: null,
  status: 'open',
  tags: [],
};

describe('TeamCard', () => {
  it('renders the team name, roster count, leader and a working link', () => {
    render(
      <MemoryRouter>
        <TeamCard team={team} />
      </MemoryRouter>
    );

    expect(screen.getByText('Neural Sync')).toBeInTheDocument();
    expect(screen.getByText('2/4')).toBeInTheDocument();
    expect(screen.getByText('Led by Priya Menon')).toBeInTheDocument();
    expect(screen.getByText('Open')).toBeInTheDocument();

    const links = screen.getAllByRole('link', { name: /neural sync|view team/i });
    expect(links.some((link) => link.getAttribute('href') === '/teams/33333333-3333-4333-8333-333333333331')).toBe(true);
  });
});
