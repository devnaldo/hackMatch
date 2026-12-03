import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const { get } = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock('../api', () => ({ default: { get } }));

import HackathonsPage from '../pages/HackathonsPage';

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
  tags: ['AI'],
  isActive: true,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

beforeEach(() => {
  get.mockReset();
});

describe('HackathonsPage', () => {
  it('shows a loading state and then the hackathon list', async () => {
    get.mockResolvedValue({ data: { data: [hackathon] } });

    render(
      <MemoryRouter>
        <HackathonsPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/loading hackathons list/i)).toBeInTheDocument();
    expect(await screen.findByText('NovaHack 2027')).toBeInTheDocument();
  });

  it('shows the empty state when there are no hackathons', async () => {
    get.mockResolvedValue({ data: { data: [] } });

    render(
      <MemoryRouter>
        <HackathonsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('No Hackathons Found')).toBeInTheDocument();
  });
});
