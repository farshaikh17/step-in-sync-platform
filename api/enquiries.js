const memoryEnquiries = new Map();

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  if (!body.clientName || !body.phone || !body.eventDate || body.consent !== 'Granted') {
    return res.status(400).json({ error: 'Missing required enquiry fields or consent.' });
  }
  const dedupeKey = `${String(body.phone).trim().toLowerCase()}|${String(body.eventDate).trim()}`;
  const duplicate = memoryEnquiries.has(dedupeKey);
  memoryEnquiries.set(dedupeKey, { ...body, updatedAt: Date.now() });
  return res.status(200).json({ ok: true, duplicate });
}
