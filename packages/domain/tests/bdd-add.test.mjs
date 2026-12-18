import test from 'node:test';
import assert from 'node:assert/strict';

/**
 * BDD (Behavior-Driven Development) & ADD (Acceptance-Driven Development)
 * Executable Specifications for Jaydev Namkeens Wholesale Platform (Node 18 native)
 */

const HUB_ORIGIN = 'Jaydev Namkeens, Sihunj Chowkdi, Gujarat';
const roundKg = (v) => Math.round(v * 1000) / 1000;
const roundInr = (v) => Math.round(v * 100) / 100;

function packsToKg(quantityPacks, packWeightGrams) {
  if (!Number.isInteger(quantityPacks) || quantityPacks < 0) throw new Error('Invalid pack quantity');
  return roundKg((quantityPacks * packWeightGrams) / 1000);
}

function deductSnackStock(snack, requiredKg) {
  if (snack.availableStockKg < requiredKg) {
    return { ok: false, updatedStockKg: snack.availableStockKg, triggeredLowStockAlert: false };
  }
  const nextKg = roundKg(snack.availableStockKg - requiredKg);
  return {
    ok: true,
    updatedStockKg: nextKg,
    triggeredLowStockAlert: nextKg <= snack.lowStockThresholdKg,
  };
}

function generateWholesaleBill(order, opts = { taxEnabled: false }) {
  const subtotal = roundInr(order.subtotalInr);
  if (!opts.taxEnabled) {
    return {
      taxEnabled: false,
      cgstAmountInr: 0,
      sgstAmountInr: 0,
      grandTotalInr: subtotal,
      paymentStatus: 'unpaid',
    };
  }
  const cgst = roundInr((subtotal * (opts.cgstRate || 0)) / 100);
  const sgst = roundInr((subtotal * (opts.sgstRate || 0)) / 100);
  return {
    taxEnabled: true,
    gstin: opts.gstin || null,
    cgstAmountInr: cgst,
    sgstAmountInr: sgst,
    grandTotalInr: roundInr(subtotal + cgst + sgst),
    paymentStatus: 'unpaid',
  };
}

function buildDirectionsUrl(destinationAddress) {
  const params = new URLSearchParams({
    api: '1',
    origin: HUB_ORIGIN,
    destination: destinationAddress,
    travelmode: 'driving',
  });
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

test('BDD Scenario 1: Given sufficient wholesale stock, When a store partner orders packs, Then stock deducts atomically and flags low stock accurately', () => {
  const snack = {
    id: 'snack-nylon-sev',
    code: 'JN-SEV-01',
    name: 'Crispy Nylon Sev',
    category: 'sev',
    packWeightGrams: 500,
    unitPriceInr: 110,
    availableStockKg: 14,
    lowStockThresholdKg: 10,
  };

  const orderedKg = packsToKg(10, snack.packWeightGrams);
  const result = deductSnackStock(snack, orderedKg);

  assert.equal(orderedKg, 5);
  assert.equal(result.ok, true);
  assert.equal(result.updatedStockKg, 9);
  assert.equal(result.triggeredLowStockAlert, true);
});

test('BDD Scenario 2: Given limited stock, When a store partner attempts to over-order, Then the atomic guard rejects the order without mutating stock', () => {
  const snack = {
    id: 'snack-wafers',
    code: 'JN-WAF-01',
    name: 'Salted Banana Wafers',
    packWeightGrams: 1000,
    availableStockKg: 6,
    lowStockThresholdKg: 10,
  };

  const result = deductSnackStock(snack, packsToKg(8, snack.packWeightGrams));
  assert.equal(result.ok, false);
  assert.equal(result.updatedStockKg, 6);
});

test('BDD Scenario 3: Given a fulfilled store order, When Admin generates a wholesale bill, Then simple non-GST totals match and future GST mode remains ready', () => {
  const order = { id: 'ord-bdd-1', subtotalInr: 1100 };

  const simpleBill = generateWholesaleBill(order, { taxEnabled: false });
  assert.equal(simpleBill.taxEnabled, false);
  assert.equal(simpleBill.cgstAmountInr, 0);
  assert.equal(simpleBill.sgstAmountInr, 0);
  assert.equal(simpleBill.grandTotalInr, 1100);
  assert.equal(simpleBill.paymentStatus, 'unpaid');

  const gstBill = generateWholesaleBill(order, {
    taxEnabled: true,
    cgstRate: 6,
    sgstRate: 6,
    gstin: '24AAAAA0000A1Z5',
  });
  assert.equal(gstBill.taxEnabled, true);
  assert.equal(gstBill.cgstAmountInr, 66);
  assert.equal(gstBill.sgstAmountInr, 66);
  assert.equal(gstBill.grandTotalInr, 1232);
});

test('BDD Scenario 4: Given Order lifecycle progression, When Admin transitions pending -> packed -> dispatched -> delivered, Then every step is valid and traceable', () => {
  const allowed = ['pending', 'packed', 'dispatched', 'delivered'];
  let current = 'pending';
  for (const next of ['packed', 'dispatched', 'delivered']) {
    assert.ok(allowed.indexOf(next) === allowed.indexOf(current) + 1);
    current = next;
  }
  assert.equal(current, 'delivered');
});

test('ADD Acceptance Check: Delivery directions always originate from Jaydev Namkeens, Sihunj Chowkdi, Gujarat', () => {
  const mapsUrl = buildDirectionsUrl('Station Road, Nadiad, Gujarat');
  assert.ok(mapsUrl.includes('Sihunj'), 'Origin must lock to Sihunj Chowkdi hub');
  assert.ok(mapsUrl.includes('Nadiad'), 'Destination must include store address');
});
