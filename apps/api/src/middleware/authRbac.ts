import { createMiddleware } from 'hono/factory';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { UserProfile } from '@jaydev/domain';
import { verifySessionJwt } from '../utils/authCrypto';
import type { AppVariables, Env } from '../types';

function mapUserRow(row: Record<string, unknown>): UserProfile {
  return {
    id: String(row.id),
    clerkUserId: String(row.clerk_user_id ?? ''),
    role: row.role === 'admin' ? 'admin' : 'store_partner',
    fullName: String(row.full_name ?? row.name ?? 'Partner'),
    email: String(row.email ?? ''),
    phone: String(row.phone ?? ''),
    storeId: row.store_id ? String(row.store_id) : null,
    onboardingCompleted: Boolean(row.onboarding_completed),
    createdAt: String(row.created_at ?? ''),
  };
}

export const requireAuth = createMiddleware<{ Bindings: Env; Variables: AppVariables }>(
  async (c, next) => {
    const authHeader = c.req.header('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return c.json({ message: 'Please sign in to continue.' }, 401);
    }

    const token = authHeader.slice(7).trim();

    // 1. Primary path: Native Jaydev Namkeens HS256 Session JWT
    const localSession = await verifySessionJwt(token, c.env.AUTH_JWT_SECRET);
    if (localSession?.sub) {
      const row = await c.env.DB.prepare(
        'SELECT id, clerk_user_id, role, COALESCE(full_name, name) as full_name, email, phone, store_id, onboarding_completed, created_at FROM users WHERE id = ?'
      )
        .bind(localSession.sub)
        .first<Record<string, unknown>>();

      if (!row) {
        return c.json({ message: 'Account not found. Please sign in again.' }, 401);
      }

      c.set('user', mapUserRow(row));
      await next();
      return;
    }

    // 2. Fallback path: External Clerk JWKS token (if configured)
    try {
      const jwks = createRemoteJWKSet(new URL(c.env.CLERK_JWKS_URL));
      const { payload } = await jwtVerify(token, jwks);
      const clerkUserId = String(payload.sub ?? '');

      const row = await c.env.DB.prepare(
        'SELECT id, clerk_user_id, role, COALESCE(full_name, name) as full_name, email, phone, store_id, onboarding_completed, created_at FROM users WHERE clerk_user_id = ?'
      )
        .bind(clerkUserId)
        .first<Record<string, unknown>>();

      if (!row) {
        return c.json({ message: 'Please complete your store profile to continue.' }, 403);
      }

      c.set('user', mapUserRow(row));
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
