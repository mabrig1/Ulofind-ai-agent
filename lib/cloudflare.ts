import { getCloudflareContext } from '@opennextjs/cloudflare';

/**
 * Cloudflare bindings declared in wrangler.jsonc.
 * The async form works in route handlers, server components and at build time.
 */
async function env(): Promise<CloudflareEnv> {
  return (await getCloudflareContext({ async: true })).env;
}

/** D1 database (binding `DB`). */
export async function getDB(): Promise<D1Database> {
  return (await env()).DB;
}

/** R2 bucket for uploaded photos and documents (binding `UPLOADS`). */
export async function getUploads(): Promise<R2Bucket> {
  return (await env()).UPLOADS;
}
