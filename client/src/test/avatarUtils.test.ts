import { describe, it, expect } from 'vitest';
import { getAvatarColor, getInitials, validateAvatarFile } from '../utils/avatarUtils';

describe('avatar utilities', () => {
  it('builds initials from the first and last name', () => {
    expect(getInitials('Priya Menon')).toBe('PM');
    expect(getInitials('Priya')).toBe('P');
    expect(getInitials('  ')).toBe('?');
  });

  it('returns a stable color for the same name', () => {
    expect(getAvatarColor('Priya Menon')).toBe(getAvatarColor('Priya Menon'));
    expect(getAvatarColor('Priya Menon')).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('accepts PNG, JPG, and WEBP files', () => {
    for (const type of ['image/png', 'image/jpeg', 'image/webp']) {
      expect(validateAvatarFile(new File(['image'], 'avatar', { type }))).toBeNull();
    }
  });

  it('rejects other formats and original files over 5 MB', () => {
    expect(validateAvatarFile(new File(['gif'], 'avatar.gif', { type: 'image/gif' }))).toBe(
      'Choose a PNG, JPG, or WEBP image.'
    );

    const oversized = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.png', { type: 'image/png' });
    expect(validateAvatarFile(oversized)).toBe('The original image must be smaller than 5 MB.');
  });
});
