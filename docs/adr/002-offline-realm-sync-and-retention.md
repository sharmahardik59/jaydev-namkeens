# ADR 002: Offline-First Realm Sync & Role-Based Retention Policies
- **Status**: Accepted
- **Decision**: Mobile persists operational data in Realm and UI preferences in MMKV; Web mirrors the exact same repository contract using IndexedDB (Dexie) + localStorage. Network changes are observed via NetInfo (Mobile) and online/health probes (Web).
- **Retention**:
  - **Store Partner**: Rolling 30-day (1-month) local window of own orders and bills.
  - **Admin**: Every 3 months, show explicit confirmation dialog → upload verified snapshot to Cloudflare R2 → validate server checksum → only then purge local records older than 90 days.
