import request from 'supertest';
import { describe, it, expect } from 'vitest';
import { app } from '../../server/src/app.js';

describe('Career Tools API Routes', () => {
  it('enforces authentication on /api/career-tools endpoints', async () => {
    const res = await request(app)
      .post('/api/career-tools/skill-taxonomy')
      .send({ skills: ['TypeScript', 'React'] });
    expect(res.status).toBe(401);
  });
});
