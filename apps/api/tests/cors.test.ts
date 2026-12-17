import request from 'supertest';
import { describe, expect, it } from 'vitest';

process.env.JWT_ACCESS_SECRET ??= 'test-access-secret-min-24-characters';
process.env.JWT_REFRESH_SECRET ??= 'test-refresh-secret-min-24-characters';
process.env.CSRF_SECRET ??= 'test-csrf-secret-min-24-characters-long';

import { createApp } from '../src/app.js';

describe('same-host CORS for crossorigin assets', () => {
  const app = createApp();

  it('allows same-host Origin even when not listed in ALLOWED_ORIGINS', async () => {
    const res = await request(app)
      .get('/api/v1/health')
      .set('Host', 'portfolio-1-ma7h.onrender.com')
      .set('Origin', 'https://portfolio-1-ma7h.onrender.com');

    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe(
      'https://portfolio-1-ma7h.onrender.com',
    );
  });

  it('rejects a different unlisted Origin', async () => {
    const res = await request(app)
      .get('/api/v1/health')
      .set('Host', 'portfolio-1-ma7h.onrender.com')
      .set('Origin', 'https://evil.example');

    expect(res.status).toBe(500);
  });
});
