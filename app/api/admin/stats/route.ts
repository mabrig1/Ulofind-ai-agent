import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Listing from '@/models/Listing';
import Lead from '@/models/Lead';
import FraudReport from '@/models/FraudReport';
import { verifyAdminRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    if (!verifyAdminRequest(req)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const [
      totalListings,
      activeListings,
      verifiedListings,
      viewsAgg,
      totalLeads,
      uncontactedLeads,
      totalFraudReports,
      dangerFraudReports,
      recentFraudReports,
    ] = await Promise.all([
      Listing.countDocuments(),
      Listing.countDocuments({ available: true }),
      Listing.countDocuments({ verified: true }),
      Listing.aggregate([{ $group: { _id: null, totalViews: { $sum: '$views' } } }]),
      Lead.countDocuments(),
      Lead.countDocuments({ contacted: false }),
      FraudReport.countDocuments(),
      FraudReport.countDocuments({ 'aiAnalysis.riskLevel': 'danger' }),
      FraudReport.find().sort({ createdAt: -1 }).limit(30).lean(),
    ]);

    const totalViews = viewsAgg[0]?.totalViews ?? 0;

    return NextResponse.json({
      kpis: {
        totalListings,
        activeListings,
        verifiedListings,
        totalViews,
        totalLeads,
        uncontactedLeads,
        totalFraudReports,
        dangerFraudReports,
      },
      recentFraudReports,
    });
  } catch (error) {
    console.error('[GET /api/admin/stats]', error);
    return NextResponse.json({ error: 'Failed to load admin analytics' }, { status: 500 });
  }
}
