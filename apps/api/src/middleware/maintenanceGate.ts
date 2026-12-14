import { createMiddleware } from 'hono/factory';
import { DEFAULT_APP_RUNTIME_FLAGS, normalizeAppRuntimeFlags, type AppRuntimeFlags } from '@jaydev/domain';
import type { AppVariables, Env } from '../types';

export const APP_CONFIG_KV_KEY = 'app_runtime_config_v1';

export function mapConfigRow(row: Record<string, unknown> | null): AppRuntimeFlags {
  if (!row) return { ...DEFAULT_APP_RUNTIME_FLAGS };
  return normalizeAppRuntimeFlags({
    maintenanceEnabled: Number(row.maintenance_enabled ?? 0) === 1,
    comingSoonEnabled: Number(row.coming_soon_enabled ?? 0) === 1,
    versionCheckEnabled: Number(row.version_check_enabled ?? 0) === 1,
    forceUpdateEnabled: Number(row.force_update_enabled ?? 0) === 1,
    softUpdateEnabled: Number(row.soft_update_enabled ?? 0) === 1,
    webReloadRequired: Number(row.web_reload_required ?? 0) === 1,
    maintenanceTitle: String(row.maintenance_title ?? DEFAULT_APP_RUNTIME_FLAGS.maintenanceTitle),
    maintenanceMessage: String(row.maintenance_message ?? DEFAULT_APP_RUNTIME_FLAGS.maintenanceMessage),
    comingSoonTitle: String(row.coming_soon_title ?? DEFAULT_APP_RUNTIME_FLAGS.comingSoonTitle),
    comingSoonMessage: String(row.coming_soon_message ?? DEFAULT_APP_RUNTIME_FLAGS.comingSoonMessage),
    expectedReturnText: String(row.expected_return_text ?? ''),
    supportPhone: String(row.support_phone ?? DEFAULT_APP_RUNTIME_FLAGS.supportPhone),
    minSupportedVersion: String(row.min_supported_version ?? DEFAULT_APP_RUNTIME_FLAGS.minSupportedVersion),
    latestVersion: String(row.latest_version ?? DEFAULT_APP_RUNTIME_FLAGS.latestVersion),
    updateTitle: String(row.update_title ?? DEFAULT_APP_RUNTIME_FLAGS.updateTitle),
    updateMessage: String(row.update_message ?? DEFAULT_APP_RUNTIME_FLAGS.updateMessage),
    androidStoreUrl: String(row.android_store_url ?? DEFAULT_APP_RUNTIME_FLAGS.androidStoreUrl),
    iosStoreUrl: String(row.ios_store_url ?? DEFAULT_APP_RUNTIME_FLAGS.iosStoreUrl),
    updatedAt: String(row.updated_at ?? ''),
  });
}

export async function loadRuntimeFlags(env: Env): Promise<AppRuntimeFlags> {
  try {
    const cached = await env.CATALOG_KV.get(APP_CONFIG_KV_KEY);
    if (cached) {
      return normalizeAppRuntimeFlags(JSON.parse(cached) as Partial<AppRuntimeFlags>);
    }
  } catch {
    // Fallback to D1 if KV cache read fails
  }

  try {
    const row = await env.DB.prepare('SELECT * FROM app_runtime_config WHERE id = 1').first<Record<string, unknown>>();
    const flags = mapConfigRow(row);
    try {
      await env.CATALOG_KV.put(APP_CONFIG_KV_KEY, JSON.stringify(flags), { expirationTtl: 30 });
    } catch {
      // Non-fatal cache write failure
    }
    return flags;
  } catch {
    return { ...DEFAULT_APP_RUNTIME_FLAGS };
  }
}

/**
 * Blocks all business API routes with HTTP 503 when Maintenance or Coming Soon
 * mode is enabled, while keeping /v1/app-config and /v1/admin/app-config open.
 */
export const enforceMaintenanceGate = createMiddleware<{ Bindings: Env; Variables: AppVariables }>(
  async (c, next) => {
    const path = c.req.path;
    if (path === '/v1/app-config' || path === '/v1/admin/app-config') {
      await next();
      return;
    }

    const flags = await loadRuntimeFlags(c.env);
    if (flags.maintenanceEnabled || flags.comingSoonEnabled) {
      const isMaintenance = flags.maintenanceEnabled;
      return c.json(
        {
          blocked: true,
          mode: isMaintenance ? 'maintenance' : 'coming_soon',
          title: isMaintenance ? flags.maintenanceTitle : flags.comingSoonTitle,
          message: isMaintenance ? flags.maintenanceMessage : flags.comingSoonMessage,
          expectedReturnText: flags.expectedReturnText,
          supportPhone: flags.supportPhone,
        },
        503
      );
    }

    await next();
  }
);
