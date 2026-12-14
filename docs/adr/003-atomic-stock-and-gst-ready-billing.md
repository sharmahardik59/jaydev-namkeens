# ADR 003: Atomic Main Stock Deduction & GST-Ready Simple Billing
- **Status**: Accepted
- **Decision**: Confirming/dispatching a store order executes an atomic stock deduction against Jaydev Namkeens' main stock in Cloudflare D1 (`stock_kg >= required_kg` guard) with idempotency keys preventing duplicate deductions during offline retries.
- **Billing**: Render clean, simple non-GST wholesale bills today (`taxEnabled: false`, `taxRate: 0`), while storing `tax_enabled`, `gstin`, `cgst_amount`, and `sgst_amount` columns so GST can be switched on later with zero breaking schema changes.
