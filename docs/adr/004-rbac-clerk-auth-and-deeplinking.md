# ADR 004: Clerk Auth, 2-Admin Cap, Strict Store Isolation & Deep Linking
- **Status**: Accepted
- **Decision**: Authenticate via Clerk (Email/Mobile + Password + Google Sign-In). First-time Google users without a `stores` record are gated into Mandatory Store Registration.
- **RBAC**: Maximum 2 Admin accounts enforced at domain and API layers. Store Partners are strictly scoped to their own `store_id` on every endpoint and deep link (`/orders/:id`, `/bills/:id`).
