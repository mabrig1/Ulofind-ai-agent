-- UloFind schema for Cloudflare D1 (SQLite).
-- Column names match the app's field names. Booleans are 0/1,
-- arrays and nested objects are JSON text, dates are ISO-8601 strings.

CREATE TABLE IF NOT EXISTS listings (
  id                        TEXT PRIMARY KEY,
  category                  TEXT NOT NULL CHECK (category IN ('housing', 'town-shop', 'campus-shop')),
  title                     TEXT NOT NULL,
  description               TEXT,
  price                     REAL NOT NULL CHECK (price >= 0),
  priceType                 TEXT NOT NULL DEFAULT 'per-year' CHECK (priceType IN ('per-year', 'per-month')),
  negotiable                INTEGER NOT NULL DEFAULT 0,

  housingType               TEXT,
  furnished                 INTEGER NOT NULL DEFAULT 0,
  nearUNN                   INTEGER NOT NULL DEFAULT 0,
  distanceFromGate          TEXT,
  amenities                 TEXT NOT NULL DEFAULT '[]',
  location                  TEXT,

  townArea                  TEXT,
  shopType                  TEXT,

  campusZone                TEXT,
  allocationLetterAvailable INTEGER NOT NULL DEFAULT 0,

  photos                    TEXT NOT NULL DEFAULT '[]',
  agentName                 TEXT NOT NULL,
  agentPhone                TEXT NOT NULL,
  agentWhatsApp             TEXT,
  agentEmail                TEXT,
  available                 INTEGER NOT NULL DEFAULT 1,
  featured                  INTEGER NOT NULL DEFAULT 0,
  verified                  INTEGER NOT NULL DEFAULT 0,
  views                     INTEGER NOT NULL DEFAULT 0,
  postedAt                  TEXT NOT NULL,
  expiresAt                 TEXT
);

CREATE INDEX IF NOT EXISTS idx_listings_browse
  ON listings (category, available, featured DESC, postedAt DESC);
CREATE INDEX IF NOT EXISTS idx_listings_price ON listings (price);
CREATE INDEX IF NOT EXISTS idx_listings_location ON listings (location COLLATE NOCASE);

CREATE TABLE IF NOT EXISTS leads (
  id         TEXT PRIMARY KEY,
  listingId  TEXT REFERENCES listings (id) ON DELETE SET NULL,
  buyerName  TEXT NOT NULL,
  buyerPhone TEXT NOT NULL,
  buyerEmail TEXT,
  message    TEXT,
  contacted  INTEGER NOT NULL DEFAULT 0,
  createdAt  TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_leads_listing ON leads (listingId);
CREATE INDEX IF NOT EXISTS idx_leads_created ON leads (createdAt DESC);
CREATE INDEX IF NOT EXISTS idx_leads_contacted ON leads (contacted);

CREATE TABLE IF NOT EXISTS fraud_reports (
  id                TEXT PRIMARY KEY,
  listingId         TEXT REFERENCES listings (id) ON DELETE SET NULL,
  documentsUploaded TEXT NOT NULL DEFAULT '[]',
  propertyType      TEXT NOT NULL CHECK (propertyType IN ('housing', 'campus-shop', 'town-shop')),
  userDescription   TEXT,
  engisResult       TEXT,
  aiAnalysis        TEXT,
  paid              INTEGER NOT NULL DEFAULT 0,
  createdAt         TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_fraud_reports_created ON fraud_reports (createdAt DESC);
