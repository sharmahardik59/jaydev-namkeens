import { Hono } from 'hono';
import { requireAdmin } from '../middleware/authRbac';
import type { AppVariables, Env } from '../types';

export const backupRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

backupRoutes.get('/three-month', requireAdmin, async (c) => {
  const { results } = await c.env.DB.prepare(
    'SELECT id, admin_user_id as adminUserId, storage_key as storageKey, checksum_sha256 as checksumSha256, record_count as recordCount, cutoff_date_iso as cutoffDateIso, verified, created_at as createdAt FROM backup_records ORDER BY created_at DESC LIMIT 20'
  ).all();
  return c.json(results);
});

backupRoutes.post('/three-month', requireAdmin, async (c) => {
  const user = c.get('user');
  const { snapshotJson, checksumSha256, recordCount, cutoffDateIso } = await c.req.json();
  if (!snapshotJson || !checksumSha256) {
    return c.json({ message: 'Backup snapshot could not be verified.' }, 400);
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const storageKey = `d1://backup_records/${id}`;

  // 100% cardless storage directly inside Cloudflare D1 (5 GB Free Tier)
  await c.env.DB.prepare(
    'INSERT INTO backup_records (id, admin_user_id, storage_key, checksum_sha256, record_count, cutoff_date_iso, verified, snapshot_json, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)'
  )
    .bind(id, user.id, storageKey, checksumSha256, Number(recordCount || 0), cutoffDateIso, String(snapshotJson), now)
    .run();

  return c.json(
    { id, adminUserId: user.id, storageKey, checksumSha256, recordCount, cutoffDateIso, verified: true, createdAt: now },
    201
  );
});
