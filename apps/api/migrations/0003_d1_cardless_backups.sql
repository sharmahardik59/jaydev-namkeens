ALTER TABLE backup_records ADD COLUMN snapshot_json TEXT;
CREATE INDEX IF NOT EXISTS idx_backups_created ON backup_records(created_at DESC);
