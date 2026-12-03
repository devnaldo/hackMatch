import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const { get } = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock('../api', () => ({
  default: { get },
  API_BASE_URL: 'http://localhost:5000',
}));

import LandingPage from '../pages/LandingPage';

const hackathon = {
  _id: '22222222-2222-4222-8222-222222222221',
  title: 'NovaHack 2027',
  organizer: 'Nova Labs',
  description: 'A 48-hour sprint.',
  date: '2027-02-12',
  registrationDeadline: '2027-02-05',
  location: 'Online',
  mode: 'online',
  prizePool: '$40,000',
  teamSize: { min: 2, max: 4 },
  tags: ['AI', 'Web'],
  isActive: true,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

beforeEach(() => {
  get.mockImplementation((url: string) => {
    if (url.startsWith('/hackathons')) return Promise.resolve({ data: { data: [hackathon] } });
    if (url.startsWith('/teams')) return Promise.resolve({ data: { data: { teams: [], pagination: { total: 4 } } } });
    if (url.startsWith('/ideas')) return Promise.resolve({ data: { data: [{ _id: '1' }, { _id: '2' }] } });
    return Promise.resolve({ data: { data: [] } });
  });
});

describe('LandingPage', () => {
  it('renders the headline and real upcoming hackathons', async () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /find your hackathon team/i })).toBeInTheDocument();
    expect(await screen.findByText('NovaHack 2027')).toBeInTheDocument();
    expect(screen.getByText('Open teams')).toBeInTheDocument();
    expect(screen.getAllByText('Project ideas').length).toBeGreaterThan(0);
  });

  it('does not render invented social-proof numbers', async () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    await screen.findByText('NovaHack 2027');
    expect(screen.queryByText(/140\+/)).not.toBeInTheDocument();
    expect(screen.queryByText(/48 complete teams/i)).not.toBeInTheDocument();
  });
});
