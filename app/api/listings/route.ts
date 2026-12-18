import { NextRequest, NextResponse } from 'next/server';
import { createListing, findListings } from '@/lib/db/listings';
import { sendEmail } from '@/lib/resend';
import { escapeHtml, formatNaira } from '@/lib/utils';
import { verifyAdminRequest } from '@/lib/auth';

const DEFAULT_PAGE_SIZE = 24;

function optionalNumber(value: string | null): number | undefined {
  if (value === null || value === '') return undefined;
  const n = Number(value);
  return Number.isNaN(n) ? undefined : n;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);
    const pageSize = Math.min(
      100,
      Math.max(1, Number(searchParams.get('limit') ?? DEFAULT_PAGE_SIZE) || DEFAULT_PAGE_SIZE)
    );
    const idsParam = searchParams.get('ids');

    const { listings, total } = await findListings({
      page,
      pageSize,
      includeAll: searchParams.get('includeAll') === 'true' && verifyAdminRequest(req),
      ids: idsParam
        ? idsParam
            .split(',')
            .map((id) => id.trim())
            .filter(Boolean)
        : undefined,
      category: searchParams.get('category') ?? undefined,
      location: searchParams.get('location') ?? undefined,
      nearUNN: searchParams.get('nearUNN') === 'true',
      furnished: searchParams.get('furnished') === 'true',
      verified: searchParams.get('verified') === 'true',
      featured: searchParams.get('featured') === 'true',
      campusZone: searchParams.get('campusZone') ?? undefined,
      townArea: searchParams.get('townArea') ?? undefined,
      housingType: searchParams.get('housingType') ?? undefined,
      minPrice: optionalNumber(searchParams.get('minPrice')),
      maxPrice: optionalNumber(searchParams.get('maxPrice')),
      q: searchParams.get('q')?.trim() || undefined,
      sort: searchParams.get('sort') ?? 'featured',
    });

    return NextResponse.json({
      listings,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
    });
  } catch (error) {
    console.error('[GET /api/listings]', error);
    return NextResponse.json({ error: 'Failed to load listings' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Record<string, unknown> | null;
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    const result = await createListing(body);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    const { listing } = result;

    await sendEmail({
      subject: `New listing posted on UloFind: ${listing.title}`,
      html: `
        <h2>New Listing Posted</h2>
        <p><strong>Title:</strong> ${escapeHtml(listing.title)}</p>
        <p><strong>Category:</strong> ${escapeHtml(listing.category)}</p>
        <p><strong>Price:</strong> ${escapeHtml(formatNaira(listing.price))} / ${escapeHtml(listing.priceType)}</p>
        <p><strong>Agent:</strong> ${escapeHtml(listing.agentName)} — ${escapeHtml(listing.agentPhone)}</p>
        <p><strong>Listing ID:</strong> ${escapeHtml(listing._id)}</p>
        <p><strong>Expires:</strong> ${escapeHtml(new Date(listing.expiresAt ?? Date.now()).toDateString())}</p>
      `,
    });

    return NextResponse.json(listing, { status: 201 });
  } catch (error) {
    console.error('[POST /api/listings]', error);
    return NextResponse.json({ error: 'Failed to create listing' }, { status: 500 });
  }
}
