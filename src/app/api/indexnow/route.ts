import { timingSafeEqual } from 'node:crypto';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import sitemap from '@/app/sitemap';
import { isRateLimited } from '@/lib/lead-utils';

export const runtime = 'nodejs';

const SITE_HOST = 'abdallaeyeclinic.com';
const SITE_URL = `https://${SITE_HOST}`;
const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8' };
const MAX_URLS_PER_REQUEST = 100;
const REQUEST_TIMEOUT_MS = 8000;

function isAuthorized(request: NextRequest): { ok: boolean; status: number; error?: string } {
  // Never fall back to public INDEXNOW_KEY — require an independent private API secret.
  const expectedSecret = process.env.INDEXNOW_API_SECRET?.trim();

  if (!expectedSecret || expectedSecret.length < 16) {
    return { ok: false, status: 503, error: 'IndexNow endpoint is not configured' };
  }

  const authHeader = request.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'Unauthorized' };
  }

  const provided = Buffer.from(authHeader.slice('Bearer '.length));
  const expected = Buffer.from(expectedSecret);

  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
    return { ok: false, status: 401, error: 'Unauthorized' };
  }

  return { ok: true, status: 200 };
}

function resolveKeyLocation(key: string): string {
  const staticKeyFile = path.join(process.cwd(), 'public', `${key}.txt`);
  if (existsSync(staticKeyFile)) {
    return `${SITE_URL}/${key}.txt`;
  }

  // Fallback to dynamic /indexnow-key.txt route which serves process.env.INDEXNOW_KEY.
  return `${SITE_URL}/indexnow-key.txt`;
}

function isValidSiteUrl(candidate: unknown): candidate is string {
  if (typeof candidate !== 'string') return false;
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === 'https:' && parsed.hostname === SITE_HOST;
  } catch {
    return false;
  }
}

async function submitToEndpoint(
  url: string,
  payload: Record<string, unknown>
): Promise<{ ok: boolean; status: number; error?: string }> {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const error = res.ok || res.status === 202 ? undefined : (await res.text()) || res.statusText;

    return { ok: res.ok || res.status === 202, status: res.status, error };
  } catch (err) {
    return { ok: false, status: 0, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}

export async function POST(request: NextRequest) {
  if (isRateLimited(request, '/api/indexnow')) {
    return NextResponse.json({ success: false, error: 'Too many requests' }, { status: 429 });
  }

  const auth = isAuthorized(request);
  if (!auth.ok) {
    return NextResponse.json({ success: false, error: auth.error }, { status: auth.status });
  }

  const key = process.env.INDEXNOW_KEY?.trim();
  if (!key) {
    return NextResponse.json({ success: false, error: 'INDEXNOW_KEY is not configured' }, { status: 503 });
  }

  let body: { urls?: unknown; submitAll?: unknown } = {};
  try {
    const text = await request.text();
    if (text.trim()) {
      body = JSON.parse(text) as { urls?: unknown; submitAll?: unknown };
    }
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid JSON body' }, { status: 400 });
  }

  let urlList: string[] = [];

  if (Array.isArray(body.urls)) {
    const validUrls = body.urls.filter(isValidSiteUrl);
    if (validUrls.length !== body.urls.length || validUrls.length === 0) {
      return NextResponse.json(
        { success: false, error: `All URLs must belong to ${SITE_URL}` },
        { status: 400 }
      );
    }
    urlList = Array.from(new Set(validUrls)).slice(0, MAX_URLS_PER_REQUEST);
  } else if (body.submitAll === true) {
    const entries = await sitemap();
    urlList = entries.map((entry) => entry.url);
  } else {
    return NextResponse.json(
      { success: false, error: 'Provide { "urls": [...] } with changed URLs or { "submitAll": true }' },
      { status: 400 }
    );
  }

  const payload = {
    host: SITE_HOST,
    key,
    keyLocation: resolveKeyLocation(key),
    urlList,
  };

  const [indexNow, bing] = await Promise.all([
    submitToEndpoint('https://api.indexnow.org/indexnow', payload),
    submitToEndpoint('https://www.bing.com/indexnow', payload),
  ]);

  const allOk = indexNow.ok && bing.ok;

  return NextResponse.json(
    {
      success: allOk,
      submitted: urlList.length,
      keyLocation: payload.keyLocation,
      results: {
        indexNow: { status: indexNow.status, ok: indexNow.ok, ...(indexNow.error ? { error: indexNow.error } : {}) },
        bing: { status: bing.status, ok: bing.ok, ...(bing.error ? { error: bing.error } : {}) },
      },
    },
    { status: allOk ? 200 : 502 }
  );
}
