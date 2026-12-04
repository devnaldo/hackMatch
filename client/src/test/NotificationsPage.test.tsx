import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const apiMocks = vi.hoisted(() => ({ get: vi.fn() }));
const storeMocks = vi.hoisted(() => ({
  markAllRead: vi.fn(),
  markRead: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock('../api', () => ({ default: { get: apiMocks.get } }));
vi.mock('../store/notificationStore', () => ({
  useNotificationStore: () => storeMocks,
}));

import NotificationsPage from '../pages/NotificationsPage';

const notifications = [
  {
    _id: 'n1',
    id: 'n1',
    text: 'Your request to join Neural Sync was accepted.',
    type: 'request_accepted',
    link: '/teams/neural',
    groupKey: '',
    count: 1,
    isRead: false,
    createdAt: new Date().toISOString(),
  },
  {
    _id: 'n2',
    id: 'n2',
    text: '3 new messages in GreenLoop',
    type: 'team_chat',
    link: '/teams/green?tab=chat',
    groupKey: 'team_chat:green',
    count: 3,
    isRead: true,
    createdAt: new Date().toISOString(),
  },
];

beforeEach(() => {
  apiMocks.get.mockReset();
  storeMocks.markAllRead.mockReset();
  storeMocks.markRead.mockReset();
  storeMocks.refresh.mockReset();
});

describe('NotificationsPage', () => {
  it('renders notifications, counts updates, and pages through history', async () => {
    apiMocks.get.mockImplementation((_url: string, options?: { params?: { page?: number } }) =>
      Promise.resolve({
        data: {
          data: {
            notifications,
            pagination: { total: 20, page: options?.params?.page || 1, limit: 15, pages: 2 },
          },
        },
      })
    );

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <NotificationsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Your request to join Neural Sync was accepted.')).toBeInTheDocument();
    expect(screen.getByText('3 updates')).toBeInTheDocument();
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() =>
      expect(apiMocks.get).toHaveBeenCalledWith(
        '/notifications',
        expect.objectContaining({ params: expect.objectContaining({ page: 2 }) })
      )
    );
  });

  it('marks one notification read when it is opened', async () => {
    apiMocks.get.mockResolvedValue({
      data: { data: { notifications, pagination: { total: 2, page: 1, limit: 15, pages: 1 } } },
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <NotificationsPage />
      </MemoryRouter>
    );

    await screen.findByText('Your request to join Neural Sync was accepted.');
    await user.click(screen.getByRole('link', { name: /Your request to join Neural Sync/ }));
    expect(storeMocks.markRead).toHaveBeenCalledWith('n1');
  });

  it('marks all notifications read', async () => {
    apiMocks.get.mockResolvedValue({
      data: {
        data: {
          notifications: notifications.map((item) => ({ ...item, isRead: false })),
          pagination: { total: 2, page: 1, limit: 15, pages: 1 },
        },
      },
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <NotificationsPage />
      </MemoryRouter>
    );

    await screen.findByText('Your request to join Neural Sync was accepted.');
    await user.click(screen.getByRole('button', { name: 'Mark all read' }));
    expect(storeMocks.markAllRead).toHaveBeenCalledTimes(1);
  });

  it('shows the empty state when there are no notifications', async () => {
    apiMocks.get.mockResolvedValue({
      data: { data: { notifications: [], pagination: { total: 0, page: 1, limit: 15, pages: 0 } } },
    });

    render(
      <MemoryRouter>
        <NotificationsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('No notifications yet')).toBeInTheDocument();
  });
});
