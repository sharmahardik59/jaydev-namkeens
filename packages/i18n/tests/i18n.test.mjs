import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const FORBIDDEN_TECHNICAL_AND_SCHEMA_WORDS = [
  'cloudflare', 'realm', 'clerk', 'oauth', 'sku', 'netinfo', 'notifee',
  'mmkv', 'cache', 'purge', 'token', 'api error', 'http 500', 'jwt',
  'order_id', 'store_id', 'snack_id', 'bill_number', 'proguard', 'keystore', 'rag',
];

test('Zero Technical & Schema Wording Guard: user-facing i18n copy stays plain business language', () => {
  const src = fs.readFileSync(new URL('../src/dictionaries.ts', import.meta.url), 'utf8').toLowerCase();
  for (const term of FORBIDDEN_TECHNICAL_AND_SCHEMA_WORDS) {
    assert.equal(src.includes(term), false, `Forbidden technical/schema term in i18n: "${term}"`);
  }
});

test('Indian currency formatter uses Indian comma grouping', () => {
  const fmt = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
  assert.equal(fmt.format(148250), '₹1,48,250');
  assert.equal(fmt.format(2380), '₹2,380');
});
