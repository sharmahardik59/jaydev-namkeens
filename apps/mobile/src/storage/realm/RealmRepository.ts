import Realm from 'realm';
import { getCutoffDateIso, STORE_LOCAL_RETENTION_DAYS } from '@jaydev/sync-engine';
import { LocalOrderSchema, SnackSchema, SyncQueueSchema } from './schemas';

let realmInstance: Realm | null = null;

export async function getRealm(): Promise<Realm> {
  if (realmInstance && !realmInstance.isClosed) return realmInstance;
  realmInstance = await Realm.open({
    path: 'jaydev_namkeens.realm',
    schema: [SnackSchema, LocalOrderSchema, SyncQueueSchema],
    schemaVersion: 1,
  });
  return realmInstance;
}

export function closeRealm(): void {
  if (realmInstance && !realmInstance.isClosed) {
    realmInstance.close();
    realmInstance = null;
  }
}

export async function pruneStoreOneMonthWindow(): Promise<number> {
  const realm = await getRealm();
  const cutoffIso = getCutoffDateIso(STORE_LOCAL_RETENTION_DAYS);
  const expired = realm.objects<LocalOrderSchema>('LocalOrder').filtered('createdAt < $0', cutoffIso);
  const count = expired.length;
  if (count > 0) {
    realm.write(() => realm.delete(expired));
  }
  return count;
}

export async function exportAdminRecordsBefore(cutoffIso: string) {
  const realm = await getRealm();
  const oldOrders = realm.objects<LocalOrderSchema>('LocalOrder').filtered('createdAt < $0', cutoffIso);
  const snapshot = oldOrders.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    storeId: o.storeId,
    subtotalInr: o.subtotalInr,
    createdAt: o.createdAt,
  }));
  const json = JSON.stringify(snapshot);
  return { json, count: snapshot.length, checksumSha256: `len-${json.length}-${cutoffIso}` };
}

export async function deleteLocalRecordsBefore(cutoffIso: string): Promise<number> {
  const realm = await getRealm();
  const oldOrders = realm.objects<LocalOrderSchema>('LocalOrder').filtered('createdAt < $0', cutoffIso);
  const count = oldOrders.length;
  if (count > 0) {
    realm.write(() => realm.delete(oldOrders));
  }
  return count;
}
