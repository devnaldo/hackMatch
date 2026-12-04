import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

  it('remembers the city filter, shows news, and opens external links safely', async () => {
    get.mockImplementation((url: string) => {
      if (url === '/hackathons/cities') {
        return Promise.resolve({ data: { data: { cities: ['Online', 'Berlin, Germany'] } } });
      }
      if (url === '/hackathons/news') {
        return Promise.resolve({
          data: {
            data: {
              items: [
                {
                  title: 'How to run a calmer hackathon',
                  url: 'https://dev.to/calm-hackathon',
                  publishedAt: new Date().toISOString(),
                  source: 'DEV Community',
                },
              ],
            },
          },
        });
      }
      return Promise.resolve({
        data: {
          data: {
            hackathons: [{ ...hackathon, websiteUrl: 'https://example.com/nova' }],
            pagination,
          },
        },
      });
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <HackathonsPage />
      </MemoryRouter>
    );

    expect(await screen.findByRole('option', { name: 'Berlin, Germany' })).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('City'), 'Berlin, Germany');
    expect(localStorage.getItem('hackmatch_city')).toBe('Berlin, Germany');
    await waitFor(() =>
      expect(get).toHaveBeenCalledWith(
        '/hackathons',
        expect.objectContaining({
          params: expect.objectContaining({ city: 'Berlin, Germany' }),
        })
      )
    );

    expect(await screen.findByText('How to run a calmer hackathon')).toBeInTheDocument();
    const newsLink = screen.getByRole('link', { name: /How to run a calmer hackathon/ });
    expect(newsLink).toHaveAttribute('target', '_blank');
    expect(newsLink.getAttribute('rel')).toContain('noopener');

    const applyLink = screen.getByRole('link', { name: /Apply/ });
    expect(applyLink).toHaveAttribute('href', 'https://example.com/nova');
    expect(applyLink).toHaveAttribute('target', '_blank');
    expect(applyLink.getAttribute('rel')).toContain('noopener');
  });
});
