import { describe, expect, it } from 'vitest';
import { safeNextPath } from '../utils/navigation';

describe('safeNextPath', () => {
  it('keeps internal paths', () => {
    expect(safeNextPath('/teams?hackathonId=abc')).toBe('/teams?hackathonId=abc');
  });

  it('rejects external, protocol-relative, and auth-loop paths', () => {
    expect(safeNextPath('https://example.com')).toBe('/dashboard');
    expect(safeNextPath('//example.com')).toBe('/dashboard');
    expect(safeNextPath('/login?next=/teams')).toBe('/dashboard');
    expect(safeNextPath('/register')).toBe('/dashboard');
    expect(safeNextPath(null)).toBe('/dashboard');
  });
});
