import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import Avatar from '../components/Avatar';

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

  it('renders the cached avatar endpoint when a picture exists', () => {
    const { container } = render(
      <Avatar
        user={{ _id: 'u1', name: 'Priya Menon', hasAvatar: true, updatedAt: '2026-12-03T00:00:00.000Z' }}
        size={40}
      />
    );

    const image = container.querySelector('img');
    expect(image).toHaveAttribute('src', expect.stringContaining('/api/users/u1/avatar?'));
    expect(image).toHaveAttribute('width', '40');
  });
});
