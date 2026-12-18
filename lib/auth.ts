import crypto from 'crypto';
import { NextRequest } from 'next/server';

/**
 * Verifies admin requests against ADMIN_SECRET using timing-safe comparison.
 */
export function verifyAdminRequest(req: NextRequest): boolean {
  const secret = process.env.ADMIN_SECRET;
  if (!secret) return false;

  const headerKey =
    req.headers.get('x-admin-key') ||
    req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ||
    req.cookies.get('ulofind_admin_key')?.value ||
    '';

  if (!headerKey) return false;

  const secretBuf = Buffer.from(secret);
  const inputBuf = Buffer.from(headerKey);

  if (secretBuf.length !== inputBuf.length) return false;
  return crypto.timingSafeEqual(secretBuf, inputBuf);
}
