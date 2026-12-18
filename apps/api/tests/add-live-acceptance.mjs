import assert from 'node:assert/strict';

const API_BASE = process.env.API_BASE_URL || 'https://jaydev-namkeens-api.jaydev-namkeens.workers.dev';
const WEB_BASE = process.env.WEB_BASE_URL || 'https://jaydev-namkeen.pages.dev';
const UA = 'Mozilla/5.0 (compatible; Google-Agent; +https://developers.google.com/crawling/docs/crawlers-fetchers/google-agent)';

async function apiJson(path, opts = {}) {
  const resp = await fetch(`${API_BASE}${path}`, {
    ...opts,
    headers: {
      'User-Agent': UA,
      'Content-Type': 'application/json',
      ...(opts.headers || {}),
    },
  });
  const text = await resp.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: resp.status, json, text };
}

async function run() {
  console.log('Running ADD Live Acceptance Tests against:', API_BASE, 'and', WEB_BASE);

  // 1. Health & Runtime Flags
  const health = await apiJson('/health');
  assert.equal(health.status, 200, 'API /health must return 200');
  assert.ok(health.json?.hub?.includes('Sihunj'), 'Hub must be Sihunj Chowkdi');
  console.log('✓ ADD-1: API /health 200 OK');

  const cfg = await apiJson('/v1/app-config');
  assert.equal(cfg.status, 200, '/v1/app-config must return 200');
  assert.equal(cfg.json?.maintenanceEnabled, false, 'Maintenance flag must default false');
  console.log('✓ ADD-2: Runtime config flags verified open');

  // 2. Admin & Store Partner Login
  const adminLogin = await apiJson('/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: 'admin@jaydevnamkeens.in', password: 'Admin@1234' }),
  });
  assert.equal(adminLogin.status, 200, 'Admin login must succeed');
  const adminToken = adminLogin.json?.token;
  assert.ok(adminToken, 'Admin JWT must be issued');
  console.log('✓ ADD-3: Admin authentication verified');

  const storeLogin = await apiJson('/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: 'patel.kirana@jaydevnamkeens.in', password: 'Store@1234' }),
  });
  assert.equal(storeLogin.status, 200, 'Store partner login must succeed');
  const storeToken = storeLogin.json?.token;
  assert.ok(storeToken, 'Store partner JWT must be issued');
  console.log('✓ ADD-4: Store partner authentication verified');

  // 3. RBAC enforcement: Store Partner cannot create inventory
  const rbacAttempt = await apiJson('/v1/inventory', {
    method: 'POST',
    headers: { Authorization: `Bearer ${storeToken}` },
    body: JSON.stringify({ code: 'BAD-1', name: 'Blocked', category: 'sev', packWeightGrams: 500, unitPriceInr: 100, availableStockKg: 5, lowStockThresholdKg: 2 }),
  });
  assert.equal(rbacAttempt.status, 403, 'Store partner must be blocked from Admin inventory writes');
  console.log('✓ ADD-5: RBAC 403 enforcement verified');

  // 4. Inventory, Orders, Bills & Dashboard Summary
  const inv = await apiJson('/v1/inventory', { headers: { Authorization: `Bearer ${adminToken}` } });
  assert.equal(inv.status, 200);
  assert.ok(Array.isArray(inv.json) && inv.json.length >= 12, 'Seeded inventory must have >= 12 snacks');

  const orders = await apiJson('/v1/orders', { headers: { Authorization: `Bearer ${adminToken}` } });
  assert.equal(orders.status, 200);
  assert.ok(Array.isArray(orders.json) && orders.json.length >= 8, 'Seeded orders must have >= 8 orders');

  const bills = await apiJson('/v1/bills', { headers: { Authorization: `Bearer ${adminToken}` } });
  assert.equal(bills.status, 200);
  assert.ok(Array.isArray(bills.json) && bills.json.length >= 4, 'Seeded bills must have >= 4 bills');
  assert.ok(bills.json[0].orderNumber, 'Bills must include joined orderNumber');

  const summary = await apiJson('/v1/dashboard/summary', { headers: { Authorization: `Bearer ${adminToken}` } });
  assert.equal(summary.status, 200);
  assert.equal(typeof summary.json?.todaySalesInr, 'number');
  console.log(`✓ ADD-6: Live data verified (${inv.json.length} snacks, ${orders.json.length} orders, ${bills.json.length} bills)`);

  // 5. Bill Payment Settlement Round-Trip (PATCH /v1/bills/:id/status)
  const targetBill = bills.json[0];
  const origStatus = targetBill.paymentStatus;
  const toggleStatus = origStatus === 'paid' ? 'unpaid' : 'paid';
  const patch1 = await apiJson(`/v1/bills/${targetBill.id}/status`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ paymentStatus: toggleStatus }),
  });
  assert.equal(patch1.status, 200, 'PATCH bill status must succeed');
  assert.equal(patch1.json?.paymentStatus, toggleStatus);
  // Restore original state cleanly
  await apiJson(`/v1/bills/${targetBill.id}/status`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ paymentStatus: origStatus }),
  });
  console.log('✓ ADD-7: Live bill payment settlement round-trip verified');

  // 6. Live Web App + Stitch Visual Assets Verification
  for (const webPath of ['/', '/assets/stitch/brand-emblem.png', '/assets/stitch/snack-sev.jpg', '/assets/stitch/snack-chawana.jpg']) {
    const r = await fetch(`${WEB_BASE}${webPath}`, { headers: { 'User-Agent': UA } });
    assert.equal(r.status, 200, `Web asset ${webPath} must return 200 OK`);
  }
  console.log('✓ ADD-8: Live Web App & Stitch AI assets 200 OK');
  console.log('\nALL ADD LIVE ACCEPTANCE CHECKS PASSED!');
}

run().catch((err) => {
  console.error('ADD ACCEPTANCE FAILURE:', err);
  process.exit(1);
});
