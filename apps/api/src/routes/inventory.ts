import { Hono } from 'hono';
import { snackItemSchema, restockSchema } from '@jaydev/domain';
import { requireAdmin } from '../middleware/authRbac';
import type { AppVariables, Env } from '../types';

export const inventoryRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

inventoryRoutes.get('/', async (c) => {
  const cached = await c.env.CATALOG_KV.get('catalog:active', 'json');
  if (cached) return c.json(cached);

  const { results } = await c.env.DB.prepare(
    'SELECT id, code, name, category, pack_weight_grams as packWeightGrams, unit_price_inr as unitPriceInr, available_stock_kg as availableStockKg, low_stock_threshold_kg as lowStockThresholdKg, is_active as isActive, updated_at as updatedAt FROM snacks WHERE is_active = 1 ORDER BY name ASC'
  ).all();

  await c.env.CATALOG_KV.put('catalog:active', JSON.stringify(results), { expirationTtl: 60 });
  return c.json(results);
});

inventoryRoutes.post('/', requireAdmin, async (c) => {
  const body = await c.req.json();
  const parsed = await snackItemSchema.validate(body, { stripUnknown: true });
  const id = body.id || crypto.randomUUID();
  const now = new Date().toISOString();

  await c.env.DB.prepare(
    `INSERT INTO snacks (id, code, name, category, pack_weight_grams, unit_price_inr, available_stock_kg, low_stock_threshold_kg, is_active, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
     ON CONFLICT(id) DO UPDATE SET code=excluded.code, name=excluded.name, category=excluded.category,
       pack_weight_grams=excluded.pack_weight_grams, unit_price_inr=excluded.unit_price_inr,
       available_stock_kg=excluded.available_stock_kg, low_stock_threshold_kg=excluded.low_stock_threshold_kg,
       updated_at=excluded.updated_at`
  )
    .bind(id, parsed.code, parsed.name, parsed.category, parsed.packWeightGrams, parsed.unitPriceInr, parsed.availableStockKg, parsed.lowStockThresholdKg, now)
    .run();

  await c.env.CATALOG_KV.delete('catalog:active');
  return c.json({ id, ...parsed, isActive: true, updatedAt: now }, 201);
});

inventoryRoutes.patch('/:snackId', requireAdmin, async (c) => {
  const snackId = c.req.param('snackId');
  const existing = await c.env.DB.prepare('SELECT * FROM snacks WHERE id = ?')
    .bind(snackId)
    .first<Record<string, unknown>>();
  if (!existing) return c.json({ message: 'Snack not found.' }, 404);

  const body = (await c.req.json()) as Partial<{
    name: string;
    unitPriceInr: number;
    lowStockThresholdKg: number;
    availableStockKg: number;
  }>;
  const now = new Date().toISOString();
  const nextName = typeof body.name === 'string' && body.name.trim() ? body.name.trim() : String(existing.name);
  const nextPrice =
    typeof body.unitPriceInr === 'number' && body.unitPriceInr > 0
      ? body.unitPriceInr
      : Number(existing.unit_price_inr);
  const nextThreshold =
    typeof body.lowStockThresholdKg === 'number' && body.lowStockThresholdKg >= 0
      ? body.lowStockThresholdKg
      : Number(existing.low_stock_threshold_kg);
  const nextStock =
    typeof body.availableStockKg === 'number' && body.availableStockKg >= 0
      ? body.availableStockKg
      : Number(existing.available_stock_kg);

  await c.env.DB.prepare(
    'UPDATE snacks SET name = ?, unit_price_inr = ?, low_stock_threshold_kg = ?, available_stock_kg = ?, updated_at = ? WHERE id = ?'
  )
    .bind(nextName, nextPrice, nextThreshold, nextStock, now, snackId)
    .run();

  await c.env.CATALOG_KV.delete('catalog:active');
  const updated = await c.env.DB.prepare(
    'SELECT id, code, name, category, pack_weight_grams as packWeightGrams, unit_price_inr as unitPriceInr, available_stock_kg as availableStockKg, low_stock_threshold_kg as lowStockThresholdKg, is_active as isActive, updated_at as updatedAt FROM snacks WHERE id = ?'
  )
    .bind(snackId)
    .first();
  return c.json(updated);
});

inventoryRoutes.post('/:snackId/restock', requireAdmin, async (c) => {
  const snackId = c.req.param('snackId');
  const user = c.get('user');
  const { addKg } = await restockSchema.validate(await c.req.json());
  const now = new Date().toISOString();

  await c.env.DB.batch([
    c.env.DB.prepare('UPDATE snacks SET available_stock_kg = ROUND(available_stock_kg + ?, 3), updated_at = ? WHERE id = ?')
      .bind(addKg, now, snackId),
    c.env.DB.prepare('INSERT INTO stock_ledger (id, snack_id, delta_kg, reason, actor_user_id, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(crypto.randomUUID(), snackId, addKg, 'production_restock', user.id, now),
  ]);

  await c.env.CATALOG_KV.delete('catalog:active');
  const updated = await c.env.DB.prepare(
    'SELECT id, code, name, category, pack_weight_grams as packWeightGrams, unit_price_inr as unitPriceInr, available_stock_kg as availableStockKg, low_stock_threshold_kg as lowStockThresholdKg, updated_at as updatedAt FROM snacks WHERE id = ?'
  ).bind(snackId).first();

  return c.json(updated);
});
