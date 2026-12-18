import { NextRequest, NextResponse } from 'next/server';
import { getUploads } from '@/lib/cloudflare';

interface RouteContext {
  params: Promise<{ key: string[] }>;
}

/** Serves uploaded photos and documents from the R2 bucket. */
export async function GET(_req: NextRequest, { params }: RouteContext) {
  const { key: parts } = await params;
  const key = parts.map(decodeURIComponent).join('/');
  if (!/^uploads\/[\w-]+\.[a-z]+$/.test(key)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const bucket = await getUploads();
  const object = await bucket.get(key);
  if (!object) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  return new Response(object.body, {
    headers: {
      'Content-Type': object.httpMetadata?.contentType ?? 'application/octet-stream',
      'Content-Length': String(object.size),
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Content-Disposition': 'inline',
      'X-Content-Type-Options': 'nosniff',
      ETag: object.httpEtag,
    },
  });
}
