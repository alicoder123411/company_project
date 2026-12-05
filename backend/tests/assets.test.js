import request from 'supertest';
import app from '../src/app.js';

describe('Assets and Predictions API', () => {
  it('GET /api/assets returns 200 with structured response', async () => {
    const res = await request(app).get('/api/assets');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('success');
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.meta).toHaveProperty('count');
  });

  it('GET /api/assets/UNKNOWN.HK returns 404 when asset is not found or DB unconfigured', async () => {
    const res = await request(app).get('/api/assets/UNKNOWN.HK');

    expect(res.status).toBe(404);
    expect(res.body.status).toBe('error');
    expect(res.body.code).toBe('ASSET_NOT_FOUND');
  });

  it('POST /api/predictions/run returns 400 when ticker is missing', async () => {
    const res = await request(app).post('/api/predictions/run').send({});

    expect(res.status).toBe(400);
    expect(res.body.status).toBe('error');
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });
});
