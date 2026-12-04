import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const mocks = vi.hoisted(() => {
  const markAllRead = vi.fn();
  const markRead = vi.fn();
  const refresh = vi.fn();
  const state = {
    notifications: [] as Array<Record<string, unknown>>,
    unreadCount: 0,
    loading: false,
    loadedOnce: true,
    error: '',
    markAllRead,
    markRead,
    refresh,
  };
  return { state, markAllRead, markRead, refresh };
});

vi.mock('../store/notificationStore', () => ({
  useNotificationStore: () => mocks.state,
}));

import NotificationBell from '../components/NotificationBell';

const notifications = [
  {
    _id: 'n1',
    id: 'n1',
    text: 'Aisha Rahman started following you.',
    type: 'follow',
    link: '/profile/aisha',
    groupKey: '',
    count: 1,
    isRead: false,
    createdAt: new Date().toISOString(),
  },
  {
    _id: 'n2',
    id: 'n2',
    text: '2 new messages in Neural Sync',
    type: 'team_chat',
    link: '/teams/neural?tab=chat',
    groupKey: 'team_chat:neural',
    count: 2,
    isRead: true,
    createdAt: new Date().toISOString(),
  },
];

beforeEach(() => {
  mocks.markAllRead.mockReset();
  mocks.markRead.mockReset();
  mocks.refresh.mockReset();
  mocks.state.notifications = notifications;
  mocks.state.unreadCount = 1;
  mocks.state.loading = false;
});

describe('NotificationBell', () => {
  it('shows the unread badge and opens the latest notifications', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <NotificationBell />
      </MemoryRouter>
    );

    const bell = screen.getByRole('button', { name: 'Notifications, 1 unread' });
    expect(bell).toHaveAttribute('aria-expanded', 'false');

    await user.click(bell);

    expect(screen.getByRole('dialog', { name: 'Notifications' })).toBeInTheDocument();
    expect(screen.getByText('Aisha Rahman started following you.')).toBeInTheDocument();
    expect(screen.getByText('2 new messages in Neural Sync')).toBeInTheDocument();
    expect(bell).toHaveAttribute('aria-expanded', 'true');
    expect(mocks.refresh).toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Mark all read' }));
    expect(mocks.markAllRead).toHaveBeenCalledTimes(1);
  });

  it('marks an unread notification read and closes the panel on Escape', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <NotificationBell />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: 'Notifications, 1 unread' }));
    await user.click(screen.getByRole('link', { name: /Aisha Rahman started following you/ }));
    expect(mocks.markRead).toHaveBeenCalledWith('n1');

    await user.click(screen.getByRole('button', { name: 'Notifications, 1 unread' }));
    expect(screen.getByRole('dialog', { name: 'Notifications' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Notifications' })).not.toBeInTheDocument();
  });

  it('shows an empty state when there are no notifications', async () => {
    mocks.state.notifications = [];
    mocks.state.unreadCount = 0;
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <NotificationBell />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: 'Notifications' }));
    expect(screen.getByText('You are all caught up.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mark all read' })).toBeDisabled();
  });
});
