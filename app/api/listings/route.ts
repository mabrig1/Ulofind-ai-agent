import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Listing from '@/models/Listing';
import { sendEmail } from '@/lib/resend';
import { escapeHtml, escapeRegex, formatNaira } from '@/lib/utils';
import { verifyAdminRequest } from '@/lib/auth';

const DEFAULT_PAGE_SIZE = 24;
const VALID_CATEGORIES = ['housing', 'town-shop', 'campus-shop'];

export async function GET(req: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = req.nextUrl;
    const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);
    const pageSize = Math.min(
      100,
      Math.max(1, Number(searchParams.get('limit') ?? DEFAULT_PAGE_SIZE) || DEFAULT_PAGE_SIZE)
    );

    const includeAll = searchParams.get('includeAll') === 'true' && verifyAdminRequest(req);
    const filter: Record<string, unknown> = {};
    const andConditions: Record<string, unknown>[] = [];

    if (!includeAll) {
      filter.available = true;
      andConditions.push({
        $or: [
          { expiresAt: { $exists: false } },
          { expiresAt: null },
          { expiresAt: { $gt: new Date() } },
        ],
      });
    }

    const idsParam = searchParams.get('ids');
    if (idsParam) {
      const validIds = idsParam
        .split(',')
        .map((id) => id.trim())
        .filter((id) => mongoose.Types.ObjectId.isValid(id));
      filter._id = { $in: validIds };
    }

    const category = searchParams.get('category');
    if (category && VALID_CATEGORIES.includes(category)) {
      filter.category = category;
    }

    const location = searchParams.get('location');
    if (location) {
      filter.location = { $regex: `^${escapeRegex(location)}$`, $options: 'i' };
    }

    const nearUNN = searchParams.get('nearUNN');
    if (nearUNN === 'true') filter.nearUNN = true;

    const furnished = searchParams.get('furnished');
    if (furnished === 'true') filter.furnished = true;

    const verified = searchParams.get('verified');
    if (verified === 'true') filter.verified = true;

    const campusZone = searchParams.get('campusZone');
    if (campusZone) filter.campusZone = campusZone;

    const townArea = searchParams.get('townArea');
    if (townArea) filter.townArea = townArea;

    const housingType = searchParams.get('housingType');
    if (housingType) filter.housingType = housingType;

    const featured = searchParams.get('featured');
    if (featured === 'true') filter.featured = true;

    const minPrice = searchParams.get('minPrice');
    const maxPrice = searchParams.get('maxPrice');
    if (minPrice || maxPrice) {
      const priceFilter: Record<string, number> = {};
      if (minPrice && !Number.isNaN(Number(minPrice))) priceFilter.$gte = Number(minPrice);
      if (maxPrice && !Number.isNaN(Number(maxPrice))) priceFilter.$lte = Number(maxPrice);
      if (Object.keys(priceFilter).length > 0) {
        filter.price = priceFilter;
      }
    }

    const q = searchParams.get('q')?.trim();
    if (q) {
      const safePattern = escapeRegex(q);
      andConditions.push({
        $or: [
          { title: { $regex: safePattern, $options: 'i' } },
          { description: { $regex: safePattern, $options: 'i' } },
          { location: { $regex: safePattern, $options: 'i' } },
          { campusZone: { $regex: safePattern, $options: 'i' } },
          { townArea: { $regex: safePattern, $options: 'i' } },
          { shopType: { $regex: safePattern, $options: 'i' } },
          { housingType: { $regex: safePattern, $options: 'i' } },
        ],
      });
    }

    if (andConditions.length > 0) {
      filter.$and = andConditions;
    }

    const sortParam = searchParams.get('sort') ?? 'featured';
    let sortSpec: Record<string, 1 | -1> = { featured: -1, verified: -1, postedAt: -1 };
    if (sortParam === 'newest') sortSpec = { postedAt: -1 };
    else if (sortParam === 'price-asc') sortSpec = { price: 1, postedAt: -1 };
    else if (sortParam === 'price-desc') sortSpec = { price: -1, postedAt: -1 };
    else if (sortParam === 'popular') sortSpec = { views: -1, postedAt: -1 };

    const [listings, total] = await Promise.all([
      Listing.find(filter)
        .sort(sortSpec)
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .lean(),
      Listing.countDocuments(filter),
    ]);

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
    await connectDB();

    const body = await req.json();

    const required = ['category', 'title', 'price', 'agentName', 'agentPhone'];
    const missing = required.filter((f) => !body[f] && body[f] !== 0);
    if (missing.length) {
      return NextResponse.json(
        { error: `Missing required fields: ${missing.join(', ')}` },
        { status: 400 }
      );
    }

    if (!VALID_CATEGORIES.includes(body.category)) {
      return NextResponse.json({ error: 'Invalid listing category' }, { status: 400 });
    }

    const numericPrice = Number(body.price);
    if (Number.isNaN(numericPrice) || numericPrice <= 0) {
      return NextResponse.json({ error: 'Price must be a positive number' }, { status: 400 });
    }

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 45);

    // Strip privileged fields from public submissions
    const {
      verified: _verified,
      featured: _featured,
      views: _views,
      _id,
      ...safeBody
    } = body;
    void _verified;
    void _featured;
    void _views;
    void _id;

    // Clean empty optional enum strings so Mongoose enum validation doesn't reject ''
    if (!safeBody.housingType) delete safeBody.housingType;
    if (!safeBody.campusZone) delete safeBody.campusZone;
    if (!safeBody.townArea) delete safeBody.townArea;

    const listing = await Listing.create({
      ...safeBody,
      price: numericPrice,
      available: true,
      expiresAt,
    });

    await sendEmail({
      subject: `New listing posted on UloFind: ${listing.title}`,
      html: `
        <h2>New Listing Posted</h2>
        <p><strong>Title:</strong> ${escapeHtml(listing.title)}</p>
        <p><strong>Category:</strong> ${escapeHtml(listing.category)}</p>
        <p><strong>Price:</strong> ${escapeHtml(formatNaira(listing.price))} / ${escapeHtml(listing.priceType)}</p>
        <p><strong>Agent:</strong> ${escapeHtml(listing.agentName)} — ${escapeHtml(listing.agentPhone)}</p>
        <p><strong>Listing ID:</strong> ${escapeHtml(String(listing._id))}</p>
        <p><strong>Expires:</strong> ${escapeHtml(expiresAt.toDateString())}</p>
      `,
    });

    return NextResponse.json(listing, { status: 201 });
  } catch (error) {
    console.error('[POST /api/listings]', error);
    return NextResponse.json({ error: 'Failed to create listing' }, { status: 500 });
  }
}
