import { Hono } from 'hono';
import { storeOnboardingSchema } from '@jaydev/domain';
import type { AppVariables, Env } from '../types';

export const storeRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

storeRoutes.post('/register', async (c) => {
  const user = c.get('user');
  const parsed = await storeOnboardingSchema.validate(await c.req.json(), { stripUnknown: true });
  const storeId = user.storeId || crypto.randomUUID();
  const now = new Date().toISOString();

  await c.env.DB.batch([
    c.env.DB.prepare(
      `INSERT INTO stores (id, owner_name, store_name, phone, address, city, pincode, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET owner_name=excluded.owner_name, store_name=excluded.store_name,
       phone=excluded.phone, address=excluded.address, city=excluded.city, pincode=excluded.pincode`
    ).bind(storeId, parsed.ownerName, parsed.storeName, parsed.phone, parsed.address, parsed.city, parsed.pincode, now),
    c.env.DB.prepare('UPDATE users SET store_id = ?, onboarding_completed = 1 WHERE id = ?').bind(storeId, user.id),
  ]);

  return c.json({ id: storeId, ...parsed, createdAt: now }, 201);
});
