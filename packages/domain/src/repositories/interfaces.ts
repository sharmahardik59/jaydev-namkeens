import type { BackupRecord, Order, SnackItem, StorePartner, WholesaleBill } from '../types';

export interface IStockRepository {
  listSnacks(): Promise<SnackItem[]>;
  saveSnack(snack: SnackItem): Promise<SnackItem>;
  restockSnack(snackId: string, addKg: number): Promise<SnackItem>;
}

export interface IOrderRepository {
  listOrders(storeId?: string): Promise<Order[]>;
  getOrderById(orderId: string): Promise<Order | null>;
  placeOrder(order: Order): Promise<Order>;
  updateOrderStatus(orderId: string, status: Order['status']): Promise<Order>;
}

export interface IBillRepository {
  listBills(storeId?: string): Promise<WholesaleBill[]>;
  getBillById(billId: string): Promise<WholesaleBill | null>;
  createBillForOrder(orderId: string): Promise<WholesaleBill>;
}

export interface IBackupRepository {
  uploadThreeMonthBackup(payloadJson: string, checksumSha256: string, recordCount: number, cutoffIso: string): Promise<BackupRecord>;
  purgeLocalRecordsBefore(cutoffIso: string): Promise<number>;
}

export interface IStoreRepository {
  registerStoreProfile(store: Omit<StorePartner, 'id' | 'createdAt'>): Promise<StorePartner>;
}
