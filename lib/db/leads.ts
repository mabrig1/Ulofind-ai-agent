import { getDB } from '@/lib/cloudflare';
import type { Lead } from '@/lib/types';
import { newId, nowIso, opt, toBool } from './sql';

type Row = Record<string, unknown>;

function rowToLead(row: Row): Lead {
  return {
    _id: String(row.id),
    listingId: opt(row.listingId as string | null),
    buyerName: String(row.buyerName),
    buyerPhone: String(row.buyerPhone),
    buyerEmail: opt(row.buyerEmail as string | null),
    message: opt(row.message as string | null),
    contacted: toBool(row.contacted),
    createdAt: String(row.createdAt),
  };
}

export interface NewLead {
  listingId?: string;
  buyerName: string;
  buyerPhone: string;
  buyerEmail?: string;
  message?: string;
}

export async function createLead(input: NewLead): Promise<Lead> {
  const db = await getDB();
  const row = await db
    .prepare(
      `INSERT INTO leads (id, listingId, buyerName, buyerPhone, buyerEmail, message, contacted, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?) RETURNING *`
    )
    .bind(
      newId(),
      input.listingId ?? null,
      input.buyerName,
      input.buyerPhone,
      input.buyerEmail ?? null,
      input.message ?? null,
      nowIso()
    )
    .first<Row>();
  if (!row) throw new Error('Insert returned no row');
  return rowToLead(row);
}

/** Latest leads, each with a summary of its listing (as the dashboard expects). */
export async function listRecentLeads(limit = 100) {
  const db = await getDB();
  const { results } = await db
    .prepare(
      `SELECT l.*, s.title AS listingTitle, s.category AS listingCategory, s.price AS listingPrice
       FROM leads l LEFT JOIN listings s ON s.id = l.listingId
       ORDER BY l.createdAt DESC LIMIT ?`
    )
    .bind(limit)
    .all<Row>();

  return results.map((row) => ({
    ...rowToLead(row),
    listingId: row.listingTitle
      ? {
          _id: String(row.listingId),
          title: String(row.listingTitle),
          category: String(row.listingCategory),
          price: Number(row.listingPrice),
        }
      : null,
  }));
}

export async function setLeadContacted(id: string, contacted: boolean) {
  const db = await getDB();
  const row = await db
    .prepare('UPDATE leads SET contacted = ? WHERE id = ? RETURNING *')
    .bind(contacted ? 1 : 0, id)
    .first<Row>();
  return row ? rowToLead(row) : null;
}
