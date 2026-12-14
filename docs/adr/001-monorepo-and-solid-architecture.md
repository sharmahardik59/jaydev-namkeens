# ADR 001: pnpm + Turborepo Monorepo & SOLID Boundaries
- **Status**: Accepted
- **Decision**: Separate pure business logic (`@jaydev/domain`), design tokens (`@jaydev/design-tokens`), translations (`@jaydev/i18n`), offline sync (`@jaydev/sync-engine`), and typed HTTP (`@jaydev/api-client`) from React Web (`apps/web`), React Native (`apps/mobile`), and Cloudflare Workers (`apps/api`).
- **Rationale**: Enforces Dependency Inversion (repositories are interfaces in `@jaydev/domain`), enables fast zero-DOM TDD, and eliminates duplicated stock/billing formulas between Web, Mobile, and API.
