-- Migration 0004: Remote Maintenance / Coming Soon & App Version Control Flags
-- All boolean flags default to 0 (false) so the app stays open by default.

CREATE TABLE IF NOT EXISTS app_runtime_config (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  maintenance_enabled INTEGER NOT NULL DEFAULT 0,
  coming_soon_enabled INTEGER NOT NULL DEFAULT 0,
  version_check_enabled INTEGER NOT NULL DEFAULT 0,
  force_update_enabled INTEGER NOT NULL DEFAULT 0,
  soft_update_enabled INTEGER NOT NULL DEFAULT 0,
  web_reload_required INTEGER NOT NULL DEFAULT 0,
  maintenance_title TEXT NOT NULL DEFAULT 'We Are Upgrading Jaydev Namkeens',
  maintenance_message TEXT NOT NULL DEFAULT 'The app is temporarily unavailable while we complete scheduled improvements. Please check back shortly.',
  coming_soon_title TEXT NOT NULL DEFAULT 'Coming Soon',
  coming_soon_message TEXT NOT NULL DEFAULT 'Jaydev Namkeens Wholesale Ordering is getting ready to launch. Thank you for your patience!',
  expected_return_text TEXT NOT NULL DEFAULT '',
  support_phone TEXT NOT NULL DEFAULT '+91 98250 00000',
  min_supported_version TEXT NOT NULL DEFAULT '1.0.0',
  latest_version TEXT NOT NULL DEFAULT '1.0.0',
  update_title TEXT NOT NULL DEFAULT 'Update Available',
  update_message TEXT NOT NULL DEFAULT 'A newer version of Jaydev Namkeens is ready with important improvements. Please update to continue.',
  android_store_url TEXT NOT NULL DEFAULT 'https://play.google.com/store/apps/details?id=com.jaydevnamkeens.app',
  ios_store_url TEXT NOT NULL DEFAULT 'https://apps.apple.com/app/jaydev-namkeens/id0000000000',
  updated_by TEXT NOT NULL DEFAULT 'system',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO app_runtime_config (
  id,
  maintenance_enabled,
  coming_soon_enabled,
  version_check_enabled,
  force_update_enabled,
  soft_update_enabled,
  web_reload_required
) VALUES (1, 0, 0, 0, 0, 0, 0);
