import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { requireAuth } from './middleware/authRbac';
import { enforceMaintenanceGate } from './middleware/maintenanceGate';
import { adminAppConfigRoutes, publicAppConfigRoutes } from './routes/appConfig';
import { authRoutes } from './routes/auth';
import { inventoryRoutes } from './routes/inventory';
import { orderRoutes } from './routes/orders';
import { billRoutes } from './routes/bills';
import { storeRoutes } from './routes/stores';
import { backupRoutes } from './routes/backups';
import { assistantRoutes } from './routes/assistant';
import type { AppVariables, Env } from './types';

const app = new Hono<{ Bindings: Env; Variables: AppVariables }>();

app.use('*', cors());
app.get('/health', (c) => c.json({ status: 'ok', hub: 'Jaydev Namkeens, Sihunj Chowkdi, Gujarat' }));

// Public runtime config (always reachable so Web & Mobile know if maintenance/update is active)
app.route('/v1/app-config', publicAppConfigRoutes);
// Admin runtime config toggle (always reachable by admins to turn maintenance on/off)
app.route('/v1/admin/app-config', adminAppConfigRoutes);
// Authentication routes (login, signup, forgot-password, reset-password, google, me)
app.route('/v1/auth', authRoutes);

// Block all other /v1/* endpoints when Maintenance or Coming Soon mode is enabled
app.use('/v1/*', enforceMaintenanceGate);
app.use('/v1/*', requireAuth);

app.get('/v1/dashboard/summary', async (c) => {
  const [salesRow, pendingRow, lowStockRow, storesRow] = await Promise.all([
    c.env.DB.prepare("SELECT COALESCE(SUM(subtotal_inr), 0) as total FROM orders WHERE status != 'cancelled'").first<{ total: number }>(),
    c.env.DB.prepare("SELECT COUNT(*) as cnt FROM orders WHERE status IN ('pending', 'packed')").first<{ cnt: number }>(),
    c.env.DB.prepare('SELECT COUNT(*) as cnt FROM snacks WHERE is_active = 1 AND available_stock_kg <= low_stock_threshold_kg').first<{ cnt: number }>(),
    c.env.DB.prepare('SELECT COUNT(*) as cnt FROM stores').first<{ cnt: number }>(),
  ]);
  return c.json({
    todaySalesInr: Number(salesRow?.total ?? 0),
    pendingOrdersCount: Number(pendingRow?.cnt ?? 0),
    lowStockCount: Number(lowStockRow?.cnt ?? 0),
    activeStoresCount: Number(storesRow?.cnt ?? 0),
  });
});

app.route('/v1/inventory', inventoryRoutes);
app.route('/v1/orders', orderRoutes);
app.route('/v1/bills', billRoutes);
app.route('/v1/stores', storeRoutes);
app.route('/v1/backups', backupRoutes);
app.route('/v1/assistant', assistantRoutes);

export default app;
