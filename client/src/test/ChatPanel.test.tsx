import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const apiMocks = vi.hoisted(() => ({ get: vi.fn() }));

const socketCtl = vi.hoisted(() => {
  const handlers: Record<string, (...args: unknown[]) => void> = {};
  const state = {
    ack: { ok: true } as { ok: boolean; error?: string },
    connected: true,
  };

  const socket = {
    connected: true,
    on: vi.fn((event: string, handler: (...args: unknown[]) => void) => {
      handlers[event] = handler;
    }),
    off: vi.fn((event: string) => {
      delete handlers[event];
    }),
    emit: vi.fn((event: string, _payload?: unknown, ack?: (response: unknown) => void) => {
      if (event === 'chat:message' && ack) ack(state.ack);
    }),
    connect: vi.fn(),
  };

  return {
    handlers,
    state,
    socket,
    connectSocket: vi.fn(async () => socket),
    getSocket: vi.fn(() => socket),
  };
});

vi.mock('../api', () => ({ default: { get: apiMocks.get } }));
vi.mock('../lib/socket', () => ({
  connectSocket: socketCtl.connectSocket,
  getSocket: socketCtl.getSocket,
}));

import ChatPanel from '../components/ChatPanel';

const sender = {
  _id: 'priya',
  id: 'priya',
  name: 'Priya Menon',
  college: 'MIT',
  branch: '',
  bio: '',
  skills: [],
  experience: 'advanced',
  isAvailable: true,
  hasAvatar: false,
};

const messages = [
  {
    _id: 'm1',
    id: 'm1',
    teamId: 'team-id',
    sender,
    content: 'Hello from Priya',
    type: 'text',
    createdAt: '2026-01-01T10:00:00.000Z',
  },
];

function clearHandlers() {
  for (const key of Object.keys(socketCtl.handlers)) delete socketCtl.handlers[key];
}

beforeEach(() => {
  clearHandlers();
  apiMocks.get.mockReset();
  socketCtl.connectSocket.mockClear();
  socketCtl.getSocket.mockClear();
  socketCtl.socket.on.mockClear();
  socketCtl.socket.off.mockClear();
  socketCtl.socket.emit.mockClear();
  socketCtl.socket.connected = true;
  socketCtl.state.ack = { ok: true };
  apiMocks.get.mockResolvedValue({
    data: { data: { messages, hasMore: false } },
  });
});

describe('ChatPanel', () => {
  it('loads the latest messages, joins the room, and shows the live state', async () => {
    render(<ChatPanel teamId="team-id" />);

    expect(await screen.findByText('Hello from Priya')).toBeInTheDocument();
    expect(screen.getByText('Priya Menon')).toBeInTheDocument();
    expect(screen.getByText('Live chat')).toBeInTheDocument();
    expect(screen.getByText('Online')).toBeInTheDocument();
    expect(apiMocks.get).toHaveBeenCalledWith(
      '/teams/team-id/messages',
      expect.objectContaining({ params: { limit: 50 } })
    );
    expect(socketCtl.socket.emit).toHaveBeenCalledWith('chat:join', { teamId: 'team-id' });
  });

  it('sends trimmed messages and clears the draft', async () => {
    const user = userEvent.setup();
    render(<ChatPanel teamId="team-id" />);
    await screen.findByText('Hello from Priya');

    const input = screen.getByLabelText('Message your team');
    await user.type(input, 'Hi there');
    await user.click(screen.getByRole('button', { name: 'Send' }));

    await waitFor(() => expect(input).toHaveValue(''));
    expect(socketCtl.socket.emit).toHaveBeenCalledWith(
      'chat:message',
      { teamId: 'team-id', content: 'Hi there' },
      expect.any(Function)
    );
  });

  it('shows a server rate-limit error without clearing the draft', async () => {
    socketCtl.state.ack = { ok: false, error: 'You are sending messages too quickly. Wait a moment.' };
    const user = userEvent.setup();
    render(<ChatPanel teamId="team-id" />);
    await screen.findByText('Hello from Priya');

    const input = screen.getByLabelText('Message your team');
    await user.type(input, 'One more');
    await user.click(screen.getByRole('button', { name: 'Send' }));

    expect(
      await screen.findByText('You are sending messages too quickly. Wait a moment.')
    ).toBeInTheDocument();
    expect(input).toHaveValue('One more');
  });

  it('appends incoming real-time messages for this team', async () => {
    render(<ChatPanel teamId="team-id" />);
    await screen.findByText('Hello from Priya');

    act(() => {
      socketCtl.handlers['chat:new']({
        teamId: 'team-id',
        message: {
          _id: 'm2',
          id: 'm2',
          teamId: 'team-id',
          sender,
          content: 'Live update',
          type: 'text',
          createdAt: '2026-01-01T10:01:00.000Z',
        },
      });
    });

    expect(screen.getByText('Live update')).toBeInTheDocument();
  });
});
