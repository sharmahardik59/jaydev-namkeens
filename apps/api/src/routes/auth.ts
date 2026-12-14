import { Hono } from 'hono';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import {
  forgotPasswordRequestSchema,
  forgotPasswordResetSchema,
  signInSchema,
  signUpSchema,
} from '@jaydev/domain';
import {
  generateSixDigitCode,
  hashPassword,
  normalizeIndianPhone,
  signSessionJwt,
  verifyPassword,
} from '../utils/authCrypto';
import { requireAuth } from '../middleware/authRbac';
import type { AppVariables, Env } from '../types';

export const authRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

const FIREBASE_PROJECT_ID = 'jaydev-namkeen';
const FIREBASE_JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const GOOGLE_OAUTH_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';

interface DbUserRow {
  id: string;
  clerk_user_id: string | null;
  role: string;
  name?: string | null;
  full_name?: string | null;
  email: string | null;
  phone: string | null;
  store_id: string | null;
  onboarding_completed: number | null;
  password_hash: string | null;
  password_salt: string | null;
  auth_provider: string | null;
  firebase_uid: string | null;
  created_at: string;
}

function serializeUser(row: DbUserRow) {
  return {
    id: row.id,
    clerkUserId: row.clerk_user_id ?? '',
    role: row.role === 'admin' ? ('admin' as const) : ('store_partner' as const),
    fullName: row.full_name || row.name || 'Store Partner',
    email: row.email ?? '',
    phone: row.phone ?? '',
    storeId: row.store_id ?? null,
    onboardingCompleted: Boolean(row.onboarding_completed),
    createdAt: row.created_at,
  };
}

async function fetchStoreForUser(db: D1Database, storeId: string | null) {
  if (!storeId) return null;
  const s = await db
    .prepare(
      'SELECT id, owner_name as ownerName, store_name as storeName, phone, address, city, pincode, latitude, longitude, created_at as createdAt FROM stores WHERE id = ?'
    )
    .bind(storeId)
    .first();
  return s ?? null;
}

async function findUserByIdentifier(db: D1Database, rawIdentifier: string): Promise<DbUserRow | null> {
  const trimmed = rawIdentifier.trim();
  const lowerEmail = trimmed.toLowerCase();
  const normalizedPhone = normalizeIndianPhone(trimmed);
  const row = await db
    .prepare(
      'SELECT * FROM users WHERE LOWER(COALESCE(email, "")) = ? OR phone = ? OR REPLACE(REPLACE(phone, " ", ""), "-", "") = ? LIMIT 1'
    )
    .bind(lowerEmail, trimmed, normalizedPhone)
    .first<DbUserRow>();
  return row ?? null;
}

// POST /v1/auth/login
authRoutes.post('/login', async (c) => {
  try {
    const body = await c.req.json();
    const parsed = await signInSchema.validate(body, { stripUnknown: true });
    const row = await findUserByIdentifier(c.env.DB, parsed.identifier);

    if (!row || !row.password_hash || !row.password_salt) {
      return c.json({ ok: false, message: 'Invalid email, mobile number, or password.' }, 401);
    }

    const valid = await verifyPassword(parsed.password, row.password_salt, row.password_hash);
    if (!valid) {
      return c.json({ ok: false, message: 'Invalid email, mobile number, or password.' }, 401);
    }

    const user = serializeUser(row);
    const token = await signSessionJwt(user, c.env.AUTH_JWT_SECRET);
    const store = await fetchStoreForUser(c.env.DB, user.storeId);

    return c.json({ ok: true, token, user, store });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Please check your login details and try again.';
    return c.json({ ok: false, message: msg }, 400);
  }
});

// POST /v1/auth/signup
authRoutes.post('/signup', async (c) => {
  try {
    const body = await c.req.json();
    const parsed = await signUpSchema.validate(body, { stripUnknown: true });
    const email = parsed.email.trim().toLowerCase();
    const phone = normalizeIndianPhone(parsed.phone);

    const existing = await c.env.DB.prepare('SELECT id FROM users WHERE LOWER(COALESCE(email, "")) = ? OR phone = ? LIMIT 1')
      .bind(email, phone)
      .first();
    if (existing) {
      return c.json({ ok: false, message: 'An account with this email or mobile number already exists. Please sign in.' }, 409);
    }

    const { salt, hash } = await hashPassword(parsed.password);
    const userId = `usr-${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();
    const cleanName = parsed.fullName.trim();

    await c.env.DB.prepare(
      `INSERT INTO users (id, clerk_user_id, role, name, full_name, email, phone, store_id, onboarding_completed, password_hash, password_salt, auth_provider, is_active, created_at)
       VALUES (?, ?, 'store_partner', ?, ?, ?, ?, NULL, 0, ?, ?, 'password', 1, ?)`
    )
      .bind(userId, `local_${userId}`, cleanName, cleanName, email, phone, hash, salt, now)
      .run();

    const user = {
      id: userId,
      clerkUserId: `local_${userId}`,
      role: 'store_partner' as const,
      fullName: cleanName,
      email,
      phone,
      storeId: null,
      onboardingCompleted: false,
      createdAt: now,
    };

    const token = await signSessionJwt(user, c.env.AUTH_JWT_SECRET);
    return c.json({ ok: true, token, user, store: null }, 201);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Could not create your account. Please check all fields.';
    return c.json({ ok: false, message: msg }, 400);
  }
});

// POST /v1/auth/forgot-password
authRoutes.post('/forgot-password', async (c) => {
  try {
    const body = await c.req.json();
    const parsed = await forgotPasswordRequestSchema.validate(body, { stripUnknown: true });
    const row = await findUserByIdentifier(c.env.DB, parsed.identifier);

    if (!row) {
      return c.json(
        { ok: false, message: 'We could not find an account with that email or mobile number.' },
        404
      );
    }

    const code = generateSixDigitCode();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 15 * 60 * 1000).toISOString();
    const resetId = `rst-${crypto.randomUUID().slice(0, 12)}`;

    await c.env.DB.prepare(
      'INSERT INTO password_reset_codes (id, user_id, identifier, code, expires_at, used, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)'
    )
      .bind(resetId, row.id, parsed.identifier.trim(), code, expiresAt, now.toISOString())
      .run();

    const channel = parsed.identifier.includes('@') ? 'email' : 'mobile';
    return c.json({
      ok: true,
      deliveryChannel: channel,
      verificationCode: code,
      expiresInMinutes: 15,
      message: `Verification code generated for your registered ${channel}. Use code ${code} within 15 minutes to reset your password.`,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Could not start password reset right now.';
    return c.json({ ok: false, message: msg }, 400);
  }
});

// POST /v1/auth/reset-password
authRoutes.post('/reset-password', async (c) => {
  try {
    const body = await c.req.json();
    const parsed = await forgotPasswordResetSchema.validate(body, { stripUnknown: true });
    const identifier = String(body.identifier || '').trim();
    const nowIso = new Date().toISOString();

    let resetRow: { id: string; user_id: string; code: string; expires_at: string; used: number } | null = null;
    if (identifier) {
      const userRow = await findUserByIdentifier(c.env.DB, identifier);
      if (userRow) {
        resetRow = await c.env.DB.prepare(
          'SELECT id, user_id, code, expires_at, used FROM password_reset_codes WHERE user_id = ? AND code = ? AND used = 0 ORDER BY created_at DESC LIMIT 1'
        )
          .bind(userRow.id, parsed.code.trim())
          .first();
      }
    } else {
      resetRow = await c.env.DB.prepare(
        'SELECT id, user_id, code, expires_at, used FROM password_reset_codes WHERE code = ? AND used = 0 ORDER BY created_at DESC LIMIT 1'
      )
        .bind(parsed.code.trim())
        .first();
    }

    if (!resetRow || resetRow.expires_at < nowIso) {
      return c.json({ ok: false, message: 'Invalid or expired verification code. Please request a new code.' }, 400);
    }

    const { salt, hash } = await hashPassword(parsed.newPassword);
    await c.env.DB.batch([
      c.env.DB.prepare('UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?').bind(hash, salt, resetRow.user_id),
      c.env.DB.prepare('UPDATE password_reset_codes SET used = 1 WHERE id = ?').bind(resetRow.id),
    ]);

    const updatedUserRow = await c.env.DB.prepare('SELECT * FROM users WHERE id = ?')
      .bind(resetRow.user_id)
      .first<DbUserRow>();
    if (!updatedUserRow) {
      return c.json({ ok: false, message: 'Account not found.' }, 404);
    }

    const user = serializeUser(updatedUserRow);
    const token = await signSessionJwt(user, c.env.AUTH_JWT_SECRET);
    const store = await fetchStoreForUser(c.env.DB, user.storeId);

    return c.json({
      ok: true,
      message: 'Password updated! You are now signed in.',
      token,
      user,
      store,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Could not update password. Please check your code and try again.';
    return c.json({ ok: false, message: msg }, 400);
  }
});

// POST /v1/auth/google
authRoutes.post('/google', async (c) => {
  try {
    const body = (await c.req.json()) as { idToken?: string; email?: string; fullName?: string };
    const idToken = String(body.idToken || '').trim();
    if (!idToken) {
      return c.json({ ok: false, message: 'Missing Google sign-in token.' }, 400);
    }

    const projectId = c.env.FIREBASE_PROJECT_ID || FIREBASE_PROJECT_ID;
    let verifiedEmail = '';
    let verifiedName = '';
    let firebaseUid = '';

    try {
      const fbJwks = createRemoteJWKSet(new URL(FIREBASE_JWKS_URL));
      const { payload } = await jwtVerify(idToken, fbJwks, {
        audience: projectId,
        issuer: `https://securetoken.google.com/${projectId}`,
      });
      verifiedEmail = String(payload.email || '').toLowerCase();
      verifiedName = String(payload.name || body.fullName || 'Store Partner');
      firebaseUid = String(payload.sub || '');
    } catch {
      const googleJwks = createRemoteJWKSet(new URL(GOOGLE_OAUTH_JWKS_URL));
      const { payload } = await jwtVerify(idToken, googleJwks);
      verifiedEmail = String(payload.email || '').toLowerCase();
      verifiedName = String(payload.name || body.fullName || 'Store Partner');
      firebaseUid = String(payload.sub || '');
    }

    if (!verifiedEmail) {
      return c.json({ ok: false, message: 'Google account did not provide an email address.' }, 400);
    }

    let row = await c.env.DB.prepare('SELECT * FROM users WHERE LOWER(COALESCE(email, "")) = ? OR firebase_uid = ? LIMIT 1')
      .bind(verifiedEmail, firebaseUid)
      .first<DbUserRow>();

    if (!row) {
      const userId = `usr-g-${crypto.randomUUID().slice(0, 10)}`;
      const now = new Date().toISOString();
      await c.env.DB.prepare(
        `INSERT INTO users (id, clerk_user_id, role, name, full_name, email, phone, store_id, onboarding_completed, password_hash, auth_provider, firebase_uid, is_active, created_at)
         VALUES (?, ?, 'store_partner', ?, ?, ?, '', NULL, 0, '', 'google', ?, 1, ?)`
      )
        .bind(userId, `google_${firebaseUid || userId}`, verifiedName, verifiedName, verifiedEmail, firebaseUid, now)
        .run();

      row = await c.env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(userId).first<DbUserRow>();
    } else if (firebaseUid && !row.firebase_uid) {
      await c.env.DB.prepare('UPDATE users SET firebase_uid = ? WHERE id = ?').bind(firebaseUid, row.id).run();
    }

    if (!row) {
      return c.json({ ok: false, message: 'Could not load your account after Google sign-in.' }, 500);
    }

    const user = serializeUser(row);
    const token = await signSessionJwt(user, c.env.AUTH_JWT_SECRET);
    const store = await fetchStoreForUser(c.env.DB, user.storeId);

    return c.json({ ok: true, token, user, store });
  } catch {
    return c.json(
      { ok: false, message: 'Google sign-in verification failed. Please try signing in again.' },
      401
    );
  }
});

// GET /v1/auth/me
authRoutes.get('/me', requireAuth, async (c) => {
  const user = c.get('user');
  const store = await fetchStoreForUser(c.env.DB, user.storeId);
  return c.json({ ok: true, user, store });
});
