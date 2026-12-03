import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ThemeToggle from '../components/ThemeToggle';

beforeEach(() => {
  document.documentElement.dataset.theme = 'dark';
});

describe('ThemeToggle', () => {
  it('switches from dark to light and persists the choice', async () => {
    const user = userEvent.setup();
    render(<ThemeToggle />);

    const button = screen.getByRole('button', { name: /switch to light theme/i });
    await user.click(button);

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('hackmatch-theme')).toBe('light');
    expect(screen.getByRole('button', { name: /switch to dark theme/i })).toBeInTheDocument();
  });
});
