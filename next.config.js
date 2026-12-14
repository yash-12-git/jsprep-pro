const polyfillPageSlugs = require('./src/data/polyfillPageSlugs.json')

/** @type {import('next').NextConfig} */
const nextConfig = {
  // JavaScript polyfill questions moved from the generic, noindex /q/<slug>
  // pages to their own indexable pages (see src/lib/polyfillPages.ts).
  async redirects() {
    return Object.entries(polyfillPageSlugs).map(([slug, page]) => ({
      source: `/q/${slug}`,
      destination: `/javascript-polyfill-questions/${page}`,
      permanent: true,
    }))
  },
  // The only image is a small Google avatar, so the optimizer isn't worth exposing.
  images: { unoptimized: true },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          // No script-src: Next's inline scripts would need per-request nonces,
          // which would make every static page dynamic.
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" },
        ],
      },
    ]
  },
}
module.exports = nextConfig
