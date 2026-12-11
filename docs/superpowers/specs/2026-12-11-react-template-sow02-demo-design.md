# Design: SOW 00-02 demo-ready React template (+ shared JSON Astro)

Date: 2026-12-11  
Status: draft for user review  
Scope: `safi-root-template/template` primary; light Astro wiring so landing uses the **same Site Template JSON**

## Goal

Make the existing React SPA demo-ready for SOW 00-02 features without rebuilding the system:

- Supabase auth
- Order / buy product
- Stripe **test-mode** Checkout (test cards + OTP `000`; later swap ENVs)
- Payment flow (paid only when Stripe says so)
- Roles: owner, manager, customer
- Manage stock
- View / manage analytics and tracking
- Update template config / example files

Astro landing must render from the **same Site Template JSON** as the React ordering app (no second editable config).

## Non-goals

- Full Gateway / S3 / CloudFront / `create_site` service
- Live Stripe mode, refunds, tax
- Real ClickHouse ingest or production Umami (local collect + optional Umami env is enough for demo)
- Rewriting Safi Chat or backend architecture beyond what is needed to keep one JSON in sync

## Single JSON contract

**Canonical shape:** Site Template (`schemas/sow-00-02/site-template.schema.json` / `sow-02-improtentfiles/site-template.schema.json`), including optional team extensions `branding` and `links` when present.

| Consumer | How it uses the JSON |
|----------|----------------------|
| Astro (`astro-landing-page`) | Reads `landing`, `name`, `branding`, `consent`, `links.orderingApp` natively from `public/site-config.json` or `public/instances/{id}.json` |
| React (`safi-root-template/template`) | Loads the same document via `?example=` / injected config; `normalizeSiteTemplate()` maps to existing `InstanceConfig` UI |

One file bytes → both surfaces. React does not invent a parallel “landing config.”

## Architecture

```text
Site Template JSON
        │
        ├─► Astro landing (headline, sections, CTA, Order now → links.orderingApp)
        │
        └─► React SPA (adapter → branding, order form, shop, consent, analytics)
                 │
                 ├─ Supabase (profiles/roles, products/stock, orders)
                 └─ Vite middleware (consent, collect, Stripe start/confirm)
```

## React template work

### Already present (keep)

- `AuthProvider` / signup
- Roles in `supabase/schema.sql` + `types.ts` (`owner` | `manager` | `customer`)
- `ShopDesk` product/stock/order management
- `ConsentGate`
- `normalizeSiteTemplate` in `config.ts`
- Commerce route stubs in `safi-commerce.ts`

### Add / finish

1. **Site Template order form**  
   When `siteOrder` is present, show order UI from `order.item` + `asks` + amount; submit calls `POST /api/start_order`.

2. **Stripe test Checkout**  
   Replace 501 stubs:
   - `POST /api/start_order` — create Checkout Session with `STRIPE_SECRET_KEY` (test), amount/currency from template (or product line); return session URL.
   - Return URL → `POST /api/confirm_checkout` (or server-side retrieve) — mark paid **only** if Stripe session `payment_status === 'paid'`.
   - Opening the success page without paying must not mark paid.
   - Document Stripe test card + OTP `000` in `.env.example` / short README note.
   - Add `stripe` dependency for server middleware only.

3. **Catalog buy path**  
   Keep existing ShopDesk buy for stocked products; payment still goes through the same Stripe start/confirm pattern where a real charge is needed for the demo.

4. **Analytics**  
   - `src/analytics/track.ts` — fire after consent only; no PII; event names aligned with SOW (`page.viewed`, `order.started`, `order.paid`, `consent.answered`).
   - `POST /api/collect` keeps an in-memory/dev log.
   - `AnalyticsDesk` (owner/manager): simple list of collected events + counts.

5. **Env**  
   Extend `.env.example` with `STRIPE_SECRET_KEY`, `VITE_STRIPE_PUBLISHABLE_KEY`, optional `VITE_UMAMI_*`. No secrets in JSON.

6. **Template files**  
   Ensure Lotus / site-template example used by React matches Astro’s `site-config` content; navigation includes shop + analytics where roles allow.

## Astro (same JSON only)

Astro already loads Site Template JSON. Demo work is limited to:

1. Ensure default `public/site-config.json` is the Lotus Site Template (same content React demo uses).
2. Use `landing.call_to_action.label` for the primary CTA text; keep **Order now** → `links.orderingApp` (injected or demo default pointing at React `http://localhost:5173/?example=…`).
3. Consent + analytics snippet stay gated; after yes, call local collect (and optional Umami if env set).
4. Do **not** fork a second schema or hardcode Lotus copy in `.astro` files beyond fallbacks.

When the SPA builder backend saves a draft, existing `syncDraftToPreview` already copies the same JSON to Astro `public/` and React `examples/` — keep that contract; this design does not require new backend features beyond verifying that path still works for demos.

## Payment demo rules

- Stripe **test mode** keys only in `.env`.
- Use Stripe-documented test cards; 3DS / OTP as documented (`000` where applicable).
- Browser never marks an order paid; only server confirm after Stripe.
- Later: change ENVs (and eventually `payment.mode`) for non-demo — no code rewrite expected for key swap.

## Error handling

- Missing Stripe key → clear 501/503 message: configure `.env`.
- Missing Supabase → existing auth/shop messaging.
- Confirm without paid session → show unpaid / started, not success.

## Testing (demo bar)

- Consent before collect.
- Start order → Stripe test Checkout → pay with test card → confirm shows paid.
- Success URL without pay → still unpaid.
- Owner/manager: stock edit + analytics desk visible; customer: order only.
- Change Site Template landing headline in the shared JSON → Astro reflects it; React adapter still loads.

## Success criteria

Demo can walk: open Astro from shared JSON → Order now → React → consent → order/pay with Stripe test card → confirmation after Stripe → owner sees stock + analytics — without Gateway/S3 and without live charges.
