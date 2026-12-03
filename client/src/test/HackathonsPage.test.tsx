import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const { get } = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock('../api', () => ({ default: { get } }));

import HackathonsPage from '../pages/HackathonsPage';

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
  tags: ['AI'],
  isActive: true,
};

const pagination = { total: 1, page: 1, limit: 9, pages: 1 };

beforeEach(() => {
  get.mockReset();
});

describe('HackathonsPage', () => {
  it('shows a loading state and then the hackathon list', async () => {
    get.mockResolvedValue({ data: { data: { hackathons: [hackathon], pagination } } });

    const { container } = render(
      <MemoryRouter>
        <HackathonsPage />
      </MemoryRouter>
    );

    expect(container.querySelector('.skeleton')).toBeTruthy();
    expect(await screen.findByText('NovaHack 2027')).toBeInTheDocument();
  });

  it('shows the empty state when there are no hackathons', async () => {
    get.mockResolvedValue({
      data: { data: { hackathons: [], pagination: { ...pagination, total: 0, pages: 0 } } },
    });

    render(
      <MemoryRouter>
        <HackathonsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('No hackathons found')).toBeInTheDocument();
  });
});
