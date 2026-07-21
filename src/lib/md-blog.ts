import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import type { BlogPostMetadata } from './blog';

export interface MdBlogPostMetadata extends BlogPostMetadata {
  draft?: boolean;
  lang: string;
  keywords?: string[];
}

export interface MdBlogPost {
  metadata: MdBlogPostMetadata;
  body: string;
}

const contentDir = path.join(process.cwd(), 'content/blog');

function estimateReadingTime(body: string, locale: string): string {
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 200));
  return locale === 'ar' ? `${minutes} دقائق قراءة` : `${minutes} min read`;
}

export async function getMdBlogSlugs(locale: string): Promise<string[]> {
  const dir = path.join(contentDir, locale);
  try {
    const files = await readdir(dir);
    return files
      .filter((f) => f.endsWith('.md'))
      .map((f) => f.replace(/\.md$/, ''));
  } catch {
    return [];
  }
}

export async function getMdBlogPost(locale: string, slug: string): Promise<MdBlogPost | null> {
  const filePath = path.join(contentDir, locale, `${slug}.md`);
  try {
    const raw = await readFile(filePath, 'utf-8');
    const { data, content } = matter(raw);
    const metadata: MdBlogPostMetadata = {
      slug: String(data.slug ?? slug),
      title: String(data.title ?? ''),
      description: String(data.description ?? ''),
      date: String(data.date ?? new Date().toISOString().slice(0, 10)),
      readingTime: estimateReadingTime(content, locale),
      category: String(
        data.category ??
          (Array.isArray(data.keywords) ? data.keywords[0] : undefined) ??
          (locale === 'ar' ? 'صحة العين' : 'Eye Health')
      ),
      author: data.author ? String(data.author) : undefined,
      authorTitle: data.authorTitle ? String(data.authorTitle) : undefined,
      image: data.image ? String(data.image) : undefined,
      imageAlt: data.imageAlt ? String(data.imageAlt) : undefined,
      lang: String(data.lang ?? locale),
      draft: data.draft === true,
      keywords: Array.isArray(data.keywords) ? data.keywords.map(String) : undefined,
    };
    return { metadata, body: content };
  } catch {
    return null;
  }
}

export async function getMdBlogPosts(locale: string): Promise<MdBlogPostMetadata[]> {
  const slugs = await getMdBlogSlugs(locale);
  const posts = await Promise.all(
    slugs.map(async (slug) => {
      const post = await getMdBlogPost(locale, slug);
      if (!post || post.metadata.draft) return null;
      return post.metadata;
    })
  );
  return posts.filter((p): p is MdBlogPostMetadata => p !== null);
}

export async function getAllPublishedMdBlogSlugs(): Promise<string[]> {
  const [enPosts, arPosts] = await Promise.all([
    getMdBlogPosts('en'),
    getMdBlogPosts('ar'),
  ]);
  return [...new Set([...enPosts.map((p) => p.slug), ...arPosts.map((p) => p.slug)])];
}
