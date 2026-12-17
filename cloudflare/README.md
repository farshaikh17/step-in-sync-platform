# Cloudflare Deployment Guide (Step in Sync)

This directory contains the multi-tenant **Cloudflare Workers + R2 + D1** backend scaffold for Step in Sync.
**No live deployment or spend has been executed.** Complete these steps once your domain is pointed to Cloudflare:

## 1. Provision Resources (Free Tier Eligible)

```bash
cd cloudflare
npx wrangler login
npx wrangler d1 create step-in-sync-db
npx wrangler r2 bucket create step-in-sync-media
```

Copy the `database_id` returned by `wrangler d1 create` into `wrangler.jsonc`.

## 2. Apply Schema & Set Admin Secret

```bash
npx wrangler d1 execute step-in-sync-db --remote --file=./schema.sql
npx wrangler secret put ADMIN_TOKEN
```

## 3. Connect Your Domain & Deploy

In `wrangler.jsonc` (or the Cloudflare Dashboard -> Workers & Pages -> Custom Domains), attach your subdomain (e.g., `gallery.stepinsync.in`) and deploy:

```bash
npx wrangler deploy
```

## 4. Verify Endpoints

- `GET https://gallery.stepinsync.in/health` -> `{"ok":true,"service":"step-in-sync-platform"}`
- `POST /api/enquiries` -> Saves attributed enquiries with deduplication.
- `POST /admin/events`, `/admin/upload`, `/admin/share`, `/admin/revoke` -> Multi-tenant event & gallery API.
