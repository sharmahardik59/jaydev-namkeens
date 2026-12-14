import type { BackupRecord, Order, SnackItem, StorePartner, WholesaleBill } from '@jaydev/domain';

export interface ApiClientConfig {
  baseUrl: string;
  getAuthToken: () => Promise<string | null>;
}

export class JaydevApiClient {
  constructor(private readonly config: ApiClientConfig) {}

  private async request<T>(
    path: string,
    init: RequestInit & { idempotencyKey?: string; signal?: AbortSignal } = {}
  ): Promise<T> {
    const token = await this.config.getAuthToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(init.headers as Record<string, string> | undefined),
    };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (init.idempotencyKey) headers['Idempotency-Key'] = init.idempotencyKey;

    const response = await fetch(`${this.config.baseUrl}${path}`, {
      ...init,
      headers,
      signal: init.signal,
    });

    if (!response.ok) {
      throw new Error(
        response.status === 401
          ? 'Please sign in again to continue.'
          : 'Unable to complete your request right now. Please try again.'
      );
    }
    return (await response.json()) as T;
  }

  listSnacks(signal?: AbortSignal) {
    return this.request<SnackItem[]>('/v1/inventory', { signal });
  }

  saveSnack(snack: Partial<SnackItem>, signal?: AbortSignal) {
    return this.request<SnackItem>('/v1/inventory', { method: 'POST', body: JSON.stringify(snack), signal });
  }

  restockSnack(snackId: string, addKg: number, idempotencyKey: string, signal?: AbortSignal) {
    return this.request<SnackItem>(`/v1/inventory/${snackId}/restock`, {
      method: 'POST',
      body: JSON.stringify({ addKg }),
      idempotencyKey,
      signal,
    });
  }

  listOrders(signal?: AbortSignal) {
    return this.request<Order[]>('/v1/orders', { signal });
  }

  placeOrder(order: Order, signal?: AbortSignal) {
    return this.request<Order>('/v1/orders', {
      method: 'POST',
      body: JSON.stringify(order),
      idempotencyKey: order.idempotencyKey,
      signal,
    });
  }

  updateOrderStatus(orderId: string, status: Order['status'], signal?: AbortSignal) {
    return this.request<Order>(`/v1/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
      signal,
    });
  }

  listBills(signal?: AbortSignal) {
    return this.request<WholesaleBill[]>('/v1/bills', { signal });
  }

  createBill(orderId: string, signal?: AbortSignal) {
    return this.request<WholesaleBill>('/v1/bills', {
      method: 'POST',
      body: JSON.stringify({ orderId }),
      signal,
    });
  }

  registerStore(store: Omit<StorePartner, 'id' | 'createdAt'>, signal?: AbortSignal) {
    return this.request<StorePartner>('/v1/stores/register', {
      method: 'POST',
      body: JSON.stringify(store),
      signal,
    });
  }

  uploadThreeMonthBackup(
    payload: { snapshotJson: string; checksumSha256: string; recordCount: number; cutoffDateIso: string },
    signal?: AbortSignal
  ) {
    return this.request<BackupRecord>('/v1/backups/three-month', {
      method: 'POST',
      body: JSON.stringify(payload),
      signal,
    });
  }
}
