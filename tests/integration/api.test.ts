import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../../server/src/app.js';
import { prisma } from '../../server/src/config/prisma.js';

describe('CareerLens API Integration Tests', () => {
  const uniqueEmail = `test-${Date.now()}@careerlens.local`;
  const password = 'StrongPassword123';
  let accessToken = '';
  let createdAppId = '';

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: uniqueEmail } });
    await prisma.$disconnect();
  });

  it('GET /api/health returns healthy sqlite status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.database).toBe('sqlite-connected');
  });

  it('rejects unauthenticated access to protected routes', async () => {
    const res = await request(app).get('/api/applications');
    expect(res.status).toBe(401);
  });

  it('registers a new user and returns JWT access token', async () => {
    const res = await request(app).post('/api/auth/register').send({
      fullName: 'Integration Tester',
      email: uniqueEmail,
      password,
    });
    expect(res.status).toBe(201);
    expect(res.body.data.accessToken).toBeTruthy();
    accessToken = res.body.data.accessToken;
  });

  it('blocks non-admin users from /api/admin/overview', async () => {
    const res = await request(app).get('/api/admin/overview').set('Authorization', `Bearer ${accessToken}`);
    expect(res.status).toBe(403);
  });

  it('creates, updates, and deletes a job application with status history', async () => {
    const createRes = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ company: 'Acme Labs', role: 'Backend Engineer', status: 'APPLIED' });
    expect(createRes.status).toBe(201);
    createdAppId = createRes.body.data.id;

    const patchRes = await request(app)
      .patch(`/api/applications/${createdAppId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ status: 'INTERVIEW', statusNote: 'Recruiter screen passed' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.status).toBe('INTERVIEW');

    const getRes = await request(app)
      .get(`/api/applications/${createdAppId}`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.statusHistory.length).toBe(2);

    const delRes = await request(app)
      .delete(`/api/applications/${createdAppId}`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(delRes.status).toBe(200);
  });

  it('returns real empty-state analytics for a new user', async () => {
    const res = await request(app).get('/api/analytics/dashboard').set('Authorization', `Bearer ${accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.stats.totalApplications).toBe(0);
    expect(res.body.data.stats.conversionRate).toBe(0);
  });
});
