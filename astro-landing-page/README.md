# Safi Astro landing page

Static landing page driven by the shared **Site Template** JSON (same contract the React ordering app will use).

## Run

```bash
cd astro-landing-page
npm install
npm run dev
```

Opens at [http://localhost:4321/](http://localhost:4321/).

```bash
npm run build
npm run preview
```

## Shared JSON

| File | Role |
|------|------|
| `public/site-config.json` | Default Site Template (edit this to change the landing) |
| `public/instances/{id}.json` | Optional per-instance copy; load with `?site={id}` in `astro dev` |
| `public/business/{businessId}.json` | Contact and facts for the `business` id in the site template |

Demo defaults:

- `links.orderingApp` → `http://localhost:5173/` (React SPA)
- `links.landing` → `http://localhost:4321/`

## What the page reads

- `name`, `landing.headline`, `landing.subheadline`, `landing.sections`
- `landing.call_to_action.label` (primary CTA)
- `links.orderingApp` (Order now + CTA href)
- `branding.palette` / `branding.typography`
- `consent.ask_before_anything` (consent dialog)
- Business `contact` when `business` resolves under `public/business/`

No secrets belong in these JSON files.
