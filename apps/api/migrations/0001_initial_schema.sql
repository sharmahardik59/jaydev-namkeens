-- Jaydev Namkeens Centralized Cloudflare D1 Schema
CREATE TABLE IF NOT EXISTS stores (
  id TEXT PRIMARY KEY,
  owner_name TEXT NOT NULL,
  store_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  pincode TEXT NOT NULL,
  latitude REAL,
  longitude REAL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  clerk_user_id TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'store_partner')),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  store_id TEXT REFERENCES stores(id),
  onboarding_completed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS snacks (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('sev', 'chawana_mix', 'tumtum_kurkure', 'chakri_gathiya', 'wafers')),
  pack_weight_grams INTEGER NOT NULL CHECK (pack_weight_grams IN (250, 500, 1000, 5000)),
  unit_price_inr REAL NOT NULL,
  available_stock_kg REAL NOT NULL DEFAULT 0,
  low_stock_threshold_kg REAL NOT NULL DEFAULT 10,
  is_active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS stock_ledger (
  id TEXT PRIMARY KEY,
  snack_id TEXT NOT NULL REFERENCES snacks(id),
  delta_kg REAL NOT NULL,
  reason TEXT NOT NULL,
  reference_order_id TEXT,
  actor_user_id TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  order_number TEXT UNIQUE NOT NULL,
  store_id TEXT NOT NULL REFERENCES stores(id),
  total_packs INTEGER NOT NULL,
  total_weight_kg REAL NOT NULL,
  subtotal_inr REAL NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'packed', 'dispatched', 'delivered', 'cancelled')),
  delivery_slot TEXT NOT NULL,
  notes TEXT,
  idempotency_key TEXT UNIQUE NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  snack_id TEXT NOT NULL REFERENCES snacks(id),
  snack_name TEXT NOT NULL,
  pack_weight_grams INTEGER NOT NULL,
  quantity_packs INTEGER NOT NULL,
  unit_price_inr REAL NOT NULL,
  line_weight_kg REAL NOT NULL,
  line_total_inr REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS bills (
  id TEXT PRIMARY KEY,
  bill_number TEXT UNIQUE NOT NULL,
  order_id TEXT UNIQUE NOT NULL REFERENCES orders(id),
  store_id TEXT NOT NULL REFERENCES stores(id),
  subtotal_inr REAL NOT NULL,
  tax_enabled INTEGER NOT NULL DEFAULT 0,
  gstin TEXT,
  cgst_rate REAL NOT NULL DEFAULT 0,
  sgst_rate REAL NOT NULL DEFAULT 0,
  cgst_amount_inr REAL NOT NULL DEFAULT 0,
  sgst_amount_inr REAL NOT NULL DEFAULT 0,
  grand_total_inr REAL NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'paid', 'overdue')),
  issued_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS backup_records (
  id TEXT PRIMARY KEY,
  admin_user_id TEXT NOT NULL REFERENCES users(id),
  storage_key TEXT NOT NULL,
  checksum_sha256 TEXT NOT NULL,
  record_count INTEGER NOT NULL,
  cutoff_date_iso TEXT NOT NULL,
  verified INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_orders_store_created ON orders(store_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bills_store_issued ON bills(store_id, issued_at DESC);

-- Seed core Jaydev Namkeens wholesale snack catalog
INSERT OR IGNORE INTO snacks (id, code, name, category, pack_weight_grams, unit_price_inr, available_stock_kg, low_stock_threshold_kg, is_active, updated_at) VALUES
  ('snk-nylon-sev', 'JN-SEV-01', 'Nylon Sev', 'sev', 500, 115, 48.0, 10, 1, '2026-12-14T05:00:00Z'),
  ('snk-phudina-sev', 'JN-SEV-02', 'Phudina Sev', 'sev', 500, 125, 6.5, 10, 1, '2026-12-14T05:00:00Z'),
  ('snk-chawana', 'JN-CHW-01', 'Chawana Mix', 'chawana_mix', 1000, 230, 34.0, 10, 1, '2026-12-14T05:00:00Z'),
  ('snk-tumtum', 'JN-TUM-01', 'Masala Tumtum', 'tumtum_kurkure', 500, 120, 29.0, 10, 1, '2026-12-14T05:00:00Z'),
  ('snk-chakri', 'JN-CHK-01', 'Crispy Chakri', 'chakri_gathiya', 250, 65, 8.0, 10, 1, '2026-12-14T05:00:00Z'),
  ('snk-wafers', 'JN-WAF-01', 'Banana Wafers', 'wafers', 5000, 980, 65.0, 10, 1, '2026-12-14T05:00:00Z');
