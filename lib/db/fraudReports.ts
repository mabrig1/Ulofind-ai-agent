import { getDB } from '@/lib/cloudflare';
import type { AiAnalysis, FraudReport, PropertyType } from '@/lib/types';
import { newId, nowIso, opt, parseJson, toBool } from './sql';

type Row = Record<string, unknown>;

function rowToReport(row: Row): FraudReport {
  return {
    _id: String(row.id),
    listingId: opt(row.listingId as string | null),
    documentsUploaded: parseJson<string[]>(row.documentsUploaded, []),
    propertyType: row.propertyType as PropertyType,
    userDescription: opt(row.userDescription as string | null),
    engisResult: opt(row.engisResult as string | null),
    aiAnalysis: parseJson<AiAnalysis | undefined>(row.aiAnalysis, undefined),
    paid: toBool(row.paid),
    createdAt: String(row.createdAt),
  };
}

export interface NewFraudReport {
  listingId?: string;
  documentsUploaded: string[];
  propertyType: PropertyType;
  userDescription?: string;
  engisResult?: string;
  aiAnalysis: AiAnalysis;
}

export async function createFraudReport(input: NewFraudReport): Promise<FraudReport> {
  const db = await getDB();
  const row = await db
    .prepare(
      `INSERT INTO fraud_reports
         (id, listingId, documentsUploaded, propertyType, userDescription, engisResult, aiAnalysis, paid, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?) RETURNING *`
    )
    .bind(
      newId(),
      input.listingId ?? null,
      JSON.stringify(input.documentsUploaded),
      input.propertyType,
      input.userDescription?.slice(0, 5000) ?? null,
      input.engisResult?.slice(0, 3000) ?? null,
      JSON.stringify(input.aiAnalysis),
      nowIso()
    )
    .first<Row>();
  if (!row) throw new Error('Insert returned no row');
  return rowToReport(row);
}

export async function listRecentFraudReports(limit = 30) {
  const db = await getDB();
  const { results } = await db
    .prepare('SELECT * FROM fraud_reports ORDER BY createdAt DESC LIMIT ?')
    .bind(limit)
    .all<Row>();
  return results.map(rowToReport);
}
