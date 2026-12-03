import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('../api', () => ({
  default: { get },
  clearApiCache: vi.fn(),
  setSessionExpiryHandler: vi.fn(),
}));

import { clearAvatarCache, loadAvatar } from '../utils/avatarCache';
import { useAuthStore } from '../store/authStore';

beforeEach(() => {
  localStorage.setItem('hackmatch_token', 'test-token');
  vi.stubGlobal('URL', {
    ...URL,
    createObjectURL: vi.fn(() => 'blob:avatar'),
    revokeObjectURL: vi.fn(),
  });
  get.mockReset();
});

afterEach(() => {
  clearAvatarCache();
  vi.unstubAllGlobals();
});

describe('authenticated avatar cache', () => {
  it('never creates an object URL for a request completing after logout', async () => {
    let resolve!: (value: { data: Blob }) => void;
    get.mockReturnValue(new Promise((done) => { resolve = done; }));

    const pending = loadAvatar('user-id');
    useAuthStore.getState().logout();
    resolve({ data: new Blob(['avatar'], { type: 'image/webp' }) });

    await expect(pending).rejects.toThrow('cancelled');
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    expect(get).toHaveBeenCalledTimes(1);
  });
});
