import test from 'node:test';
import assert from 'node:assert/strict';

const DAYS_MS = 24 * 60 * 60 * 1000;

async function executeThreeMonthBackupAndCleanup(adapter, userConfirmed, now = new Date()) {
  if (!userConfirmed) return { status: 'cancelled', deletedCount: 0 };
  const cutoffIso = new Date(now.getTime() - 90 * DAYS_MS).toISOString();
  const exported = await adapter.exportRecordsBefore(cutoffIso);
  if (exported.count === 0) return { status: 'nothing_to_clean', deletedCount: 0 };
  const upload = await adapter.uploadBackup(exported.json, exported.checksumSha256, exported.count, cutoffIso);
  if (!upload.verified) return { status: 'backup_failed', deletedCount: 0 };
  const deletedCount = await adapter.deleteLocalRecordsBefore(cutoffIso);
  return { status: 'completed', deletedCount };
}

test('3-month cleanup aborts if user does not confirm popup', async () => {
  let deleted = false;
  const res = await executeThreeMonthBackupAndCleanup({
    exportRecordsBefore: async () => ({ json: '[]', count: 5, checksumSha256: 'abc' }),
    uploadBackup: async () => ({ verified: true }),
    deleteLocalRecordsBefore: async () => { deleted = true; return 5; },
  }, false);
  assert.equal(res.status, 'cancelled');
  assert.equal(deleted, false);
});

test('3-month cleanup NEVER deletes local data if backup verification fails', async () => {
  let deleted = false;
  const res = await executeThreeMonthBackupAndCleanup({
    exportRecordsBefore: async () => ({ json: '[1,2]', count: 2, checksumSha256: 'abc' }),
    uploadBackup: async () => ({ verified: false }),
    deleteLocalRecordsBefore: async () => { deleted = true; return 2; },
  }, true);
  assert.equal(res.status, 'backup_failed');
  assert.equal(deleted, false);
});

test('3-month cleanup deletes old local data only after verified backup', async () => {
  const res = await executeThreeMonthBackupAndCleanup({
    exportRecordsBefore: async () => ({ json: '[1,2,3]', count: 3, checksumSha256: 'sha256-ok' }),
    uploadBackup: async () => ({ verified: true }),
    deleteLocalRecordsBefore: async () => 3,
  }, true);
  assert.equal(res.status, 'completed');
  assert.equal(res.deletedCount, 3);
});

test('1-month Store Partner retention keeps only last 30 days locally', () => {
  const now = new Date('2026-12-14T10:00:00Z');
  const records = [
    { id: 'recent', createdAt: '2026-12-01T10:00:00Z' },
    { id: 'old', createdAt: '2026-10-15T10:00:00Z' },
  ];
  const cutoff = now.getTime() - 30 * DAYS_MS;
  const kept = records.filter((r) => new Date(r.createdAt).getTime() >= cutoff);
  assert.deepEqual(kept.map((r) => r.id), ['recent']);
});
