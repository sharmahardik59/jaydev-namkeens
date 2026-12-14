import { createMiddleware } from 'hono/factory';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { UserProfile } from '@jaydev/domain';
import type { AppVariables, Env } from '../types';

export const requireAuth = createMiddleware<{ Bindings: Env; Variables: AppVariables }>(
  async (c, next) => {
    const authHeader = c.req.header('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return c.json({ message: 'Please sign in to continue.' }, 401);
    }

    const token = authHeader.slice(7);
    try {
      const jwks = createRemoteJWKSet(new URL(c.env.CLERK_JWKS_URL));
      const { payload } = await jwtVerify(token, jwks);
      const clerkUserId = String(payload.sub ?? '');

      const row = await c.env.DB.prepare(
        'SELECT id, clerk_user_id, role, full_name, email, phone, store_id, onboarding_completed, created_at FROM users WHERE clerk_user_id = ?'
      )
        .bind(clerkUserId)
        .first<Record<string, unknown>>();

      if (!row) {
        return c.json({ message: 'Please complete your store profile to continue.' }, 403);
      }

      const user: UserProfile = {
        id: String(row.id),
        clerkUserId: String(row.clerk_user_id),
        role: row.role === 'admin' ? 'admin' : 'store_partner',
        fullName: String(row.full_name),
        email: String(row.email),
        phone: String(row.phone),
        storeId: row.store_id ? String(row.store_id) : null,
        onboardingCompleted: Boolean(row.onboarding_completed),
        createdAt: String(row.created_at),
      };
      c.set('user', user);
      await next();
    } catch {
      return c.json({ message: 'Please sign in again to continue.' }, 401);
    }
  }
);

export const requireAdmin = createMiddleware<{ Bindings: Env; Variables: AppVariables }>(
  async (c, next) => {
    const user = c.get('user');
    if (user.role !== 'admin') {
      return c.json({ message: 'This section is available only to Jaydev Namkeens administrators.' }, 403);
    }
    await next();
  }
);
