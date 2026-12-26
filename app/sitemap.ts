import type { MetadataRoute } from 'next';
import { pages, siteUrl } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.map((p) => ({ url: siteUrl + (p.path === '/' ? '' : p.path), /* same spelling as the canonical */ lastModified: p.updated }));
}
