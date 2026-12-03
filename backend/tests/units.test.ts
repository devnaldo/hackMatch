import { describe, it, expect } from 'vitest';
import { parseCorsOrigins } from '../src/config/cors';
import { parseJsonArray, formatUser, formatTeam, formatHackathon, formatMessage, formatNotification } from '../src/utils/formatters';
import { RecommendationEngine } from '../src/services/matchingService';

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

  it('hides private fields unless requested', () => {
    const user = { id: 'u1', name: 'Test', email: 't@example.com', college: 'C', skills: '[]', role: 'user', isBanned: false };
    expect(formatUser(user).email).toBeUndefined();
    expect(formatUser(user, true).email).toBe('t@example.com');
    expect(formatUser(null)).toBeNull();
  });

  it('formats nested entities without private fields', () => {
    expect(formatTeam(null)).toBeNull();
    expect(formatHackathon(null)).toBeNull();
    expect(formatMessage(null)).toBeNull();
    expect(formatNotification(null)).toBeNull();

    const message = formatMessage({ id: 'm1', teamId: 't1', senderId: 's1', content: 'hi', type: 'text', createdAt: new Date() });
    expect(message.senderId.name).toBe('User');
  });
});

describe('recommendation engine', () => {
  it('scores team-user matches across experience levels', () => {
    expect(RecommendationEngine.calculateTeamUserMatchScore(['react'], 'advanced', [])).toBe(75);
    expect(RecommendationEngine.calculateTeamUserMatchScore(['react'], 'advanced', ['react', 'node'])).toBeGreaterThan(40);
    expect(RecommendationEngine.calculateTeamUserMatchScore([], 'beginner', ['rust'])).toBe(40);
    expect(RecommendationEngine.calculateTeamUserMatchScore(['java'], 'intermediate', ['java'])).toBeGreaterThan(40);
  });

  it('scores teammate matches with college bonus and caps', () => {
    const sameCollege = RecommendationEngine.calculateTeammateMatchScore(['react'], ['react'], 'MIT', 'MIT');
    const differentCollege = RecommendationEngine.calculateTeammateMatchScore(['react'], ['react'], 'MIT', 'Stanford');
    expect(sameCollege).toBeGreaterThan(differentCollege);

    expect(RecommendationEngine.calculateTeammateMatchScore([], [], 'MIT', 'MIT')).toBeGreaterThanOrEqual(45);
    expect(RecommendationEngine.calculateTeammateMatchScore(['a'], ['a'], 'MIT', 'MIT')).toBeLessThanOrEqual(98);
  });
});
