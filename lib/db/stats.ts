import { getDB } from '@/lib/cloudflare';

/** Dashboard KPIs in one round trip. */
export async function getAdminKpis() {
  const db = await getDB();
  const row = await db
    .prepare(
      `SELECT
         (SELECT COUNT(*) FROM listings) AS totalListings,
         (SELECT COUNT(*) FROM listings WHERE available = 1) AS activeListings,
         (SELECT COUNT(*) FROM listings WHERE verified = 1) AS verifiedListings,
         (SELECT COALESCE(SUM(views), 0) FROM listings) AS totalViews,
         (SELECT COUNT(*) FROM leads) AS totalLeads,
         (SELECT COUNT(*) FROM leads WHERE contacted = 0) AS uncontactedLeads,
         (SELECT COUNT(*) FROM fraud_reports) AS totalFraudReports,
         (SELECT COUNT(*) FROM fraud_reports
            WHERE json_extract(aiAnalysis, '$.riskLevel') = 'danger') AS dangerFraudReports`
    )
    .first<Record<string, number>>();

  const n = (k: string) => Number(row?.[k] ?? 0);
  return {
    totalListings: n('totalListings'),
    activeListings: n('activeListings'),
    verifiedListings: n('verifiedListings'),
    totalViews: n('totalViews'),
    totalLeads: n('totalLeads'),
    uncontactedLeads: n('uncontactedLeads'),
    totalFraudReports: n('totalFraudReports'),
    dangerFraudReports: n('dangerFraudReports'),
  };
}
