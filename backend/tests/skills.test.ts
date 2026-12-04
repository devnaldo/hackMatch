import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app, auth } from './helpers';
import { MAX_SKILLS, MAX_SKILL_LENGTH, normalizeSkills } from '../src/utils/skills';

const USER = {
  name: 'Skill Tester',
  email: 'skills-tester@example.com',
  password: 'Password123',
  college: 'Test University',
  skills: ['React'],
};

describe('skill normalization', () => {
  it('trims, collapses whitespace, and keeps the first spelling', () => {
    expect(normalizeSkills(['  React ', 'react', 'Node    JS', 'Node JS '])).toEqual({
      skills: ['React', 'Node JS'],
    });
  });

  it('allows letters, numbers, spaces, and + # . -', () => {
    expect(normalizeSkills(['C++', 'C#', 'Node.js', 'UI Design', 'Go-lang'])).toEqual({
      skills: ['C++', 'C#', 'Node.js', 'UI Design', 'Go-lang'],
    });
  });

  it('rejects unsupported characters and overly long skills', () => {
    expect(normalizeSkills(['React!']).error).toBeTypeOf('string');
    expect(normalizeSkills(['x'.repeat(MAX_SKILL_LENGTH + 1)]).error).toBeTypeOf('string');
    expect(normalizeSkills([42]).error).toBeTypeOf('string');
    expect(normalizeSkills('React').error).toBeTypeOf('string');
  });

  it('caps the list at 15 skills', () => {
    const tooMany = Array.from({ length: MAX_SKILLS + 1 }, (_, index) => `Skill ${index}`);
    expect(normalizeSkills(tooMany).error).toBeTypeOf('string');

    const exact = Array.from({ length: MAX_SKILLS }, (_, index) => `Skill ${index}`);
    expect(normalizeSkills(exact).skills).toHaveLength(MAX_SKILLS);
  });

  it('drops empty entries and ignores non-array input', () => {
    expect(normalizeSkills(['React', '   ', '']).skills).toEqual(['React']);
    expect(normalizeSkills(undefined).skills).toEqual([]);
  });
});

describe('custom skills through the API', () => {
  it('normalizes profile skills and rejects invalid values', async () => {
    const registration = await request(app).post('/api/auth/register').send(USER);
    expect(registration.status).toBe(201);
    const token = registration.body.data.token as string;

    const updated = await request(app)
      .put('/api/users/profile')
      .set(auth(token))
      .send({ skills: ['  Rust ', 'rust', 'Node    JS', 'C++'] });
    expect(updated.status).toBe(200);
    expect(updated.body.data.skills).toEqual(['Rust', 'Node JS', 'C++']);

    const invalid = await request(app)
      .put('/api/users/profile')
      .set(auth(token))
      .send({ skills: ['React!'] });
    expect(invalid.status).toBe(400);

    const tooMany = await request(app)
      .put('/api/users/profile')
      .set(auth(token))
      .send({ skills: Array.from({ length: MAX_SKILLS + 1 }, (_, index) => `Skill ${index}`) });
    expect(tooMany.status).toBe(400);
  });

  it('normalizes required skills on team create and edit', async () => {
    const registration = await request(app).post('/api/auth/register').send({
      ...USER,
      email: 'skills-team-owner@example.com',
    });
    const token = registration.body.data.token as string;

    const created = await request(app)
      .post('/api/teams')
      .set(auth(token))
      .send({
        teamName: 'Skillful Builders',
        description: 'A team built to test custom skill normalization.',
        requiredSkills: ['  Figma ', 'figma', 'Public   Speaking'],
      });
    expect(created.status).toBe(201);
    expect(created.body.data.requiredSkills).toEqual(['Figma', 'Public Speaking']);

    const updated = await request(app)
      .put(`/api/teams/${created.body.data._id}`)
      .set(auth(token))
      .send({ requiredSkills: ['C++', 'c++', 'Graphic   Design'] });
    expect(updated.status).toBe(200);
    expect(updated.body.data.requiredSkills).toEqual(['C++', 'Graphic Design']);
  });
});
