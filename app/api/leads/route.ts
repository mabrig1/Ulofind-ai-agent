import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Lead from '@/models/Lead';
import Listing from '@/models/Listing';
import { sendEmail } from '@/lib/resend';
import { escapeHtml } from '@/lib/utils';
import { verifyAdminRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    if (!verifyAdminRequest(req)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    await connectDB();
    const leads = await Lead.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('listingId', 'title category price')
      .lean();
    return NextResponse.json({ leads });
  } catch (error) {
    console.error('[GET /api/leads]', error);
    return NextResponse.json({ error: 'Failed to fetch leads' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();

    const body = await req.json();
    const { buyerName, buyerPhone, buyerEmail, message, listingId } = body;

    if (!buyerName?.trim() || !buyerPhone?.trim()) {
      return NextResponse.json(
        { error: 'Name and phone number are required' },
        { status: 400 }
      );
    }

    let validListingId: mongoose.Types.ObjectId | undefined;
    let listingTitle = 'a listing';
    let agentEmail: string | undefined;

    if (listingId && mongoose.Types.ObjectId.isValid(listingId)) {
      validListingId = new mongoose.Types.ObjectId(listingId);
      const listing = await Listing.findById(validListingId)
        .select('title agentEmail')
        .lean();
      if (listing) {
        listingTitle = listing.title;
        agentEmail = listing.agentEmail;
      }
    }

    const lead = await Lead.create({
      listingId: validListingId,
      buyerName: String(buyerName).trim(),
      buyerPhone: String(buyerPhone).trim(),
      buyerEmail: buyerEmail ? String(buyerEmail).trim() : undefined,
      message: message ? String(message).trim() : undefined,
    });

    await sendEmail({
      to: agentEmail || process.env.ADMIN_EMAIL,
      subject: `New inquiry on UloFind: ${listingTitle}`,
      html: `
        <h2>New Inquiry Received</h2>
        <p>Someone is interested in <strong>${escapeHtml(listingTitle)}</strong>.</p>
        <table style="border-collapse:collapse;margin-top:12px">
          <tr><td style="padding:4px 12px 4px 0"><strong>Name</strong></td><td>${escapeHtml(buyerName)}</td></tr>
          <tr><td style="padding:4px 12px 4px 0"><strong>Phone</strong></td><td>${escapeHtml(buyerPhone)}</td></tr>
          ${buyerEmail ? `<tr><td style="padding:4px 12px 4px 0"><strong>Email</strong></td><td>${escapeHtml(buyerEmail)}</td></tr>` : ''}
          ${message ? `<tr><td style="padding:4px 12px 4px 0;vertical-align:top"><strong>Message</strong></td><td>${escapeHtml(message)}</td></tr>` : ''}
        </table>
        <p style="margin-top:16px;color:#666;font-size:13px">Reach out promptly to confirm availability.</p>
      `,
    });

    return NextResponse.json({ success: true, leadId: lead._id }, { status: 201 });
  } catch (error) {
    console.error('[POST /api/leads]', error);
    return NextResponse.json({ error: 'Failed to submit inquiry' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    if (!verifyAdminRequest(req)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { leadId, contacted } = await req.json();
    if (!leadId || !mongoose.Types.ObjectId.isValid(leadId)) {
      return NextResponse.json({ error: 'Invalid leadId' }, { status: 400 });
    }
    await connectDB();
    const updated = await Lead.findByIdAndUpdate(
      leadId,
      { contacted: Boolean(contacted) },
      { new: true }
    ).lean();
    return NextResponse.json({ lead: updated });
  } catch (error) {
    console.error('[PATCH /api/leads]', error);
    return NextResponse.json({ error: 'Failed to update lead' }, { status: 500 });
  }
}
