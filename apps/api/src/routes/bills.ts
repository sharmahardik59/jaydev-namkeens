import { Hono } from 'hono';
import { requireAdmin } from '../middleware/authRbac';
import type { AppVariables, Env } from '../types';

export const billRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

const BILL_SELECT_SQL = `SELECT
    b.id,
    b.bill_number as billNumber,
    b.order_id as orderId,
    COALESCE(o.order_number, b.order_id) as orderNumber,
    b.store_id as storeId,
    s.store_name as storeName,
    s.address as storeAddress,
    s.phone as storePhone,
    b.subtotal_inr as subtotalInr,
    b.tax_enabled as taxEnabled,
    b.gstin,
    b.cgst_rate as cgstRate,
    b.sgst_rate as sgstRate,
    b.cgst_amount_inr as cgstAmountInr,
    b.sgst_amount_inr as sgstAmountInr,
    b.grand_total_inr as grandTotalInr,
    b.payment_status as paymentStatus,
    b.issued_at as issuedAt
  FROM bills b
  JOIN stores s ON s.id = b.store_id
  LEFT JOIN orders o ON o.id = b.order_id`;

billRoutes.get('/', async (c) => {
  const user = c.get('user');
  const query =
    user.role === 'admin'
      ? c.env.DB.prepare(`${BILL_SELECT_SQL} ORDER BY b.issued_at DESC LIMIT 200`)
      : c.env.DB.prepare(`${BILL_SELECT_SQL} WHERE b.store_id = ? ORDER BY b.issued_at DESC LIMIT 100`).bind(user.storeId);

  const { results } = await query.all();
  return c.json(results);
});

async function handleGenerateBill(c: any) {
  const { orderId } = await c.req.json();
  const order = await c.env.DB.prepare('SELECT * FROM orders WHERE id = ?')
    .bind(orderId)
    .first<Record<string, unknown>>();
  if (!order) return c.json({ message: 'Order not found.' }, 404);

  const existing = await c.env.DB.prepare(`${BILL_SELECT_SQL} WHERE b.order_id = ?`)
    .bind(orderId)
    .first();
  if (existing) return c.json(existing);

  const id = crypto.randomUUID();
  const billNumber = `JN-BILL-${Date.now().toString().slice(-6)}`;
  const now = new Date().toISOString();
  const subtotal = Number(order.subtotal_inr);

  // Simple wholesale bill now (tax_enabled = 0); GST-ready columns preserved
  await c.env.DB.prepare(
    'INSERT INTO bills (id, bill_number, order_id, store_id, subtotal_inr, tax_enabled, cgst_rate, sgst_rate, cgst_amount_inr, sgst_amount_inr, grand_total_inr, payment_status, issued_at) VALUES (?, ?, ?, ?, ?, 0, 0, 0, 0, 0, ?, ?, ?)'
  )
    .bind(id, billNumber, orderId, String(order.store_id), subtotal, subtotal, 'unpaid', now)
    .run();

  const created = await c.env.DB.prepare(`${BILL_SELECT_SQL} WHERE b.id = ?`).bind(id).first();
  return c.json(created, 201);
}

billRoutes.post('/', requireAdmin, handleGenerateBill);
billRoutes.post('/generate', requireAdmin, handleGenerateBill);

billRoutes.patch('/:billId/status', requireAdmin, async (c) => {
  const billId = c.req.param('billId');
  const { paymentStatus } = (await c.req.json()) as { paymentStatus?: string };
  if (!paymentStatus || !['paid', 'unpaid', 'overdue'].includes(paymentStatus)) {
    return c.json({ message: 'Invalid payment status. Expected paid, unpaid, or overdue.' }, 400);
  }
  await c.env.DB.prepare('UPDATE bills SET payment_status = ? WHERE id = ?')
    .bind(paymentStatus, billId)
    .run();
  const updated = await c.env.DB.prepare(`${BILL_SELECT_SQL} WHERE b.id = ?`).bind(billId).first();
  if (!updated) return c.json({ message: 'Bill not found.' }, 404);
  return c.json(updated);
});
