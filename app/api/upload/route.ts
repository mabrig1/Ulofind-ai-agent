import { NextRequest, NextResponse } from 'next/server';
import { ALLOWED_UPLOAD_TYPES, saveUpload } from '@/lib/storage';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'file is required' }, { status: 400 });
    }

    if (!ALLOWED_UPLOAD_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: 'Unsupported file format. Please upload JPG, PNG, WEBP, or PDF.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json({ error: 'File exceeds the 10 MB size limit.' }, { status: 400 });
    }

    const { key, url } = await saveUpload(file);

    return NextResponse.json({ url, publicId: key, mimeType: file.type });
  } catch (error) {
    console.error('[POST /api/upload]', error);
    return NextResponse.json({ error: 'File upload failed' }, { status: 500 });
  }
}
