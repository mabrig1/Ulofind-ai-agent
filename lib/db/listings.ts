import { getDB } from '@/lib/cloudflare';
import {
  CAMPUS_ZONES,
  HOUSING_TYPES,
  LISTING_CATEGORIES,
  PRICE_TYPES,
  TOWN_AREAS,
  type Listing,
} from '@/lib/types';
import {
  cleanString,
  escapeLike,
  fromBool,
  newId,
  nowIso,
  oneOf,
  opt,
  parseJson,
  toBool,
} from './sql';

type Row = Record<string, unknown>;

export function rowToListing(row: Row): Listing {
  return {
    _id: String(row.id),
    category: row.category as Listing['category'],
    title: String(row.title),
    description: opt(row.description as string | null),
    price: Number(row.price),
    priceType: (row.priceType as Listing['priceType']) ?? 'per-year',
    negotiable: toBool(row.negotiable),
    housingType: opt(row.housingType as Listing['housingType'] | null),
    furnished: toBool(row.furnished),
    nearUNN: toBool(row.nearUNN),
    distanceFromGate: opt(row.distanceFromGate as string | null),
    amenities: parseJson<string[]>(row.amenities, []),
    location: opt(row.location as string | null),
    townArea: opt(row.townArea as Listing['townArea'] | null),
    shopType: opt(row.shopType as string | null),
    campusZone: opt(row.campusZone as Listing['campusZone'] | null),
    allocationLetterAvailable: toBool(row.allocationLetterAvailable),
    photos: parseJson<string[]>(row.photos, []),
    agentName: String(row.agentName),
    agentPhone: String(row.agentPhone),
    agentWhatsApp: opt(row.agentWhatsApp as string | null),
    agentEmail: opt(row.agentEmail as string | null),
    available: toBool(row.available),
    featured: toBool(row.featured),
    verified: toBool(row.verified),
    views: Number(row.views ?? 0),
    postedAt: String(row.postedAt),
    expiresAt: opt(row.expiresAt as string | null),
  };
}

function stringList(value: unknown, maxItems: number, maxLength: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((v) => cleanString(v, maxLength))
    .filter((v): v is string => Boolean(v))
    .slice(0, maxItems);
}

/**
 * Turns a request body into column values. Unknown fields are dropped,
 * strings are trimmed and capped, enums and booleans are validated.
 * Only keys present in `body` are returned, so this also serves PATCH.
 */
function toColumns(body: Record<string, unknown>, { admin }: { admin: boolean }) {
  const cols: Record<string, string | number | null> = {};
  const has = (k: string) => Object.prototype.hasOwnProperty.call(body, k);
  const str = (k: string, max: number) => {
    if (has(k)) cols[k] = cleanString(body[k], max) ?? null;
  };
  const bool = (k: string) => {
    if (has(k)) cols[k] = fromBool(body[k]);
  };
  const enumField = (k: string, allowed: readonly string[]) => {
    if (has(k)) cols[k] = oneOf(body[k], allowed) ?? null;
  };

  if (has('category')) {
    const category = oneOf(body.category, LISTING_CATEGORIES);
    if (category) cols.category = category;
  }
  str('title', 160);
  str('description', 4000);
  if (has('price')) cols.price = Number(body.price);
  if (has('priceType')) cols.priceType = oneOf(body.priceType, PRICE_TYPES) ?? 'per-year';
  bool('negotiable');

  enumField('housingType', HOUSING_TYPES);
  bool('furnished');
  bool('nearUNN');
  str('distanceFromGate', 100);
  if (has('amenities')) cols.amenities = JSON.stringify(stringList(body.amenities, 30, 100));
  str('location', 200);

  enumField('townArea', TOWN_AREAS);
  str('shopType', 100);

  enumField('campusZone', CAMPUS_ZONES);
  bool('allocationLetterAvailable');

  if (has('photos')) cols.photos = JSON.stringify(stringList(body.photos, 10, 500));
  str('agentName', 100);
  str('agentPhone', 30);
  str('agentWhatsApp', 30);
  str('agentEmail', 120);

  if (admin) {
    bool('available');
    bool('featured');
    bool('verified');
    if (has('views')) cols.views = Math.max(0, Math.floor(Number(body.views) || 0));
    if (has('expiresAt')) {
      const d = body.expiresAt ? new Date(String(body.expiresAt)) : null;
      cols.expiresAt = d && !Number.isNaN(d.getTime()) ? d.toISOString() : null;
    }
  }

  return cols;
}

export interface ListingQuery {
  page: number;
  pageSize: number;
  includeAll?: boolean;
  ids?: string[];
  category?: string;
  location?: string;
  nearUNN?: boolean;
  furnished?: boolean;
  verified?: boolean;
  featured?: boolean;
  campusZone?: string;
  townArea?: string;
  housingType?: string;
  minPrice?: number;
  maxPrice?: number;
  q?: string;
  sort?: string;
}

const SORTS: Record<string, string> = {
  featured: 'featured DESC, verified DESC, postedAt DESC',
  newest: 'postedAt DESC',
  'price-asc': 'price ASC, postedAt DESC',
  'price-desc': 'price DESC, postedAt DESC',
  popular: 'views DESC, postedAt DESC',
};

export async function findListings(query: ListingQuery) {
  const where: string[] = [];
  const params: unknown[] = [];

  if (!query.includeAll) {
    where.push('available = 1', '(expiresAt IS NULL OR expiresAt > ?)');
    params.push(nowIso());
  }
  if (query.ids) {
    const ids = query.ids.slice(0, 100);
    if (ids.length === 0) return { listings: [], total: 0 };
    where.push(`id IN (${ids.map(() => '?').join(', ')})`);
    params.push(...ids);
  }
  if (query.category && oneOf(query.category, LISTING_CATEGORIES)) {
    where.push('category = ?');
    params.push(query.category);
  }
  if (query.location) {
    where.push('location = ? COLLATE NOCASE');
    params.push(query.location);
  }
  if (query.nearUNN) where.push('nearUNN = 1');
  if (query.furnished) where.push('furnished = 1');
  if (query.verified) where.push('verified = 1');
  if (query.featured) where.push('featured = 1');
  for (const key of ['campusZone', 'townArea', 'housingType'] as const) {
    if (query[key]) {
      where.push(`${key} = ?`);
      params.push(query[key]);
    }
  }
  if (query.minPrice !== undefined) {
    where.push('price >= ?');
    params.push(query.minPrice);
  }
  if (query.maxPrice !== undefined) {
    where.push('price <= ?');
    params.push(query.maxPrice);
  }
  if (query.q) {
    const pattern = `%${escapeLike(query.q)}%`;
    const fields = [
      'title',
      'description',
      'location',
      'campusZone',
      'townArea',
      'shopType',
      'housingType',
    ];
    where.push(`(${fields.map((f) => `${f} LIKE ? ESCAPE '\\'`).join(' OR ')})`);
    params.push(...fields.map(() => pattern));
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const orderSql = SORTS[query.sort ?? 'featured'] ?? SORTS.featured;
  const offset = (query.page - 1) * query.pageSize;

  const db = await getDB();
  const [rows, count] = await db.batch<Row>([
    db
      .prepare(`SELECT * FROM listings ${whereSql} ORDER BY ${orderSql} LIMIT ? OFFSET ?`)
      .bind(...params, query.pageSize, offset),
    db.prepare(`SELECT COUNT(*) AS total FROM listings ${whereSql}`).bind(...params),
  ]);

  return {
    listings: rows.results.map(rowToListing),
    total: Number(count.results[0]?.total ?? 0),
  };
}

export async function getListing(id: string, { incrementViews = false } = {}) {
  const db = await getDB();
  const row = incrementViews
    ? await db
        .prepare('UPDATE listings SET views = views + 1 WHERE id = ? RETURNING *')
        .bind(id)
        .first<Row>()
    : await db.prepare('SELECT * FROM listings WHERE id = ?').bind(id).first<Row>();
  return row ? rowToListing(row) : null;
}

export type CreateListingResult =
  | { ok: true; listing: Listing }
  | { ok: false; error: string };

/** Creates a listing from a public submission. Privileged fields are ignored. */
export async function createListing(
  body: Record<string, unknown>,
  { expiresInDays = 45 } = {}
): Promise<CreateListingResult> {
  const cols = toColumns(body, { admin: false });

  const missing = ['category', 'title', 'price', 'agentName', 'agentPhone'].filter(
    (f) => cols[f] === undefined || cols[f] === null || cols[f] === ''
  );
  if (missing.length) {
    return { ok: false, error: `Missing required fields: ${missing.join(', ')}` };
  }
  if (Number.isNaN(cols.price) || Number(cols.price) <= 0) {
    return { ok: false, error: 'Price must be a positive number' };
  }

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + expiresInDays);

  const values: Record<string, string | number | null> = {
    id: newId(),
    ...cols,
    available: 1,
    featured: 0,
    verified: 0,
    views: 0,
    postedAt: nowIso(),
    expiresAt: expiresAt.toISOString(),
  };
  const keys = Object.keys(values);

  const db = await getDB();
  const row = await db
    .prepare(
      `INSERT INTO listings (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')}) RETURNING *`
    )
    .bind(...keys.map((k) => values[k]))
    .first<Row>();

  if (!row) throw new Error('Insert returned no row');
  return { ok: true, listing: rowToListing(row) };
}

/** Admin update. Returns null when the listing does not exist. */
export async function updateListing(id: string, body: Record<string, unknown>) {
  const cols = toColumns(body, { admin: true });
  if (cols.price !== undefined && (Number.isNaN(cols.price) || Number(cols.price) < 0)) {
    delete cols.price;
  }
  const keys = Object.keys(cols);
  if (keys.length === 0) return getListing(id);

  const db = await getDB();
  const row = await db
    .prepare(`UPDATE listings SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ? RETURNING *`)
    .bind(...keys.map((k) => cols[k]), id)
    .first<Row>();
  return row ? rowToListing(row) : null;
}

export async function deleteListing(id: string): Promise<boolean> {
  const db = await getDB();
  const result = await db.prepare('DELETE FROM listings WHERE id = ?').bind(id).run();
  return (result.meta.changes ?? 0) > 0;
}
