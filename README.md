# Step in Sync Platform

Unified monorepo for **Step in Sync** — Mumbai event management, wedding choreography, client celebration portals, private photo delivery, and agency operations, deployed on **Cloudflare Workers + D1**.

## Live Preview
- **Public Website (`/`):** https://step-in-sync-platform.farshaikh17.workers.dev/
- **Team & Choreographer Command App (`/admin/`):** https://step-in-sync-platform.farshaikh17.workers.dev/admin/
- **Show-Off Showcase (`/admin/showcase`):** https://step-in-sync-platform.farshaikh17.workers.dev/admin/showcase
- **Couple & Family Portal (`/admin/client`):** https://step-in-sync-platform.farshaikh17.workers.dev/admin/client?event=evt-aarav-meera
- **Sangeet Calculator → Enquiry Funnel (`/admin/sangeet`):** https://step-in-sync-platform.farshaikh17.workers.dev/admin/sangeet
- **Event Desk (`/admin/desk`):** https://step-in-sync-platform.farshaikh17.workers.dev/admin/desk
- **360° Spatial Replay (`/admin/replay`):** https://step-in-sync-platform.farshaikh17.workers.dev/admin/replay

## Repository Structure

| Path | Purpose |
|---|---|
| `site/` | Public Step In Sync Events website (Vite + React + TypeScript + Tailwind + shadcn/ui), built to `/` |
| `demo/` | Operations Command App (`app.html`), Couple Portal (`client.html`), Showcase (`showcase.html`), Sangeet Calculator (`sangeet-planner.html`), Enquiry Funnel (`enquiry.html`), Event Desk (`event-desk.html`), and 360° Replay (`wedding-replay.html`), served under `/admin/` |
| `scripts/build-dist.mjs` | Builds `site/` and assembles the unified `dist/` folder (`/` website + `/admin/` suite) |
| `cloudflare/` | Cloudflare Worker (`src/worker.js`), D1 schema (`schema.sql`), and Wrangler config (`wrangler.jsonc`) powering static routing, shared `/api/workspace` sync, `/api/enquiries` attribution/dedup, and token-protected gallery API routes |
| `api/`, `vercel.json` | Optional Vercel static rewrites and serverless fallback handlers |
| `studio/` | Local Python private gallery studio (Pillow, SQLite, loopback links, ZIP offline keepsake) |
| `mcp/`, `.mcp.json` | Local STDIO MCP server (`mcp/server.py`) with interactive Antigravity MCP App (`ui://step-in-sync/showcase.html`) |
| `docs/` | Product tiers (`PRODUCT.md`), sprint plan (`SPRINT.md`), and handoff brief (`HANDOFF.md`) |
| `tests/` | Node (DOM, enquiry funnel, Worker) and Python (gallery, MCP, Playwright E2E) regression tests |

## Common Commands

```bash
# Build unified dist/ (public site at / + platform suite under /admin/)
npm run build

# Run Node regression tests
npm run test:node

# Run Python, gallery, MCP & Playwright tests (requires Pillow; Playwright optional)
python -m unittest discover -s tests -v

# Deploy unified build to Cloudflare Workers
npm run deploy:cloudflare

# Run local private gallery studio
python -m pip install -r studio/requirements.txt
python studio/gallery.py

# Run local MCP server (STDIO JSON-RPC 2.0)
python mcp/server.py
```

## Security & Data Policy
- Keep production photos, private guest lists, contracts, API tokens, and `.env` files outside source control.
- Mutating Worker endpoints (`POST /admin/events`, `/admin/upload`, `/admin/share`, `/admin/revoke`) require the `ADMIN_TOKEN` Cloudflare Worker secret (`npx wrangler secret put ADMIN_TOKEN`).
- Demo workspaces use fictional Mumbai celebration records and cleared demonstration flows.
