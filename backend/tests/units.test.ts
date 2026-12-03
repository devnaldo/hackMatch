import { describe, it, expect } from 'vitest';
import { parseCorsOrigins } from '../src/config/cors';
import {
  parseJsonArray,
  formatUserSummary,
  formatUserDetail,
  formatTeamSummary,
  formatTeamDetail,
  formatHackathonSummary,
  formatTeamRequest,
} from '../src/utils/formatters';
import { isValidAvatarDataUrl, parseAvatarDataUrl, AVATAR_MAX_BYTES } from '../src/utils/avatar';

function webpBuffer(size = 32) {
  const buffer = Buffer.alloc(size, 1);
  buffer.write('RIFF', 0, 'ascii');
  buffer.write('WEBP', 8, 'ascii');
  return buffer;
}

describe('parseCorsOrigins', () => {
  it('allows all when unset or wildcard', () => {
    expect(parseCorsOrigins(undefined)).toBe('*');
    expect(parseCorsOrigins('')).toBe('*');
    expect(parseCorsOrigins('   ')).toBe('*');
    expect(parseCorsOrigins('*')).toBe('*');
  });

  it('splits, trims and strips trailing slashes', () => {
    expect(parseCorsOrigins('https://a.example.com/, https://b.example.com')).toEqual([
      'https://a.example.com',
      'https://b.example.com',
    ]);
    expect(parseCorsOrigins(' , ')).toEqual([]);
  });
});

describe('formatters', () => {
  it('parses JSON arrays safely', () => {
    expect(parseJsonArray('["a","b"]')).toEqual(['a', 'b']);
    expect(parseJsonArray('not json')).toEqual([]);
    expect(parseJsonArray('{"a":1}')).toEqual([]);
    expect(parseJsonArray(null)).toEqual([]);
  });

  it('returns compact user summaries and hides private fields', () => {
    const user = {
      id: 'u1',
      name: 'Test User',
      email: 't@example.com',
      college: 'C',
      skills: '["React"]',
      hasAvatar: true,
      experience: 'beginner',
      isAvailable: true,
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    };
    const summary = formatUserSummary(user);
    expect(summary).not.toBeNull();
    expect(summary?.email).toBeUndefined();
    expect(summary?.hasAvatar).toBe(true);
    expect(summary?.skills).toEqual(['React']);
    expect(formatUserDetail(user, true)?.email).toBe('t@example.com');
    expect(formatUserSummary(null)).toBeNull();
  });

  it('formats team summaries without leaking member payloads', () => {
    const team = {
      id: 't1',
      teamName: 'Test Team',
      description: 'A team',
      leader: { id: 'u1', name: 'Leader', college: 'C', skills: '[]', experience: 'advanced', isAvailable: true, hasAvatar: false },
      members: [{ user: { id: 'u1', name: 'Leader' } }],
      maxSize: 4,
      requiredSkills: '["React"]',
      hackathon: { id: 'h1', title: 'NovaHack', date: '2027-02-12' },
      status: 'open',
      tags: '[]',
    };

    const summary = formatTeamSummary(team);
    expect(summary?.memberCount).toBe(1);
    expect(summary?.hackathon?.title).toBe('NovaHack');
    expect((summary as any).members).toBeUndefined();

    const detail = formatTeamDetail(team);
    expect(detail?.members[0].name).toBe('Leader');
    expect(formatTeamSummary(null)).toBeNull();
  });

  it('formats hackathons and requests', () => {
    const hackathon = {
      id: 'h1',
      title: 'NovaHack',
      organizer: 'Nova',
      description: 'A sprint',
      date: '2027-02-12',
      registrationDeadline: '2027-02-05',
      location: 'Online',
      mode: 'online',
      prizePool: '$1',
      minTeamSize: 2,
      maxTeamSize: 4,
      tags: '["AI"]',
      isActive: true,
    };
    expect(formatHackathonSummary(hackathon)?.teamSize.max).toBe(4);
    expect(formatHackathonSummary(null)).toBeNull();

    const request = {
      id: 'r1',
      type: 'join_request',
      sender: { id: 'u1', name: 'Applicant' },
      receiverId: 'u2',
      team: { id: 't1', teamName: 'Team', members: [], requiredSkills: '[]', tags: '[]' },
      status: 'pending',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    };
    expect(formatTeamRequest(request)?.sender?.name).toBe('Applicant');
    expect(formatTeamRequest(null)).toBeNull();
  });
});

describe('avatar validation', () => {
  it('accepts a WEBP data URL under the size limit', () => {
    const dataUrl = `data:image/webp;base64,${webpBuffer().toString('base64')}`;
    expect(isValidAvatarDataUrl(dataUrl)).toBe(true);
    expect(parseAvatarDataUrl(dataUrl)?.length).toBe(32);
  });

  it('rejects other formats, malformed values and oversized images', () => {
    expect(isValidAvatarDataUrl('data:image/png;base64,AAAA')).toBe(false);
    expect(isValidAvatarDataUrl('https://example.com/avatar.webp')).toBe(false);
    expect(isValidAvatarDataUrl(null)).toBe(false);

    const oversized = `data:image/webp;base64,${webpBuffer(AVATAR_MAX_BYTES + 1).toString('base64')}`;
    expect(isValidAvatarDataUrl(oversized)).toBe(false);
  });

  it('rejects a data URL without a WEBP signature', () => {
    const notWebp = `data:image/webp;base64,${Buffer.from('this is not an image').toString('base64')}`;
    expect(isValidAvatarDataUrl(notWebp)).toBe(false);
  });
});
