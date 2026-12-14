export const STORE_LOCAL_RETENTION_DAYS = 30; // 1-Month Store Partner local sync
export const ADMIN_BACKUP_RETENTION_DAYS = 90; // 3-Month Admin backup & purge

export type SyncOperationType = 'PLACE_ORDER' | 'RESTOCK_SNACK' | 'UPDATE_ORDER_STATUS';

export interface SyncQueueItem<TPayload = unknown> {
  id: string;
  idempotencyKey: string;
  operation: SyncOperationType;
  payload: TPayload;
  createdAt: string;
  retryCount: number;
  lastError?: string;
}

export function getCutoffDateIso(daysAgo: number, now: Date = new Date()): string {
  const cutoff = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
  return cutoff.toISOString();
}

export function filterStoreOneMonthWindow<T extends { createdAt: string }>(
  records: T[],
  now: Date = new Date()
): T[] {
  const cutoffMs = new Date(getCutoffDateIso(STORE_LOCAL_RETENTION_DAYS, now)).getTime();
  return records.filter((r) => new Date(r.createdAt).getTime() >= cutoffMs);
}

export function isThreeMonthBackupDue(lastBackupIso: string | null, now: Date = new Date()): boolean {
  if (!lastBackupIso) return true;
  const elapsedDays = (now.getTime() - new Date(lastBackupIso).getTime()) / (24 * 60 * 60 * 1000);
  return elapsedDays >= ADMIN_BACKUP_RETENTION_DAYS;
}

export interface BackupAndPurgeAdapter {
  exportRecordsBefore(cutoffIso: string): Promise<{ json: string; count: number; checksumSha256: string }>;
  uploadBackup(json: string, checksumSha256: string, count: number, cutoffIso: string): Promise<{ verified: boolean }>;
  deleteLocalRecordsBefore(cutoffIso: string): Promise<number>;
}

/**
 * Safety-first 3-month Admin backup & cleanup workflow:
 * Local records are NEVER deleted unless the remote Cloudflare R2 upload returns verified === true.
 */
export async function executeThreeMonthBackupAndCleanup(
  adapter: BackupAndPurgeAdapter,
  userConfirmed: boolean,
  now: Date = new Date()
): Promise<{ status: 'cancelled' | 'nothing_to_clean' | 'backup_failed' | 'completed'; deletedCount: number }> {
  if (!userConfirmed) {
    return { status: 'cancelled', deletedCount: 0 };
  }
  const cutoffIso = getCutoffDateIso(ADMIN_BACKUP_RETENTION_DAYS, now);
  const exported = await adapter.exportRecordsBefore(cutoffIso);
  if (exported.count === 0) {
    return { status: 'nothing_to_clean', deletedCount: 0 };
  }
  const uploadResult = await adapter.uploadBackup(
    exported.json,
    exported.checksumSha256,
    exported.count,
    cutoffIso
  );
  if (!uploadResult.verified) {
    return { status: 'backup_failed', deletedCount: 0 };
  }
  const deletedCount = await adapter.deleteLocalRecordsBefore(cutoffIso);
  return { status: 'completed', deletedCount };
}

export async function flushOfflineQueue(
  queue: SyncQueueItem[],
  executor: (item: SyncQueueItem) => Promise<void>
): Promise<{ syncedIds: string[]; remaining: SyncQueueItem[] }> {
  const syncedIds: string[] = [];
  const remaining: SyncQueueItem[] = [];

  for (const item of queue) {
    try {
      await executor(item);
      syncedIds.push(item.id);
    } catch (err) {
      remaining.push({
        ...item,
        retryCount: item.retryCount + 1,
        lastError: err instanceof Error ? err.message : 'Sync pending',
      });
    }
  }

  return { syncedIds, remaining };
}
