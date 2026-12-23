/**
 * Explicit post-release IndexNow submission CLI.
 *
 * Intentionally NOT wired into npm `postbuild` so local builds and preview
 * deployments never make real IndexNow submissions. Run explicitly after a
 * verified production deployment:
 *
 *   INDEXNOW_KEY=... npm run indexnow:submit -- https://abdallaeyeclinic.com/en/services/lasik
 *
 * Or pass `--all` to submit every URL from the locally built sitemap artifact.
 */

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const SITE_HOST = 'abdallaeyeclinic.com';
const SITE_URL = `https://${SITE_HOST}`;
const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/IndexNow';
const BATCH_SIZE = 10_000;
const REQUEST_TIMEOUT_MS = 10_000;

function extractUrls(xml: string): string[] {
  return Array.from(
    xml.matchAll(/<loc>(https?:\/\/[^<]+)<\/loc>/g),
    (m) => m[1]
  );
}

function readBuiltSitemap(): string[] {
  const artifactPath = join(process.cwd(), '.next/server/app/sitemap.xml.body');
  if (!existsSync(artifactPath)) {
    throw new Error(
      'Local build sitemap artifact not found (.next/server/app/sitemap.xml.body). Run `npm run build` first or pass explicit changed URLs as arguments.'
    );
  }
  return extractUrls(readFileSync(artifactPath, 'utf-8'));
}

function resolveKeyLocation(key: string): string {
  const staticKeyPath = join(process.cwd(), 'public', `${key}.txt`);
  return existsSync(staticKeyPath)
    ? `${SITE_URL}/${key}.txt`
    : `${SITE_URL}/indexnow-key.txt`;
}

function isValidSiteUrl(candidate: string): boolean {
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === 'https:' && parsed.hostname === SITE_HOST;
  } catch {
    return false;
  }
}

async function submitUrls(urls: string[], key: string): Promise<void> {
  const keyLocation = resolveKeyLocation(key);

  for (let i = 0; i < urls.length; i += BATCH_SIZE) {
    const batch = urls.slice(i, i + BATCH_SIZE);
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;

    const res = await fetch(INDEXNOW_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: SITE_HOST, key, keyLocation, urlList: batch }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!res.ok && res.status !== 202) {
      const body = await res.text().catch(() => '');
      throw new Error(`IndexNow responded ${res.status}: ${body}`);
    }

    console.log(
      `IndexNow: batch ${batchNum} — submitted ${batch.length} URLs (keyLocation=${keyLocation}) → HTTP ${res.status}`
    );
  }
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const confirmed = args.includes('--confirm');
  const submitAll = args.includes('--all');
  const explicitUrls = args.filter((arg) => !arg.startsWith('--'));

  if (!confirmed) {
    console.log('IndexNow: pass --confirm after a verified production rollout. Exiting without submitting.');
    return;
  }

  const vercelEnv = process.env.VERCEL_ENV;
  if (vercelEnv && vercelEnv !== 'production') {
    console.log(`IndexNow: VERCEL_ENV=${vercelEnv} — production only, skipping.`);
    return;
  }

  const key = process.env.INDEXNOW_KEY?.trim();
  if (!key) {
    console.log('IndexNow: INDEXNOW_KEY not set — skipping.');
    return;
  }

  let urls: string[] = [];

  if (explicitUrls.length > 0) {
    const invalid = explicitUrls.filter((u) => !isValidSiteUrl(u));
    if (invalid.length > 0) {
      throw new Error(`Invalid URLs (must belong to ${SITE_URL}): ${invalid.join(', ')}`);
    }
    urls = Array.from(new Set(explicitUrls));
  } else if (submitAll) {
    urls = readBuiltSitemap();
    console.log(`IndexNow: read ${urls.length} URLs from local build artifact.`);
  } else {
    console.log('IndexNow: pass changed URLs as arguments or --all with --confirm. Nothing submitted.');
    return;
  }

  if (urls.length === 0) {
    console.log('IndexNow: no URLs to submit.');
    return;
  }

  await submitUrls(urls, key);
  console.log('IndexNow: done.');
}

main().catch((err) => {
  console.error('IndexNow: submission error —', err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
