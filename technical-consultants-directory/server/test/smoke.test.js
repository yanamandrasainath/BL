const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

// Use isolated temp DB for automated test suite
const TEST_DB = path.join(__dirname, 'test-directory.sqlite');
if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
process.env.DB_PATH = TEST_DB;

const { app } = require('../index');

let server;
let baseUrl;

async function api(route, opts = {}) {
  const res = await fetch(`${baseUrl}${route}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(opts.headers || {})
    }
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

test.before(async () => {
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  // Cleanup isolated test DB files if unlocked
  try {
    if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
    if (fs.existsSync(`${TEST_DB}-wal`)) fs.unlinkSync(`${TEST_DB}-wal`);
    if (fs.existsSync(`${TEST_DB}-shm`)) fs.unlinkSync(`${TEST_DB}-shm`);
  } catch {
    // ignore Windows file lock
  }
});

test('1. Meta exposes 4x2 (8) plans and 3-level category tree', async () => {
  const { status, body } = await api('/api/meta');
  assert.equal(status, 200);
  assert.equal(body.plans.length, 8);
  assert.equal(body.categoryTree[0].main, 'Consultants');
  assert.ok(body.categoryTree[0].subCategories.length >= 6);
});

test('2. Homepage showcase returns recent 30-day members and paid featured members', async () => {
  const { status, body } = await api('/api/consultants/showcase');
  assert.equal(status, 200);
  assert.ok(body.items.length > 0 && body.items.length <= 30);
  assert.ok(body.items.some((c) => c.showcaseReason === 'new_member_30d'));
  assert.ok(body.items.some((c) => c.showcaseReason === 'paid_featured_50'));
});

test('3. Directory filtering supports sub-categories, budget, and automatic schedule date matching', async () => {
  // Pick next Monday (always enabled for Arjun Mehta)
  const d = new Date();
  while (d.getUTCDay() !== 1) d.setUTCDate(d.getUTCDate() + 1);
  const monday = d.toISOString().slice(0, 10);

  const { status, body } = await api(`/api/consultants?subCategory=Python&date=${monday}&maxBudget=150`);
  assert.equal(status, 200);
  assert.ok(body.items.length > 0);
  assert.ok(body.items.every((c) => c.openSlotsCountOnDate > 0));
});

test('4. Direct messaging blocked for Tier 1 Free consultant, allowed for Tier 4 consultant', async () => {
  const clientLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'client.us@acmesaas.io', password: 'DemoPassword123!' })
  });
  assert.equal(clientLogin.status, 200);
  const token = clientLogin.body.token;

  const freeProfile = await api('/api/consultants/vikram-joshi');
  const blocked = await api('/api/messages', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ consultantId: freeProfile.body.consultant.id, body: 'Hello Vikram' })
  });
  assert.equal(blocked.status, 403);

  const paidProfile = await api('/api/consultants/arjun-mehta');
  const allowed = await api('/api/messages', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ consultantId: paidProfile.body.consultant.id, body: 'Testing direct chat' })
  });
  assert.equal(allowed.status, 201);
});

test('5. Geo-aware checkout routes India -> Razorpay (INR) and non-India -> Stripe (USD)', async () => {
  const inSession = await api('/api/checkout/session', {
    method: 'POST',
    body: JSON.stringify({ country: 'IN', purpose: 'lead_unlock', amountUsd: 25 })
  });
  assert.equal(inSession.status, 200);
  assert.equal(inSession.body.gateway, 'razorpay');
  assert.equal(inSession.body.currency, 'INR');

  const usSession = await api('/api/checkout/session', {
    method: 'POST',
    body: JSON.stringify({ country: 'US', purpose: 'lead_unlock', amountUsd: 25 })
  });
  assert.equal(usSession.status, 200);
  assert.equal(usSession.body.gateway, 'stripe');
  assert.equal(usSession.body.currency, 'USD');
});

test('6. AI Chatbot recommends ranked consultants and creates matched lead', async () => {
  const chat = await api('/api/chatbot/message', {
    method: 'POST',
    body: JSON.stringify({ message: 'Find a Python FastAPI Fractional CTO under $170/hr' })
  });
  assert.equal(chat.status, 200);
  assert.ok(chat.body.recommendedConsultants.length > 0);

  const selectedId = chat.body.recommendedConsultants[0].id;
  const leadRes = await api('/api/chatbot/create-lead', {
    method: 'POST',
    body: JSON.stringify({
      consultantIds: [selectedId],
      title: 'Chatbot FastAPI Audit',
      contactName: 'Test Buyer',
      contactEmail: 'buyer@example.com'
    })
  });
  assert.equal(leadRes.status, 201);
  assert.equal(leadRes.body.matchedConsultants.length, 1);
});

test('7. Admin billing cycle sends renewal email and downgrades expired account without deactivation', async () => {
  const adminLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@stackbridge.io', password: 'DemoPassword123!' })
  });
  const token = adminLogin.body.token;

  const cycle = await api('/api/admin/run-billing-cycle', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: '{}'
  });
  assert.equal(cycle.status, 200);
  assert.ok(cycle.body.remindersSent.length >= 1);
  assert.ok(cycle.body.downgradedAccounts.length >= 1);
  assert.equal(cycle.body.downgradedAccounts[0].accountStatus, 'active');

  const downgradedProfile = await api('/api/consultants/david-okafor');
  assert.equal(downgradedProfile.body.consultant.tier, 1);
  assert.equal(downgradedProfile.body.consultant.accountStatus, 'active');
});

test('8. User email inbox returns branded emails sent to logged-in user', async () => {
  const loginRes = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'client.us@acmesaas.io', password: 'DemoPassword123!' })
  });
  assert.equal(loginRes.status, 200);
  const emailsRes = await api('/api/my-emails', {
    headers: { Authorization: `Bearer ${loginRes.body.token}` }
  });
  assert.equal(emailsRes.status, 200);
  assert.ok(emailsRes.body.items.length >= 1);
  assert.ok(emailsRes.body.items[0].html_body.includes('StackBridge Directory'));
});
