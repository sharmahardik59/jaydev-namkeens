import { Hono } from 'hono';
import { normalizeAppRuntimeFlags, type AppRuntimeFlags } from '@jaydev/domain';
import { requireAdmin, requireAuth } from '../middleware/authRbac';
import { APP_CONFIG_KV_KEY, loadRuntimeFlags } from '../middleware/maintenanceGate';
import type { AppVariables, Env } from '../types';

export const publicAppConfigRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();
export const adminAppConfigRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

/**
 * Public read endpoint used by Web and Mobile on startup and resume.
 */
publicAppConfigRoutes.get('/', async (c) => {
  const flags = await loadRuntimeFlags(c.env);
  return c.json(flags, 200, { 'Cache-Control': 'no-store' });
});

/**
 * Admin-only update endpoint to toggle maintenance/coming-soon/version flags.
 */
adminAppConfigRoutes.patch('/', requireAuth, requireAdmin, async (c) => {
  const user = c.get('user');
  const current = await loadRuntimeFlags(c.env);
  const body = (await c.req.json()) as Partial<AppRuntimeFlags>;

  const next = normalizeAppRuntimeFlags({
    ...current,
    ...body,
    updatedAt: new Date().toISOString(),
  });

  await c.env.DB.prepare(
    `UPDATE app_runtime_config
     SET maintenance_enabled = ?,
         coming_soon_enabled = ?,
         version_check_enabled = ?,
         force_update_enabled = ?,
         soft_update_enabled = ?,
         web_reload_required = ?,
         maintenance_title = ?,
         maintenance_message = ?,
         coming_soon_title = ?,
         coming_soon_message = ?,
         expected_return_text = ?,
         support_phone = ?,
         min_supported_version = ?,
         latest_version = ?,
         update_title = ?,
         update_message = ?,
         android_store_url = ?,
         ios_store_url = ?,
         updated_by = ?,
         updated_at = ?
     WHERE id = 1`
  )
    .bind(
      next.maintenanceEnabled ? 1 : 0,
      next.comingSoonEnabled ? 1 : 0,
      next.versionCheckEnabled ? 1 : 0,
      next.forceUpdateEnabled ? 1 : 0,
      next.softUpdateEnabled ? 1 : 0,
      next.webReloadRequired ? 1 : 0,
      next.maintenanceTitle,
      next.maintenanceMessage,
      next.comingSoonTitle,
      next.comingSoonMessage,
      next.expectedReturnText,
      next.supportPhone,
      next.minSupportedVersion,
      next.latestVersion,
      next.updateTitle,
      next.updateMessage,
      next.androidStoreUrl,
      next.iosStoreUrl,
      user.email || user.id,
      next.updatedAt
    )
    .run();

  try {
    await c.env.CATALOG_KV.delete(APP_CONFIG_KV_KEY);
  } catch {
    // Non-fatal cache purge failure
  }

  return c.json(next);
});
