-- Migration 0005: Native D1 Auth + Password Reset + Full Production Seed Data
-- Adds password/Google auth columns to users, password_reset_codes table, and realistic data in every table.

ALTER TABLE users ADD COLUMN password_hash TEXT;
ALTER TABLE users ADD COLUMN password_salt TEXT;
ALTER TABLE users ADD COLUMN auth_provider TEXT NOT NULL DEFAULT 'password';
ALTER TABLE users ADD COLUMN firebase_uid TEXT;
ALTER TABLE users ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1;

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);
CREATE INDEX IF NOT EXISTS idx_users_firebase_uid ON users(firebase_uid);

CREATE TABLE IF NOT EXISTS password_reset_codes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  identifier TEXT NOT NULL,
  code TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reset_codes_user ON password_reset_codes(user_id, created_at DESC);

-- 1. Seed Stores (5 Gujarat B2B Wholesale Retail Partners)
INSERT OR IGNORE INTO stores (id, owner_name, store_name, phone, address, city, pincode, latitude, longitude, created_at) VALUES
  ('str-patel-kirana', 'Rameshbhai Patel', 'Patel Kirana Store', '+919825044120', 'Shop 12, Station Road, Sihunj Chowkdi', 'Sihunj', '387130', 22.8462, 72.7618, '2026-10-01T06:00:00Z'),
  ('str-ganesh-mart', 'Maheshbhai Shah', 'Shree Ganesh Supermart', '+919825044121', 'Plot 4, Main Bazaar, Near Bus Stand', 'Mehmedabad', '387130', 22.8285, 72.7662, '2026-10-05T07:15:00Z'),
  ('str-ambica-mart', 'Nitinbhai Desai', 'Ambica Provision Mart', '+919825044122', 'Ground Floor, Santram Road', 'Nadiad', '387001', 22.6916, 72.8634, '2026-10-10T08:30:00Z'),
  ('str-krishna-farsan', 'Kiranbhai Prajapati', 'Krishna Farsan & Mart', '+919825044123', 'Near Tower Chowk, Modasa Highway', 'Kapadvanj', '387620', 23.0218, 73.0715, '2026-10-18T09:00:00Z'),
  ('str-shivam-store', 'Bharatbhai Chauhan', 'Shivam General Store', '+919825044124', 'Opp. Taluka Panchayat, College Road', 'Kheda', '387411', 22.7506, 72.6847, '2026-11-02T10:00:00Z');

-- 2. Seed Users (Valid Admin & Store Partner Credentials with PBKDF2-SHA256 hashes)
-- Admin: admin@jaydevnamkeens.in / +919825000001 -> Admin@1234
-- Store Partners: patel.kirana@jaydevnamkeens.in, ganesh.mart@jaydevnamkeens.in, ambica.mart@jaydevnamkeens.in, newstore@jaydevnamkeens.in -> Store@1234
INSERT OR IGNORE INTO users (id, clerk_user_id, role, full_name, email, phone, store_id, onboarding_completed, password_hash, password_salt, auth_provider, is_active, created_at) VALUES
  ('usr-admin-01', 'local_admin_01', 'admin', 'Hardik Sharma (Admin)', 'admin@jaydevnamkeens.in', '+919825000001', NULL, 1, '033860afc619bdb5a5cb262cd1e77ebe56dee89fb23a6761f43519e3f47673ca', 'a1b2c3d4e5f60718293a4b5c6d7e8f90', 'password', 1, '2026-10-01T05:00:00Z'),
  ('usr-store-01', 'local_store_01', 'store_partner', 'Rameshbhai Patel', 'patel.kirana@jaydevnamkeens.in', '+919825044120', 'str-patel-kirana', 1, '176c197be045793ff9a0c9bcd8f25129c1afe06abef3c582e8a313fe74c11f7b', '1029384756abcdef1029384756abcdef', 'password', 1, '2026-10-01T06:05:00Z'),
  ('usr-store-02', 'local_store_02', 'store_partner', 'Maheshbhai Shah', 'ganesh.mart@jaydevnamkeens.in', '+919825044121', 'str-ganesh-mart', 1, 'd3637a37b9332dc82f8a8a0ebf331185bc3d84f0054c47d51728047dce7dad83', '2233445566778899aabbccddeeff0011', 'password', 1, '2026-10-05T07:20:00Z'),
  ('usr-store-03', 'local_store_03', 'store_partner', 'Nitinbhai Desai', 'ambica.mart@jaydevnamkeens.in', '+919825044122', 'str-ambica-mart', 1, '8d58432db7f81e4dd7a02370fac837cff0d58688be6dd80b2a0a2af5c5f3956a', '3344556677889900aabbccddeeff1122', 'password', 1, '2026-10-10T08:35:00Z'),
  ('usr-store-new', 'local_store_new', 'store_partner', 'Sanjaybhai Mehta', 'newstore@jaydevnamkeens.in', '+919825044129', NULL, 0, '5099807b43b8e9e7f40c58734825af3cc578378444cab4fc3648bfa8438dc3c0', '4455667788990011aabbccddeeff2233', 'password', 1, '2026-12-10T09:00:00Z');

-- 3. Seed Full Wholesale Snack Catalog (12 Products across all 5 categories)
INSERT OR IGNORE INTO snacks (id, code, name, category, pack_weight_grams, unit_price_inr, available_stock_kg, low_stock_threshold_kg, is_active, updated_at) VALUES
  ('snk-nylon-sev', 'JN-SEV-01', 'Nylon Sev', 'sev', 500, 115, 48.0, 10, 1, '2026-12-14T05:00:00Z'),
  ('snk-phudina-sev', 'JN-SEV-02', 'Phudina Sev', 'sev', 500, 125, 6.5, 10, 1, '2026-12-14T05:00:00Z'),
  ('snk-ratlami-sev', 'JN-SEV-03', 'Ratlami Laung Sev', 'sev', 1000, 240, 52.0, 15, 1, '2026-12-14T05:15:00Z'),
  ('snk-chawana', 'JN-CHW-01', 'Chawana Mix', 'chawana_mix', 1000, 230, 34.0, 10, 1, '2026-12-14T05:00:00Z'),
  ('snk-tikha-mitha', 'JN-CHW-02', 'Tikha Mitha Chawana', 'chawana_mix', 500, 118, 41.5, 12, 1, '2026-12-14T05:20:00Z'),
  ('snk-farali-chevdo', 'JN-CHW-03', 'Farali Chevdo', 'chawana_mix', 500, 145, 7.0, 10, 1, '2026-12-14T05:25:00Z'),
  ('snk-tumtum', 'JN-TUM-01', 'Masala Tumtum', 'tumtum_kurkure', 500, 120, 29.0, 10, 1, '2026-12-14T05:00:00Z'),
  ('snk-kurkure-sticks', 'JN-TUM-02', 'Chatpata Kurkure Sticks', 'tumtum_kurkure', 250, 58, 22.5, 8, 1, '2026-12-14T05:30:00Z'),
  ('snk-chakri', 'JN-CHK-01', 'Crispy Chakri', 'chakri_gathiya', 250, 65, 8.0, 10, 1, '2026-12-14T05:00:00Z'),
  ('snk-bhavnagari-gathiya', 'JN-CHK-02', 'Bhavnagari Gathiya', 'chakri_gathiya', 1000, 225, 64.0, 15, 1, '2026-12-14T05:35:00Z'),
  ('snk-wafers', 'JN-WAF-01', 'Banana Wafers (Bulk)', 'wafers', 5000, 980, 65.0, 15, 1, '2026-12-14T05:00:00Z'),
  ('snk-potato-wafers', 'JN-WAF-02', 'Salted Potato Wafers', 'wafers', 500, 135, 31.0, 10, 1, '2026-12-14T05:40:00Z');

-- 4. Seed Wholesale Orders (8 Realistic B2B Orders across all statuses)
INSERT OR IGNORE INTO orders (id, order_number, store_id, total_packs, total_weight_kg, subtotal_inr, status, delivery_slot, notes, idempotency_key, created_at, updated_at) VALUES
  ('ord-2026-101', 'JN-260101', 'str-patel-kirana', 40, 25.0, 5750, 'delivered', 'tomorrow_morning', 'Deliver before 10 AM near Station Road gate', 'seed-idem-101', '2026-12-10T06:30:00Z', '2026-12-10T11:20:00Z'),
  ('ord-2026-102', 'JN-260102', 'str-ganesh-mart', 30, 25.0, 5850, 'delivered', 'afternoon_route', 'Call Maheshbhai on arrival', 'seed-idem-102', '2026-12-11T08:15:00Z', '2026-12-11T15:40:00Z'),
  ('ord-2026-103', 'JN-260103', 'str-ambica-mart', 26, 33.0, 7180, 'dispatched', 'tomorrow_morning', 'Keep Banana Wafers cartons on top', 'seed-idem-103', '2026-12-12T09:00:00Z', '2026-12-13T07:10:00Z'),
  ('ord-2026-104', 'JN-260104', 'str-krishna-farsan', 50, 22.5, 5350, 'packed', 'afternoon_route', 'Festival weekend stock', 'seed-idem-104', '2026-12-13T10:30:00Z', '2026-12-13T16:00:00Z'),
  ('ord-2026-105', 'JN-260105', 'str-patel-kirana', 35, 22.5, 5140, 'pending', 'tomorrow_morning', 'Need fresh morning batch of Bhavnagari Gathiya', 'seed-idem-105', '2026-12-14T04:45:00Z', '2026-12-14T04:45:00Z'),
  ('ord-2026-106', 'JN-260106', 'str-shivam-store', 24, 16.0, 3760, 'pending', 'urgent', 'Urgent restock for local fair', 'seed-idem-106', '2026-12-14T06:10:00Z', '2026-12-14T06:10:00Z'),
  ('ord-2026-107', 'JN-260107', 'str-ganesh-mart', 18, 12.0, 2810, 'pending', 'afternoon_route', 'Standard wholesale cartons', 'seed-idem-107', '2026-12-14T07:30:00Z', '2026-12-14T07:30:00Z'),
  ('ord-2026-108', 'JN-260108', 'str-ambica-mart', 10, 5.0, 1200, 'cancelled', 'afternoon_route', 'Duplicate order cancelled by store', 'seed-idem-108', '2026-12-09T11:00:00Z', '2026-12-09T12:15:00Z');

-- 5. Seed Order Line Items
INSERT OR IGNORE INTO order_items (id, order_id, snack_id, snack_name, pack_weight_grams, quantity_packs, unit_price_inr, line_weight_kg, line_total_inr) VALUES
  ('oi-101-1', 'ord-2026-101', 'snk-nylon-sev', 'Nylon Sev', 500, 30, 115, 15.0, 3450),
  ('oi-101-2', 'ord-2026-101', 'snk-chawana', 'Chawana Mix', 1000, 10, 230, 10.0, 2300),
  ('oi-102-1', 'ord-2026-102', 'snk-ratlami-sev', 'Ratlami Laung Sev', 1000, 15, 240, 15.0, 3600),
  ('oi-102-2', 'ord-2026-102', 'snk-bhavnagari-gathiya', 'Bhavnagari Gathiya', 1000, 10, 225, 10.0, 2250),
  ('oi-103-1', 'ord-2026-103', 'snk-wafers', 'Banana Wafers (Bulk)', 5000, 4, 980, 20.0, 3920),
  ('oi-103-2', 'ord-2026-103', 'snk-tikha-mitha', 'Tikha Mitha Chawana', 500, 20, 118, 10.0, 2360),
  ('oi-103-3', 'ord-2026-103', 'snk-tumtum', 'Masala Tumtum', 500, 2, 120, 1.0, 240),
  ('oi-104-1', 'ord-2026-104', 'snk-chakri', 'Crispy Chakri', 250, 30, 65, 7.5, 1950),
  ('oi-104-2', 'ord-2026-104', 'snk-phudina-sev', 'Phudina Sev', 500, 10, 125, 5.0, 1250),
  ('oi-104-3', 'ord-2026-104', 'snk-nylon-sev', 'Nylon Sev', 500, 10, 115, 5.0, 1150),
  ('oi-105-1', 'ord-2026-105', 'snk-bhavnagari-gathiya', 'Bhavnagari Gathiya', 1000, 10, 225, 10.0, 2250),
  ('oi-105-2', 'ord-2026-105', 'snk-nylon-sev', 'Nylon Sev', 500, 15, 115, 7.5, 1725),
  ('oi-105-3', 'ord-2026-105', 'snk-kurkure-sticks', 'Chatpata Kurkure Sticks', 250, 10, 58, 2.5, 580),
  ('oi-106-1', 'ord-2026-106', 'snk-potato-wafers', 'Salted Potato Wafers', 500, 16, 135, 8.0, 2160),
  ('oi-106-2', 'ord-2026-106', 'snk-tumtum', 'Masala Tumtum', 500, 8, 120, 4.0, 960),
  ('oi-107-1', 'ord-2026-107', 'snk-farali-chevdo', 'Farali Chevdo', 500, 10, 145, 5.0, 1450),
  ('oi-107-2', 'ord-2026-107', 'snk-chawana', 'Chawana Mix', 1000, 6, 230, 6.0, 1380),
  ('oi-108-1', 'ord-2026-108', 'snk-tumtum', 'Masala Tumtum', 500, 10, 120, 5.0, 1200);

-- 6. Seed Wholesale Bills (Simple Non-GST Bills with GST-Ready Schema)
INSERT OR IGNORE INTO bills (id, bill_number, order_id, store_id, subtotal_inr, tax_enabled, gstin, cgst_rate, sgst_rate, cgst_amount_inr, sgst_amount_inr, grand_total_inr, payment_status, issued_at) VALUES
  ('bill-2026-101', 'JN-BILL-260101', 'ord-2026-101', 'str-patel-kirana', 5750, 0, NULL, 0, 0, 0, 0, 5750, 'paid', '2026-12-10T11:30:00Z'),
  ('bill-2026-102', 'JN-BILL-260102', 'ord-2026-102', 'str-ganesh-mart', 5850, 0, NULL, 0, 0, 0, 0, 5850, 'paid', '2026-12-11T16:00:00Z'),
  ('bill-2026-103', 'JN-BILL-260103', 'ord-2026-103', 'str-ambica-mart', 7180, 0, NULL, 0, 0, 0, 0, 7180, 'unpaid', '2026-12-13T07:20:00Z'),
  ('bill-2026-104', 'JN-BILL-260104', 'ord-2026-104', 'str-krishna-farsan', 5350, 0, NULL, 0, 0, 0, 0, 5350, 'overdue', '2026-12-13T16:15:00Z');

-- 7. Seed Stock Ledger (Production Restocks & Dispatch Deductions)
INSERT OR IGNORE INTO stock_ledger (id, snack_id, delta_kg, reason, reference_order_id, actor_user_id, created_at) VALUES
  ('led-001', 'snk-nylon-sev', 60.0, 'production_restock', NULL, 'usr-admin-01', '2026-12-09T05:00:00Z'),
  ('led-002', 'snk-chawana', 45.0, 'production_restock', NULL, 'usr-admin-01', '2026-12-09T05:30:00Z'),
  ('led-003', 'snk-bhavnagari-gathiya', 75.0, 'production_restock', NULL, 'usr-admin-01', '2026-12-10T04:45:00Z'),
  ('led-004', 'snk-wafers', 85.0, 'production_restock', NULL, 'usr-admin-01', '2026-12-10T05:15:00Z'),
  ('led-005', 'snk-nylon-sev', -15.0, 'order_dispatch_deduction', 'ord-2026-101', 'usr-admin-01', '2026-12-10T11:20:00Z'),
  ('led-006', 'snk-chawana', -10.0, 'order_dispatch_deduction', 'ord-2026-101', 'usr-admin-01', '2026-12-10T11:20:00Z'),
  ('led-007', 'snk-ratlami-sev', -15.0, 'order_dispatch_deduction', 'ord-2026-102', 'usr-admin-01', '2026-12-11T15:40:00Z'),
  ('led-008', 'snk-bhavnagari-gathiya', -10.0, 'order_dispatch_deduction', 'ord-2026-102', 'usr-admin-01', '2026-12-11T15:40:00Z'),
  ('led-009', 'snk-wafers', -20.0, 'order_dispatch_deduction', 'ord-2026-103', 'usr-admin-01', '2026-12-13T07:10:00Z'),
  ('led-010', 'snk-tikha-mitha', -10.0, 'order_dispatch_deduction', 'ord-2026-103', 'usr-admin-01', '2026-12-13T07:10:00Z');

-- 8. Seed Backup Records (Cardless D1 Snapshots)
INSERT OR IGNORE INTO backup_records (id, admin_user_id, storage_key, checksum_sha256, record_count, cutoff_date_iso, verified, created_at, snapshot_json) VALUES
  ('bkp-2026-q3', 'usr-admin-01', 'd1-snapshot/2026-09-30-q3.json', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', 142, '2026-06-30T00:00:00Z', 1, '2026-09-30T18:00:00Z', '{"ordersArchived":142,"billsArchived":138,"hub":"Sihunj Chowkdi"}'),
  ('bkp-2026-nov', 'usr-admin-01', 'd1-snapshot/2026-11-30-nov.json', '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08', 86, '2026-08-31T00:00:00Z', 1, '2026-11-30T18:00:00Z', '{"ordersArchived":86,"billsArchived":84,"hub":"Sihunj Chowkdi"}');
