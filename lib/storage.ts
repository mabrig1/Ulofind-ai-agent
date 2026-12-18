import { getUploads } from '@/lib/cloudflare';

/** Uploaded files are served by app/api/files/[...key]/route.ts under this path. */
export const FILES_PATH = '/api/files/';

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'application/pdf': 'pdf',
};

export const ALLOWED_UPLOAD_TYPES = new Set(Object.keys(EXTENSIONS));

/** Stores a file in R2 and returns its key and its site-relative URL. */
export async function saveUpload(file: File) {
  const key = `uploads/${crypto.randomUUID()}.${EXTENSIONS[file.type] ?? 'bin'}`;
  const bucket = await getUploads();
  await bucket.put(key, await file.arrayBuffer(), {
    httpMetadata: { contentType: file.type },
  });
  return { key, url: `${FILES_PATH}${key}` };
}

/**
 * Returns the R2 key for a URL that points at one of our uploads
 * (relative `/api/files/...` or absolute on any host), or null otherwise.
 */
export function uploadKeyFromUrl(rawUrl: string): string | null {
  let pathname: string;
  try {
    pathname = new URL(rawUrl, 'http://local').pathname;
  } catch {
    return null;
  }
  if (!pathname.startsWith(`${FILES_PATH}uploads/`)) return null;
  const key = decodeURIComponent(pathname.slice(FILES_PATH.length));
  return /^uploads\/[\w-]+\.[a-z]+$/.test(key) ? key : null;
}

export async function readUpload(key: string) {
  const bucket = await getUploads();
  const object = await bucket.get(key);
  if (!object) return null;
  return {
    contentType: object.httpMetadata?.contentType ?? 'application/octet-stream',
    data: await object.arrayBuffer(),
  };
}
