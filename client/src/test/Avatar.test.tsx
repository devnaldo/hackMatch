import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

const { loadAvatar } = vi.hoisted(() => ({ loadAvatar: vi.fn() }));

vi.mock('../utils/avatarCache', () => ({ loadAvatar }));

import Avatar from '../components/Avatar';

beforeEach(() => {
  loadAvatar.mockReset();
  loadAvatar.mockResolvedValue('blob:avatar-u1');
});

describe('Avatar', () => {
  it('renders stable initials when there is no uploaded picture', () => {
    render(<Avatar user={{ _id: 'u1', name: 'Priya Menon', hasAvatar: false }} />);
    expect(screen.getByText('PM')).toBeInTheDocument();
  });

  it('renders a single initial for a one-word name and a question mark for an empty name', () => {
    const { rerender } = render(<Avatar user={{ _id: 'u2', name: 'Priya', hasAvatar: false }} />);
    expect(screen.getByText('P')).toBeInTheDocument();

    rerender(<Avatar user={{ _id: 'u3', name: '   ', hasAvatar: false }} />);
    expect(screen.getByText('?')).toBeInTheDocument();
  });

  it('loads an authenticated avatar and falls back to initials if it fails', async () => {
    const { container, rerender } = render(
      <Avatar
        user={{ _id: 'u1', name: 'Priya Menon', hasAvatar: true, updatedAt: '2026-12-03T00:00:00.000Z' }}
        size={40}
      />
    );

    await waitFor(() => expect(container.querySelector('img')).toBeTruthy());
    expect(loadAvatar).toHaveBeenCalledWith('u1', '2026-12-03T00:00:00.000Z');
    expect(container.querySelector('img')).toHaveAttribute('src', 'blob:avatar-u1');
    expect(container.querySelector('img')).toHaveAttribute('width', '40');

    loadAvatar.mockRejectedValue(new Error('missing'));
    rerender(<Avatar user={{ _id: 'u2', name: 'No Picture', hasAvatar: true }} />);
    await waitFor(() => expect(screen.getByText('NP')).toBeInTheDocument());
  });
});
