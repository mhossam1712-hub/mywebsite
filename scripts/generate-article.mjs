#!/usr/bin/env node
/**
 * AI-assisted bilingual blog article generator for Abdalla Eye Clinic.
 *
 * Usage:
 *   node --env-file=.env.local scripts/generate-article.mjs "topic" "optional, comma, keywords"
 *
 * Requires OPENAI_API_KEY in .env.local.
 * Output files are created with draft: true — review before publishing.
 */

import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.join(path.dirname(__filename), '..');

// ── Environment ────────────────────────────────────────────────────────────

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

if (!OPENAI_API_KEY) {
  console.error(
    '\nError: OPENAI_API_KEY is not set.\n' +
    'Add it to .env.local:\n' +
    '  OPENAI_API_KEY=sk-...\n' +
    '\nThen run:\n' +
    '  node --env-file=.env.local scripts/generate-article.mjs "topic"\n'
  );
  process.exit(1);
}

// ── CLI args ───────────────────────────────────────────────────────────────

const [, , topic, keywordsRaw] = process.argv;

if (!topic || topic.trim() === '') {
  console.error(
    '\nUsage:\n' +
    '  node --env-file=.env.local scripts/generate-article.mjs "topic" "optional, comma, keywords"\n\n' +
    'Examples:\n' +
    '  node --env-file=.env.local scripts/generate-article.mjs "dry eye treatment options"\n' +
    '  node --env-file=.env.local scripts/generate-article.mjs "glaucoma drops" "glaucoma, eye pressure, medication"\n'
  );
  process.exit(1);
}

const extraKeywords = keywordsRaw
  ? keywordsRaw.split(',').map((k) => k.trim()).filter(Boolean)
  : [];

// ── Clinic context ─────────────────────────────────────────────────────────

const CLINIC_CONTEXT = `
You are a medical content writer for Abdalla Eye Clinic, a specialist ophthalmology practice in Alexandria, Egypt.
The clinic has two branches: Smouha (Wataneya Medical Center, 14th May Street) and Raml Station (22 Al-Ghorfa Al-Togareya Street).
Doctors: Prof. Ahmed Hossam Abdalla (Professor of Ophthalmology) and Dr. Mohamed Hossam Abdalla (Ophthalmologist).
The clinic serves patients from Alexandria, Egypt, and medical tourists from the Gulf, Libya, and Sudan.

Rules:
- Educational content only — do not diagnose or prescribe for the reader.
- Do NOT invent specific statistics, prices, surgical outcomes, or study references.
- Always include a clear, explicit disclaimer that this article does not replace a clinical eye examination.
- Always end with a call to action to book a consultation at Abdalla Eye Clinic in Alexandria.
- Tone: professional, clear, and reassuring — suitable for patients with no medical background.
- Body length: 900–1300 words, structured with ## subheadings. No frontmatter in the body.
`.trim();

const JSON_SCHEMA_NOTE = `
Return a single valid JSON object with exactly these fields:
{
  "title": "string — max 60 characters",
  "description": "string — max 155 characters, suitable as an HTML meta description",
  "slug": "string — lowercase English, hyphens only, max 60 characters, descriptive and SEO-friendly",
  "keywords": ["array", "of", "5–8", "keyword", "strings"],
  "body": "string — Markdown body, 900–1300 words, ## subheadings, no YAML frontmatter"
}
`.trim();

// ── OpenAI call ────────────────────────────────────────────────────────────

async function callOpenAI(system, user) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      max_tokens: 3500,
      temperature: 0.65,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`OpenAI API error ${response.status}: ${errorBody}`);
  }

  const data = await response.json();
  const raw = data.choices?.[0]?.message?.content;

  if (!raw) throw new Error('OpenAI returned an empty response.');

  try {
    return JSON.parse(raw);
  } catch {
    throw new Error(`OpenAI response is not valid JSON:\n${raw}`);
  }
}

// ── YAML frontmatter builder ───────────────────────────────────────────────

function toYaml(fields) {
  const lines = ['---'];
  for (const [key, value] of Object.entries(fields)) {
    if (Array.isArray(value)) {
      lines.push(`${key}:`);
      for (const item of value) {
        const escaped = String(item).replace(/"/g, '\\"');
        lines.push(`  - "${escaped}"`);
      }
    } else if (typeof value === 'boolean') {
      lines.push(`${key}: ${value}`);
    } else {
      const str = String(value);
      const needsQuotes = /[:#\[\]{}|>&*!,'"%@`]/.test(str) || str.startsWith(' ') || str.endsWith(' ');
      lines.push(`${key}: ${needsQuotes ? `"${str.replace(/"/g, '\\"')}"` : str}`);
    }
  }
  lines.push('---');
  return lines.join('\n');
}

// ── Slug sanitiser ─────────────────────────────────────────────────────────

function sanitiseSlug(raw) {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) || 'article';
}

// ── Main ───────────────────────────────────────────────────────────────────

const today = new Date().toISOString().slice(0, 10);
const keywordHint = extraKeywords.length
  ? `\nWeave in these target keywords naturally: ${extraKeywords.join(', ')}.`
  : '';

console.log(`\nGenerating English article about: "${topic}" …`);

const enResult = await callOpenAI(
  `${CLINIC_CONTEXT}\n\n${JSON_SCHEMA_NOTE}`,
  `Write an English ophthalmology patient-education article for topic: "${topic}".${keywordHint}
Respond with ONLY the JSON object — no markdown, no commentary.`
);

const slug = sanitiseSlug(enResult.slug ?? topic);
console.log(`  slug: ${slug}`);

console.log(`Generating Arabic (fuṣḥā) article for the same slug …`);

const arResult = await callOpenAI(
  `${CLINIC_CONTEXT}\n\nاكتب بالعربية الفصحى المناسبة للمحتوى الطبي.\n\n${JSON_SCHEMA_NOTE.replace(
    '"slug": "string — lowercase English, hyphens only, max 60 characters, descriptive and SEO-friendly"',
    `"slug": "string — MUST be exactly: ${slug} (same slug as the English version for hreflang pairing)"`
  )}`,
  `اكتب مقالاً تثقيفياً طبياً للمرضى باللغة العربية الفصحى حول الموضوع: "${topic}".${keywordHint}
يجب أن تكون قيمة slug هي بالضبط: "${slug}".
أجب بكائن JSON فقط — بدون markdown ولا تعليقات.`
);

// ── Write files ────────────────────────────────────────────────────────────

const enDir = path.join(rootDir, 'content/blog/en');
const arDir = path.join(rootDir, 'content/blog/ar');
await mkdir(enDir, { recursive: true });
await mkdir(arDir, { recursive: true });

const enFrontmatter = toYaml({
  title: enResult.title,
  description: enResult.description,
  date: today,
  lang: 'en',
  slug,
  keywords: enResult.keywords ?? extraKeywords,
  author: 'Abdalla Eye Clinic',
  draft: true,
});

const arFrontmatter = toYaml({
  title: arResult.title,
  description: arResult.description,
  date: today,
  lang: 'ar',
  slug,
  keywords: arResult.keywords ?? [],
  author: 'Abdalla Eye Clinic',
  draft: true,
});

const enPath = path.join(enDir, `${slug}.md`);
const arPath = path.join(arDir, `${slug}.md`);

await writeFile(enPath, `${enFrontmatter}\n\n${enResult.body}\n`, 'utf-8');
await writeFile(arPath, `${arFrontmatter}\n\n${arResult.body}\n`, 'utf-8');

console.log(`
✓ Articles written (draft: true — not yet published):

  EN → content/blog/en/${slug}.md
  AR → content/blog/ar/${slug}.md

Review workflow:
  1. Open both files and read them carefully.
  2. Verify medical accuracy, tone, disclaimer, and call-to-action.
  3. Set  draft: false  in the frontmatter of each file when satisfied.
  4. The article will appear automatically at:
       https://abdallaeyeclinic.com/en/blog/${slug}
       https://abdallaeyeclinic.com/ar/blog/${slug}
`);
