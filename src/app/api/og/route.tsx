import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';

export const runtime = 'nodejs';

const ARABIC_CHAR_RE = /[\u0600-\u06FF]/;
let cachedCairoFont: ArrayBuffer | null = null;

/**
 * Satori (used by Next.js ImageResponse) supports TTF, OTF, and WOFF (v1),
 * NOT WOFF2 (`wOF2`). Verify the binary header before passing bytes to Satori.
 */
function isSatoriSupportedFont(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 4) return false;
  const view = new Uint8Array(buffer, 0, 4);
  const tag = String.fromCharCode(view[0], view[1], view[2], view[3]);

  // Explicitly reject WOFF2 ('wOF2')
  if (tag === 'wOF2') return false;

  // TrueType (0x00010000 or 'true'), OpenType ('OTTO'), or WOFF1 ('wOFF')
  const isTtf = view[0] === 0x00 && view[1] === 0x01 && view[2] === 0x00 && view[3] === 0x00;
  return isTtf || tag === 'true' || tag === 'OTTO' || tag === 'wOFF';
}

async function loadCairoBoldFont(): Promise<ArrayBuffer | null> {
  if (cachedCairoFont) return cachedCairoFont;

  try {
    const fontPath = path.join(process.cwd(), 'src/assets/fonts/Cairo-Bold.ttf');
    const fileBytes = await readFile(fontPath);
    const arrayBuffer = fileBytes.buffer.slice(
      fileBytes.byteOffset,
      fileBytes.byteOffset + fileBytes.byteLength
    );

    if (!isSatoriSupportedFont(arrayBuffer)) {
      return null;
    }

    cachedCairoFont = arrayBuffer;
    return cachedCairoFont;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const rawTitle = (searchParams.get('title') ?? 'Abdalla Eye Clinic').slice(0, 120);
  const hasArabic = ARABIC_CHAR_RE.test(rawTitle);
  const cairoFont = hasArabic ? await loadCairoBoldFont() : null;

  const isFallback = hasArabic && !cairoFont;
  // Never render tofu boxes if Arabic font is unavailable — fall back to English brand title
  // and mark the response non-cacheable so a degraded fallback is never persisted at the CDN.
  const title = isFallback ? 'Abdalla Eye Clinic' : rawTitle;
  const isArabicRendered = hasArabic && Boolean(cairoFont);
  const fontSize = title.length > 50 ? 52 : title.length > 35 ? 60 : 68;

  const response = new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(140deg, #0c4a6e 0%, #0e7490 55%, #155e75 100%)',
          padding: '60px 80px',
          position: 'relative',
          overflow: 'hidden',
          fontFamily: isArabicRendered ? 'Cairo, sans-serif' : 'sans-serif',
        }}
      >
        {/* Background decorative circles */}
        <div
          style={{
            position: 'absolute',
            top: '-100px',
            right: '-100px',
            width: '450px',
            height: '450px',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.06)',
            display: 'flex',
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: '-140px',
            left: '-80px',
            width: '520px',
            height: '520px',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.04)',
            display: 'flex',
          }}
        />
        {/* Eye icon */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '88px',
            height: '88px',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.14)',
            marginBottom: '36px',
          }}
        >
          <svg width="52" height="52" viewBox="0 0 24 24" fill="none">
            <path
              d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"
              stroke="white"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="12" cy="12" r="3" stroke="white" strokeWidth="1.8" />
          </svg>
        </div>
        {/* Page title */}
        <div
          style={{
            color: 'white',
            fontSize: `${fontSize}px`,
            fontWeight: 700,
            textAlign: 'center',
            lineHeight: 1.25,
            maxWidth: '1020px',
            marginBottom: '28px',
            letterSpacing: isArabicRendered ? '0px' : '-1px',
            direction: isArabicRendered ? 'rtl' : 'ltr',
          }}
        >
          {title}
        </div>
        {/* Divider */}
        <div
          style={{
            width: '72px',
            height: '3px',
            background: 'rgba(255,255,255,0.35)',
            borderRadius: '2px',
            marginBottom: '22px',
            display: 'flex',
          }}
        />
        {/* Clinic name */}
        <div
          style={{
            color: 'rgba(255,255,255,0.72)',
            fontSize: '26px',
            fontWeight: 500,
            letterSpacing: isArabicRendered ? '0px' : '0.5px',
            direction: isArabicRendered ? 'rtl' : 'ltr',
          }}
        >
          {isArabicRendered
            ? 'عيادة عبد الله للعيون · الإسكندرية، مصر'
            : 'Abdalla Eye Clinic · Alexandria, Egypt'}
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      ...(cairoFont
        ? {
            fonts: [
              {
                name: 'Cairo',
                data: cairoFont,
                weight: 700,
                style: 'normal',
              },
            ],
          }
        : {}),
    }
  );

  response.headers.set(
    'Cache-Control',
    isFallback
      ? 'no-store'
      : 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400'
  );
  // Keep OG images fetchable for social cards without indexing them as web pages.
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');

  return response;
}
