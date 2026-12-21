-- Step in Sync Multi-Tenant D1 Schema (Organizations -> Events -> Collections -> Photos)

CREATE TABLE IF NOT EXISTS organizations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  plan TEXT NOT NULL DEFAULT 'agency',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id),
  name TEXT NOT NULL,
  package_tier TEXT NOT NULL DEFAULT 'Gallery',
  max_photos INTEGER NOT NULL DEFAULT 1000,
  expires_at INTEGER,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS collections (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES events(id),
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE(event_id, name)
);

CREATE TABLE IF NOT EXISTS photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id TEXT NOT NULL REFERENCES events(id),
  collection_id TEXT NOT NULL REFERENCES collections(id),
  hash TEXT NOT NULL,
  r2_key TEXT NOT NULL,
  content_type TEXT NOT NULL DEFAULT 'image/jpeg',
  created_at INTEGER NOT NULL,
  UNIQUE(event_id, hash)
);

CREATE TABLE IF NOT EXISTS shares (
  token TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES events(id),
  collection_id TEXT NOT NULL REFERENCES collections(id),
  until INTEGER NOT NULL,
  revoked INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS share_members (
  token TEXT NOT NULL REFERENCES shares(token),
  photo_id INTEGER NOT NULL REFERENCES photos(id),
  PRIMARY KEY (token, photo_id)
);

CREATE TABLE IF NOT EXISTS enquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  org_id TEXT NOT NULL DEFAULT 'step-in-sync',
  dedupe_key TEXT NOT NULL UNIQUE,
  client_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  event_date TEXT NOT NULL,
  package_tier TEXT NOT NULL,
  page TEXT NOT NULL,
  campaign TEXT NOT NULL,
  partner_ref TEXT,
  consent TEXT NOT NULL,
  booking_status TEXT NOT NULL DEFAULT 'Enquiry',
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS workspaces (
  id TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS photo_blobs (
  r2_key TEXT PRIMARY KEY,
  data TEXT NOT NULL
);
