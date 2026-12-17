# Antigravity assignment

Work in this dedicated Step in Sync repository. Use included quota, make routine implementation decisions and record exact test results. The supplied demo is a browser prototype. Build Gallery first; later packages are planned.

1. Run the demo with a fictional wedding. Test navigation, a local image preview, RSVP updates, schedule creation, reload and reset on mobile and desktop.
2. Create server-side organization, wedding, membership, collection, image and share-grant records. Keep media private. Implement resumable/idempotent upload, orientation-aware previews, event caps and download policy. Ship a local development mode with synthetic fixtures.
3. Implement couple and planner controls, scoped revocable links, expiry, favorites and a portable offline gallery export. Never put public demo images or client content behind the same default access policy.
4. Acceptance: interrupt and retry a bulk upload; verify exactly one copy. Confirm allowed images load on a second device, revoked links lose access, unrelated collections and direct media URLs stay private, and the exported album opens without a network connection. Verify limits, deletion, backup recovery, keyboard navigation and ordinary Android performance.
5. Estimate costs using actual test volumes, including processing, support, backup and payment fees. Keep chargeable infrastructure disabled until authorized. Publish only cleared demo fixtures. Report the actual commit, reproducible startup instructions, test evidence, known limitations and URLs that were verified.
6. Build Guest Experience, Planner Pro and Agency in that order after Gallery passes. Add entitlement checks and tests for cross-organization isolation, upgrades without duplicate event data, and read/export behavior after expiry. Assess optional face search independently.
