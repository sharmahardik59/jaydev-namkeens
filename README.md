# Jaydev Namkeens — B2B Wholesale Stock, Order & Billing Platform

Production TypeScript monorepo (`pnpm` + Turborepo) for **Jaydev Namkeens (Sihunj Chowkdi, Gujarat, India)** covering React Web (`1440px` responsive), React Native (`iOS` & `Android`), and Cloudflare Workers (`D1`, `R2`, `KV`).

## Quick Start
```bash
pnpm install
cp .env.example .env

# Run core domain, i18n jargon guard, and offline sync TDD suite
pnpm test:domain

# Lint with Oxlint
pnpm lint

# Run apps locally
pnpm dev:api      # Cloudflare Workers + local D1/R2
pnpm dev:web      # React Web (Vite)
pnpm dev:mobile   # React Native (iOS & Android)
```

See `AGENTS.md` for architecture boundaries and `DESIGN.md` for design tokens and screen parity.
