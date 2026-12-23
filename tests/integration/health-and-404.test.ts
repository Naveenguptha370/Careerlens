import request from 'supertest';
import { describe, it, expect } from 'vitest';
import { app } from '../../server/src/app.js';

describe('API Middleware, Correlation ID & 404 Envelope', () => {
  it('attaches X-Request-Id and returns structured 404 on unknown API routes', async () => {
    const res = await request(app).get('/api/non-existent-route-check');
    expect(res.status).toBe(404);
    expect(res.headers['x-request-id']).toBeTruthy();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
  });
});
