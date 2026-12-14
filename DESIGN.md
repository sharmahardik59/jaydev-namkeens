# DESIGN.md — Jaydev Namkeens Design System (Compact Reference)

> Extracted from `jaydev_namkeens_design_system.md` and all 13 Stitch screens so engineers and AI agents do not need to re-read multi-megabyte HTML files.

## 1. Brand & Assets
- **Brand**: Jaydev Namkeens — B2B Wholesale Snacks Stock, Orders & Billing
- **Origin Hub**: Jaydev Namkeens, Sihunj Chowkdi, Gujarat, India
- **App Icon**: `apps/mobile/assets/icon.png` (1024px) & `apps/web/public/icon-192.png` (never inline base64 PNGs).

## 2. Color Tokens
### Light Mode (Warm Spice Linen)
- Surface / Background: `#FFF8F5` | Surface Lowest (Cards): `#FFFFFF` | Surface Low: `#FFF1E9` | Surface High: `#F7E5D9`
- Primary (Default Saffron): `#8E4A00` | On Primary: `#FFFFFF` | Primary Container: `#B35E00`
- Secondary: `#82542F` | Secondary Container: `#FDBF92` | Tertiary (Routes/Sync): `#005F9D`
- On Surface: `#231A13` | On Surface Variant: `#554336` | Outline: `#887364` | Outline Variant: `#DBC2B1`
- Success: `#146C43` (Container `#D1F2E1`) | Warning: `#9A5B00` (Container `#FFE8C2`) | Error: `#BA1A1A` (Container `#FFDAD6`)

### Dark Mode (Roasted Espresso)
- Surface / Background: `#161210` | Surface Lowest: `#110D0B` | Surface Low: `#211A16` | Surface High: `#322821`
- Primary: `#FFB780` | On Primary: `#4E2600` | Primary Container: `#D97716`
- Secondary: `#F7BA8D` | Tertiary: `#9CCAFF` | Error: `#FFB4AB`
- On Surface: `#F1DFD4` | On Surface Variant: `#DBC2B1` | Outline: `#A38C7D` | Outline Variant: `#554336`

### 5 Dynamic Accent Presets (Persisted in MMKV / localStorage)
1. `saffron` — Saffron Gold (Default): `#C86A00`
2. `terracotta` — Spice Terracotta: `#B8432A`
3. `phudina` — Mint Phudina: `#1B7A58`
4. `indigo` — Royal Indigo: `#3F4B9B`
5. `emerald` — Emerald: `#0D7A4B`

## 3. Typography, Formatting & Motion
- **Display/Headings**: `Alata` | **UI/Body**: `Instrument Sans` | **Numbers/Bills/Weights**: `Spline Sans Mono` (`tabular-nums`)
- **Indic Fallbacks**: `Noto Sans Gujarati`, `Noto Sans Devanagari`
- **Formats**: Indian currency (`₹1,48,250`), Weights (`250g`, `500g`, `1kg`, `5kg`), Time (12-hour IST `Today, 10:42 AM`)
- **Motion**: State change `100ms ease-out` | Surface enter `240ms cubic-bezier(0.2,0,0,1)` | Surface exit `160ms cubic-bezier(0.3,0,1,1)`
- **Layout**: Desktop Web `1440px` (`256px` collapsible left sidebar + sticky utility bar + 12-col fluid grid, `24px` gutters); Mobile `390px` (`16px` horizontal padding + compact top bar + fixed bottom tabs).

## 4. Screen Parity Map (All 13 Stitch Screens)
- **Auth**: Splash, Sign In (Email/Mobile + Password + Google), Mandatory Post-Google Store Profile Registration
- **Admin (Web & Mobile)**: Executive Dashboard, Inventory & Stock, Store Orders & Route Dispatch (Maps), Billing & Wholesale Bills, Settings (Theme/5 Accents, 4 Languages, 2-Admin Management, 3-Month Backup & Cleanup, Sign Out)
- **Store Partner (Web & Mobile)**: Quick Order Catalog (live cart bar), Review & Checkout, My Orders & Tracking, My Bills & Receipts, Store Settings (1-Month Local Records, Theme, Language, Sign Out)
