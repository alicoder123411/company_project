import request from 'supertest';
import app from '../src/app.js';
import { closeDatabase } from '../src/config/database.js';

describe('GET /api/health', () => {
  afterAll(async () => {
    await closeDatabase();
  });

  it('returns 200 and backend health status without crashing when DB/AI are offline', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('success');
    expect(res.body.data).toHaveProperty('service', 'hengseng-backend');
    expect(res.body.data).toHaveProperty('status', 'up');
    expect(res.body.data).toHaveProperty('database');
    expect(res.body.data).toHaveProperty('aiService');
  }, 15000);

  it('returns 404 for unknown routes', async () => {
    const res = await request(app).get('/api/non-existent-endpoint');

    expect(res.status).toBe(404);
    expect(res.body.status).toBe('error');
    expect(res.body.code).toBe('ROUTE_NOT_FOUND');
  });
});
