// Unit tests for cloudflare/src/worker.js using mocked D1 & R2 bindings
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

function createMockEnv() {
  const organizations = new Map();
  const events = new Map();
  const collections = new Map();
  const photos = [];
  const shares = new Map();
  const shareMembers = [];
  const enquiries = new Map();
  const r2Objects = new Map();
  const workspaces = new Map();
  const photoBlobs = new Map();
  let autoPhotoId = 1;
  let autoEnqId = 1;

  const DB = {
    prepare(sql) {
      const normalized = sql.replace(/\s+/g, ' ').trim();
      let bound = [];
      const stmt = {
        bind(...args) {
          bound = args;
          return stmt;
        },
        async first() {
          if (normalized.startsWith('SELECT payload, updated_at FROM workspaces WHERE id = ?')) {
            const w = workspaces.get(bound[0]);
            return w ? { payload: w.payload, updated_at: w.updated_at } : null;
          }
          if (normalized.startsWith('SELECT id FROM enquiries WHERE dedupe_key = ?')) {
            const e = enquiries.get(bound[0]);
            return e ? { id: e.id } : null;
          }
          if (normalized.startsWith('SELECT max_photos FROM events WHERE id = ?')) {
            const ev = events.get(bound[0]);
            return ev ? { max_photos: ev.max_photos } : null;
          }
          if (normalized.startsWith('SELECT id FROM photos WHERE collection_id = ? LIMIT 1')) {
            const p = photos.find((x) => x.collection_id === bound[0]);
            return p ? { id: p.id } : null;
          }
          if (normalized.startsWith('SELECT id FROM photos WHERE event_id = ? AND hash = ?')) {
            const p = photos.find((x) => x.event_id === bound[0] && x.hash === bound[1]);
            return p ? { id: p.id } : null;
          }
          if (normalized.startsWith('SELECT COUNT(*) AS cnt FROM photos WHERE event_id = ?')) {
            return { cnt: photos.filter((x) => x.event_id === bound[0]).length };
          }
          if (normalized.startsWith('SELECT s.collection_id, c.name AS album FROM shares')) {
            const s = shares.get(bound[0]);
            if (!s || s.revoked !== 0 || s.until <= bound[1]) return null;
            const c = collections.get(s.collection_id);
            return { collection_id: s.collection_id, album: c ? c.name : '' };
          }
          if (normalized.startsWith('SELECT data FROM photo_blobs WHERE r2_key = ?')) {
            const data = photoBlobs.get(bound[0]);
            return data ? { data } : null;
          }
          if (normalized.startsWith('SELECT p.r2_key, p.content_type FROM photos p JOIN share_members')) {
            const m = shareMembers.find((x) => x.token === bound[0] && x.photo_id === bound[1]);
            if (!m) return null;
            const p = photos.find((x) => x.id === bound[1]);
            return p ? { r2_key: p.r2_key, content_type: p.content_type } : null;
          }
          throw new Error('Unhandled first SQL: ' + normalized);
        },
        async all() {
          if (normalized.startsWith('SELECT photo_id FROM share_members WHERE token = ?')) {
            const results = shareMembers
              .filter((x) => x.token === bound[0])
              .sort((a, b) => a.photo_id - b.photo_id)
              .map((x) => ({ photo_id: x.photo_id }));
            return { results };
          }
          if (normalized.startsWith('SELECT client_name AS client')) {
            return {
              results: Array.from(enquiries.values()).map((e) => ({
                client: e.client_name, phone: e.phone, eventDate: e.event_date,
                package: e.package_tier, page: e.page, campaign: e.campaign,
                ref: e.partner_ref, consent: e.consent, bookingStatus: e.booking_status,
                updatedAt: e.updated_at,
              })),
            };
          }
          throw new Error('Unhandled all SQL: ' + normalized);
        },
        async run() {
          if (normalized.startsWith('INSERT INTO workspaces')) {
            workspaces.set(bound[0], { payload: bound[1], updated_at: bound[2] });
            return { success: true };
          }
          if (normalized.startsWith('INSERT INTO enquiries')) {
            const [org_id, dedupe_key, client_name, phone, event_date, package_tier, page, campaign, partner_ref, consent, updated_at] = bound;
            const existing = enquiries.get(dedupe_key);
            enquiries.set(dedupe_key, {
              id: existing ? existing.id : autoEnqId++,
              org_id, dedupe_key, client_name, phone, event_date, package_tier, page, campaign, partner_ref, consent,
              booking_status: 'Enquiry', updated_at,
            });
            return { success: true };
          }
          if (normalized.startsWith('INSERT OR IGNORE INTO organizations')) {
            if (!organizations.has(bound[0])) organizations.set(bound[0], { id: bound[0], name: bound[1] });
            return { success: true };
          }
          if (normalized.startsWith('INSERT INTO events')) {
            events.set(bound[0], { id: bound[0], org_id: bound[1], name: bound[2], package_tier: bound[3], max_photos: bound[4] });
            return { success: true };
          }
          if (normalized.startsWith('INSERT OR IGNORE INTO collections')) {
            if (!collections.has(bound[0])) collections.set(bound[0], { id: bound[0], event_id: bound[1], name: bound[2] });
            return { success: true };
          }
          if (normalized.startsWith('INSERT INTO photos')) {
            photos.push({
              id: autoPhotoId++,
              event_id: bound[0], collection_id: bound[1], hash: bound[2], r2_key: bound[3], content_type: bound[4],
            });
            return { success: true };
          }
          if (normalized.startsWith('INSERT INTO shares')) {
            shares.set(bound[0], { token: bound[0], event_id: bound[1], collection_id: bound[2], until: bound[3], revoked: 0 });
            return { success: true };
          }
          if (normalized.startsWith('INSERT INTO share_members')) {
            for (const p of photos.filter((x) => x.collection_id === bound[1])) {
              shareMembers.push({ token: bound[0], photo_id: p.id });
            }
            return { success: true };
          }
          if (normalized.startsWith('INSERT OR REPLACE INTO photo_blobs')) {
            photoBlobs.set(bound[0], bound[1]);
            return { success: true };
          }
          if (normalized.startsWith('UPDATE shares SET revoked = 1')) {
            const s = shares.get(bound[0]);
            if (s) s.revoked = 1;
            return { success: true };
          }
          throw new Error('Unhandled run SQL: ' + normalized);
        },
      };
      return stmt;
    },
  };

  const MEDIA = {
    async put(key, value) {
      r2Objects.set(key, value);
    },
    async get(key) {
      const data = r2Objects.get(key);
      return data ? { body: data } : null;
    },
  };

  const ASSETS = {
    async fetch(req) {
      return new Response('ASSET:' + new URL(req.url).pathname, { status: 200 });
    },
  };

  return { DB, MEDIA, ASSETS, ADMIN_TOKEN: 'secret-test-token', SHARE_DAYS: '90', _enquiries: enquiries };
}

(async () => {
  const workerUrl = pathToFileURL(path.join(__dirname, '../cloudflare/src/worker.js')).href;
  const worker = (await import(workerUrl)).default;
  const env = createMockEnv();
  const authHeader = { Authorization: 'Bearer secret-test-token' };

  // 1. Health check
  const health = await worker.fetch(new Request('https://gallery.stepinsync.in/health'), env);
  assert.equal(health.status, 200);
  assert.equal((await health.json()).ok, true);

  // 2. Enquiry deduplication & partner attribution
  const enqPayload = {
    clientName: 'Aarav & Meera',
    phone: '+91 98200 11111',
    eventDate: '2026-12-20',
    package: 'Planner Pro',
    campaign: 'reels_nov',
    ref: 'studio_raj',
    consent: 'Granted',
  };
  const enq1 = await worker.fetch(new Request('https://gallery.stepinsync.in/api/enquiries', { method: 'POST', body: JSON.stringify(enqPayload) }), env);
  assert.equal(enq1.status, 200);
  assert.equal((await enq1.json()).duplicate, false);

  const enq2 = await worker.fetch(new Request('https://gallery.stepinsync.in/api/enquiries', { method: 'POST', body: JSON.stringify({ ...enqPayload, client: enqPayload.clientName, clientName: undefined }) }), env);
  assert.equal(enq2.status, 200);
  assert.equal((await enq2.json()).duplicate, true);
  assert.equal(env._enquiries.size, 1);

  const enqGet = await worker.fetch(new Request('https://gallery.stepinsync.in/api/enquiries'), env);
  assert.equal(enqGet.status, 200);
  assert.equal((await enqGet.json()).enquiries.length, 1);

  // 3. Unauthorized admin rejection
  const unauth = await worker.fetch(new Request('https://gallery.stepinsync.in/admin/events', { method: 'POST', body: '{}' }), env);
  assert.equal(unauth.status, 403);

  // 4. Create two isolated events with cap=1 on Event A
  await worker.fetch(new Request('https://gallery.stepinsync.in/admin/events', {
    method: 'POST', headers: authHeader,
    body: JSON.stringify({ id: 'evt-a', name: 'Wedding A', maxPhotos: 1 }),
  }), env);
  await worker.fetch(new Request('https://gallery.stepinsync.in/admin/events', {
    method: 'POST', headers: authHeader,
    body: JSON.stringify({ id: 'evt-b', name: 'Wedding B', maxPhotos: 1 }),
  }), env);

  // Upload photo 1 to evt-a (ok), duplicate (duplicate:true), photo 2 to evt-a (400 cap reached), photo 1 to evt-b (ok)
  const up1 = await worker.fetch(new Request('https://gallery.stepinsync.in/admin/upload', {
    method: 'POST', headers: { ...authHeader, 'X-Event-Id': 'evt-a', 'X-Album': 'Sangeet' },
    body: new Uint8Array([1, 2, 3]),
  }), env);
  assert.equal(up1.status, 200);
  assert.equal((await up1.json()).duplicate, false);

  const upDup = await worker.fetch(new Request('https://gallery.stepinsync.in/admin/upload', {
    method: 'POST', headers: { ...authHeader, 'X-Event-Id': 'evt-a', 'X-Album': 'Sangeet' },
    body: new Uint8Array([1, 2, 3]),
  }), env);
  assert.equal((await upDup.json()).duplicate, true);

  const upOver = await worker.fetch(new Request('https://gallery.stepinsync.in/admin/upload', {
    method: 'POST', headers: { ...authHeader, 'X-Event-Id': 'evt-a', 'X-Album': 'Sangeet' },
    body: new Uint8Array([4, 5, 6]),
  }), env);
  assert.equal(upOver.status, 400);

  const upB = await worker.fetch(new Request('https://gallery.stepinsync.in/admin/upload', {
    method: 'POST', headers: { ...authHeader, 'X-Event-Id': 'evt-b', 'X-Album': 'Haldi' },
    body: new Uint8Array([4, 5, 6]),
  }), env);
  assert.equal(upB.status, 200);

  // 5. Share, Guest view, Revoke
  const shareRes = await worker.fetch(new Request('https://gallery.stepinsync.in/admin/share', {
    method: 'POST', headers: authHeader,
    body: JSON.stringify({ eventId: 'evt-a', album: 'Sangeet' }),
  }), env);
  const { token } = await shareRes.json();

  const listRes = await worker.fetch(new Request(`https://gallery.stepinsync.in/view/${token}/list`), env);
  assert.equal(listRes.status, 200);
  const listData = await listRes.json();
  assert.deepEqual(listData.photos, [1]);

  const imgRes = await worker.fetch(new Request(`https://gallery.stepinsync.in/view/${token}/1`), env);
  assert.equal(imgRes.status, 200);

  await worker.fetch(new Request('https://gallery.stepinsync.in/admin/revoke', {
    method: 'POST', headers: authHeader,
    body: JSON.stringify({ token }),
  }), env);

  const afterRevoke = await worker.fetch(new Request(`https://gallery.stepinsync.in/view/${token}/list`), env);
  assert.equal(afterRevoke.status, 404);

  // 6. Workspace Sync & Static Asset Routing
  const wsPost = await worker.fetch(new Request('https://app.stepinsync.com/api/workspace', {
    method: 'POST', body: JSON.stringify({ events: [{ id: 'evt-1', name: 'Aarav & Meera' }] }),
  }), env);
  assert.equal(wsPost.status, 200);
  const wsGet = await worker.fetch(new Request('https://app.stepinsync.com/api/workspace'), env);
  assert.equal((await wsGet.json()).payload.events[0].name, 'Aarav & Meera');

  const homeRes = await worker.fetch(new Request('https://app.stepinsync.com/'), env);
  assert.equal(await homeRes.text(), 'ASSET:/index.html');
  const adminRedir = await worker.fetch(new Request('https://app.stepinsync.com/admin'), env);
  assert.equal(adminRedir.status, 302);
  assert.equal(adminRedir.headers.get('Location'), '/admin/');
  const adminRoot = await worker.fetch(new Request('https://app.stepinsync.com/admin/'), env);
  assert.equal(await adminRoot.text(), 'ASSET:/admin/index.html');
  const adminShowcase = await worker.fetch(new Request('https://app.stepinsync.com/admin/showcase'), env);
  assert.equal(await adminShowcase.text(), 'ASSET:/admin/showcase.html');
  const adminClient = await worker.fetch(new Request('https://app.stepinsync.com/admin/client?event=evt-1'), env);
  assert.equal(await adminClient.text(), 'ASSET:/admin/client.html');
  const legacyClient = await worker.fetch(new Request('https://app.stepinsync.com/client?event=evt-1'), env);
  assert.equal(legacyClient.status, 302);
  assert.equal(legacyClient.headers.get('Location'), '/admin/client.html?event=evt-1');

  // 7. D1 photo_blobs fallback when R2 is not provisioned
  const envNoR2 = createMockEnv();
  delete envNoR2.MEDIA;
  await worker.fetch(new Request('https://gallery.stepinsync.in/admin/events', {
    method: 'POST', headers: authHeader,
    body: JSON.stringify({ id: 'evt-d1', name: 'D1 Pilot' }),
  }), envNoR2);
  const upD1 = await worker.fetch(new Request('https://gallery.stepinsync.in/admin/upload', {
    method: 'POST', headers: { ...authHeader, 'X-Event-Id': 'evt-d1', 'X-Album': 'Sangeet' },
    body: new Uint8Array([9, 8, 7, 6]),
  }), envNoR2);
  assert.equal(upD1.status, 200);
  const shareD1 = await (await worker.fetch(new Request('https://gallery.stepinsync.in/admin/share', {
    method: 'POST', headers: authHeader,
    body: JSON.stringify({ eventId: 'evt-d1', album: 'Sangeet' }),
  }), envNoR2)).json();
  const imgD1 = await worker.fetch(new Request(`https://gallery.stepinsync.in/view/${shareD1.token}/1`), envNoR2);
  assert.equal(imgD1.status, 200);
  assert.deepEqual(new Uint8Array(await imgD1.arrayBuffer()), new Uint8Array([9, 8, 7, 6]));

  console.log('Cloudflare Worker multi-tenant & security checks passed.');
})();
