import { NextRequest, NextResponse } from 'next/server';
import { getAdminKpis } from '@/lib/db/stats';
import { listRecentFraudReports } from '@/lib/db/fraudReports';
import { verifyAdminRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    if (!verifyAdminRequest(req)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [kpis, recentFraudReports] = await Promise.all([
      getAdminKpis(),
      listRecentFraudReports(30),
    ]);

    return NextResponse.json({ kpis, recentFraudReports });
  } catch (error) {
    console.error('[GET /api/admin/stats]', error);
    return NextResponse.json({ error: 'Failed to load admin analytics' }, { status: 500 });
  }
}
