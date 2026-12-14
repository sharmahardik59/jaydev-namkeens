import type { UserProfile } from '@jaydev/domain';

export interface Env {
  DB: D1Database;
  CATALOG_KV: KVNamespace;
  CLERK_JWKS_URL: string;
  GEMINI_API_KEY: string;
  AUTH_JWT_SECRET?: string;
  FIREBASE_PROJECT_ID?: string;
}

export interface AppVariables {
  user: UserProfile;
}
