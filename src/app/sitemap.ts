import type { MetadataRoute } from 'next';
import { getBlogPosts } from '@/lib/blog';
import { getMdBlogPosts } from '@/lib/md-blog';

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
]);

// Privacy and terms are blocked in robots.txt — excluded from sitemap to avoid conflict.
const mainPagePaths = [
  '',
  '/services',
  '/services/lasik',
  '/services/cataract-surgery',
  '/services/glaucoma',
  '/services/retina',
  '/services/dry-eye',
  '/services/online-eye-tests',
  '/services/smile',
  '/services/keratoconus-corneal-surgery',
  '/services/vitrectomy',
  '/services/oculoplastics',
  '/doctors',
  '/eye-tests',
  '/about',
  '/blog',
  '/contact',
  '/appointments',
  '/faqs',
  '/branches',
  '/branches/smouha',
  '/branches/raml-station',
] as const;

const mainPages: SitemapPage[] = mainPagePaths.map((path) => ({
  path,
  changeFrequency: monthlyPagePaths.has(path) ? monthlyChangeFrequency : mainPageChangeFrequency,
  priority: mainPagePriority,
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
  const lastModified = page.lastModified ?? new Date();

  return locales.map((locale) => ({
    url: localizedUrl(locale, page.path),
    lastModified,
    changeFrequency: page.changeFrequency,
    priority: page.priority,
    alternates: {
      languages: languageAlternates(page.path),
    },
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Existing MDX blog posts
  const mdxPosts = await getBlogPosts();
  const mdxBlogPages: SitemapPage[] = mdxPosts.map((post) => ({
    path: `/blog/${post.slug}`,
    changeFrequency: blogPostChangeFrequency,
    priority: blogPostPriority,
    lastModified: new Date(post.date),
  }));

  // AI-generated MD blog posts (published only — draft:false)
  const mdPosts = await getMdBlogPosts('en');
  const mdBlogPages: SitemapPage[] = mdPosts.map((post) => ({
    path: `/blog/${post.slug}`,
    changeFrequency: blogPostChangeFrequency,
    priority: blogPostPriority,
    lastModified: new Date(post.date),
  }));

  // Deduplicate in case a slug appears in both (MDX takes precedence)
  const mdxSlugs = new Set(mdxBlogPages.map((p) => p.path));
  const uniqueMdPages = mdBlogPages.filter((p) => !mdxSlugs.has(p.path));

  return [
    ...mainPages.flatMap(localizedEntries),
    ...mdxBlogPages.flatMap(localizedEntries),
    ...uniqueMdPages.flatMap(localizedEntries),
  ];
}
