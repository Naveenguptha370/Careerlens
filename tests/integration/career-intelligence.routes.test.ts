import request from 'supertest';
import { describe, it, expect } from 'vitest';
import { app } from '../../server/src/app.js';

describe('Career Intelligence API Routes', () => {
  it('blocks unauthenticated access to /api/career-intelligence endpoints', async () => {
    const res = await request(app)
      .post('/api/career-intelligence/cover-letter')
      .send({ candidateName: 'Test', targetRole: 'SWE', companyName: 'Acme' });
    expect(res.status).toBe(401);
  });
});
