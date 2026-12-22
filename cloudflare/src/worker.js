/**
 * Step in Sync — Multi-Tenant Cloudflare Worker (D1 + R2)
 * Ready to deploy once domain DNS and Cloudflare bindings are connected.
 */

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
    },
  });
}

function constantTimeEqual(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;
    const now = Math.floor(Date.now() / 1000);

    if (method === 'GET' && path === '/health') {
      return json({ ok: true, service: 'step-in-sync-platform' });
    }

    // Shared multi-device celebration workspace sync (App <-> Client Portal)
    if (path === '/api/workspace') {
      const wsId = url.searchParams.get('id') || 'default';
      if (method === 'GET') {
        const row = await env.DB.prepare('SELECT payload, updated_at FROM workspaces WHERE id = ?').bind(wsId).first();
        if (!row) return json({ exists: false });
        return json({ exists: true, payload: JSON.parse(row.payload), updatedAt: row.updated_at });
      }
      if (method === 'POST') {
        const rawText = await request.text();
        if (!rawText || rawText.length > 2 * 1024 * 1024) {
          return json({ error: 'Workspace payload exceeds 2 MB limit.' }, 413);
        }
        let parsed;
        try { parsed = JSON.parse(rawText); } catch { return json({ error: 'Invalid JSON.' }, 400); }
        if (!parsed || !Array.isArray(parsed.events)) {
          return json({ error: 'Invalid workspace shape.' }, 400);
        }
        await env.DB.prepare(
          'INSERT INTO workspaces (id, payload, updated_at) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at'
        ).bind(wsId, JSON.stringify(parsed), now).run();
        return json({ ok: true, updatedAt: now });
      }
    }

    // Owned enquiry funnel endpoint with partner attribution and deduplication
    if (method === 'GET' && path === '/api/enquiries') {
      const rows = await env.DB.prepare(
        'SELECT client_name AS client, phone, event_date AS eventDate, package_tier AS package, page, campaign, partner_ref AS ref, consent, booking_status AS bookingStatus, updated_at AS updatedAt FROM enquiries ORDER BY updated_at DESC LIMIT 200'
      ).all();
      return json({ ok: true, enquiries: rows.results || [] });
    }

    if (method === 'POST' && path === '/api/enquiries') {
      const body = await request.json().catch(() => null);
      const clientName = body && String(body.clientName || body.client || '').trim();
      if (!body || !clientName || !body.phone || !body.eventDate || body.consent !== 'Granted') {
        return json({ error: 'Missing required enquiry fields or consent.' }, 400);
      }
      const dedupeKey = `${String(body.phone).trim().toLowerCase()}|${String(body.eventDate).trim()}`;
      const existing = await env.DB.prepare('SELECT id FROM enquiries WHERE dedupe_key = ?').bind(dedupeKey).first();

      await env.DB.prepare(`
        INSERT INTO enquiries (org_id, dedupe_key, client_name, phone, event_date, package_tier, page, campaign, partner_ref, consent, booking_status, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Enquiry', ?)
        ON CONFLICT(dedupe_key) DO UPDATE SET
          client_name = excluded.client_name,
          package_tier = excluded.package_tier,
          campaign = excluded.campaign,
          partner_ref = excluded.partner_ref,
          updated_at = excluded.updated_at
      `)
        .bind(
          body.orgId || 'step-in-sync',
          dedupeKey,
          clientName,
          String(body.phone).trim(),
          String(body.eventDate).trim(),
          String(body.package || 'Gallery'),
          String(body.page || 'enquiry'),
          String(body.campaign || 'direct'),
          body.ref ? String(body.ref).trim() : null,
          'Granted',
          now
        )
        .run();

      return json({ ok: true, duplicate: Boolean(existing) });
    }

    // Admin API routes (require ADMIN_TOKEN secret; keep GET /admin/* open for frontend app assets)
    const isAdminApiRoute =
      (path === '/admin/events' || path === '/admin/upload' || path === '/admin/share' || path === '/admin/revoke') &&
      method === 'POST';
    if (isAdminApiRoute) {
      const auth = request.headers.get('Authorization') || '';
      const expected = env.ADMIN_TOKEN ? `Bearer ${env.ADMIN_TOKEN}` : '';
      if (!expected || !constantTimeEqual(auth, expected)) {
        return json({ error: 'Unauthorized' }, 403);
      }

      if (method === 'POST' && path === '/admin/events') {
        const { id, orgId = 'step-in-sync', name, packageTier = 'Gallery', maxPhotos } = await request.json();
        const cap = Number(maxPhotos || env.DEFAULT_EVENT_PHOTO_CAP || 1000);
        await env.DB.prepare('INSERT OR IGNORE INTO organizations (id, name, created_at) VALUES (?, ?, ?)').bind(orgId, orgId, now).run();
        await env.DB.prepare('INSERT INTO events (id, org_id, name, package_tier, max_photos, created_at) VALUES (?, ?, ?, ?, ?, ?)')
          .bind(id, orgId, name, packageTier, cap, now)
          .run();
        return json({ ok: true, id, maxPhotos: cap });
      }

      if (method === 'POST' && path === '/admin/upload') {
        const eventId = request.headers.get('X-Event-Id') || '';
        const collectionName = decodeURIComponent(request.headers.get('X-Album') || '').trim();
        if (!eventId || !collectionName) return json({ error: 'Missing event or collection header.' }, 400);

        const event = await env.DB.prepare('SELECT max_photos FROM events WHERE id = ?').bind(eventId).first();
        if (!event) return json({ error: 'Event not found.' }, 404);

        const bytes = new Uint8Array(await request.arrayBuffer());
        if (bytes.byteLength === 0 || bytes.byteLength > 12 * 1024 * 1024) {
          return json({ error: 'Choose an image under 12 MB.' }, 413);
        }

        const hashBuffer = await crypto.subtle.digest('SHA-256', bytes);
        const hash = [...new Uint8Array(hashBuffer)].map((b) => b.toString(16).padStart(2, '0')).join('');

        const dup = await env.DB.prepare('SELECT id FROM photos WHERE event_id = ? AND hash = ?').bind(eventId, hash).first();
        if (dup) return json({ duplicate: true });

        const countRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM photos WHERE event_id = ?').bind(eventId).first();
        if ((countRow?.cnt || 0) >= event.max_photos) {
          return json({ error: `Event capacity reached (${event.max_photos} photos)` }, 400);
        }

        const collectionId = `${eventId}:${collectionName}`;
        await env.DB.prepare('INSERT OR IGNORE INTO collections (id, event_id, name, created_at) VALUES (?, ?, ?, ?)')
          .bind(collectionId, eventId, collectionName, now)
          .run();

        const r2Key = `events/${eventId}/${collectionId}/${hash}.jpg`;
        const contentType = request.headers.get('Content-Type') || 'image/jpeg';
        if (env.MEDIA) {
          await env.MEDIA.put(r2Key, bytes, { httpMetadata: { contentType } });
        } else {
          if (bytes.byteLength > 700 * 1024) {
            return json({ error: 'D1 pilot fallback accepts images up to 700 KB; enable R2 for 12 MB originals.' }, 413);
          }
          let bin = '';
          for (let i = 0; i < bytes.length; i += 0x8000) {
            bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
          }
          await env.DB.prepare('INSERT OR REPLACE INTO photo_blobs (r2_key, data) VALUES (?, ?)')
            .bind(r2Key, btoa(bin))
            .run();
        }

        await env.DB.prepare('INSERT INTO photos (event_id, collection_id, hash, r2_key, content_type, created_at) VALUES (?, ?, ?, ?, ?, ?)')
          .bind(eventId, collectionId, hash, r2Key, contentType, now)
          .run();

        return json({ duplicate: false });
      }

      if (method === 'POST' && path === '/admin/share') {
        const { eventId, album } = await request.json();
        const collectionId = `${eventId}:${album}`;
        const hasPhoto = await env.DB.prepare('SELECT id FROM photos WHERE collection_id = ? LIMIT 1').bind(collectionId).first();
        if (!hasPhoto) return json({ error: 'Upload an album first.' }, 400);
        const token = crypto.randomUUID().replaceAll('-', '');
        const days = Number(env.SHARE_DAYS || 90);
        const until = now + days * 86400;

        await env.DB.prepare('INSERT INTO shares (token, event_id, collection_id, until, revoked, created_at) VALUES (?, ?, ?, ?, 0, ?)')
          .bind(token, eventId, collectionId, until, now)
          .run();
        await env.DB.prepare('INSERT INTO share_members (token, photo_id) SELECT ?, id FROM photos WHERE collection_id = ?')
          .bind(token, collectionId)
          .run();

        return json({ token, until });
      }

      if (method === 'POST' && path === '/admin/revoke') {
        const { token } = await request.json();
        await env.DB.prepare('UPDATE shares SET revoked = 1 WHERE token = ?').bind(token).run();
        return json({ ok: true });
      }
    }

    // Guest read routes
    const viewMatch = path.match(/^\/view\/([A-Za-z0-9_-]+)\/(list|[0-9]+)$/);
    if (method === 'GET' && viewMatch) {
      const [, token, part] = viewMatch;
      const share = await env.DB.prepare(
        'SELECT s.collection_id, c.name AS album FROM shares s JOIN collections c ON c.id = s.collection_id WHERE s.token = ? AND s.revoked = 0 AND s.until > ?'
      )
        .bind(token, now)
        .first();
      if (!share) return json({ error: 'This link is unavailable.' }, 404);

      if (part === 'list') {
        const rows = await env.DB.prepare('SELECT photo_id FROM share_members WHERE token = ? ORDER BY photo_id').bind(token).all();
        return json({ album: share.album, photos: rows.results.map((r) => r.photo_id) });
      }

      const photo = await env.DB.prepare(
        'SELECT p.r2_key, p.content_type FROM photos p JOIN share_members m ON m.photo_id = p.id WHERE m.token = ? AND p.id = ?'
      )
        .bind(token, Number(part))
        .first();
      if (!photo) return json({ error: 'Photo not found.' }, 404);

      let body;
      if (env.MEDIA) {
        const obj = await env.MEDIA.get(photo.r2_key);
        if (!obj) return json({ error: 'Object missing.' }, 404);
        body = obj.body;
      } else {
        const blobRow = await env.DB.prepare('SELECT data FROM photo_blobs WHERE r2_key = ?').bind(photo.r2_key).first();
        if (!blobRow) return json({ error: 'Object missing.' }, 404);
        const binStr = atob(blobRow.data);
        const out = new Uint8Array(binStr.length);
        for (let i = 0; i < binStr.length; i++) out[i] = binStr.charCodeAt(i);
        body = out;
      }

      return new Response(body, {
        headers: {
          'Content-Type': photo.content_type || 'image/jpeg',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    // Serve unified static bundle: public website at / and platform apps under /admin/
    if (env.ASSETS && method === 'GET') {
      // Redirect /admin -> /admin/ so relative links inside app.html, showcase.html & client.html resolve under /admin/
      if (path === '/admin') {
        return new Response(null, { status: 302, headers: { Location: '/admin/' + url.search } });
      }

      // Redirect legacy top-level app paths into /admin/ so existing bookmarks continue working
      const legacyRedirects = {
        '/app': '/admin/',
        '/showcase': '/admin/showcase.html',
        '/client': '/admin/client.html',
        '/sangeet': '/admin/sangeet-planner.html',
        '/enquiry': '/admin/enquiry.html',
        '/desk': '/admin/event-desk.html',
        '/replay': '/admin/wedding-replay.html',
      };
      if (legacyRedirects[path]) {
        return new Response(null, { status: 302, headers: { Location: legacyRedirects[path] + url.search } });
      }

      const adminRouteMap = {
        '/admin/': '/admin/index.html',
        '/admin/app': '/admin/app.html',
        '/admin/showcase': '/admin/showcase.html',
        '/admin/client': '/admin/client.html',
        '/admin/sangeet': '/admin/sangeet-planner.html',
        '/admin/enquiry': '/admin/enquiry.html',
        '/admin/desk': '/admin/event-desk.html',
        '/admin/replay': '/admin/wedding-replay.html',
      };
      if (adminRouteMap[path]) {
        const assetUrl = new URL(adminRouteMap[path] + url.search, url.origin);
        return env.ASSETS.fetch(new Request(assetUrl.toString(), request));
      }

      if (path === '/') {
        const assetUrl = new URL('/index.html' + url.search, url.origin);
        return env.ASSETS.fetch(new Request(assetUrl.toString(), request));
      }

      // Direct static asset fetch (e.g., /assets/*, /admin/*.html, /robots.txt, /placeholder.svg)
      const directUrl = new URL(path + url.search, url.origin);
      const assetRes = await env.ASSETS.fetch(new Request(directUrl.toString(), request));
      if (assetRes.status !== 404) return assetRes;

      // SPA fallback for public React website routes (non-API, non-admin, no file extension)
      if (!path.startsWith('/api/') && !path.startsWith('/admin/') && !/\.[a-zA-Z0-9]+$/.test(path)) {
        const spaUrl = new URL('/index.html' + url.search, url.origin);
        return env.ASSETS.fetch(new Request(spaUrl.toString(), request));
      }
      return assetRes;
    }

    return json({ error: 'Not found' }, 404);
  },
};
