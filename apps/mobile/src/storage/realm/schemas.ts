import Realm from 'realm';

export class SnackSchema extends Realm.Object<SnackSchema> {
  id!: string;
  code!: string;
  name!: string;
  category!: string;
  packWeightGrams!: number;
  unitPriceInr!: number;
  availableStockKg!: number;
  lowStockThresholdKg!: number;
  updatedAt!: string;

  static schema: Realm.ObjectSchema = {
    name: 'Snack',
    primaryKey: 'id',
    properties: {
      id: 'string',
      code: 'string',
      name: 'string',
      category: 'string',
      packWeightGrams: 'int',
      unitPriceInr: 'double',
      availableStockKg: 'double',
      lowStockThresholdKg: 'double',
      updatedAt: 'string',
    },
  };
}

export class LocalOrderSchema extends Realm.Object<LocalOrderSchema> {
  id!: string;
  orderNumber!: string;
  storeId!: string;
  storeName!: string;
  storeAddress!: string;
  totalPacks!: number;
  totalWeightKg!: number;
  subtotalInr!: number;
  status!: string;
  payloadJson!: string;
  createdAt!: string;

  static schema: Realm.ObjectSchema = {
    name: 'LocalOrder',
    primaryKey: 'id',
    properties: {
      id: 'string',
      orderNumber: 'string',
      storeId: 'string',
      storeName: 'string',
      storeAddress: 'string',
      totalPacks: 'int',
      totalWeightKg: 'double',
      subtotalInr: 'double',
      status: 'string',
      payloadJson: 'string',
      createdAt: 'string',
    },
  };
}

export class SyncQueueSchema extends Realm.Object<SyncQueueSchema> {
  id!: string;
  idempotencyKey!: string;
  operation!: string;
  payloadJson!: string;
  retryCount!: number;
  createdAt!: string;

  static schema: Realm.ObjectSchema = {
    name: 'SyncQueue',
    primaryKey: 'id',
    properties: {
      id: 'string',
      idempotencyKey: 'string',
      operation: 'string',
      payloadJson: 'string',
      retryCount: 'int',
      createdAt: 'string',
    },
  };
}
