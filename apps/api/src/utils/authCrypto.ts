import { SignJWT, jwtVerify } from 'jose';
import type { UserProfile } from '@jaydev/domain';

const DEFAULT_JWT_SECRET = 'jaydev-namkeens-sihunj-chowkdi-prod-jwt-v1-2026';

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const clean = hex.trim();
  const out = new Uint8Array(new ArrayBuffer(clean.length / 2));
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateSaltHex(byteLength = 16): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

export async function hashPassword(password: string, saltHex?: string): Promise<{ salt: string; hash: string }> {
  const salt = saltHex ?? generateSaltHex(16);
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), { name: 'PBKDF2' }, false, [
    'deriveBits',
  ]);
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: hexToBytes(salt),
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return { salt, hash: bytesToHex(new Uint8Array(derivedBits)) };
}

export async function verifyPassword(password: string, saltHex: string, expectedHashHex: string): Promise<boolean> {
  if (!saltHex || !expectedHashHex) return false;
  const { hash } = await hashPassword(password, saltHex);
  if (hash.length !== expectedHashHex.length) return false;
  let diff = 0;
  for (let i = 0; i < hash.length; i++) {
    diff |= hash.charCodeAt(i) ^ expectedHashHex.charCodeAt(i);
  }
  return diff === 0;
}

export function normalizeIndianPhone(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  return input.trim();
}

export function getJwtSecretBytes(envSecret?: string): Uint8Array {
  return new TextEncoder().encode(envSecret || DEFAULT_JWT_SECRET);
}

export async function signSessionJwt(user: Pick<UserProfile, 'id' | 'role' | 'email'>, envSecret?: string): Promise<string> {
  return new SignJWT({
    sub: user.id,
    role: user.role,
    email: user.email,
    iss: 'jaydev-namkeens-api',
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(getJwtSecretBytes(envSecret));
}

export async function verifySessionJwt(token: string, envSecret?: string): Promise<{ sub: string; role?: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretBytes(envSecret), {
      issuer: 'jaydev-namkeens-api',
    });
    if (!payload.sub) return null;
    return { sub: String(payload.sub), role: payload.role ? String(payload.role) : undefined };
  } catch {
    return null;
  }
}

export function generateSixDigitCode(): string {
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  return String(100000 + (bytes[0]! % 900000));
}
