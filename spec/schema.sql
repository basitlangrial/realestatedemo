-- Canonical SQLite (D1-compatible) schema. Laravel migrations derive from this.
-- Invariants (ROADMAP §2): money = integer minor units; timestamps = UTC ISO-8601
-- TEXT; booleans = 0/1; enums = TEXT + CHECK; every query ORDER BY ends with
-- id DESC (query rule lives in api-contract.md, not in DDL).
PRAGMA foreign_keys = ON;

CREATE TABLE settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  default_locale TEXT NOT NULL DEFAULT 'en',
  enabled_locales TEXT NOT NULL DEFAULT '["en","zh","hi","es","fr","ar","bn","pt","ru","ur"]',
  agency_timezone TEXT NOT NULL DEFAULT 'UTC',
  number_format TEXT NOT NULL DEFAULT 'auto' CHECK (number_format IN ('western', 'south_asian', 'auto')),
  default_area_unit TEXT NOT NULL DEFAULT 'sqft' CHECK (default_area_unit IN ('sqft', 'marla', 'kanal', 'sqm')),
  currency TEXT NOT NULL DEFAULT 'USD',
  agency_name TEXT NOT NULL,
  logo_path TEXT,
  contact_email TEXT NOT NULL,
  contact_phone TEXT,
  address TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'agent', 'customer')),
  locale TEXT NOT NULL DEFAULT 'en',
  phone TEXT,
  avatar_path TEXT,
  email_verified_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  csrf_token TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE cities (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  country TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE areas (
  id INTEGER PRIMARY KEY,
  city_id INTEGER NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (city_id, slug)
);

CREATE TABLE property_types (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE amenities (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  icon TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE agents (
  id INTEGER PRIMARY KEY,
  user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  bio TEXT NOT NULL DEFAULT '',
  photo_path TEXT,
  phone TEXT,
  email TEXT,
  content_lang TEXT NOT NULL DEFAULT 'en',
  published INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE properties (
  id INTEGER PRIMARY KEY,
  agent_id INTEGER NOT NULL REFERENCES agents(id) ON DELETE RESTRICT,
  type_id INTEGER NOT NULL REFERENCES property_types(id) ON DELETE RESTRICT,
  city_id INTEGER NOT NULL REFERENCES cities(id) ON DELETE RESTRICT,
  area_id INTEGER REFERENCES areas(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  content_lang TEXT NOT NULL DEFAULT 'en',
  purpose TEXT NOT NULL CHECK (purpose IN ('sale', 'rent')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  price INTEGER NOT NULL CHECK (price >= 0),
  area_value INTEGER,
  area_unit TEXT CHECK (area_unit IN ('sqft', 'marla', 'kanal', 'sqm')),
  bedrooms INTEGER,
  bathrooms INTEGER,
  address TEXT,
  latitude REAL,
  longitude REAL,
  views_count INTEGER NOT NULL DEFAULT 0 CHECK (views_count >= 0),
  featured INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
  cover_image_id INTEGER,
  published_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE property_images (
  id INTEGER PRIMARY KEY,
  property_id INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  path TEXT NOT NULL UNIQUE,
  thumbnail_path TEXT NOT NULL,
  alt TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE property_amenities (
  property_id INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  amenity_id INTEGER NOT NULL REFERENCES amenities(id) ON DELETE CASCADE,
  PRIMARY KEY (property_id, amenity_id)
);

CREATE TABLE inquiries (
  id INTEGER PRIMARY KEY,
  property_id INTEGER REFERENCES properties(id) ON DELETE SET NULL,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  message TEXT NOT NULL,
  locale TEXT NOT NULL DEFAULT 'en',
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'closed')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE viewings (
  id INTEGER PRIMARY KEY,
  property_id INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  desired_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'confirmed', 'cancelled')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE favorites (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  property_id INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, property_id)
);

CREATE TABLE pages (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  body_markdown TEXT NOT NULL DEFAULT '',
  content_lang TEXT NOT NULL DEFAULT 'en',
  published INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
  published_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE posts (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  excerpt TEXT NOT NULL DEFAULT '',
  body_markdown TEXT NOT NULL DEFAULT '',
  content_lang TEXT NOT NULL DEFAULT 'en',
  published INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
  published_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE rate_limits (
  id INTEGER PRIMARY KEY,
  key TEXT NOT NULL,
  window_start TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0 CHECK (count >= 0),
  created_at TEXT NOT NULL
);

CREATE INDEX idx_areas_city ON areas(city_id);
CREATE INDEX idx_agents_published ON agents(published, id DESC);
CREATE INDEX idx_properties_listing ON properties(purpose, status, price, id DESC);
CREATE INDEX idx_properties_agent ON properties(agent_id, id DESC);
CREATE INDEX idx_property_images_property ON property_images(property_id, sort_order, id DESC);
CREATE INDEX idx_inquiries_status ON inquiries(status, id DESC);
CREATE INDEX idx_viewings_status ON viewings(status, id DESC);
CREATE INDEX idx_sessions_user ON sessions(user_id);
CREATE INDEX idx_rate_limits_key ON rate_limits(key, window_start);
