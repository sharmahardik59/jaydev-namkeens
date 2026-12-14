# AGENTS.md — Jaydev Namkeens Monorepo Operating Guide

> Read this file first before scanning the repository. Follow these rules strictly to minimize token usage, prevent regressions, and preserve SOLID modularity.

## 1. Workspace Map (Read Only What You Need)
- `packages/domain`: Pure TypeScript business rules (stock math, wholesale billing, RBAC, Yup validation schemas, maps URLs). Zero React/RN imports.
- `packages/design-tokens`: Light/Dark surfaces, 5 dynamic accent presets, typography, spacing, radii, motion timings. See `DESIGN.md`.
- `packages/i18n`: `en`, `gu`, `hi`, `mr` copy + Indian `₹`/weight/IST formatters. **Zero technical jargon allowed.**
- `packages/sync-engine`: Offline queue, idempotency, 1-month Store window, 3-month Admin backup-before-cleanup.
- `packages/api-client`: Typed fetch wrapper with `AbortController`, retries, and Clerk JWT header injection.
- `apps/api`: Cloudflare Workers (Hono + D1 + R2 + KV).
- `apps/web`: React 18 + Vite + Tailwind + React Router + Formik/Yup + IndexedDB.
- `apps/mobile`: React Native (iOS & Android) + React Navigation + Reanimated + MMKV + Realm + NetInfo + Notifee + Firebase + Formik/Yup.

## 2. Hard Engineering Rules
1. **Zero Technical Jargon in UI**: Never expose words like `Cloudflare`, `Realm`, `Clerk`, `OAuth`, `SKU`, `NetInfo`, `Notifee`, `API`, `Token`, `Cache`, or `Purge` in user-facing copy. Run `pnpm test:domain` to verify the automated jargon guard.
2. **Formik + Yup Only**: Every form (Sign In, Store Registration, Add/Edit Snack, Restock, Checkout) MUST use Formik with Yup schemas from `@jaydev/domain`.
3. **Small Modular Files (SOLID)**: Keep UI components `< 150` lines. Move state/subscriptions to custom hooks (`use*`) and pure math to `@jaydev/domain`.
4. **Memory Safety**: Every `useEffect` must unsubscribe Realm/NetInfo/Notifee listeners, abort pending `AbortController` requests, and cancel Reanimated animations on unmount.
5. **Alert Consistency**: Never use `window.alert`, `window.confirm`, or raw OS alerts (enforced by `.oxlintrc.json`). Use `useAppAlert()` (`<AppDialog />` & `<AppToast />`). Sign Out and 3-Month Backup Cleanup always require confirmation.
6. **Lint & Test Before Finishing**: Always run `pnpm lint`, `pnpm typecheck`, and `pnpm test:domain`.

## 3. Token-Saving Workflow
- Do NOT read entire `apps/` folders when changing business logic — edit `packages/domain` and run `pnpm test:domain`.
- Consult `DESIGN.md` for all colors, fonts, spacing, and screen contracts instead of re-reading Stitch HTML files.
- Consult `docs/adr/` before altering sync, RBAC, or stock concurrency behavior.
