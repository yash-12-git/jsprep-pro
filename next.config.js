const polyfillPageSlugs = require('./src/data/polyfillPageSlugs.json')
const reactPolyfillPageSlugs = require('./src/data/reactPolyfillPageSlugs.json')

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Same-origin Firebase popup helper for the registered jsprep.pro callback.
  async rewrites() {
    return [{
      source: '/__/auth/:path*',
      destination: 'https://jsprep-pro.firebaseapp.com/__/auth/:path*',
    }]
  },
  // Polyfill questions moved from the generic, noindex /q/<slug> pages to
  // their own indexable pages (see src/lib/polyfillPages.ts).
  async redirects() {
    const moved = (slugs, hub) =>
      Object.entries(slugs).map(([slug, page]) => ({
        source: `/q/${slug}`,
        destination: `/${hub}/${page}`,
        permanent: true,
      }))
    return [
      ...moved(polyfillPageSlugs, 'javascript-polyfill-questions'),
      ...moved(reactPolyfillPageSlugs, 'react-polyfill-questions'),
    ]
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
