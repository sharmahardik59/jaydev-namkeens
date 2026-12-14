import { Hono } from 'hono';
import type { AppVariables, Env } from '../types';

export const assistantRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

const BUSINESS_KNOWLEDGE_BASE = `
Business: Jaydev Namkeens — Wholesale Snacks Stock, Orders & Billing Hub
Location: Jaydev Namkeens, Sihunj Chowkdi, Gujarat, India
Products: Nylon Sev, Phudina Sev, Chawana Mix, Masala Tumtum, Crispy Chakri, Banana Wafers (250g, 500g, 1kg, 5kg packs).
Billing Policy: Simple wholesale bills in Indian Rupees (₹). GST is currently disabled and planned for a future update.
Offline Records: Store Partners keep the last 30 days on device; Admins back up records every 3 months before clearing older items.
Delivery: Routes start from Jaydev Namkeens, Sihunj Chowkdi, Gujarat, India.
`;

assistantRoutes.post('/ask', async (c) => {
  const user = c.get('user');
  const { question, locale = 'en' } = await c.req.json<{ question: string; locale?: string }>();
  if (!question?.trim()) {
    return c.json({ message: 'Please enter a question.' }, 400);
  }
  if (!c.env.GEMINI_API_KEY) {
    return c.json({ message: 'Assistant is temporarily unavailable. Please try again later.' }, 503);
  }

  // Live RBAC-scoped database grounding (Store Partners only see catalog + their own store records)
  const { results: snacks } = await c.env.DB.prepare(
    'SELECT name, pack_weight_grams, unit_price_inr, available_stock_kg, low_stock_threshold_kg FROM snacks WHERE is_active = 1 ORDER BY name ASC LIMIT 50'
  ).all();

  const ordersQuery =
    user.role === 'admin'
      ? c.env.DB.prepare('SELECT order_number, status, total_packs, total_weight_kg, subtotal_inr, created_at FROM orders ORDER BY created_at DESC LIMIT 20')
      : c.env.DB.prepare('SELECT order_number, status, total_packs, total_weight_kg, subtotal_inr, created_at FROM orders WHERE store_id = ? ORDER BY created_at DESC LIMIT 20').bind(user.storeId);
  const { results: orders } = await ordersQuery.all();

  const billsQuery =
    user.role === 'admin'
      ? c.env.DB.prepare('SELECT bill_number, grand_total_inr, payment_status, issued_at FROM bills ORDER BY issued_at DESC LIMIT 20')
      : c.env.DB.prepare('SELECT bill_number, grand_total_inr, payment_status, issued_at FROM bills WHERE store_id = ? ORDER BY issued_at DESC LIMIT 20').bind(user.storeId);
  const { results: bills } = await billsQuery.all();

  const systemPrompt = [
    'You are the Jaydev Namkeens business assistant.',
    'Answer strictly from the business knowledge base and live records below.',
    'Use warm, simple business language in the requested language (' + locale + ').',
    'NEVER mention technical words, database tables, column names, or internal identifiers.',
    BUSINESS_KNOWLEDGE_BASE,
    'Live Snack Catalog & Stock: ' + JSON.stringify(snacks),
    'Recent Orders: ' + JSON.stringify(orders),
    'Recent Wholesale Bills: ' + JSON.stringify(bills),
  ].join('\n');

  const geminiResp = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(c.env.GEMINI_API_KEY)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\nUser Question: ${question.trim()}` }] }],
      }),
    }
  );

  if (!geminiResp.ok) {
    return c.json({ message: 'Unable to answer right now. Please try again shortly.' }, 502);
  }
  const payload = (await geminiResp.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const answer = payload.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || 'I could not find that detail in your current records.';
  return c.json({ answer });
});
