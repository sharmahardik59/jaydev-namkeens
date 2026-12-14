import { Hono } from 'hono';
import { buildOrderItems, packsToKg } from '@jaydev/domain';
import { requireAdmin } from '../middleware/authRbac';
import type { AppVariables, Env } from '../types';

export const orderRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

orderRoutes.get('/', async (c) => {
  const user = c.get('user');
  const sqlBase = `SELECT
      o.id,
      o.order_number as orderNumber,
      o.store_id as storeId,
      s.store_name as storeName,
      s.address as storeAddress,
      s.phone as storePhone,
      o.total_packs as totalPacks,
      o.total_weight_kg as totalWeightKg,
      o.subtotal_inr as subtotalInr,
      o.status,
      o.delivery_slot as deliverySlot,
      o.notes,
      o.idempotency_key as idempotencyKey,
      o.created_at as createdAt,
      o.updated_at as updatedAt
    FROM orders o
    JOIN stores s ON s.id = o.store_id`;

  const query =
    user.role === 'admin'
      ? c.env.DB.prepare(`${sqlBase} ORDER BY o.created_at DESC LIMIT 200`)
      : c.env.DB.prepare(`${sqlBase} WHERE o.store_id = ? ORDER BY o.created_at DESC LIMIT 100`).bind(user.storeId);

  const { results } = await query.all();
  return c.json(results);
});

orderRoutes.post('/', async (c) => {
  const user = c.get('user');
  const body = await c.req.json();
  const idempotencyKey = c.req.header('Idempotency-Key') || body.idempotencyKey || crypto.randomUUID();

  // Offline-retry idempotency check
  const existing = await c.env.DB.prepare('SELECT * FROM orders WHERE idempotency_key = ?').bind(idempotencyKey).first();
  if (existing) return c.json(existing, 200);

  const storeId = user.role === 'admin' ? body.storeId : user.storeId;
  if (!storeId) return c.json({ message: 'Please complete your store profile before placing an order.' }, 400);

  const { items, totalPacks, totalWeightKg, subtotalInr } = buildOrderItems(body.items ?? []);
  if (items.length === 0) return c.json({ message: 'Please select at least one snack pack.' }, 400);

  const orderId = crypto.randomUUID();
  const orderNumber = `JN-${Date.now().toString().slice(-6)}`;
  const now = new Date().toISOString();

  const statements: D1PreparedStatement[] = [
    c.env.DB.prepare(
      'INSERT INTO orders (id, order_number, store_id, total_packs, total_weight_kg, subtotal_inr, status, delivery_slot, notes, idempotency_key, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(orderId, orderNumber, storeId, totalPacks, totalWeightKg, subtotalInr, 'pending', body.deliverySlot || 'tomorrow_morning', body.notes || null, idempotencyKey, now, now),
  ];

  for (const item of items) {
    statements.push(
      c.env.DB.prepare(
        'INSERT INTO order_items (id, order_id, snack_id, snack_name, pack_weight_grams, quantity_packs, unit_price_inr, line_weight_kg, line_total_inr) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
      ).bind(crypto.randomUUID(), orderId, item.snackId, item.snackName, item.packWeightGrams, item.quantityPacks, item.unitPriceInr, item.lineWeightKg, item.lineTotalInr)
    );
  }

  await c.env.DB.batch(statements);
  return c.json({ id: orderId, orderNumber, storeId, items, totalPacks, totalWeightKg, subtotalInr, status: 'pending', createdAt: now }, 201);
});

orderRoutes.patch('/:orderId/status', requireAdmin, async (c) => {
  const orderId = c.req.param('orderId');
  const user = c.get('user');
  const { status } = await c.req.json();
  const now = new Date().toISOString();

  const current = await c.env.DB.prepare('SELECT status FROM orders WHERE id = ?').bind(orderId).first<{ status: string }>();
  if (!current) return c.json({ message: 'Order not found.' }, 404);

  const batch: D1PreparedStatement[] = [];

  // Atomic main stock deduction on transition into dispatched/delivered
  if ((status === 'dispatched' || status === 'delivered') && current.status !== 'dispatched' && current.status !== 'delivered') {
    const { results: items } = await c.env.DB.prepare(
      'SELECT snack_id, pack_weight_grams, quantity_packs FROM order_items WHERE order_id = ?'
    ).bind(orderId).all<Record<string, unknown>>();

    for (const line of items) {
      const deductKg = packsToKg(Number(line.pack_weight_grams) as 250 | 500 | 1000 | 5000, Number(line.quantity_packs));
      batch.push(
        c.env.DB.prepare(
          'UPDATE snacks SET available_stock_kg = ROUND(available_stock_kg - ?, 3), updated_at = ? WHERE id = ? AND available_stock_kg >= ?'
        ).bind(deductKg, now, String(line.snack_id), deductKg)
      );
      batch.push(
        c.env.DB.prepare(
          'INSERT INTO stock_ledger (id, snack_id, delta_kg, reason, reference_order_id, actor_user_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
        ).bind(crypto.randomUUID(), String(line.snack_id), -deductKg, 'order_dispatch_deduction', orderId, user.id, now)
      );
    }
    await c.env.CATALOG_KV.delete('catalog:active');
  }

  batch.push(c.env.DB.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?').bind(status, now, orderId));
  await c.env.DB.batch(batch);

  return c.json({ id: orderId, status, updatedAt: now });
});
