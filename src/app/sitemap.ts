import type { MetadataRoute } from 'next';
import { getBlogPosts } from '@/lib/blog';

const siteUrl = 'https://abdallaeyeclinic.com';
const locales = ['en', 'ar'] as const;
const mainPageChangeFrequency = 'weekly' as const;
const monthlyChangeFrequency = 'monthly' as const;
const blogPostChangeFrequency = 'monthly' as const;
const mainPagePriority = 0.8;
const blogPostPriority = 0.5;

type ChangeFrequency = NonNullable<MetadataRoute.Sitemap[number]['changeFrequency']>;

type SitemapPage = {
  path: string;
  changeFrequency: ChangeFrequency;
  priority: number;
  lastModified?: Date;
};

// Pages that change rarely — reduce crawl frequency to monthly
const monthlyPagePaths = new Set([
  '/about',
  '/doctors',
  '/faqs',
  '/branches',
  '/branches/smouha',
  '/branches/raml-station',
  '/privacy',
  '/terms',
]);

// Truthful per-route last content-revision dates (YYYY-MM-DD).
// Update a route's date only when its visible content or structured data materially changes.
const mainPageRevisionDates: Record<string, string> = {
  '': '2026-12-23',
  '/services': '2026-12-23',
  '/services/lasik': '2026-12-23',
  '/services/cataract-surgery': '2026-12-23',
  '/services/glaucoma': '2026-12-23',
  '/services/retina': '2026-12-23',
  '/services/dry-eye': '2026-12-23',
  '/services/online-eye-tests': '2026-06-05',
  '/services/smile': '2026-12-23',
  '/services/keratoconus-corneal-surgery': '2026-12-23',
  '/services/vitrectomy': '2026-12-23',
  '/services/oculoplastics': '2026-12-23',
  '/international-patients': '2026-12-23',
  '/doctors': '2026-12-23',
  '/eye-tests': '2026-12-23',
  '/about': '2026-12-23',
  '/blog': '2026-12-23',
  '/contact': '2026-12-23',
  '/appointments': '2026-12-23',
  '/faqs': '2026-12-23',
  '/branches': '2026-12-23',
  '/branches/smouha': '2026-12-23',
  '/branches/raml-station': '2026-12-23',
  '/privacy': '2026-12-23',
  '/terms': '2026-06-05',
};

const mainPagePaths = Object.keys(mainPageRevisionDates);

const mainPages: SitemapPage[] = mainPagePaths.map((path) => ({
  path,
  changeFrequency: monthlyPagePaths.has(path) ? monthlyChangeFrequency : mainPageChangeFrequency,
  priority: path === '/privacy' || path === '/terms' ? 0.3 : mainPagePriority,
  lastModified: new Date(mainPageRevisionDates[path]),
}));

function localizedUrl(locale: (typeof locales)[number], path: string) {
  return `${siteUrl}/${locale}${path}`;
}

function languageAlternates(path: string) {
  return {
    en: localizedUrl('en', path),
    ar: localizedUrl('ar', path),
    'x-default': localizedUrl('en', path),
  };
}

function localizedEntries(page: SitemapPage): MetadataRoute.Sitemap {
  return locales.map((locale) => ({
    url: localizedUrl(locale, page.path),
    ...(page.lastModified ? { lastModified: page.lastModified } : {}),
    changeFrequency: page.changeFrequency,
    priority: page.priority,
    alternates: {
      languages: languageAlternates(page.path),
    },
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const blogPosts = await getBlogPosts();
  const blogPostPages: SitemapPage[] = blogPosts.map((post) => ({
    path: `/blog/${post.slug}`,
    changeFrequency: blogPostChangeFrequency,
    priority: blogPostPriority,
    lastModified: new Date(post.date),
  }));

  return [
    ...mainPages.flatMap(localizedEntries),
    ...blogPostPages.flatMap(localizedEntries),
  ];
}
