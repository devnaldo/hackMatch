import { describe, it, expect, vi, afterEach } from 'vitest';
import { z } from 'zod';
import { errorHandler, notFound } from '../src/middleware/error';

function mockResponse() {
  return {
    headersSent: false,
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  } as any;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('error handler', () => {
  it('returns a 400 with details for Zod errors', () => {
    const res = mockResponse();
    let zodError: unknown;
    try {
      z.object({ name: z.string() }).parse({});
    } catch (error) {
      zodError = error;
    }

    errorHandler(zodError, {} as any, res, vi.fn());
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json.mock.calls[0][0].errors.length).toBeGreaterThan(0);
  });

  it('hides internal messages in production', () => {
    const original = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const res = mockResponse();

    errorHandler(new Error('database exploded with secret details'), {} as any, res, vi.fn());
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json.mock.calls[0][0].message).toBe('Internal server error.');

    process.env.NODE_ENV = original;
  });

  it('delegates when headers are already sent', () => {
    const res = mockResponse();
    res.headersSent = true;
    const next = vi.fn();

    errorHandler(new Error('late'), {} as any, res, next);
    expect(next).toHaveBeenCalled();
  });

  it('returns a JSON 404 payload', () => {
    const res = mockResponse();
    notFound({ method: 'GET', originalUrl: '/missing' } as any, res);
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json.mock.calls[0][0].success).toBe(false);
  });
});
