import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { requireAuth } from './middleware/authRbac';
import { enforceMaintenanceGate } from './middleware/maintenanceGate';
import { adminAppConfigRoutes, publicAppConfigRoutes } from './routes/appConfig';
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

// Block all other /v1/* endpoints when Maintenance or Coming Soon mode is enabled
app.use('/v1/*', enforceMaintenanceGate);
app.use('/v1/*', requireAuth);

app.route('/v1/inventory', inventoryRoutes);
app.route('/v1/orders', orderRoutes);
app.route('/v1/bills', billRoutes);
app.route('/v1/stores', storeRoutes);
app.route('/v1/backups', backupRoutes);
app.route('/v1/assistant', assistantRoutes);

export default app;
