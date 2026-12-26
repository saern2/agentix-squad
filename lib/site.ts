import type { Metadata } from 'next';
import { facts, hasProof, launchWithout, type FactId } from './facts';

export const siteUrl = 'https://agentixsquad.com';
/** Baked in at build time by next.config.ts. Anything that is not explicitly staging counts as production. */
export const staging = process.env.SITE_STAGE === 'staging';
/** Shown in the footer. Update together with docs/claims-register.md. */
export const claimsUpdated = '26 December 2026';

/** A fact as plain text. Never returns a marker in production: the build is blocked first, and this is the backstop. */
export function fact(id: FactId): string {
  const f: { value: string | null; label: string } = facts[id];
  if (f.value) return f.value;
  if (!staging) throw new Error(`Unverified fact "${id}" cannot be published.`);
  return `[VERIFY: ${f.label}]`;
}

/** Projects is public only when it has something to show (staging shows the empty slot). */
export const showProjects = hasProof('projects') || (staging && !launchWithout.projects);

/** Indexable pages. This list drives the sitemap; `updated` is when the content last changed. */
export const pages = [
  { path: '/', updated: '2026-12-26' },
  { path: '/program', updated: '2026-12-26' },
  ...(hasProof('projects') ? [{ path: '/projects', updated: '2026-12-26' }] : []),
  { path: '/scholarship', updated: '2026-12-26' },
  { path: '/about', updated: '2026-12-26' },
  { path: '/faq', updated: '2026-12-26' },
  { path: '/terms', updated: '2026-12-26' },
  { path: '/privacy', updated: '2026-12-26' },
  { path: '/refund-policy', updated: '2026-12-26' },
];

export const shareImage = { url: '/images/share.png', width: 1200, height: 630, alt: 'Agentix Squad. Trade time with people who already climbed.' };

export function pageMeta(title: string, description: string, path: string, index = true): Metadata {
  const full = `${title} | Agentix Squad`;
  return {
    title: full, description,
    alternates: { canonical: path },
    openGraph: { type: 'website', siteName: 'Agentix Squad', title: full, description, url: path, images: [shareImage] },
    twitter: { card: 'summary_large_image', title: full, description, images: [shareImage.url] },
    ...(index ? {} : { robots: { index: false, follow: true } }),
  };
}
