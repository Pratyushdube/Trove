import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs/promises';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { initDatabase, resetLocalCacheForTest } from '../src/services/dataStore.js';

let app;
let tempDir;

test.before(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'trove-test-'));
  const dbPath = path.join(tempDir, 'trove-test.json');
  process.env.USE_LOCAL_STORE = 'true';
  resetLocalCacheForTest(dbPath);
  await initDatabase({ localFilePath: dbPath });
  app = createApp();
});

test.after(async () => {
  await fs.rm(tempDir, { recursive: true, force: true });
});

test('GET /api/health and /api/dashboard return seeded vault overview', async () => {
  const health = await request(app).get('/api/health').expect(200);
  assert.equal(health.body.ok, true);
  assert.equal(health.body.storageMode, 'local_json');

  const dash = await request(app).get('/api/dashboard').expect(200);
  assert.ok(dash.body.budgetSummary);
  assert.ok(Array.isArray(dash.body.upcomingEvents));
  assert.ok(Array.isArray(dash.body.pinnedRules));
  assert.ok(dash.body.primaryResume);
});

test('Budget parameters update dynamically alters Lifestyle insights', async () => {
  await request(app)
    .put('/api/budget')
    .send({
      currency: '₹',
      mode: 'fixed_cap',
      fixedWishlistCap: 25000,
      minUtilizationPct: 60,
      softWarningPct: 85,
      hardCapPct: 100,
      allowRollover: false,
    })
    .expect(200);

  const lifestyle = await request(app).get('/api/lifestyle').expect(200);
  assert.equal(lifestyle.body.budgetInsights.allocations.effectiveAllowance, 25000);

  const created = await request(app)
    .post('/api/lifestyle')
    .send({
      name: 'Kindle Paperwhite',
      brand: 'Amazon',
      marketplace: 'Amazon',
      price: 14999,
      category: 'Tech',
      priority: 'want',
      status: 'planned',
    })
    .expect(201);

  assert.equal(created.body.name, 'Kindle Paperwhite');

  const searchRes = await request(app).get('/api/search?q=Kindle').expect(200);
  assert.ok(searchRes.body.results.some((r) => r.title === 'Kindle Paperwhite'));
});

test('Finance, Career, Calendar ICS sync, Sales extraction, and Vault CRUD work end-to-end', async () => {
  const rule = await request(app)
    .post('/api/finance/rules')
    .send({ title: 'Test Rule', category: 'Tax', formulaOrRule: '80C max 1.5L', pinned: true })
    .expect(201);
  assert.equal(rule.body.title, 'Test Rule');

  const doc = await request(app)
    .post('/api/career')
    .send({
      title: 'Passport Copy',
      docType: 'identity',
      driveUrl: 'https://drive.google.com/file/d/xyz987/view',
      docNumberMasked: 'Z••••890',
    })
    .expect(201);
  assert.equal(doc.body.driveLinks.isGoogleDrive, true);

  const icsRes = await request(app)
    .post('/api/calendar/sync/ics')
    .send({
      icsContent: 'BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nUID:test-uid-1\r\nSUMMARY:Dentist Visit\r\nDTSTART:20261210T110000Z\r\nEND:VEVENT\r\nEND:VCALENDAR',
    })
    .expect(200);
  assert.equal(icsRes.body.importedCount, 1);

  const extractRes = await request(app)
    .post('/api/sales/extract')
    .send({ rawText: 'Flipkart Big Savings Day Dec 18 - Dec 22 with up to 50% off on electronics' })
    .expect(200);
  assert.ok(extractRes.body.count >= 1);

  const vaultRes = await request(app)
    .post('/api/vault')
    .send({ title: 'API Keys Checklist', kind: 'note', content: 'Rotate quarterly', category: 'Dev' })
    .expect(201);
  assert.equal(vaultRes.body.title, 'API Keys Checklist');
});
