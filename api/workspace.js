// Ephemeral in-memory fallback when deployed to Vercel without external DB; use Cloudflare D1 or Postgres for durable storage.
let memoryWorkspace = null;

export default async function handler(req, res) {
  if (req.method === 'GET') {
    if (!memoryWorkspace) return res.status(200).json({ exists: false });
    return res.status(200).json({ exists: true, payload: memoryWorkspace.payload, updatedAt: memoryWorkspace.updatedAt });
  }
  if (req.method === 'POST') {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    if (!body || !Array.isArray(body.events)) {
      return res.status(400).json({ error: 'Invalid workspace payload.' });
    }
    memoryWorkspace = { payload: body, updatedAt: Math.floor(Date.now() / 1000) };
    return res.status(200).json({ ok: true, updatedAt: memoryWorkspace.updatedAt });
  }
  res.status(405).json({ error: 'Method not allowed' });
}
