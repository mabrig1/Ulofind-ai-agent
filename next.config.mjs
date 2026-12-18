/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Photos are served from R2 through /api/files/*; skip the image optimizer
    // so the Worker needs no Cloudflare Images binding.
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
};

export default nextConfig;

// Gives `next dev` access to the D1 and R2 bindings via Wrangler.
import('@opennextjs/cloudflare').then((m) => m.initOpenNextCloudflareForDev());
