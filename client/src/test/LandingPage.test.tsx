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
  id: '22222222-2222-4222-8222-222222222221',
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
};

beforeEach(() => {
  get.mockResolvedValue({
    data: { data: { hackathons: [hackathon], pagination: { total: 1, page: 1, limit: 3, pages: 1 } } },
  });
});

describe('LandingPage', () => {
  it('renders one headline, two calls to action, and real upcoming hackathons', async () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /find your hackathon team/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Find a team' })).toHaveAttribute('href', '/teams');
    expect(screen.getByRole('link', { name: 'Host a team' })).toHaveAttribute('href', '/teams/create');
    expect(await screen.findByText('NovaHack 2027')).toBeInTheDocument();
  });

  it('shows the three how-it-works steps and no invented social proof', async () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    for (const title of ['Create a profile', 'Find a team', 'Build together']) {
      expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    }

    await screen.findByText('NovaHack 2027');
    expect(screen.queryByText(/140\+/)).not.toBeInTheDocument();
    expect(screen.queryByText(/project ideas/i)).not.toBeInTheDocument();
  });
});
