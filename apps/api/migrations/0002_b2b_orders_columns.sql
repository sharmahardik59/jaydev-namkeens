-- Migration 0002: Ensure B2B order lookup & idempotency indexes exist
-- (B2B columns are already defined in 0001_initial_schema.sql and applied on remote D1)
CREATE INDEX IF NOT EXISTS idx_orders_store_created ON orders(store_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_idempotency ON orders(idempotency_key);
