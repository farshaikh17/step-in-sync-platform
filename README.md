# Step in Sync

A digital wedding-planning suite for Indian celebrations. Step in Sync owns the product and can use it in its own events. Planners and studios can later license the same modules. This repository holds the demo, product roadmap, acceptance checks and release handoff.

## Try the demo

Open demo/index.html in a browser. Browse a fictional wedding schedule, record an RSVP, and preview selected local pictures. Guest counts and schedule changes are kept in this browser. Photos stay in memory. Use the reset button to restore the sample. The demo does not publish photos, issue guest links, process payments, or perform face matching.

## Build order

Start with one real workflow: a planner delivers a wedding album, the couple chooses who sees each collection, and a guest opens an approved link on a phone. Ship that release before adding planning and agency operations. Keep the four offers in docs/PRODUCT.md as one product with server-enforced entitlements. Use the same event records when a customer upgrades.

## Project files

- demo/index.html — offline concept demo, with fictional event details
- docs/PRODUCT.md — buyer, packages, data model and pricing assumptions
- docs/HANDOFF.md — Antigravity assignment, test cases and release criteria

Keep production photos, private guest lists, client contracts, tokens and identifying face data outside source control. Public portfolio examples should use expressly cleared assets. Repository visibility and commercial license are owner decisions.

## Local pilot release

Open **demo/event-desk.html** for eight editable department sheets: household headcounts and vegetarian meals, vendor budgets, stage cues, team assignments, enquiry attribution and booking value, rehearsals, corporate agendas, and a social draft queue. Sheets support local persistence, CSV export and print. Guest information entered here remains in the browser profile. Use a trusted device. The older fictional workspace is a separate demo with its own sample records. Sangeet timing is available in demo/sangeet-planner.html.

For the **private gallery studio** use Python 3.11+ and Pillow:

    python -m pip install -r studio/requirements.txt
    python studio/gallery.py

Open the private URL printed in the terminal. Upload JPEG, PNG or WebP images into a named collection. Retry an interrupted batch by selecting the same files. The server skips previously stored optimized photos in that collection. Create a guest link, open it in another browser on the same computer and download the ZIP. Extract the ZIP and open index.html offline. Links expire after 90 days and can be revoked. Revocation blocks subsequent requests. Previously saved files remain accessible to recipients. New photos require a new link. The server re-encodes previews, up to 1,800 pixels on their longest edge. Original full-resolution files are not retained.

The studio binds to loopback. Guest links are local to this computer. Keep the printed admin link private. Restarting rotates the admin token; the gallery persists in ~/.step-in-sync, or the SIS_DATA directory you set before launch. The pilot supports one studio, up to 1,000 stored images; each upload is capped at 12 MiB. Production hosting, tenant accounts, disk quotas and backup/restore, retention cleanup, public HTTPS guest links and face matching still require release work. No payment or public posting is enabled.

Run the gallery HTTP integration test with:

    python -m unittest discover -s tests -v

## Platform Showcase, Cloud Builds & Antigravity MCP

- **Show-Off Showcase**: `demo/showcase.html` (or `/showcase`) — non-technical walkthrough across Couple & Family Portal (`demo/client.html`), Team & Choreographer Command (`demo/app.html`), Partner Sangeet Funnel (`demo/sangeet-planner.html` -> `demo/enquiry.html`), and 360° Spatial Replay (`demo/wedding-replay.html`).
- **Cloudflare Worker (`cloudflare/wrangler.jsonc`, `cloudflare/src/worker.js`)**: Serves static assets, multi-tenant gallery endpoints, attributable enquiries (`POST /api/enquiries`), and shared celebration workspace sync (`GET/POST /api/workspace`) via D1 + R2.
- **Vercel Build (`vercel.json`, `api/`)**: Static route rewrites plus serverless `/api/health`, `/api/workspace`, and `/api/enquiries` endpoints.
- **Antigravity MCP & Cloud MCP (`.mcp.json`, `mcp/server.py`)**: Exposes `open_step_in_sync` (`ui://step-in-sync/showcase.html` interactive MCP App), `list_celebrations`, `get_sangeet_lineup`, `list_enquiries`, `log_enquiry`, and `update_rsvp`, alongside Cloudflare and Vercel MCP definitions.

### Run All Checks

```bash
npm run test:node
python -m unittest discover -s tests -v
```

