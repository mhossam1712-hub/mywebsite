import type { MetadataRoute } from 'next';

const siteUrl = 'https://abdallaeyeclinic.com';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        // Explicitly allow /api/og so crawlers can fetch Open Graph images while blocking other /api/ routes.
        // Do NOT disallow /dashboard here so crawlers can read its `noindex, nofollow` directive if ever discovered.
        allow: ['/', '/api/og'],
        disallow: ['/api/'],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
