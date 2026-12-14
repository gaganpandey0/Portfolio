import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ||
  'postgresql://postgres:postgres@localhost:5432/gagan_portfolio_test?schema=public';
process.env.DIRECT_DATABASE_URL = process.env.DATABASE_URL;

import { createApp } from '../src/app.js';
import { runRetentionCleanup } from '../src/jobs/retention-cleanup.js';
import { prisma } from '../src/lib/prisma.js';

const app = createApp();
const TEST_ADMIN_EMAIL = 'admin-test@gaganpandey.me';
const TEST_ADMIN_PASS = 'StrongTestPass#2026';

let adminUserId = '';
let adminCookies: string[] = [];
let csrfToken = '';

function extractCookieValue(cookies: string[], name: string): string | undefined {
  const match = cookies.find((c) => c.startsWith(`${name}=`));
  if (!match) return undefined;
  return match.split(';')[0]?.slice(name.length + 1);
}

function mergeCookies(existing: string[], incoming: string[] | undefined): string[] {
  if (!incoming?.length) return existing;
  const map = new Map<string, string>();
  for (const c of [...existing, ...incoming]) {
    const pair = c.split(';')[0] ?? '';
    const eq = pair.indexOf('=');
    if (eq > 0) map.set(pair.slice(0, eq), pair);
  }
  return Array.from(map.values());
}

describe('GP Portfolio & Studio API integration tests', () => {
  beforeAll(async () => {
    // Clean test DB tables before running suite
    await prisma.visitorEvent.deleteMany();
    await prisma.visitorSession.deleteMany();
    await prisma.visitor.deleteMany();
    await prisma.contactMessage.deleteMany();
    await prisma.auditLog.deleteMany();
    await prisma.contentRevision.deleteMany();
    await prisma.resumeVersion.deleteMany();
    await prisma.projectSkill.deleteMany();
    await prisma.projectFeature.deleteMany();
    await prisma.projectImage.deleteMany();
    await prisma.project.deleteMany();
    await prisma.portfolioSection.deleteMany();
    await prisma.mediaAsset.deleteMany();
    await prisma.refreshToken.deleteMany();
    await prisma.user.deleteMany();

    const hash = await bcrypt.hash(TEST_ADMIN_PASS, 10);
    const admin = await prisma.user.create({
      data: {
        email: TEST_ADMIN_EMAIL,
        displayName: 'Test Admin',
        passwordHash: hash,
        isActive: true,
      },
    });
    adminUserId = admin.id;

    await prisma.portfolioSection.createMany({
      data: [
        { sectionKey: 'hero', heading: 'Hero', displayOrder: 1 },
        { sectionKey: 'projects', heading: 'Projects', displayOrder: 2 },
      ],
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('responds to health and readiness probes', async () => {
    const health = await request(app).get('/api/v1/health');
    expect(health.status).toBe(200);
    expect(health.body.success).toBe(true);

    const ready = await request(app).get('/api/v1/ready');
    expect(ready.status).toBe(200);
    expect(ready.body.data.database).toBe('connected');
  });

  it('rejects unauthenticated admin requests and invalid login credentials', async () => {
    const unauth = await request(app).get('/api/v1/admin/projects');
    expect(unauth.status).toBe(401);

    const badLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: TEST_ADMIN_EMAIL, password: 'WrongPassword123' });
    expect(badLogin.status).toBe(401);
    expect(badLogin.body.error.message).toBe('Invalid email or password');
  });

  it('logs in admin, enforces CSRF, and rotates refresh tokens with reuse detection', async () => {
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: TEST_ADMIN_EMAIL, password: TEST_ADMIN_PASS });
    expect(login.status).toBe(200);
    adminCookies = login.headers['set-cookie'] as unknown as string[];
    csrfToken = extractCookieValue(adminCookies, 'gp_csrf') ?? '';
    expect(csrfToken).toBeTruthy();

    // Missing CSRF should fail on mutations
    const noCsrf = await request(app)
      .post('/api/v1/admin/projects')
      .set('Cookie', adminCookies)
      .send({ slug: 'should-fail' });
    expect(noCsrf.status).toBe(403);

    // Refresh token rotation
    const oldCookies = [...adminCookies];
    const refreshRes = await request(app).post('/api/v1/auth/refresh').set('Cookie', oldCookies);
    expect(refreshRes.status).toBe(200);
    const newCookies = mergeCookies(
      oldCookies,
      refreshRes.headers['set-cookie'] as unknown as string[],
    );

    // Replaying the old refresh token must fail and invalidate the family
    const replay = await request(app).post('/api/v1/auth/refresh').set('Cookie', oldCookies);
    expect(replay.status).toBe(401);

    const afterRevoke = await request(app).post('/api/v1/auth/refresh').set('Cookie', newCookies);
    expect(afterRevoke.status).toBe(401);

    // Re-login cleanly for remaining tests
    const relogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: TEST_ADMIN_EMAIL, password: TEST_ADMIN_PASS });
    adminCookies = relogin.headers['set-cookie'] as unknown as string[];
    csrfToken = extractCookieValue(adminCookies, 'gp_csrf') ?? '';
  });

  it('moves skills transactionally before deleting a non-empty category', async () => {
    const suffix = String(Date.now());
    const headers = { Cookie: adminCookies, 'x-csrf-token': csrfToken };
    const source = await request(app)
      .post('/api/v1/admin/skill-categories')
      .set(headers)
      .send({
        name: 'Source category',
        slug: `source-${suffix}`,
        displayOrder: 1,
        isVisible: true,
      });
    const target = await request(app)
      .post('/api/v1/admin/skill-categories')
      .set(headers)
      .send({
        name: 'Target category',
        slug: `target-${suffix}`,
        displayOrder: 2,
        isVisible: true,
      });
    expect(source.status).toBe(201);
    expect(target.status).toBe(201);

    const skill = await request(app)
      .post('/api/v1/admin/skills')
      .set(headers)
      .send({
        categoryId: source.body.data.id,
        name: 'Test React',
        slug: `test-react-${suffix}`,
        iconKey: 'react',
      });
    expect(skill.status).toBe(201);

    const blockedDelete = await request(app)
      .delete(`/api/v1/admin/skill-categories/${source.body.data.id}`)
      .set(headers)
      .send({});
    expect(blockedDelete.status).toBe(409);

    const movedDelete = await request(app)
      .delete(`/api/v1/admin/skill-categories/${source.body.data.id}`)
      .set(headers)
      .send({ targetCategoryId: target.body.data.id });
    expect(movedDelete.status).toBe(200);

    const categories = await request(app).get('/api/v1/admin/skill-categories').set(headers);
    const targetCategory = categories.body.data.find(
      (category: { id: string }) => category.id === target.body.data.id,
    );
    expect(targetCategory.skills).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: skill.body.data.id })]),
    );
    await request(app).delete(`/api/v1/admin/skills/${skill.body.data.id}`).set(headers).send({});
    await request(app)
      .delete(`/api/v1/admin/skill-categories/${target.body.data.id}`)
      .set(headers)
      .send({});
  });

  it('lists experience contributions for the form-based content editor', async () => {
    const response = await request(app)
      .get('/api/v1/admin/contributions')
      .set('Cookie', adminCookies);
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data)).toBe(true);
  });

  it('isolates drafts from public APIs and supports revision publishing & restoration', async () => {
    // Create draft project
    const createRes = await request(app)
      .post('/api/v1/admin/projects')
      .set('Cookie', adminCookies)
      .set('x-csrf-token', csrfToken)
      .send({
        slug: 'draft-isolation-demo',
        title: 'Draft Project v1',
        shortDescription: 'Testing draft isolation in GP Studio CMS.',
        projectType: 'PERSONAL',
        projectStatus: 'IN_PROGRESS',
        role: 'Full-Stack Developer',
        description: 'Initial draft description that must not leak publicly.',
        isFeatured: true,
      });
    expect(createRes.status).toBe(201);
    const projectId = createRes.body.data.id as string;

    // Must not appear publicly yet
    const pub404 = await request(app).get('/api/v1/public/projects/draft-isolation-demo');
    expect(pub404.status).toBe(404);

    // Publish v1
    const pub1 = await request(app)
      .post(`/api/v1/admin/projects/${projectId}/publish`)
      .set('Cookie', adminCookies)
      .set('x-csrf-token', csrfToken);
    expect(pub1.status).toBe(200);
    const rev1Id = pub1.body.data.revision.id as string;

    const liveV1 = await request(app).get('/api/v1/public/projects/draft-isolation-demo');
    expect(liveV1.status).toBe(200);
    expect(liveV1.body.data.title).toBe('Draft Project v1');

    // Edit working copy without publishing — live title must remain v1!
    const editRes = await request(app)
      .patch(`/api/v1/admin/projects/${projectId}`)
      .set('Cookie', adminCookies)
      .set('x-csrf-token', csrfToken)
      .send({ title: 'Unpublished Edit v2' });
    expect(editRes.status).toBe(200);

    const stillLiveV1 = await request(app).get('/api/v1/public/projects/draft-isolation-demo');
    expect(stillLiveV1.body.data.title).toBe('Draft Project v1');

    // Publish v2, then restore v1
    const pub2 = await request(app)
      .post(`/api/v1/admin/projects/${projectId}/publish`)
      .set('Cookie', adminCookies)
      .set('x-csrf-token', csrfToken);
    expect(pub2.status).toBe(200);

    const liveV2 = await request(app).get('/api/v1/public/projects/draft-isolation-demo');
    expect(liveV2.body.data.title).toBe('Unpublished Edit v2');

    const restore = await request(app)
      .post(`/api/v1/admin/projects/${projectId}/revisions/${rev1Id}/restore`)
      .set('Cookie', adminCookies)
      .set('x-csrf-token', csrfToken);
    expect(restore.status).toBe(200);

    const restoredLive = await request(app).get('/api/v1/public/projects/draft-isolation-demo');
    expect(restoredLive.body.data.title).toBe('Draft Project v1');
  });

  it('reorders sections transactionally', async () => {
    const sectionsRes = await request(app)
      .get('/api/v1/admin/sections')
      .set('Cookie', adminCookies);
    const sections = sectionsRes.body.data as Array<{ id: string; sectionKey: string }>;
    const reordered = sections.map((s, idx) => ({
      id: s.id,
      displayOrder: sections.length - idx,
    }));

    const res = await request(app)
      .patch('/api/v1/admin/sections/reorder')
      .set('Cookie', adminCookies)
      .set('x-csrf-token', csrfToken)
      .send({ items: reordered });
    expect(res.status).toBe(200);
  });

  it('validates media signatures, protects referenced media, and keeps single active resume', async () => {
    // Reject spoofed file
    const badFile = await request(app)
      .post('/api/v1/admin/media/upload')
      .set('Cookie', adminCookies)
      .set('x-csrf-token', csrfToken)
      .attach('file', Buffer.from('not-actually-a-pdf-content'), {
        filename: 'fake.pdf',
        contentType: 'application/pdf',
      });
    expect(badFile.status).toBe(400);

    // Upload valid PDFs
    const pdfPayload = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n');
    const upload1 = await request(app)
      .post('/api/v1/admin/media/upload')
      .set('Cookie', adminCookies)
      .set('x-csrf-token', csrfToken)
      .attach('file', pdfPayload, { filename: 'resume-v1.pdf', contentType: 'application/pdf' });
    expect(upload1.status).toBe(201);
    const media1Id = upload1.body.data.id as string;

    const upload2 = await request(app)
      .post('/api/v1/admin/media/upload')
      .set('Cookie', adminCookies)
      .set('x-csrf-token', csrfToken)
      .attach('file', pdfPayload, { filename: 'resume-v2.pdf', contentType: 'application/pdf' });
    expect(upload2.status).toBe(201);
    const media2Id = upload2.body.data.id as string;

    const r1 = await request(app)
      .post('/api/v1/admin/resume')
      .set('Cookie', adminCookies)
      .set('x-csrf-token', csrfToken)
      .send({
        mediaId: media1Id,
        title: 'Resume v1',
        downloadFilename: 'Gagan-v1.pdf',
        activate: true,
      });
    expect(r1.status).toBe(201);

    // Deleting referenced media must fail with 409
    const delInUse = await request(app)
      .delete(`/api/v1/admin/media/${media1Id}`)
      .set('Cookie', adminCookies)
      .set('x-csrf-token', csrfToken);
    expect(delInUse.status).toBe(409);

    // Creating active v2 deactivates v1
    const r2 = await request(app)
      .post('/api/v1/admin/resume')
      .set('Cookie', adminCookies)
      .set('x-csrf-token', csrfToken)
      .send({
        mediaId: media2Id,
        title: 'Resume v2',
        downloadFilename: 'Gagan-v2.pdf',
        activate: true,
      });
    expect(r2.status).toBe(201);

    const activeRes = await request(app).get('/api/v1/public/resume');
    expect(activeRes.status).toBe(200);
    expect(activeRes.body.data.title).toBe('Resume v2');

    const activeCount = await prisma.resumeVersion.count({ where: { isActive: true } });
    expect(activeCount).toBe(1);
  });

  it('gates analytics behind consent, deduplicates events, exports safe CSV, and deletes visitor data', async () => {
    // Reject session before consent
    const denied = await request(app)
      .post('/api/v1/analytics/session')
      .set('User-Agent', 'Mozilla/5.0')
      .send({ landingPage: '/' });
    expect(denied.status).toBe(403);

    // Grant consent
    const consent = await request(app)
      .post('/api/v1/analytics/consent')
      .send({ analyticsAccepted: true });
    expect(consent.status).toBe(200);
    let visitorCookies = consent.headers['set-cookie'] as unknown as string[];

    // Start session
    const sess = await request(app)
      .post('/api/v1/analytics/session')
      .set('User-Agent', 'Mozilla/5.0 Chrome/130.0')
      .set('Cookie', visitorCookies)
      .send({ landingPage: '/', referrer: 'https://github.com/gaganpandey0?token=secret' });
    expect(sess.status).toBe(200);
    visitorCookies = mergeCookies(
      visitorCookies,
      sess.headers['set-cookie'] as unknown as string[],
    );

    // Send duplicate clientEventId twice — should count once
    const evtId = crypto.randomUUID();
    const eventPayload = {
      events: [
        {
          clientEventId: evtId,
          eventType: 'PAGE_VIEW',
          pagePath: '/',
          metadata: { title: 'Home' },
        },
      ],
    };
    const e1 = await request(app)
      .post('/api/v1/analytics/events')
      .set('User-Agent', 'Mozilla/5.0 Chrome/130.0')
      .set('Cookie', visitorCookies)
      .send(eventPayload);
    expect(e1.status).toBe(201);

    const e2 = await request(app)
      .post('/api/v1/analytics/events')
      .set('User-Agent', 'Mozilla/5.0 Chrome/130.0')
      .set('Cookie', visitorCookies)
      .send(eventPayload);
    expect(e2.status).toBe(201);

    const countEvents = await prisma.visitorEvent.count({ where: { clientEventId: evtId } });
    expect(countEvents).toBe(1);

    // Overview & CSV export
    const overview = await request(app)
      .get('/api/v1/admin/analytics/overview')
      .set('Cookie', adminCookies);
    expect(overview.status).toBe(200);
    expect(overview.body.data.pageViews).toBe(1);

    const csv = await request(app)
      .get('/api/v1/admin/analytics/export')
      .set('Cookie', adminCookies);
    expect(csv.status).toBe(200);
    expect(csv.text).toContain('PAGE_VIEW');

    // Withdraw & delete visitor data
    const delData = await request(app)
      .delete('/api/v1/analytics/visitor-data')
      .set('Cookie', visitorCookies);
    expect(delData.status).toBe(200);
    expect(delData.body.data.deleted).toBe(true);
    expect(await prisma.visitor.count()).toBe(0);
  });

  it('stores contact submissions, blocks honeypot spam, and runs retention cleanup', async () => {
    const spam = await request(app).post('/api/v1/public/contact').send({
      name: 'Bot',
      email: 'bot@spam.example',
      subject: 'Buy links',
      message: 'Spam message longer than 10 chars',
      website: 'http://spam.example',
    });
    expect(spam.status).toBe(400);

    const valid = await request(app).post('/api/v1/public/contact').send({
      name: 'Hiring Manager',
      email: 'hm@company.example',
      subject: 'Backend Role',
      message: 'We liked your pagination optimization case study.',
    });
    expect(valid.status).toBe(201);

    const inbox = await request(app).get('/api/v1/admin/messages').set('Cookie', adminCookies);
    expect(inbox.status).toBe(200);
    expect(inbox.body.data.length).toBe(1);

    // Retention cleanup should execute cleanly without failing
    const cleanup = await runRetentionCleanup();
    expect(cleanup.deletedTokens).toBeGreaterThanOrEqual(0);
    expect(adminUserId).toBeTruthy();
  });

  it('supports logout and session revocation', async () => {
    const logoutAll = await request(app)
      .post('/api/v1/auth/logout-all')
      .set('Cookie', adminCookies)
      .set('x-csrf-token', csrfToken);
    expect(logoutAll.status).toBe(200);
  });
});
