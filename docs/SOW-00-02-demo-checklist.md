# SOW 00-02 demo checklist (local)

## Before demo

- [ ] `cd astro-landing-page && npm install && npm run dev` (port 4321)
- [ ] `cd safi-root-template/template && npm run dev` (port 5173)
- [ ] `cd backend && npm run dev` + `cd safi-chat && npm run dev`
- [ ] Supabase schema applied (`template/supabase/schema.sql`)
- [ ] `.env` has Supabase + optional Stripe keys (never in JSON)

## Flow

1. Sign in to Safi Chat, create/edit site via conversation.
2. **Landing preview** (iframe) shows Astro page; **Ordering app** opens React SPA.
3. Landing **Order now** → React `links.orderingApp` URL.

## SOW spot checks

- [ ] **A12** Network tab: no Umami/collect before consent accepted
- [ ] **A13** Decline consent: site still works; only consent recorded
- [ ] **A14** Accept consent: `page.viewed` POST to `/api/collect`
- [ ] **A15–A18** Stripe test card; paid only after server confirm (when Stripe configured)
- [ ] **A24** No API keys in built `dist/` or instance JSON

## Shared team artifacts

All teams use [`schemas/sow-00-02/`](../schemas/sow-00-02/) (site template schema, business, events, `safi-spa.openapi.yaml`).