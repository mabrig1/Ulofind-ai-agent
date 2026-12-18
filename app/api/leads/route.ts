import { NextRequest, NextResponse } from 'next/server';
import { createLead, listRecentLeads, setLeadContacted } from '@/lib/db/leads';
import { getListing } from '@/lib/db/listings';
import { cleanString } from '@/lib/db/sql';
import { sendEmail } from '@/lib/resend';
import { escapeHtml } from '@/lib/utils';
import { verifyAdminRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    if (!verifyAdminRequest(req)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ leads: await listRecentLeads(100) });
  } catch (error) {
    console.error('[GET /api/leads]', error);
    return NextResponse.json({ error: 'Failed to fetch leads' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Record<string, unknown> | null;
    const buyerName = cleanString(body?.buyerName, 100);
    const buyerPhone = cleanString(body?.buyerPhone, 30);
    const buyerEmail = cleanString(body?.buyerEmail, 120);
    const message = cleanString(body?.message, 2000);

    if (!buyerName || !buyerPhone) {
      return NextResponse.json({ error: 'Name and phone number are required' }, { status: 400 });
    }

    let listingTitle = 'a listing';
    let agentEmail: string | undefined;
    let listingId: string | undefined;

    if (typeof body?.listingId === 'string' && body.listingId) {
      const listing = await getListing(body.listingId);
      if (listing) {
        listingId = listing._id;
        listingTitle = listing.title;
        agentEmail = listing.agentEmail;
      }
    }

    const lead = await createLead({ listingId, buyerName, buyerPhone, buyerEmail, message });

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
    const { leadId, contacted } = (await req.json()) as { leadId?: unknown; contacted?: unknown };
    if (typeof leadId !== 'string' || !leadId) {
      return NextResponse.json({ error: 'Invalid leadId' }, { status: 400 });
    }
    const lead = await setLeadContacted(leadId, Boolean(contacted));
    return NextResponse.json({ lead });
  } catch (error) {
    console.error('[PATCH /api/leads]', error);
    return NextResponse.json({ error: 'Failed to update lead' }, { status: 500 });
  }
}
