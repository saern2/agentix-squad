import type { NextConfig } from 'next';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import { launchBlockers } from './lib/facts';

const dev = process.env.NODE_ENV === 'development';
const staging = process.env.SITE_STAGE === 'staging' || dev;

/** Next.js inlines its bootstrap scripts, so script-src needs 'unsafe-inline' on prerendered pages. */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:", // course thumbnails may be pasted https URLs; blob: is the upload resizer
  "font-src 'self'",
  `connect-src 'self'${dev ? ' ws:' : ''}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const config: NextConfig = {
  poweredByHeader: false,
  env: { SITE_STAGE: staging ? 'staging' : 'production' },
  async redirects() {
    // One host: www answers with a single permanent redirect to the apex domain.
    return [{ source: '/:path*', has: [{ type: 'host', value: 'www.agentixsquad.com' }], destination: 'https://agentixsquad.com/:path*', permanent: true }];
  },
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
      { key: 'Content-Security-Policy', value: csp },
      ...(staging ? [{ key: 'X-Robots-Tag', value: 'noindex' }] : []),
    ] }];
  },
};

/** A production build stops while anything unverified would be published. */
export default function nextConfig(phase: string): NextConfig {
  const blockers = launchBlockers();
  if (phase === PHASE_PRODUCTION_BUILD && !staging && blockers.length) {
    throw new Error(`Production build stopped: ${blockers.length} launch items are open (lib/facts.ts).\n- ${blockers.join('\n- ')}\nFor a staging build set SITE_STAGE=staging.`);
  }
  return config;
}
