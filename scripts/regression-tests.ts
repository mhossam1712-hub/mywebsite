/**
 * Automated regression test suite covering audit findings B1–B5 and H1–H8.
 * Runs cleanly without hitting live external services or production credentials.
 *
 * Execute via: `npx tsx scripts/regression-tests.ts` (or `./node_modules/.bin/tsx scripts/regression-tests.ts`)
 */

import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { NextRequest } from 'next/server';
import { negotiateLocale } from '@/lib/locale-negotiation';
import { LeadDeliveryError, saveLead } from '@/lib/lead-utils';
import { POST as contactPost } from '@/app/api/contact/route';
import { POST as eyeTestPost } from '@/app/api/eye-test-leads/route';
import { POST as indexNowPost } from '@/app/api/indexnow/route';
import { GET as ogGet } from '@/app/api/og/route';
import { POST as blogPost } from '@/app/api/blog/route';
import robots from '@/app/robots';
import {
  isBlogAdminConfigured,
  isBlogAuthoringEnabled,
} from '@/lib/blog-admin-auth';
import { syncVendorConsentState } from '@/lib/consent';
import { isHealthSensitiveRoute, sanitizeAnalyticsPath } from '@/lib/privacy-routes';
import { sectionText } from '@/utils/localized-content';

let passed = 0;

async function test(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    passed += 1;
    console.log(`PASS  ${name}`);
  } catch (err) {
    console.error(`FAIL  ${name}`);
    throw err;
  }
}

async function run() {
  // ── B1: Accept-Language RFC 9110 q-value negotiation ──────────────────────
  await test('B1: negotiateLocale handles q-values, q=0 exclusion, and defaults', () => {
    assert.equal(negotiateLocale(null), 'en');
    assert.equal(negotiateLocale(''), 'en');
    assert.equal(negotiateLocale('en-US,en;q=0.9'), 'en');
    assert.equal(negotiateLocale('ar-EG,ar;q=0.9,en;q=0.8'), 'ar');
    assert.equal(negotiateLocale('ar;q=0'), 'en');
    assert.equal(negotiateLocale('ar;q=0, en;q=0.5'), 'en');
    assert.equal(negotiateLocale('ar;q=0.5, en;q=0.9'), 'en');
    assert.equal(negotiateLocale('en;q=0.2, ar-SA;q=0.8'), 'ar');
    assert.equal(negotiateLocale('fr-FR,de;q=0.8'), 'en');
    assert.equal(negotiateLocale('fr-FR,ar;q=0,*;q=0.5'), 'en');
  });

  // ── B2: Privacy & tracking hygiene static guards ──────────────────────────
  await test('B2: no enhanced-conversion user_data or premature Lead/conversion in appointments', () => {
    const apptSource = readFileSync('src/app/[lang]/appointments/AppointmentsClient.tsx', 'utf8');
    assert.equal(apptSource.includes('user_data'), false, 'Found user_data in AppointmentsClient');
    assert.equal(apptSource.includes('appointment_booked'), false, 'Found inflated appointment_booked event');
    assert.equal(apptSource.includes("fbq('track', 'Lead')"), false, 'Found premature Meta Lead event');
    assert.equal(apptSource.includes('GoogleReviewButton'), false, 'Found premature GoogleReviewButton in appointment handoff');
  });

  // ── B3: Durable lead delivery & payload whitelisting ──────────────────────
  await test('B3: saveLead fails with 503 when webhook missing in production mode', async () => {
    await assert.rejects(
      () =>
        saveLead(
          '/api/contact',
          { name: 'Test User', email: 'test@example.com', phone: '+201000000000' },
          { webhookUrl: '', requireDurableWebhook: true }
        ),
      (err: unknown) => err instanceof LeadDeliveryError && err.status === 503
    );
  });

  await test('B3: saveLead retries 500 and fails with 502 after maxAttempts', async () => {
    let attempts = 0;
    const failingFetch: typeof fetch = async () => {
      attempts += 1;
      return new Response('Internal Server Error', { status: 500 });
    };

    await assert.rejects(
      () =>
        saveLead(
          '/api/contact',
          { name: 'Test User', email: 'test@example.com', phone: '+201000000000' },
          {
            webhookUrl: 'https://leads.invalid/hook',
            maxAttempts: 2,
            baseBackoffMs: 1,
            fetchImpl: failingFetch,
          }
        ),
      (err: unknown) => err instanceof LeadDeliveryError && err.status === 502
    );
    assert.equal(attempts, 2);
  });

  await test('B3: saveLead fails immediately (no retry) on 400 webhook error', async () => {
    let attempts = 0;
    const badRequestFetch: typeof fetch = async () => {
      attempts += 1;
      return new Response('Bad Request', { status: 400 });
    };

    await assert.rejects(
      () =>
        saveLead(
          '/api/contact',
          { name: 'Test User', email: 'test@example.com', phone: '+201000000000' },
          {
            webhookUrl: 'https://leads.invalid/hook',
            maxAttempts: 3,
            baseBackoffMs: 1,
            fetchImpl: badRequestFetch,
          }
        ),
      (err: unknown) => err instanceof LeadDeliveryError && err.status === 502
    );
    assert.equal(attempts, 1);
  });

  await test('B3: saveLead retries network error and succeeds on 2nd attempt with idempotency header + immutable metadata', async () => {
    let attempts = 0;
    let receivedBody: Record<string, unknown> | null = null;
    let receivedIdempotencyKey: string | null = null;

    const flakyFetch: typeof fetch = async (_url, init) => {
      attempts += 1;
      if (attempts === 1) {
        throw new Error('ECONNRESET');
      }
      receivedBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
      receivedIdempotencyKey = (init?.headers as Record<string, string>)['X-Idempotency-Key'] ?? null;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    };

    const result = await saveLead(
      '/api/contact',
      {
        id: 'spoofed-id',
        source: '/spoofed',
        submittedAt: '1999-01-01T00:00:00.000Z',
        name: 'Test User',
      },
      {
        webhookUrl: 'https://leads.invalid/hook',
        maxAttempts: 3,
        baseBackoffMs: 1,
        fetchImpl: flakyFetch,
      }
    );

    assert.equal(attempts, 2);
    assert.ok(receivedBody);
    const body = receivedBody as Record<string, unknown>;
    assert.equal(body.id, result.leadId);
    assert.notEqual(body.id, 'spoofed-id');
    assert.equal(body.source, '/api/contact');
    assert.equal(receivedIdempotencyKey, result.leadId);
  });

  await test('B3: /api/contact returns 400 on invalid identity and 503/502 on missing/failing webhook in production', async () => {
    const prevEnv = process.env.VERCEL;
    const prevWebhook = process.env.LEADS_WEBHOOK_URL;
    const prevFetch = globalThis.fetch;

    try {
      process.env.VERCEL = '1';
      delete process.env.LEADS_WEBHOOK_URL;

      // Invalid identity -> 400
      const badReq = new NextRequest('https://abdallaeyeclinic.com/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': '198.51.100.1' },
        body: JSON.stringify({ name: '', email: 'not-an-email', phone: '12', subject: 'Hi', message: 'Test' }),
      });
      const badRes = await contactPost(badReq);
      assert.equal(badRes.status, 400);

      // Missing webhook on Vercel -> 503 (never silent 200)
      const missingWebhookReq = new NextRequest('https://abdallaeyeclinic.com/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': '198.51.100.2' },
        body: JSON.stringify({
          name: 'Patient One',
          email: 'patient@example.com',
          phone: '+201276637774',
          subject: 'Question',
          message: 'Need clinic hours',
        }),
      });
      const missingRes = await contactPost(missingWebhookReq);
      assert.equal(missingRes.status, 503);

      // Failing webhook (HTTP 500) + spoofed fields -> 502
      process.env.LEADS_WEBHOOK_URL = 'https://leads.invalid/hook';
      let capturedPayload: Record<string, unknown> | null = null;
      globalThis.fetch = (async (_url, init) => {
        capturedPayload = JSON.parse(String(init?.body)) as Record<string, unknown>;
        return new Response('error', { status: 500 });
      }) as typeof fetch;

      const failWebhookReq = new NextRequest('https://abdallaeyeclinic.com/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': '198.51.100.3' },
        body: JSON.stringify({
          id: 'evil-id',
          source: 'evil-source',
          extraField: 'should-be-stripped',
          name: 'Patient Two',
          email: 'patient2@example.com',
          phone: '+201276637774',
          subject: 'Question',
          message: 'Testing whitelisting',
        }),
      });
      const failRes = await contactPost(failWebhookReq);
      assert.equal(failRes.status, 502);
      assert.ok(capturedPayload);
      assert.equal('extraField' in (capturedPayload as Record<string, unknown>), false);
      assert.notEqual((capturedPayload as Record<string, unknown>).id, 'evil-id');
      assert.equal((capturedPayload as Record<string, unknown>).source, '/api/contact');
    } finally {
      globalThis.fetch = prevFetch;
      if (prevEnv === undefined) delete process.env.VERCEL;
      else process.env.VERCEL = prevEnv;
      if (prevWebhook === undefined) delete process.env.LEADS_WEBHOOK_URL;
      else process.env.LEADS_WEBHOOK_URL = prevWebhook;
    }
  });

  await test('B3: /api/eye-test-leads returns 400 on invalid score', async () => {
    const req = new NextRequest('https://abdallaeyeclinic.com/api/eye-test-leads', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '198.51.100.4' },
      body: JSON.stringify({
        name: 'Patient Three',
        email: 'patient3@example.com',
        phone: '+201276637774',
        colorScore: 999,
      }),
    });
    const res = await eyeTestPost(req);
    assert.equal(res.status, 400);
  });

  // ── B5: IndexNow independent secret & validation ──────────────────────────
  await test('B5: /api/indexnow rejects public INDEXNOW_KEY fallback and invalid URLs', async () => {
    const prevSecret = process.env.INDEXNOW_API_SECRET;
    const prevKey = process.env.INDEXNOW_KEY;

    try {
      process.env.INDEXNOW_KEY = 'c39fca90b8c641cdbce65f86b5cc31c9';
      delete process.env.INDEXNOW_API_SECRET;

      // Without independent secret -> 503 even when Bearer matches public INDEXNOW_KEY
      const noSecretReq = new NextRequest('https://abdallaeyeclinic.com/api/indexnow', {
        method: 'POST',
        headers: {
          authorization: `Bearer ${process.env.INDEXNOW_KEY}`,
          'x-forwarded-for': '198.51.100.10',
        },
      });
      const noSecretRes = await indexNowPost(noSecretReq);
      assert.equal(noSecretRes.status, 503);

      // With independent secret, public key as Bearer still rejected with 401
      process.env.INDEXNOW_API_SECRET = 'super-private-secret-token-value-1234';
      const wrongTokenReq = new NextRequest('https://abdallaeyeclinic.com/api/indexnow', {
        method: 'POST',
        headers: {
          authorization: `Bearer ${process.env.INDEXNOW_KEY}`,
          'x-forwarded-for': '198.51.100.11',
        },
      });
      const wrongTokenRes = await indexNowPost(wrongTokenReq);
      assert.equal(wrongTokenRes.status, 401);

      // With valid secret, external URL rejected with 400
      const badUrlReq = new NextRequest('https://abdallaeyeclinic.com/api/indexnow', {
        method: 'POST',
        headers: {
          authorization: `Bearer ${process.env.INDEXNOW_API_SECRET}`,
          'content-type': 'application/json',
          'x-forwarded-for': '198.51.100.12',
        },
        body: JSON.stringify({ urls: ['https://evil.example/page'] }),
      });
      const badUrlRes = await indexNowPost(badUrlReq);
      assert.equal(badUrlRes.status, 400);
    } finally {
      if (prevSecret === undefined) delete process.env.INDEXNOW_API_SECRET;
      else process.env.INDEXNOW_API_SECRET = prevSecret;
      if (prevKey === undefined) delete process.env.INDEXNOW_KEY;
      else process.env.INDEXNOW_KEY = prevKey;
    }
  });

  // ── H2: robots.ts rules ───────────────────────────────────────────────────
  await test('H2: robots.ts allows /api/og and does not hide /dashboard noindex from crawlers', () => {
    const config = robots();
    const rules = Array.isArray(config.rules) ? config.rules : [config.rules];
    const wildcardRule = rules.find((r) => r.userAgent === '*');
    assert.ok(wildcardRule);
    const allow = Array.isArray(wildcardRule.allow) ? wildcardRule.allow : [wildcardRule.allow];
    const disallow = Array.isArray(wildcardRule.disallow) ? wildcardRule.disallow : [wildcardRule.disallow];

    assert.equal(allow.includes('/api/og'), true);
    assert.equal(disallow.includes('/api/'), true);
    assert.equal(disallow.includes('/en/dashboard'), false);
    assert.equal(disallow.includes('/ar/dashboard'), false);
  });

  // ── H3: OG image renderer (English + Arabic full PNG stream) ──────────────
  await test('H3: /api/og streams valid PNG for both English and Arabic titles without WOFF2 error', async () => {
    const cases = [
      'LASIK Surgery in Alexandria | Abdalla Eye Clinic',
      'عيادة عبد الله للعيون بالإسكندرية',
    ];

    for (const title of cases) {
      const req = new NextRequest(`https://abdallaeyeclinic.com/api/og?title=${encodeURIComponent(title)}`);
      const res = await ogGet(req);
      assert.equal(res.status, 200);
      assert.match(res.headers.get('content-type') ?? '', /image\/png/);
      assert.match(res.headers.get('cache-control') ?? '', /public/);

      const bytes = new Uint8Array(await res.arrayBuffer());
      assert.ok(bytes.byteLength > 5000, `PNG unexpectedly small (${bytes.byteLength} bytes) for "${title}"`);
      // PNG magic bytes: 89 50 4E 47 0D 0A 1A 0A
      assert.deepEqual(Array.from(bytes.slice(0, 4)), [0x89, 0x50, 0x4e, 0x47]);
    }
  });

  // ── H4: Built sitemap.xml & robots.txt verification ───────────────────────
  await test('H4: built sitemap.xml includes legal pages, all 72 bilingual URLs, and valid dates', () => {
    const sitemapPath = path.join(process.cwd(), '.next/server/app/sitemap.xml.body');
    assert.equal(existsSync(sitemapPath), true, 'Built sitemap.xml.body not found — run npm run build first');
    const xml = readFileSync(sitemapPath, 'utf8');
    const urls = Array.from(xml.matchAll(/<loc>(https?:\/\/[^<]+)<\/loc>/g), (m) => m[1]);
    const lastmods = Array.from(xml.matchAll(/<lastmod>([^<]+)<\/lastmod>/g), (m) => m[1]);

    assert.equal(new Set(urls).size, urls.length, 'Duplicate URLs in sitemap.xml');
    assert.equal(urls.length, 72, `Expected 72 URLs (25 static + 11 blog x 2), got ${urls.length}`);
    assert.equal(urls.includes('https://abdallaeyeclinic.com/en/privacy'), true);
    assert.equal(urls.includes('https://abdallaeyeclinic.com/ar/privacy'), true);
    assert.equal(urls.includes('https://abdallaeyeclinic.com/en/terms'), true);
    assert.equal(urls.includes('https://abdallaeyeclinic.com/ar/terms'), true);
    assert.equal(lastmods.length, 72);
    // Ensure not all 72 pages share one blanket fake date
    assert.ok(new Set(lastmods).size >= 3, 'Expected distinct per-route/article lastmod dates');

    const robotsPath = path.join(process.cwd(), '.next/server/app/robots.txt.body');
    assert.equal(existsSync(robotsPath), true, 'Built robots.txt.body not found');
    const robotsTxt = readFileSync(robotsPath, 'utf8');
    assert.match(robotsTxt, /Allow:\s*\/api\/og/);
    assert.match(robotsTxt, /Disallow:\s*\/api\//);
    assert.doesNotMatch(robotsTxt, /Disallow:\s*\/(?:en|ar)\/dashboard/);
  });

  // ── Built HTML verification across all generated EN & AR static pages ─────
  await test('Build HTML: all 70 localized static HTML pages have canonical, hreflang, H1, valid JSON-LD, no map iframes, no cross-locale font preloads', () => {
    const collectHtml = (dir: string): string[] => {
      const files: string[] = [];
      for (const entry of readdirSync(dir)) {
        const full = path.join(dir, entry);
        const st = statSync(full);
        if (st.isDirectory()) {
          files.push(...collectHtml(full));
        } else if (entry.endsWith('.html')) {
          files.push(full);
        }
      }
      return files;
    };

    const appOutDir = path.join(process.cwd(), '.next/server/app');
    const htmlFiles = [
      path.join(appOutDir, 'en.html'),
      path.join(appOutDir, 'ar.html'),
      ...collectHtml(path.join(appOutDir, 'en')),
      ...collectHtml(path.join(appOutDir, 'ar')),
    ];

    assert.equal(htmlFiles.length, 70, `Expected 70 localized static HTML pages, found ${htmlFiles.length}`);

    for (const file of htmlFiles) {
      const html = readFileSync(file, 'utf8');
      const rel = path.relative(appOutDir, file);
      const expectedLang = rel.startsWith('ar') ? 'ar' : 'en';

      assert.match(html, new RegExp(`<html[^>]+lang="${expectedLang}"`), `${rel}: wrong html lang`);
      assert.match(html, /<link[^>]+rel="canonical"[^>]+href="https:\/\/abdallaeyeclinic\.com\//, `${rel}: missing canonical`);
      assert.match(html, /hrefLang="en"|hreflang="en"/i, `${rel}: missing en alternate`);
      assert.match(html, /hrefLang="ar"|hreflang="ar"/i, `${rel}: missing ar alternate`);
      assert.match(html, /hrefLang="x-default"|hreflang="x-default"/i, `${rel}: missing x-default alternate`);
      assert.match(html, /<h1[\s>]/, `${rel}: missing server-rendered H1`);
      assert.doesNotMatch(html, /<iframe/i, `${rel}: unexpected eager iframe in initial HTML`);
      assert.doesNotMatch(html, /AggregateRating/, `${rel}: unexpected AggregateRating schema`);
      assert.doesNotMatch(html, /googletagmanager\.com\/gtag\/js|connect\.facebook\.net/, `${rel}: third-party ad script present before consent`);

      // Verify zero cross-locale font preloads (H8)
      const fontPreloads = html.match(/<link[^>]+rel="preload"[^>]+as="font"[^>]*>/gi) ?? [];
      assert.equal(fontPreloads.length, 0, `${rel}: unexpected cross-locale font preloads (${fontPreloads.length})`);

      // Parse every JSON-LD block & check no duplicate BreadcrumbList
      const ldMatches = Array.from(
        html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi),
        (m) => m[1]
      );
      let breadcrumbCount = 0;
      for (const rawJson of ldMatches) {
        const parsed = JSON.parse(rawJson) as { '@type'?: string };
        if (parsed['@type'] === 'BreadcrumbList') breadcrumbCount += 1;
      }
      if (rel === 'en.html' || rel === 'ar.html') {
        assert.equal(breadcrumbCount, 0, `${rel}: homepage should not emit BreadcrumbList`);
      } else {
        assert.ok(breadcrumbCount <= 1, `${rel}: duplicate BreadcrumbList (${breadcrumbCount})`);
      }
    }
  });

  // ── H5: Blog authoring security ───────────────────────────────────────────
  await test('H5: blog authoring disabled on Vercel, requires independent secret, rejects unsafe MDX', async () => {
    const prevVercel = process.env.VERCEL;
    const prevEnabled = process.env.BLOG_AUTHORING_ENABLED;
    const prevPwd = process.env.BLOG_ADMIN_PASSWORD;
    const prevSecret = process.env.BLOG_ADMIN_SESSION_SECRET;
    const prevToken = process.env.BLOG_ADMIN_API_TOKEN;

    try {
      process.env.VERCEL = '1';
      process.env.BLOG_AUTHORING_ENABLED = 'true';
      assert.equal(isBlogAuthoringEnabled(), false, 'Authoring must be disabled on Vercel');

      delete process.env.VERCEL;
      process.env.BLOG_ADMIN_PASSWORD = 'password-only-no-secret';
      delete process.env.BLOG_ADMIN_SESSION_SECRET;
      assert.equal(isBlogAdminConfigured(), false, 'Must require independent BLOG_ADMIN_SESSION_SECRET');

      process.env.BLOG_ADMIN_SESSION_SECRET = 'independent-secret-at-least-16-chars';
      assert.equal(isBlogAdminConfigured(), true);

      process.env.BLOG_ADMIN_API_TOKEN = 'test-api-bearer-token-123456';
      const unsafeMdxReq = new NextRequest('https://abdallaeyeclinic.com/api/blog', {
        method: 'POST',
        headers: {
          authorization: `Bearer ${process.env.BLOG_ADMIN_API_TOKEN}`,
          'content-type': 'application/json',
          'x-forwarded-for': '198.51.100.20',
        },
        body: JSON.stringify({
          title: 'Malicious Article',
          description: 'Desc',
          content: "import fs from 'fs'\nHello {process.env.SECRET}",
        }),
      });
      const unsafeRes = await blogPost(unsafeMdxReq);
      assert.equal(unsafeRes.status, 400);
    } finally {
      if (prevVercel === undefined) delete process.env.VERCEL;
      else process.env.VERCEL = prevVercel;
      if (prevEnabled === undefined) delete process.env.BLOG_AUTHORING_ENABLED;
      else process.env.BLOG_AUTHORING_ENABLED = prevEnabled;
      if (prevPwd === undefined) delete process.env.BLOG_ADMIN_PASSWORD;
      else process.env.BLOG_ADMIN_PASSWORD = prevPwd;
      if (prevSecret === undefined) delete process.env.BLOG_ADMIN_SESSION_SECRET;
      else process.env.BLOG_ADMIN_SESSION_SECRET = prevSecret;
      if (prevToken === undefined) delete process.env.BLOG_ADMIN_API_TOKEN;
      else process.env.BLOG_ADMIN_API_TOKEN = prevToken;
    }
  });

  // ── H7: No fabricated sample testimonials ─────────────────────────────────
  await test('H7: zero fabricated sample testimonials in localized-content', () => {
    assert.equal(sectionText.testimonials.en.length, 0);
    assert.equal(sectionText.testimonials.ar.length, 0);
  });

  // ── R2-01: Vendor consent grant, update, revoke, cookie clear & reload ────
  await test('R2-01: syncVendorConsentState enforces grant/update/revoke, clears cookies, flushes dataLayer, and reloads active trackers', () => {
    const gtagCalls: unknown[][] = [];
    const fbqCalls: unknown[][] = [];
    const clarityCalls: unknown[][] = [];
    const cookieWrites: string[] = [];
    let reloadCount = 0;

    const fakeWindow: Record<string, unknown> = {
      dataLayer: [{ existing: true }],
      gtag: (...args: unknown[]) => gtagCalls.push(args),
      fbq: (...args: unknown[]) => fbqCalls.push(args),
      clarity: (...args: unknown[]) => clarityCalls.push(args),
      __abdallaTrackersLoaded: true,
      location: {
        hostname: 'abdallaeyeclinic.com',
        reload: () => {
          reloadCount += 1;
        },
      },
    };
    const fakeDocument = {
      get cookie() {
        return '_ga=GA1.1.123; _fbp=fb.1.456; theme=dark';
      },
      set cookie(val: string) {
        cookieWrites.push(val);
      },
    };

    const prevWindow = (globalThis as Record<string, unknown>).window;
    const prevDocument = (globalThis as Record<string, unknown>).document;
    (globalThis as Record<string, unknown>).window = fakeWindow;
    (globalThis as Record<string, unknown>).document = fakeDocument;

    try {
      // Grant analytics only (ads denied) -> no reload
      syncVendorConsentState({ analytics: true, advertising: false }, null);
      assert.equal(fakeWindow['ga-disable-G-93E9P6WSJT'], false);
      assert.equal(fakeWindow['ga-disable-AW-18201356226'], true);
      assert.deepEqual(fbqCalls.at(-1), ['consent', 'revoke']);
      assert.deepEqual(clarityCalls.at(-1), ['consent', true]);
      assert.equal(reloadCount, 0);

      // Revoke analytics after active session -> kill-switch, vendor revoke, cookie clear, dataLayer flush, reload
      syncVendorConsentState(
        { analytics: false, advertising: false },
        { analytics: true, advertising: false, updatedAt: '' }
      );
      assert.equal(fakeWindow['ga-disable-G-93E9P6WSJT'], true);
      assert.deepEqual(gtagCalls.at(-1)?.[0], 'consent');
      assert.deepEqual(gtagCalls.at(-1)?.[1], 'update');
      assert.deepEqual(gtagCalls.at(-1)?.[2], {
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      });
      assert.deepEqual(clarityCalls.at(-1), ['consent', false]);
      assert.equal((fakeWindow.dataLayer as unknown[]).length, 0);
      assert.equal(cookieWrites.some((c) => c.startsWith('_ga=; Max-Age=0')), true);
      assert.equal(cookieWrites.some((c) => c.startsWith('_fbp=; Max-Age=0')), true);
      assert.equal(cookieWrites.some((c) => c.startsWith('theme=')), false);
      assert.equal(reloadCount, 1);
    } finally {
      if (prevWindow === undefined) delete (globalThis as Record<string, unknown>).window;
      else (globalThis as Record<string, unknown>).window = prevWindow;
      if (prevDocument === undefined) delete (globalThis as Record<string, unknown>).document;
      else (globalThis as Record<string, unknown>).document = prevDocument;
    }
  });

  // ── R2-02: Health-sensitive route exclusion & sanitized paths ─────────────
  await test('R2-02: health-sensitive routes are classified and sanitized accurately', () => {
    for (const sensitive of [
      '/en/appointments',
      '/ar/appointments?serviceId=service-2',
      '/en/contact',
      '/ar/eye-tests',
      '/en/services/lasik',
      '/ar/services/cataract-surgery',
      '/en/blog/glaucoma-awareness',
      '/ar/international-patients',
      '/en/dashboard',
    ]) {
      assert.equal(isHealthSensitiveRoute(sensitive), true, `Expected sensitive: ${sensitive}`);
    }

    for (const general of ['/en', '/ar', '/en/about', '/en/doctors', '/ar/branches', '/en/faqs']) {
      assert.equal(isHealthSensitiveRoute(general), false, `Expected non-sensitive: ${general}`);
    }

    assert.equal(sanitizeAnalyticsPath('/en/appointments?serviceId=service-2'), '/en/clinic-page');
    assert.equal(sanitizeAnalyticsPath('/ar/services/lasik'), '/ar/clinic-page');
    assert.equal(sanitizeAnalyticsPath('/en/about?utm_source=test'), '/en/about');
  });

  // ── R2-03: Timeout alignment, 2xx app-failure detection, idempotent dedup ─
  await test('R2-03: saveLead rejects 2xx application-level failure and deduplicates repeated client X-Idempotency-Key', async () => {
    // 2xx with { ok: false } must be rejected as 502 DELIVERY_FAILED
    await assert.rejects(
      () =>
        saveLead(
          '/api/contact',
          { name: 'Test User', email: 'test@example.com', phone: '+201000000000' },
          {
            webhookUrl: 'https://leads.invalid/hook',
            maxAttempts: 2,
            baseBackoffMs: 1,
            fetchImpl: async () =>
              new Response(JSON.stringify({ ok: false, error: 'DB down' }), {
                status: 200,
                headers: { 'content-type': 'application/json' },
              }),
          }
        ),
      (err: unknown) => err instanceof LeadDeliveryError && err.status === 502 && err.code === 'DELIVERY_FAILED'
    );

    // Same X-Idempotency-Key submitted twice -> webhook called only once
    let webhookHits = 0;
    const key = 'submission-idemp-key-0001';
    const okFetch: typeof fetch = async () => {
      webhookHits += 1;
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    };

    const first = await saveLead(
      '/api/contact',
      { name: 'Repeat User' },
      { idempotencyKey: key, webhookUrl: 'https://leads.invalid/hook', fetchImpl: okFetch }
    );
    const second = await saveLead(
      '/api/contact',
      { name: 'Repeat User' },
      { idempotencyKey: key, webhookUrl: 'https://leads.invalid/hook', fetchImpl: okFetch }
    );

    assert.equal(webhookHits, 1, 'Duplicate idempotency key should not trigger a second webhook delivery');
    assert.equal(first.leadId, key);
    assert.equal(second.leadId, key);
    assert.equal(second.deduplicated, true);

    // Client timeout (15s) > server worst-case retry budget (2 * 5s + 400ms = 10.4s)
    const apiSource = readFileSync('src/services/api.ts', 'utf8');
    assert.match(apiSource, /REQUEST_TIMEOUT_MS\s*=\s*15000/);
  });

  // ── R2-04: Full 5-test + 12 near-vision/completion contract preserved ─────
  await test('R2-04: /api/eye-test-leads preserves all 12 near-vision/completion fields, strips unknown keys, and rejects invalid values', async () => {
    const prevWebhook = process.env.LEADS_WEBHOOK_URL;
    const prevFetch = globalThis.fetch;
    let captured: Record<string, unknown> | null = null;

    try {
      process.env.LEADS_WEBHOOK_URL = 'https://leads.invalid/eye-test';
      globalThis.fetch = (async (_url, init) => {
        captured = JSON.parse(String(init?.body)) as Record<string, unknown>;
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }) as typeof fetch;

      const fullPayload = {
        id: 'spoofed-id',
        source: '/evil',
        unapprovedExtraField: 'drop-me',
        name: 'Patient Four',
        email: 'patient4@example.com',
        phone: '+201276637774',
        locale: 'ar',
        colorScore: 10,
        totalIshiharaScore: 12,
        colorResultCategory: 'normal',
        deficiencyPattern: 'no clear pattern',
        summary: 'Summary text',
        ishiharaAnswers: { '1': '12', '2': '8' },
        amslerEye: 'both',
        amslerFindings: ['straight'],
        amslerScore: 5,
        amslerInterpretation: 'Reassuring',
        contrast: 'veryLow',
        contrastScore: 4,
        contrastInterpretation: 'Excellent',
        symptoms: ['dryness'],
        symptomsReviewed: true,
        symptomRiskScore: 10,
        symptomsInterpretation: 'Mild',
        nearAnswers: { left: { '1': ['ح', 'د'] }, right: { '1': ['ر', 'س'] } },
        nearCompletedEyes: { left: true, right: true },
        nearPlateSet: {
          left: { en: { '1': ['C', 'D'] }, ar: { '1': ['ح', 'د'] } },
          right: { en: { '1': ['H', 'K'] }, ar: { '1': ['ر', 'س'] } },
        },
        nearLeftScore: 6,
        nearRightScore: 5,
        nearLeftScoreText: 'N5',
        nearRightScoreText: 'N6',
        nearLeftCategory: 'good',
        nearRightCategory: 'mild',
        nearInterpretation: 'Near screening interpretation',
        allTestsCompleted: true,
      };

      const req = new NextRequest('https://abdallaeyeclinic.com/api/eye-test-leads', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-idempotency-key': 'eye-test-contract-key-01',
          'x-forwarded-for': '198.51.100.30',
        },
        body: JSON.stringify(fullPayload),
      });

      const res = await eyeTestPost(req);
      assert.equal(res.status, 200);
      assert.ok(captured);
      const body = captured as Record<string, unknown>;

      // All 12 near-vision & completion fields preserved intact
      assert.deepEqual(body.nearAnswers, fullPayload.nearAnswers);
      assert.deepEqual(body.nearCompletedEyes, fullPayload.nearCompletedEyes);
      assert.deepEqual(body.nearPlateSet, fullPayload.nearPlateSet);
      assert.equal(body.nearLeftScore, 6);
      assert.equal(body.nearRightScore, 5);
      assert.equal(body.nearLeftScoreText, 'N5');
      assert.equal(body.nearRightScoreText, 'N6');
      assert.equal(body.nearLeftCategory, 'good');
      assert.equal(body.nearRightCategory, 'mild');
      assert.equal(body.nearInterpretation, 'Near screening interpretation');
      assert.equal(body.symptomsReviewed, true);
      assert.equal(body.allTestsCompleted, true);

      // Spoofed/unknown keys excluded and server metadata preserved
      assert.equal('unapprovedExtraField' in body, false);
      assert.equal(body.id, 'eye-test-contract-key-01');
      assert.equal(body.source, '/api/eye-test-leads');

      // Invalid nearLeftCategory -> 400
      const badReq = new NextRequest('https://abdallaeyeclinic.com/api/eye-test-leads', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': '198.51.100.31' },
        body: JSON.stringify({ ...fullPayload, nearLeftCategory: 'invalid-cat' }),
      });
      const badRes = await eyeTestPost(badReq);
      assert.equal(badRes.status, 400);
    } finally {
      globalThis.fetch = prevFetch;
      if (prevWebhook === undefined) delete process.env.LEADS_WEBHOOK_URL;
      else process.env.LEADS_WEBHOOK_URL = prevWebhook;
    }
  });

  // ── R2-05: Eye-test screening results decoupled from webhook uptime ───────
  await test('R2-05: EyeTestsClient unlocks results even on intake failure and allows local-only viewing', () => {
    const src = readFileSync('src/app/[lang]/eye-tests/EyeTestsClient.tsx', 'utf8');
    assert.match(src, /catch\s*\{[\s\S]*?setShowColorResults\(true\)[\s\S]*?type:\s*'delivery_failed'/);
    assert.match(src, /type:\s*'local_only'/);
  });

  console.log(`\nAll ${passed} regression tests passed.`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
