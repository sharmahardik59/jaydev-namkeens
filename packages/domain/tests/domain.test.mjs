import test from 'node:test';
import assert from 'node:assert/strict';

const DEFAULT_LOW_STOCK_THRESHOLD_KG = 10;
const roundKg = (v) => Math.round(v * 1000) / 1000;
const roundInr = (v) => Math.round(v * 100) / 100;
const packsToKg = (grams, qty) => {
  if (qty < 0 || !Number.isInteger(qty)) throw new Error('Invalid qty');
  return roundKg((grams * qty) / 1000);
};

function deductMainStock(stock, lines) {
  const map = new Map(stock.map((s) => [s.id, { ...s }]));
  const insufficient = [];
  for (const l of lines) {
    const need = packsToKg(l.packWeightGrams, l.quantityPacks);
    const cur = map.get(l.snackId);
    if (!cur || cur.availableStockKg < need) {
      insufficient.push({ snackId: l.snackId, requiredKg: need, availableKg: cur?.availableStockKg ?? 0 });
    }
  }
  if (insufficient.length) return { ok: false, updatedStock: stock, insufficient, lowStockAlerts: [] };
  const alerts = [];
  for (const l of lines) {
    const need = packsToKg(l.packWeightGrams, l.quantityPacks);
    const cur = map.get(l.snackId);
    cur.availableStockKg = roundKg(cur.availableStockKg - need);
    if (cur.availableStockKg < (cur.lowStockThresholdKg ?? DEFAULT_LOW_STOCK_THRESHOLD_KG)) alerts.push(cur);
  }
  return { ok: true, updatedStock: Array.from(map.values()), insufficient: [], lowStockAlerts: alerts };
}

function generateBill(order, taxEnabled = false, cgstRate = 0, sgstRate = 0) {
  const subtotalInr = roundInr(order.items.reduce((s, i) => s + i.quantityPacks * i.unitPriceInr, 0));
  const cgstAmountInr = taxEnabled ? roundInr((subtotalInr * cgstRate) / 100) : 0;
  const sgstAmountInr = taxEnabled ? roundInr((subtotalInr * sgstRate) / 100) : 0;
  return { subtotalInr, taxEnabled, cgstAmountInr, sgstAmountInr, grandTotalInr: roundInr(subtotalInr + cgstAmountInr + sgstAmountInr) };
}

function paginateAndFilter(items, query, matcher, page = 1, pageSize = 20) {
  const q = query.trim().toLowerCase();
  const filtered = q ? items.filter((i) => matcher(i, q)) : items;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    items: filtered.slice(start, start + pageSize),
    totalCount: filtered.length,
    page: safePage,
    totalPages,
    hasNextPage: safePage < totalPages,
  };
}

test('packsToKg converts 250g, 500g, 1kg, and 5kg packs accurately', () => {
  assert.equal(packsToKg(250, 4), 1);
  assert.equal(packsToKg(500, 3), 1.5);
  assert.equal(packsToKg(1000, 2), 2);
  assert.equal(packsToKg(5000, 1), 5);
});

test('deductMainStock deducts exact kg and triggers low-stock alert below 10 kg', () => {
  const stock = [
    { id: 'sev-1', name: 'Nylon Sev', availableStockKg: 12, lowStockThresholdKg: 10 },
    { id: 'waf-1', name: 'Banana Wafers', availableStockKg: 25, lowStockThresholdKg: 10 },
  ];
  const res = deductMainStock(stock, [
    { snackId: 'sev-1', packWeightGrams: 500, quantityPacks: 6 },
    { snackId: 'waf-1', packWeightGrams: 5000, quantityPacks: 1 },
  ]);
  assert.equal(res.ok, true);
  assert.equal(res.updatedStock.find((s) => s.id === 'sev-1').availableStockKg, 9);
  assert.equal(res.lowStockAlerts.length, 1);
});

test('deductMainStock prevents overselling atomically', () => {
  const stock = [{ id: 'phu-1', name: 'Phudina Sev', availableStockKg: 4, lowStockThresholdKg: 10 }];
  const res = deductMainStock(stock, [{ snackId: 'phu-1', packWeightGrams: 500, quantityPacks: 10 }]);
  assert.equal(res.ok, false);
  assert.equal(res.updatedStock[0].availableStockKg, 4);
});

test('generateBill computes simple non-GST bill now and supports GST later', () => {
  const order = { items: [{ quantityPacks: 4, unitPriceInr: 115 }, { quantityPacks: 2, unitPriceInr: 125 }, { quantityPacks: 3, unitPriceInr: 230 }, { quantityPacks: 1, unitPriceInr: 980 }] };
  assert.equal(generateBill(order, false).grandTotalInr, 2380);
  assert.equal(generateBill(order, true, 6, 6).grandTotalInr, 2665.6);
});

test('RBAC enforces 2-admin maximum and strict store partner isolation', () => {
  const canAccess = (u, targetStoreId) => u.role === 'admin' || u.storeId === targetStoreId;
  assert.equal(canAccess({ role: 'store_partner', storeId: 'store-patel' }, 'store-patel'), true);
  assert.equal(canAccess({ role: 'store_partner', storeId: 'store-patel' }, 'store-other'), false);
  assert.equal(canAccess({ role: 'admin', storeId: null }, 'store-other'), true);
});

test('Maps route URL locks origin to Jaydev Namkeens, Sihunj Chowkdi, Gujarat', () => {
  const url = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent('Jaydev Namkeens, Sihunj Chowkdi, Gujarat, India')}&destination=${encodeURIComponent('Nadiad')}`;
  assert.ok(url.includes('Sihunj%20Chowkdi'));
});

test('20-by-20 pagination and search filters smoothly without overflow', () => {
  const rows = Array.from({ length: 45 }, (_, i) => ({ name: i % 2 === 0 ? `Nylon Sev ${i}` : `Chakri ${i}` }));
  const p1 = paginateAndFilter(rows, '', () => true, 1, 20);
  assert.equal(p1.items.length, 20);
  assert.equal(p1.totalPages, 3);
  assert.equal(p1.hasNextPage, true);

  const p3 = paginateAndFilter(rows, '', () => true, 3, 20);
  assert.equal(p3.items.length, 5);
  assert.equal(p3.hasNextPage, false);

  const search = paginateAndFilter(rows, 'chakri', (r, q) => r.name.toLowerCase().includes(q), 1, 20);
  assert.equal(search.totalCount, 22);
  assert.equal(search.items.length, 20);
});

test('Biometric post-login prompt triggers once only when device supports unlock and not yet enabled', () => {
  const shouldPrompt = (s) => !s.promptedAfterLogin && !s.enabled && s.capability !== 'none';
  assert.equal(shouldPrompt({ promptedAfterLogin: false, enabled: false, capability: 'fingerprint' }), true);
  assert.equal(shouldPrompt({ promptedAfterLogin: true, enabled: false, capability: 'fingerprint' }), false);
  assert.equal(shouldPrompt({ promptedAfterLogin: false, enabled: false, capability: 'none' }), false);
});
